const forces=/*PRESSURE*/,hoodPaths=/*HOOD*/,maskText="/*MASK*/";
const warmText='/*WARM*/',warmStep=/*START_STEP*/;
let windJob=null,windRunning=false,windFrame=null,liveLines=new T.Group();
scene.add(liveLines);
$('flowinfo').insertAdjacentHTML('beforeend','<div id="windUI" hidden><label>Скорость, км/ч <b id="vLive">100</b><input type="range" min="40" max="160" step="10" value="100" id="inputSpeed"></label><select id="windMode" aria-label="Вид расчёта"><option>Карта скорости</option><option selected>Линии тока 3D</option><option>Давление</option><option>Направление X</option></select><div id="options3"><select id="flowSeed" aria-label="Область потока"><option>Вся машина</option><option>Радиаторы и диффузор</option><option>Дуга под капотом</option><option>Днище</option><option>Перед боковым входом</option><option>Над задним крылом</option></select><select id="density" aria-label="Густота линий"><option>Редкие линии</option><option selected>Плотные линии</option><option>Максимум линий</option></select><label><input id="tracerOn" type="checkbox" checked style="width:auto"> Частицы во времени</label><br><label><input id="clayWind" type="checkbox" checked style="width:auto"> Светлый кузов</label></div><button id="livePlay">Пауза</button> <button id="liveReset">Заново</button><div id="liveStats"></div><button id="dirView">Где поток обратный</button><details open><summary>Проверка направления</summary><div id="windBalance"></div></details><details id="tally"><summary>Куда попали частицы</summary><div id="counts"></div><small>Пуски за 205 мм до входа с одного борта. Считаем первое пересечение каждой границы. Не все точки успели пройти канал. Доля точек не равна доле расхода.</small></details><details id="thermo"><summary>Баланс охлаждения</summary><label>Нагрузка на ОЖ, кВт<input id="heat" type="number" value="60" min="1" max="200"></label><label>Нагрев воздуха, °C<input id="rise" type="number" value="30" min="1" max="90"></label><label>Потери ядра K<input id="coeff" type="number" value="4" min="0" max="60"></label><div id="heatRead"></div><small>Потребность из Q = ṁ cₚ ΔT. Отдельная модель потерь берёт перепад полного давления перед входом и статики за кормой из 3D. Вентиляторы выключены. K и нагрев задаются условно. Расчёт не предсказывает температуру двигателя.</small></details><small>Сетка 56 мм, 276 705 ячеек. Упрощённое симметричное поле, Re снижен. Старт из сохранённого состояния. При смене скорости меняется масштаб при фиксированном Re. Линии показывают мгновенное поле.</small></div>');
$('dyn').insertAdjacentHTML('afterbegin',`
<div id="pressureUI" hidden>
 <select aria-label="Расчётная оболочка" id="shell">
  <option selected>С задним антикрылом</option>
  <option>Без заднего антикрыла</option>
 </select>
 <label for="forceSpeed">Скорость <strong id="vForce"></strong> км/ч</label>
 <input type="range" min="0" max="250" step="5" value="100" id="forceSpeed">
 <div id="forceRes" aria-live="polite"></div>
 <div id="deltaLift"></div><details id="noseBudget" open><summary>Баланс передней оси</summary><div id="noseDetail"></div></details>
 <div class="tools"><button id="wingView">Крыло ближе</button><button id="axleView">Обе оси</button></div>
 <small id="meshNote"></small>
 <details><summary>Как посчитано</summary>
 <p>Интеграл давления по граням модели и момент относительно передней оси на уровне дороги. Плюс нагружает ось. Стрелки показывают направление. Крыло входит в сумму.</p>
 <p>ρ = 1,225 кг/м³. Масштаб по V², без пересчёта поля при перемещении ползунка. LBM, Re 720, без вращения колёс. Профиль тоньше ячейки местами утолщён. Эффект стоек учтён приближённо. Результат требует испытаний.</p></details>
</div>`);
if(forces[5]?.length===1)for(let opt of $('scalar').options)if(opt.value!=='live')opt.disabled=true;
function forceResults(){
 const ix=$('shell').selectedIndex,withWing=ix===0;
 const pair=forces[5-ix],v=+$('forceSpeed').value,q=.6125*(v/3.6)**2;
 if(!pair)return;
 const fine=Math.min(forces[5].length,forces[4].length)-1,r=pair[fine],ref=forces[4][fine],current=forces[5][fine];
 const unit=(amount,d=0)=>amount.toLocaleString('ru-RU',{maximumFractionDigits:d});
 const n=value=>unit(value*q)+' Н';
 const label=value=>Math.abs(value*q)<.5?'0 Н':(value<0?'↑ ':'↓ ')+n(Math.abs(value));
 const row=(name,value)=>'<div class="loadRow"><span>'+name+'</span><strong class="'+(value*q<0?'lift':'down')+'">'+label(value)+'</strong></div>';
 $('vForce').textContent=v;
 $('forceRes').innerHTML='<div class="sumLabel">'+(v?r.down<0?'Подъёмная сила всей машины':'Прижим всей машины':'Без набегающего потока')+'</div><div class="forceBig '+(v*r.down<0?'lift':'down')+'">'+label(r.down)+'</div><div class="kgForce">'+unit(Math.abs(r.down*q)/9.80665,1)+' кгс</div>'+row('Передняя ось',r.front)+row('Задняя ось',r.rear)+(withWing?row('Само крыло',r.wing):'');
 const diff=current.down-ref.down;
 $('deltaLift').innerHTML='<strong>Что даёт крыло</strong>'+row('Вся машина',diff)+row('Передняя ось',current.front-ref.front)+row('Задняя ось',current.rear-ref.rear)+'<small>Изменение относительно короткой кромки при той же скорости.</small>';
 const original=forces[0]?.[fine];
 if(original&&current.split){
  $('noseDetail').innerHTML='<p>С задним крылом, на одной скорости при клиренсе 145 мм. Для 235 мм учтены также боковые кромки и разделитель капота.</p>'+row('Без выноса',original.front)+row('Полка 155 мм',forces[1][fine].front)+row('Пакет 235 мм',current.front)+row('Разница',current.front-original.front)+'<p>Вклад в переднюю ось</p>'+['Низ до оси','Верх до оси','Остальное снизу','Остальное сверху','Момент от лобовой силы'].map((name,j)=>row(name,Object.values(current.split)[j])).join('')+'<small>Разделение по знаку проекции граней. Давление на нижние грани носа разгружает перед. Эффект оценён при заниженном числе Рейнольдса.</small>';
 }
 $('meshNote').textContent=(fine?'Сетка 32 мм. Разница с 45 мм спереди '+n(Math.abs(r.front-pair[0].front))+', по сумме '+n(Math.abs(r.down-pair[0].down))+', по эффекту крыла '+n(Math.abs(diff-(forces[5][0].down-forces[4][0].down)))+'.':'Сетка 45 мм. Проверка на второй сетке в работе.')+' Сетки дают разный знак на задней оси с крылом. Сходимость не доказана.';
 for(let item of parts.panels.children)if(/^(aerofoil|foil)/.test(item.name))item.visible=mode!==23||withWing;
 for(let [i,value] of [r.front,r.rear].entries()){
  const arr=axleArrows[i],down=value>0;
  arr.visible=mode===23&&Math.abs(q*value)>=.5;
  arr.position.set(i?3380:700,-555,down?1490:900);
  arr.scale.z=down?-1:1;
  arr.children.forEach(o=>o.material.color.setHex(down?0x00867c:0xd54d21));
 }
 draw()
}
$('forceSpeed').oninput=$('shell').onchange=forceResults;
const windMaterial=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.97,toneMapped:false});
const windClay=new T.MeshStandardMaterial({color:0xe4ddca,roughness:.8,side:T.DoubleSide});
const windGlass=new T.MeshStandardMaterial({color:0x718493,roughness:.39,side:T.DoubleSide});
const windPoints=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:3.7,sizeAttenuation:false,toneMapped:false});
const ductGhost=new T.MeshBasicMaterial({color:0x14829a,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false});
const swaps=new Map();
function restoreWind(){for(let [o,m] of swaps)o.material=m;swaps.clear()}
function windLook(){
 restoreWind();
 if($('flowSeed').selectedIndex===1)for(let o of parts.cooling.children)if(o.name.startsWith('outlet')){swaps.set(o,o.material);o.material=ductGhost}
 if(!$('clayWind').checked)return;
 for(let group of [parts.panels,styled,bodyTrim,parts.lid,parts.glass])group.traverse(o=>{
  if(!o.isMesh||(!o.material.color))return;
  let c=o.material.color;
  if(group!==parts.glass&&c.r<.13)return;
  swaps.set(o,o.material);o.material=group===parts.glass?windGlass:windClay
 })
}
const speedColors=['#223fa7','#1989d1','#00aa99','#54b63b','#e6c52a','#fa7d09','#d72824'].map(c=>new T.Color(c));
function windInk(m){
 let t=Math.max(0,Math.min(5.999,(m-.25)*5)),i=t|0;
 return speedColors[i].clone().lerp(speedColors[i+1],t-i)
}
function heatBalance(){
 if(!windFrame)return;
 const {flux,arch,outlet,dp}=windFrame;
 const fixed=v=>v.toLocaleString('ru',{minimumFractionDigits:3,maximumFractionDigits:Math.abs(v)<.01?6:3});
 let heat=+$('heat').value,rise=+$('rise').value,K=+$('coeff').value;
 if(!(heat>0&&rise>0&&K>=0)){ $('heatRead').textContent='Проверьте параметры';return }
 // 1D loss budget, two parallel branches referenced to each local area.
 let loss=.45/.092568**2+K/.112712**2+2.4/.022116**2+1/.020972**2;
 let v=2*Math.sign(dp)*Math.sqrt(Math.abs(dp)/(.6125*loss));
 let need=heat/(1.225*1.005*rise);
 $('heatRead').innerHTML='Обе стороны · м³/с<br>Ядра '+fixed(flux)+' · арки '+fixed(arch)+'<br>Сопла '+fixed(outlet)+'<br>Перепад '+Math.round(dp)+' Па<br>Модель потерь '+fixed(v)+'<br>Нужно '+fixed(need)+' м³/с<br><b>'+((v>=need)?'Оценку нужно проверить':'Дефицит по модели потерь')+'</b><br>Расход через три сечения должен совпасть после установления. Разброс означает численную неопределённость.'
}
for(let id of ['heat','rise','coeff'])$(id).oninput=heatBalance;
function clearWind(){
 for(let o of liveLines.children)o.geometry.dispose();liveLines.clear();liveLines.visible=false
}
function haltWind(){
 if(windJob){windJob.terminate();windJob=null}
 windRunning=false;restoreWind();clearWind();windFrame=null
}
function updateWind(packet){
 if(mode!==9||!windJob)return;
 if(packet.error){$('liveStats').textContent='Расчёт потерял устойчивость. Снизьте скорость и перезапустите.';return}
 windFrame=packet;let {step,re,field,traces,hits,points}=packet;
 $('counts').innerHTML='Выпущено '+hits[0]+' · вошло '+hits[1]+'<br>Ядро '+hits[2]+' · над аркой '+hits[3]+'<br>Вышло из сопла '+hits[4]+'<br>В обход '+hits[6]+' · снято '+hits[5]+'<br>Оранжевый — перед входом, зелёный — внутри. Снятие у стенки или на границе области.';
 $('liveStats').textContent='Шаг '+step+' / 3 600 · Re '+re+($('windMode').selectedIndex===1?'':' · Y '+field.y+' мм');
 const gp=packet.stats.planes,sg=x=>(x>0?'+':'')+x.toFixed(2).replace('.',',');
 const values=[packet.flux,packet.arch,packet.outlet],spread=(Math.max(...values)-Math.min(...values))/Math.max(1e-10,...values.map(Math.abs));
 $('windBalance').innerHTML='<small>Средняя продольная скорость, м/с. Плюс направлен от носа к корме.</small>'+gp.map((p,j)=>'<div class="loadRow"><span>'+['Перед носом','За кормой · 520 мм','Дальний выход'][j]+'</span><b>'+sg(p.mean*packet.stats.speed/3.6)+'</b></div>').join('')+
 '<small>Обратный ход занимает '+(gp[1].reverse*100).toFixed(1)+' % сечения за кормой. Красные точки движутся к носу. Начальное поле после '+warmStep+' шагов.</small>'+
 '<p><b>Каналы · л/с</b><br>'+values.map(v=>sg(1000*v)).join(' → ')+'<br>Ядра · арки · сопла</p><small>Разброс '+(100*spread).toFixed(1)+' %. '+(values.some(x=>x<=0)?'Есть обратный ход или застой. ':spread>.1?'Расход не установился. ':'')+'Перенос по связям решётки, приведённый к плотности на входе. Поворот сопла разрешён грубо.</small>';
 heatBalance();
 if(step>=3600){$('livePlay').textContent='Заново';windRunning=false}
 if($('windMode').selectedIndex===1){
  clearWind();liveLines.visible=true;flowPlane.visible=false;
  let v=[],c=[],markers=[],seed=$('flowSeed').selectedIndex;
  for(let [kind,path] of traces){
   if(seed===0&&kind===1||seed===1&&kind!==1&&kind!==3||seed===4&&kind!==3||seed===5&&kind!==4||seed===2&&kind!==2||seed===3&&(kind||path[0][2]>285))continue;
   for(let s of (seed===1||seed===4?[-1]:[-1,1])){
    let prev=null,segment=0;
    for(let [x,y,z,u,clock] of path){
     let pos=[x,s*y,z],col=windInk(u).toArray();
     if(prev){
      const before=prev[0];v.push(...before,...pos);c.push(...prev[1],...col);
      if(++segment%46===19){
       const tangent=new T.Vector3(x-before[0],pos[1]-before[1],z-before[2]).normalize();
       const normal=new T.Vector3().crossVectors(tangent,Math.abs(tangent.y)>.9?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
       for(const side of [-1,1]){
        const end=new T.Vector3(...pos).addScaledVector(tangent,-47).addScaledVector(normal,side*16);
        v.push(...pos,...end.toArray());c.push(...col,...col)
       }
      }
     }
     prev=[pos,col]
    }
   }
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  liveLines.add(new T.LineSegments(g,windMaterial));
  let colors=[];
  if($('tracerOn').checked)for(let [x,y,z,src,tag,back] of points){
   if((seed===1||seed===4)&&src!==1&&src!==3||seed===2&&src!==2||seed===5&&src!==4||seed===3&&z>305)continue;
   for(let side of (seed===1||seed===4?[-1]:[-1,1])){
    markers.push(x,side*y,z);
    colors.push(...(back?[1,.01,.004]:src===1?(tag?[.01,.92,.16]:[1,.26,.01]):src===2?[.12,.54,1]:[.015,.095,.23]))
   }
  }
  let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(markers,3));m.setAttribute('color',new T.Float32BufferAttribute(colors,3));liveLines.add(new T.Points(m,windPoints));
  draw()
 }else paintFlow(packet)
}
$('dirView').onclick=()=>{$('windMode').selectedIndex=3;$('section').selectedIndex=0;$('windMode').onchange();windJob?.postMessage({slice:0,run:windRunning})};
let fullState;
async function runWind(){
 haltWind();windRunning=true;
 const url=URL.createObjectURL(new Blob(['('+windTunnel.toString()+')()'],{type:'text/javascript'}));
 windJob=new Worker(url);URL.revokeObjectURL(url);
 windJob.onmessage=e=>updateWind(e.data);
 windJob.onerror=e=>{$('liveStats').textContent='Ошибка расчёта. '+e.message};
 $('heatRead').textContent='Расчёт…';$('livePlay').textContent='Пауза';$('liveStats').textContent='Запуск расчёта…';
 const job=windJob;
 try{
  if(!fullState){
   const zipped=Uint8Array.from(atob(warmText),c=>c.charCodeAt(0));
   fullState=new Float32Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  }
 }catch(e){if(job===windJob)$('liveStats').textContent='Ошибка чтения поля. Доступны сохранённые срезы 32 мм. '+e.message;return}
 if(job!==windJob)return;
 windJob.postMessage({state:fullState,density:$('density').selectedIndex+1,mask:Uint8Array.from(atob(maskText),c=>c.charCodeAt(0)),slice:$('section').selectedIndex,run:true,speed:+$('inputSpeed').value})
}
$('inputSpeed').oninput=()=>$('vLive').textContent=$('inputSpeed').value;
$('inputSpeed').onchange=runWind;$('liveReset').onclick=runWind;
$('livePlay').onclick=()=>{
 if(!windJob||windFrame?.step>=3600)return runWind();
 windRunning=!windRunning;windJob.postMessage({run:windRunning});$('livePlay').textContent=windRunning?'Пауза':'Продолжить'
};
$('windMode').onchange=()=>{clearWind();paintFlow();if(windFrame)updateWind(windFrame)};

$('flowSeed').onchange=$('windMode').onchange;
$('clayWind').onchange=()=>{windLook();draw()};

$('density').onchange=()=>windJob?.postMessage({density:$('density').selectedIndex+1,run:windRunning});
$('tracerOn').onchange=()=>{if(windFrame)updateWind(windFrame)};
