const fineText='/*MEAN*/';
const forces=/*PRESSURE*/,hoodPaths=/*HOOD*/,maskText="/*MASK*/";
const warmText='/*WARM*/',warmStep=/*START_STEP*/;
let windJob=null,windRunning=false,windFrame=null,liveLines=new T.Group();
scene.add(liveLines);
$('flowinfo').insertAdjacentHTML('beforeend','<div id="windUI" hidden><select id="airEngine" aria-label="Режим аэротрубы"><option>32 мм · частицы в среднем поле</option><option>56 мм · эксперимент онлайн</option></select><label>Скорость, км/ч <b id="vLive">100</b><input type="range" min="40" max="160" step="10" value="100" id="inputSpeed"></label><select id="windMode" aria-label="Вид расчёта"><option>Карта скорости</option><option selected>Линии тока 3D</option><option>Давление</option><option>Направление X</option></select><div id="options3"><select id="flowSeed" aria-label="Область потока"><option>Вся машина</option><option>Радиаторы и диффузор</option><option>Дуга под капотом</option><option>Днище</option><option>Перед боковым входом</option><option>Над задним крылом</option></select><select id="density" aria-label="Густота линий"><option>Редкие линии</option><option selected>Плотные линии</option><option>Максимум линий</option></select><label><input id="tracerOn" type="checkbox" checked style="width:auto"> Частицы во времени</label><br><label><input id="clayWind" type="checkbox" checked style="width:auto"> Светлый кузов</label></div><button id="livePlay">Пауза</button> <button id="liveReset">Заново</button><div id="liveStats"></div><button id="dirView">Где поток обратный</button><details open><summary>Проверка направления</summary><div id="windBalance"></div></details><div id="rake"></div><details id="tally"><summary>Куда попали частицы</summary><div id="counts"></div><small>Пуски за 205 мм до входа с одного борта. Бирюзовые точки стартуют внутри и в счётчик не входят. Считаем первое пересечение каждой границы. Не все точки успели пройти канал. Доля точек не равна доле расхода.</small></details><details id="thermo"><summary>Баланс охлаждения</summary><label>Нагрузка на ОЖ, кВт<input id="heat" type="number" value="60" min="1" max="200"></label><label>Нагрев воздуха, °C<input id="rise" type="number" value="30" min="1" max="90"></label><label>Потери ядра K<input id="coeff" type="number" value="4" min="0" max="60"></label><div id="heatRead"></div><small>Потребность из Q = ṁ cₚ ΔT. Отдельная модель потерь берёт перепад полного давления перед входом и статики за кормой из 3D. Вентиляторы выключены. K и нагрев задаются условно. Расчёт не предсказывает температуру двигателя.</small></details><small id="liveNote">Сетка 56 мм, 276 705 ячеек. Упрощённое симметричное поле, Re снижен. Старт из сохранённого состояния. При смене скорости меняется масштаб при фиксированном Re. Линии показывают мгновенное поле.</small></div>');
$('dyn').insertAdjacentHTML('afterbegin',`
<div id="pressureUI" hidden>
 <select id="roadMode" aria-label="Граница дороги"><option>Свободное скольжение</option><option selected>Движущаяся дорога</option></select>
 <select id="shell" aria-label="Шаг сетки"><option value="32">Сетка 32 мм</option><option value="36">Сетка 36 мм</option><option value="45">Сетка 45 мм</option></select>
 <label for="forceSpeed">Скорость <strong id="vForce"></strong> км/ч</label>
 <input type="range" min="0" max="250" step="5" value="100" id="forceSpeed">
 <div id="forceRes" aria-live="polite"></div>
 <div id="deltaLift"></div><details id="noseBudget" open><summary>Сходимость и контроль</summary><div id="noseDetail"></div></details>
 <div class="tools"><button id="wingView">Крыло ближе</button><button id="axleView">Обе оси</button></div>
 <small id="meshNote"></small>
 <details><summary>Как посчитано</summary>
 <p>Суммируем импульс на стенках и сопротивление ядер. Момент относительно переднего контакта делим на базу 2,68 м. Стрелка вниз означает дополнительную нагрузку. Второй метод учитывает только давление на гранях.</p>
 <p>Симметричная оболочка, неподвижные колёса, Re 20 000. D3Q19, модель Смагоринского. Плотность 1,225 кг/м³. Скорость меняет масштаб сил по V² при неизменном поле. Эскизная оценка без экспериментальной калибровки.</p></details>
</div>`);
function forceResults(){
 const moving=$('roadMode').selectedIndex===1;
 $('shell').options[1].disabled=moving;
 if(moving&&$('shell').value==='36')$('shell').value='32';
 const h=+$('shell').value,v=+$('forceSpeed').value,k=(v/100)**2;
 const list=moving?forces.moving:forces.gt8,r=list.find(a=>a.dx===h),base=(moving?forces.moving_flat:forces.flat5)?.find(a=>a.dx===h);
 const paired=forces.moving.find(a=>a.dx===h),staticRoad=forces.gt8.find(a=>a.dx===h);
 const signConflict=forces.moving.some(u=>u.front*forces.gt8.find(a=>a.dx===u.dx).front<0);
 const n=x=>Math.round(x*k).toLocaleString('ru')+' Н';
 const label=x=>Math.abs(x*k)<.5?'0 Н':(x<0?'↑ ':'↓ ')+n(Math.abs(x));
 const row=(name,x)=>'<div class="loadRow"><span>'+name+'</span><strong class="'+(x*k<0?'lift':'down')+'">'+label(x)+'</strong></div>';
 $('vForce').textContent=v;
 $('forceRes').innerHTML='<div class="sumLabel">Передняя ось · '+(v?r.front>0?'прижим':'разгрузка':'покой')+'</div><div class="forceBig '+(v*r.front<0?'lift':'down')+'">'+label(r.front)+'</div><div class="kgForce">'+(Math.abs(r.front*k)/9.80665).toFixed(1)+' кгс</div>'+row('Задняя ось',r.rear)+row('Вся машина',r.down)+'<div class="loadRow">Сопротивление <b>'+n(r.drag)+'</b></div>';
 $('deltaLift').innerHTML=(v&&signConflict?'<p class="warning">Прижим спереди не подтверждён. Знак меняется с моделью дороги.</p>':'')+
 '<b>Передняя ось · модель дороги</b>'+row('Скольжение',staticRoad.front)+(paired?row('Движение',paired.front):'<small>Для этой сетки есть только свободное скольжение.</small>')+
 '<p><b>Профили сплиттера</b></p>'+row('Трек · 75 мм',r.front)+(base?row('Плоский · 145 мм',base.front):'<small>Контрольная сетка для плоского профиля не рассчитана.</small>')+
 (base?row('Изменение нагрузки',r.front-base.front):'')+'<small>Меняются длина и просвет. Стрелки на модели относятся к трековой секции и выбранной дороге.</small>';
 $('noseDetail').innerHTML='<div class="gridTest"><b>Шаг</b><b>Перед</b><b>Зад</b>'+list.map(a=>'<span>'+a.dx+' мм</span><span>'+label(a.front)+'</span><span>'+label(a.rear)+'</span>').join('')+'</div><small>Разброс по передней оси '+n(Math.max(...list.map(a=>a.front))-Math.min(...list.map(a=>a.front)))+'. Величина не сошлась.</small>'+row('По давлению спереди',r.pressure.front)+row('По давлению сзади',r.pressure.rear)+'<small>Изменение среднего между половинами окна спереди и сзади '+n(r.window_delta[0])+' и '+n(r.window_delta[1])+'. Использовано '+r.samples+' замеров за последнюю четверть из '+r.steps+' шагов.</small>'+
 (!moving&&h===45&&forces.nofoil?row('Без крыла · зад',forces.nofoil[0].rear):'')+
 (moving&&h===45&&forces.belt?row('Пол на узлах · перед',forces.belt[0].front):'');
 $('meshNote').textContent='Грубые сетки чувствительны к просвету, отрыву и модели дороги. Не использовать для настройки автомобиля без натурной проверки.';
 for(let [i,value] of [r.front,r.rear].entries()){
  const arr=axleArrows[i],down=value>0;
  arr.visible=mode===23&&Math.abs(k*value)>=.5;
  arr.position.set(i?3380:700,-555,down?1490:900);
  arr.scale.z=down?-1:1;
  arr.children.forEach(o=>o.material.color.setHex(down?0x00867c:0xd54d21));
 }
 draw()
}
$('forceSpeed').oninput=$('roadMode').onchange=$('shell').onchange=forceResults;
const windMaterial=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.77,toneMapped:false});
const windClay=new T.MeshStandardMaterial({color:0xe4ddca,roughness:.8,side:T.DoubleSide});
const windGlass=new T.MeshStandardMaterial({color:0x718493,roughness:.39,side:T.DoubleSide});
const windPoints=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:3.15,sizeAttenuation:false,toneMapped:false});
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
 const rate=coolingEstimate(dp,K,0).total,need=heat/(1.225*1.005*rise);
 $('heatRead').innerHTML='Обе стороны · м³/с<br>Ядра '+fixed(flux)+' · арки '+fixed(arch)+'<br>Сопла '+fixed(outlet)+'<br>Напор '+Math.round(dp)+' Па<br>Модель потерь '+fixed(rate)+'<br>Запрос '+fixed(need)+'<br>Покрытие по 3D '+Math.max(0,100*flux/need).toFixed(0)+' %';
}
for(let id of ['heat','rise','coeff'])$(id).oninput=heatBalance;
function clearWind(){
 for(let o of liveLines.children)o.geometry.dispose();liveLines.clear();liveLines.visible=false
}
function haltWind(){
 if(windJob){windJob.terminate();windJob=null}
 windRunning=false;restoreWind();clearWind();windFrame=null;liveLines.userData={};for(const o of parts.floor.children)o.visible=true
}
function updateWind(packet){
 if(mode!==9||!windJob)return;
 if(packet.error){$('liveStats').textContent='Расчёт потерял устойчивость. Снизьте скорость и перезапустите.';return}
 if(packet.mean&&!packet.traces)packet.traces=windFrame?.traces||[];
 windFrame=packet;let {step,re,field,traces,hits,points}=packet;
 const detail=$('flowSeed').selectedIndex===1;
 $('rake').hidden=!packet.rake||!detail;
 if(packet.rake&&detail){
  const a=packet.rake;
  $('rake').innerHTML='<b>Полные пути · '+a.out+' из '+a.total+'</b><br>Через ядро '+a.core+' · над аркой '+a.arch+'<br><small>Проверка из 32 × 39 точек перед входом. Фиолетовым выделены пути до выхода. Доли траекторий не измеряют расход.</small>'
 }
 $('counts').innerHTML='Выпущено '+hits[0]+' · вошло '+hits[1]+'<br>Ядро '+hits[2]+' · над аркой '+hits[3]+'<br>Вышло из сопла '+hits[4]+'<br>В обход '+hits[6]+' · снято '+hits[5]+'<br>Оранжевый — перед входом, зелёный — внутри. Снятие у стенки или на границе области.';
 $('liveStats').textContent=packet.mean?'Перенос RK2 · '+(step*.000216).toFixed(3)+' с · 32 мм':'Шаг '+step+' / 3 600 · Re '+re;
 $('liveNote').textContent=packet.mean?'Поле R5 со свободным скольжением на дороге. Онлайн пересчитываются пути частиц. При смене скорости поле масштабируется.':'Эксперимент 56 мм. BGK, подвижный пол, низкий Re. Не используется для сил. Начало с шага '+warmStep+'.';
 const gp=packet.stats.planes,sg=x=>(x>0?'+':'')+x.toFixed(2).replace('.',',');
 const values=[packet.flux,packet.arch,packet.outlet],spread=(Math.max(...values)-Math.min(...values))/Math.max(1e-10,...values.map(Math.abs));
 $('windBalance').innerHTML='<small>Средняя продольная скорость, м/с. Плюс направлен от носа к корме.</small>'+gp.map((p,j)=>'<div class="loadRow"><span>'+['Перед носом','За кормой','Дальний выход'][j]+'</span><b>'+sg(p.mean*packet.stats.speed/3.6)+'</b></div>').join('')+
 '<small>Обратный ход занимает '+(gp[1].reverse*100).toFixed(1)+' % сечения за кормой. Красные точки движутся к носу.</small>'+
 '<p><b>Каналы · л/с</b><br>'+values.map(v=>sg(1000*v)).join(' → ')+'<br>Ядра · арки · сопла</p><small>Разброс '+(100*spread).toFixed(1)+' %. '+(values.some(x=>x<=0)?'Есть обратный ход или застой. ':spread>.1?'Расход не установился. ':'')+'Перенос по связям решётки, приведённый к плотности на входе. Поворот сопла разрешён грубо.</small>';
 heatBalance();
 if(step>=3600){$('livePlay').textContent='Заново';windRunning=false}
 if($('windMode').selectedIndex===1){
  liveLines.visible=true;flowPlane.visible=false;
  let v=[],c=[],markers=[],seed=$('flowSeed').selectedIndex;
  if(!packet.mean||liveLines.userData.traces!==traces||liveLines.userData.seed!==seed||!liveLines.children.length){
  clearWind();liveLines.visible=true;liveLines.userData={traces,seed};
  for(let [kind,path] of traces){
   const showPath=[kind!==1&&kind!==6,kind===1||kind===(packet.mean?6:3),kind===2,kind===0&&path[0][2]<=285,kind===3,kind===4];
   if(!showPath[seed])continue;
   for(let s of (seed===1||seed===4?[-1]:[-1,1])){
    let prev=null,segment=0;
    for(let [x,y,z,u,clock] of path){
     let pos=[x,s*y,z],col=kind===6?[.55,.006,.93]:windInk(u).toArray();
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
  }
  if(liveLines.children.length>1){
   const old=liveLines.children[1];old.geometry.dispose();liveLines.remove(old)
  }
  let colors=[];
  if($('tracerOn').checked)for(let [x,y,z,src,tag,back] of points){
   const showPoint=[src!==6,src===1||src===5||src===6,src===2,src!==6&&z<=305,src===1||src===3,src===4];
   if(!showPoint[seed])continue;
   for(let side of (seed===1||seed===4?[-1]:[-1,1])){
    markers.push(x,side*y,z);
    colors.push(...(back?[1,.01,.004]:src===6?[.9,.005,.9]:src===5?[0,.87,.96]:src===1?(tag?[.01,.92,.16]:[1,.26,.01]):src===2?[.12,.54,1]:[.015,.095,.23]))
   }
  }
  let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(markers,3));m.setAttribute('color',new T.Float32BufferAttribute(colors,3));liveLines.add(new T.Points(m,windPoints));
  draw()
 }else paintFlow(packet)
}
$('dirView').onclick=()=>{$('windMode').selectedIndex=3;$('section').selectedIndex=0;$('windMode').onchange();windJob?.postMessage({slice:0,run:windRunning})};
let fullState,meanData;
async function runWind(){
 haltWind();windRunning=true;
 const mean=$('airEngine').selectedIndex===0;
 const url=URL.createObjectURL(new Blob(['('+(mean?meanTunnel:windTunnel).toString()+')()'],{type:'text/javascript'}));
 windJob=new Worker(url);URL.revokeObjectURL(url);
 windJob.onmessage=e=>{if(job===windJob)updateWind(e.data)};
 windJob.onerror=e=>{$('liveStats').textContent='Ошибка расчёта. '+e.message};
 $('heatRead').textContent='Расчёт…';$('livePlay').textContent='Пауза';$('liveStats').textContent='Запуск расчёта…';
 const job=windJob;
 try{
  if(mean){
   if(!meanData){
    const compressed=Uint8Array.from(atob(fineText),c=>c.charCodeAt(0));
    meanData=new Int16Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   }
   if(job!==windJob)return;
   const speed=+$('inputSpeed').value,r=forces.gt8.at(-1),k=speed/100;
   const params={mean:true,speed,stats:{speed,planes:[0,3,6].map(i=>checkFlow.planes[i])},flux:r.core*k,arch:r.arch*k,outlet:r.exit*k,dp:ductTests.at(-1).dp*.6125*(speed/3.6)**2,re:20000};
   job.postMessage({state:meanData,planes:fields,density:$('density').selectedIndex+1,params,slice:$('section').selectedIndex,run:true});return
  }
  if(!fullState){
   const zipped=Uint8Array.from(atob(warmText),c=>c.charCodeAt(0));
   fullState=new Float32Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  }
 }catch(e){if(job===windJob)$('liveStats').textContent='Ошибка чтения поля. Доступны сохранённые срезы 32 мм. '+e.message;return}
 if(job!==windJob)return;
 windJob.postMessage({state:fullState,density:$('density').selectedIndex+1,mask:Uint8Array.from(atob(maskText),c=>c.charCodeAt(0)),slice:$('section').selectedIndex,run:true,speed:+$('inputSpeed').value})
}
$('inputSpeed').oninput=()=>$('vLive').textContent=$('inputSpeed').value;
$('airEngine').onchange=()=>{runWind();paintFlow()};$('inputSpeed').onchange=runWind;$('liveReset').onclick=runWind;
$('livePlay').onclick=()=>{
 if(!windJob||windFrame?.step>=3600)return runWind();
 windRunning=!windRunning;windJob.postMessage({run:windRunning});$('livePlay').textContent=windRunning?'Пауза':'Продолжить'
};
$('windMode').onchange=()=>{clearWind();paintFlow();if(windFrame)updateWind(windFrame)};

$('flowSeed').onchange=$('windMode').onchange;
$('clayWind').onchange=()=>{windLook();draw()};

$('density').onchange=()=>windJob?.postMessage({density:$('density').selectedIndex+1,run:windRunning});
$('tracerOn').onchange=()=>{if(windFrame)updateWind(windFrame)};
