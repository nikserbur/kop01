const forces=/*PRESSURE*/,hoodPaths=/*HOOD*/,maskText="/*MASK*/";
let windJob=null,windRunning=false,windFrame=null,liveLines=new T.Group();
scene.add(liveLines);
$('flowinfo').insertAdjacentHTML('beforeend','<div id="windUI" hidden><label>Скорость, км/ч <b id="vLive">100</b><input type="range" min="40" max="160" step="10" value="100" id="inputSpeed"></label><select id="windMode" aria-label="Вид расчёта"><option>Карта скорости</option><option selected>Линии тока 3D</option><option>Давление</option></select><button id="livePlay">Пауза</button> <button id="liveReset">Заново</button><div id="liveStats"></div><small>Сетка 56 мм, 276 705 ячеек. Упрощённое симметричное поле, Re снижен. На первых шагах виден переходный процесс. Линии показывают мгновенное поле.</small></div><div id="pressureUI"><strong>Вертикальная сила</strong><br><label>Скорость, км/ч <b id="vForce">100</b><input type="range" min="0" max="250" step="5" value="100" id="forceSpeed"></label><select aria-label="Расчётная оболочка" id="shell"><option>Без канала · 1 260</option><option>Канал капота · 1 260</option><option>Канал капота · 1 210</option><option selected>Выход к диффузору</option></select><div id="forceRes"></div><small>Плюс увеличивает нагрузку на ось. Только давление, ρ = 1,225 кг/м³. Масштабирование по V² на сетке 32 мм. Оболочка до расширения кормы. Знак и уровни не подтверждены на трассе.</small></div>');
function forceResults(){
 const pair=forces[$('shell').selectedIndex],r=pair[1],v=+$('forceSpeed').value,q=.6125*(v/3.6)**2;
 const n=v=>Math.round(v*q).toLocaleString('ru')+' Н';
 $('vForce').textContent=v;
 $('forceRes').innerHTML='<b>'+(v?r.down<0?'Подъёмная сила':'Прижим':'Штиль')+' · '+n(Math.abs(r.down))+'</b><br>Перед '+n(r.front)+' · зад '+n(r.rear)+'<br>Разница сеток по сумме '+n(Math.abs(r.down-pair[0].down))
}
$('forceSpeed').oninput=$('shell').onchange=forceResults;forceResults();
const windMaterial=new T.LineBasicMaterial({vertexColors:true});
function clearWind(){
 for(let o of liveLines.children)o.geometry.dispose();liveLines.clear();liveLines.visible=false
}
function haltWind(){
 if(windJob){windJob.terminate();windJob=null}
 windRunning=false;clearWind();windFrame=null
}
function updateWind(packet){
 if(mode!==9||!windJob)return;
 if(packet.error){$('liveStats').textContent='Расчёт потерял устойчивость. Снизьте скорость и перезапустите.';return}
 windFrame=packet;let {step,re,field,traces}=packet;
 $('liveStats').textContent='Шаг '+step+' / 3 600 · Re '+re+' · Y '+field.y+' мм';
 if(step>=3600){$('livePlay').textContent='Заново';windRunning=false}
 if($('windMode').selectedIndex===1){
  clearWind();liveLines.visible=true;flowPlane.visible=false;
  for(let path of traces)for(let s of [-1,1]){
   let v=[],c=[];for(let [x,y,z,u] of path){v.push(x,s*y,z);c.push(...velocity(u).toArray())}
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   liveLines.add(new T.Line(g,windMaterial))
  }
  draw()
 }else paintFlow(packet)
}
function runWind(){
 haltWind();windRunning=true;
 const url=URL.createObjectURL(new Blob(['('+windTunnel.toString()+')()'],{type:'text/javascript'}));
 windJob=new Worker(url);URL.revokeObjectURL(url);
 windJob.onmessage=e=>updateWind(e.data);
 windJob.onerror=e=>{$('liveStats').textContent='Ошибка расчёта. '+e.message};
 $('livePlay').textContent='Пауза';$('liveStats').textContent='Запуск расчёта…';
 windJob.postMessage({mask:Uint8Array.from(atob(maskText),c=>c.charCodeAt(0)),slice:$('section').selectedIndex,run:true,speed:+$('inputSpeed').value})
}
$('inputSpeed').oninput=()=>$('vLive').textContent=$('inputSpeed').value;
$('inputSpeed').onchange=runWind;$('liveReset').onclick=runWind;
$('livePlay').onclick=()=>{
 if(!windJob||windFrame?.step>=3600)return runWind();
 windRunning=!windRunning;windJob.postMessage({run:windRunning});$('livePlay').textContent=windRunning?'Пауза':'Продолжить'
};
$('windMode').onchange=()=>{clearWind();paintFlow();if(windFrame)updateWind(windFrame)};
