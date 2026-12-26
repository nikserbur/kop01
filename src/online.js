const kpiNames={long9:"R9 L · 680 мм / 20%",road9:"R9 · 530 мм / 17,55%",control9:"R9 · 530 мм / 12,45%",road8:"R8 · длинный нос",short8:"R8 S · короткий нос"};
const wallCheck=/*WALL*/;
const fineText='/*MEAN*/',variants=/*SCENARIOS*/;
const r9=/*R9*/;
variants.long9=/*R9_FLOW*/;
const packedFields={long9:'/*LONG9*/',road8:fineText,fan8:'/*FAN8*/',short8:'/*SHORT8*/'};

const forces=/*PRESSURE*/,hoodPaths=/*HOOD*/,maskText="/*MASK*/";
const warmText='/*WARM*/',warmStep=/*START_STEP*/;
Object.assign(forces,r9.forces);
let windJob=null,windRunning=false,windFrame=null,liveLines=new T.Group();
scene.add(liveLines);
$('flowinfo').insertAdjacentHTML('beforeend','<div id="windUI" hidden><select id="airEngine" aria-label="Режим аэротрубы"><option>32 мм · частицы в среднем поле</option><option>56 мм · эксперимент онлайн</option></select><select id="windVariant" aria-label="Поле 32 мм"><option value="long9" selected>R9 L · диффузор 20%</option><option value="road8">Архив R8 · без вентиляторов</option><option value="fan8">R8 · вентиляторы 100 км/ч</option><option value="short8">R8 S · короткий канал</option></select><label>Скорость, км/ч <b id="vLive">100</b><input type="range" min="40" max="160" step="10" value="100" id="inputSpeed"></label><select id="windMode" aria-label="Вид расчёта"><option>Карта скорости</option><option selected>Линии тока 3D</option><option>Давление</option><option>Направление X</option></select><div id="options3"><select id="flowSeed" aria-label="Область потока"><option>Вся машина</option><option>Радиаторы и диффузор</option><option>Дуга под капотом</option><option>Днище</option><option>Перед боковым входом</option><option>Над задним крылом</option><option>Вдоль двери и задней стойки</option><option>Передняя арка · прорези</option></select><select id="density" aria-label="Густота линий"><option>Редкие линии</option><option selected>Плотные линии</option><option>Максимум линий</option></select><label><input id="tracerOn" type="checkbox" checked style="width:auto"> Частицы во времени</label><br><label><input id="clayWind" type="checkbox" checked style="width:auto"> Светлый кузов</label></div><button id="livePlay">Пауза</button> <button id="liveReset">Заново</button><div id="liveStats"></div><button id="dirView">Где поток обратный</button><details open><summary>Проверка направления</summary><div id="windBalance"></div></details><div id="rake"></div><details id="tally"><summary>Куда попали частицы</summary><div id="counts"></div><small>Пуски за 205 мм до входа с одного борта. Бирюзовые точки стартуют внутри и в счётчик не входят. Считаем первое пересечение каждой границы. Не все точки успели пройти канал. Доля точек не равна доле расхода.</small></details><details id="thermo"><summary>Баланс охлаждения</summary><label>Нагрузка на ОЖ, кВт<input id="heat" type="number" value="60" min="1" max="200"></label><label>Нагрев воздуха, °C<input id="rise" type="number" value="30" min="1" max="90"></label><label>Потери ядра K<input id="coeff" type="number" value="4" min="0" max="60"></label><div id="heatRead"></div><small>Потребность из Q = ṁ cₚ ΔT. Отдельная модель потерь берёт перепад полного давления перед входом и статики за кормой из 3D. Оценка 1D всегда без вентиляторов. K и нагрев задаются условно. Расчёт не предсказывает температуру двигателя.</small></details><small id="liveNote">Сетка 56 мм, 276 705 ячеек. Упрощённое симметричное поле, Re снижен. Старт из сохранённого состояния. При смене скорости меняется масштаб при фиксированном Re. Линии показывают мгновенное поле.</small></div>');
$('dyn').insertAdjacentHTML('afterbegin',`
<div id="pressureUI" hidden>
 <select id="roadMode" aria-label="Вариант кузова"><option value="slip7">Архив R7 · скольжение</option><option value="long9" selected>R9 L · диффузор 20%</option><option value="road9">R9 · короткий 17,55%</option><option value="control9">R9 · короткий 12,45%</option><option value="road8">Архив R8 · длинный канал</option><option value="short8">R8 S · короткий канал</option></select>
 <button id="noseView">Посмотреть профиль снизу</button>
 <select id="shell" aria-label="Шаг сетки"><option value="32">Сетка 32 мм</option><option value="30">Сетка 30 мм</option><option value="28">Сетка 28 мм</option><option value="45">Сетка 45 мм</option></select>
 <label for="forceSpeed">Скорость <strong id="vForce"></strong> км/ч</label>
 <input type="range" min="0" max="250" step="5" value="100" id="forceSpeed">
 <div id="forceRes" aria-live="polite"></div>
 <div id="deltaLift"></div><details id="noseBudget" open><summary>Сходимость и контроль</summary><div id="noseDetail"></div></details>
 <div class="tools"><button id="wingView">Крыло ближе</button><button id="axleView">Обе оси</button></div>
 <small id="meshNote"></small>
 <details><summary>Как посчитано</summary>
 <p>Суммируем импульс на стенках и сопротивление ядер. Момент относительно переднего контакта делим на базу 2,68 м. Стрелка вниз означает дополнительную нагрузку. Второй метод учитывает только давление на гранях.</p>
 <p>Дорога с диффузным отражением в системе движущейся стенки либо контрольное свободное скольжение. Симметричная оболочка, неподвижные колёса, Re 20 000. D3Q19, модель Смагоринского. Плотность 1,225 кг/м³. Скорость меняет масштаб сил по V² при неизменном поле. Эскизная оценка без экспериментальной калибровки.</p></details>
</div>`);
function swapChin(short){
 for(const obj of parts.panels.children){
  if(obj.name==='chinShort')obj.visible=short;
  if(obj.name==='chin')obj.visible=!short&&!$('surface').checked;
 }
 for(const obj of styled.children)if(/^Skin_(bumper|return-?1$)/.test(obj.name))obj.visible=!short;
 for(const obj of parts.floor.children)if(obj.name==='throatTray')obj.visible=!short&&!(mode===9&&$('flowSeed').selectedIndex===1)
}
$('noseView').onclick=()=>{perspective();pose(-840,-2170,-687,[230,0,234])};
function forceResults(){
 const variant=$('roadMode').value;
 const moving=variant!=='slip7',short=variant==='short8';
 const list=forces[variant],series=kpiNames[variant]||'Архив R7';
 swapChin(short);
 $('title').textContent=series;
 for(let opt of $('shell').options)opt.disabled=!list.some(a=>a.dx===+opt.value);
 if(!list.some(a=>a.dx===+$('shell').value))$('shell').value=list[0].dx;
 const h=+$('shell').value,v=+$('forceSpeed').value,k=(v/100)**2;
 const r=list.find(a=>a.dx===h),base=forces.reference5[0],reference=forces.road7[0],other=forces.slip7[0];
 const results=moving?list:forces.road8, signConflict=results.some(a=>a.front*results[0].front<=0);
 const rearWarning=results.every(a=>a.rear<0)?' Задняя ось разгружается на всех сетках.':results.some(a=>a.rear<0)?' На задней оси меняется знак.':'';
 const warn=(results.some(t=>t.down*results[0].down<0)?'Суммарная сила меняет знак при изменении сетки. ':'')+(results.length<2?'Есть только одна сетка. ':signConflict?'Знак на передней оси зависит от сетки. Стабильный прижим не подтверждён.':results.some(t=>t.front<=0)?'Расчёт показывает разгрузку передней оси.':'Средний прижим спереди на проверенных сетках. Величина зависит от шага и метода оценки.');
 const n=x=>Math.round(x*k).toLocaleString('ru')+' Н';
 const label=x=>Math.abs(x*k)<.5?'0 Н':(x<0?'↑ ':'↓ ')+n(Math.abs(x));
 const row=(name,x)=>'<div class="loadRow"><span>'+name+'</span><strong class="'+(x*k<0?'lift':'down')+'">'+label(x)+'</strong></div>';
 $('vForce').textContent=v;
 $('forceRes').innerHTML='<div class="sumLabel">Передняя ось · '+(v?r.front>0?'прижим':'разгрузка':'покой')+'</div><div class="forceBig '+(v*r.front<0?'lift':'down')+'">'+label(r.front)+'</div><div class="kgForce">'+(Math.abs(r.front*k)/9.80665).toFixed(1)+' кгс</div>'+row('Задняя ось',r.rear)+row('Вся машина',r.down)+'<div class="loadRow">Сопротивление <b>'+n(r.drag)+'</b></div>';
 $('deltaLift').innerHTML=(v?'<p class="warning">'+(moving?warn+rearWarning:'Архив R7. На экране R9 L.')+'</p>':'')+
 (variant!=='long9'?'<small>В расчёте выбран другой вариант. На экране остаётся длинный диффузор R9 L.</small>':'')+
 '<details open><summary>Три диффузора · '+h+' мм</summary>'+
 ['control9','road9','long9'].map(key=>{
   const t=forces[key].find(a=>a.dx===h);
   return t?row(kpiNames[key],t.down):'';
 }).join('')+'<small>Суммарная сила на выбранной скорости. При сравнении R9 меняются только рампа и её длина. Расчёт R9 есть на сетках 30 и 32 мм.</small></details>'+
 '<details><summary>Одинаковое крыло · разные носы</summary><div class="gridTest"><b>мм</b><b>R8</b><b>R8 S</b>'+forces.road8.map(t=>'<span>'+t.dx+'</span><span>'+label(t.front)+'</span><span>'+(forces.short8.some(a=>a.dx===t.dx)?label(forces.short8.find(e=>e.dx===t.dx).front):'…')+'</span>').join('')+'</div><small>Передняя ось. У R8 нижний канал заканчивается на X 398 мм, у R8 S на X 0. Вместе с силами переключается бампер. У варианта S нет нижнего поддона. В аэротрубе для него доступно отдельное поле.</small></details>'+
 '<details><summary>Новое крыло и нос · 32 мм</summary>'+row('R7 · перед',forces.road7.at(-1).front)+row('R8 · перед',forces.road8[0].front)+row('R7 · зад',forces.road7.at(-1).rear)+row('R8 · зад',forces.road8[0].rear)+'<small>Изменены вместе нижняя часть носа, входы, высота и опоры крыла. Нельзя приписать всю разницу одной детали.</small></details>'+
 '<details><summary>Сравнение на сетке 45 мм</summary><b>Передняя ось</b>'+row('R5 · движение',base.front)+row('А · короткий скат',forces.road6[0].front)+row('Б · длинный скат',forces.long6[0].front)+row('В · R7 в сборе',reference.front)+row('R7 · скольжение',other.front)+
 '<small>R5 заново рассчитана с той же движущейся дорогой. Старый расчёт не выдержал тест без кузова.</small></details>'+
 '<details><summary>Архив R7 · опоры крыла</summary><p>Одинаковый скат и профиль, сетка 45 мм. Сравнение по задней оси.</p>'+row('Нижние опоры',forces.lower7[0].rear)+row('Верхние опоры',reference.rear)+
 '<small>Разница меньше колебаний между половинами расчётного окна. Толщина каждой стойки в CAD 12 мм. На сетке это целая ячейка. Выигрыш не установлен.</small></details>'+
 '<details><summary>След за кормой</summary><p>Среднее давление Cp в зоне 100–600 мм за кормой, от 250 до 800 мм над землёй, по центру ±850 мм.</p><div class="gridTest"><b>мм</b><b>Cp</b><b>Назад</b>'+results.map(t=>'<span>'+t.dx+'</span><span>'+t.wake.cp.toFixed(3)+'</span><span>'+(100*t.wake.reverse_fraction).toFixed(1)+' %</span>').join('')+'</div><small>Доля ячеек с обратным ходом в этом объёме. R5 на 45 мм давала Cp '+base.wake.cp.toFixed(3)+' и '+(100*base.wake.reverse_fraction).toFixed(1)+' % обратного хода. Оба показателя относятся к среднему полю при 100 км/ч.</small></details>';
 $('noseDetail').innerHTML='<small>'+series+' · движущаяся дорога</small><div class="gridTest"><b>Шаг</b><b>Перед</b><b>Зад</b>'+results.map(a=>'<span>'+a.dx+' мм</span><span>'+label(a.front)+'</span><span>'+label(a.rear)+'</span>').join('')+'</div><small>Разброс по передней оси '+n(Math.max(...results.map(a=>a.front))-Math.min(...results.map(a=>a.front)))+'. Для сил используется общая сетка.</small>'+row('По давлению спереди',r.pressure.front)+row('По давлению сзади',r.pressure.rear)+row('Зона крыла · давление',r.pressure.wing)+'<small>Изменение среднего между половинами окна спереди и сзади '+n(r.window_delta[0])+' и '+n(r.window_delta[1])+'. Использовано '+r.samples+' замеров за последнюю четверть из '+r.steps+' шагов.</small>'+
 '<small>Под носом на выбранной сетке '+r.wake.throat_cells+' яч. В пустой трубе ошибка Ux / U∞ '+(wallCheck.DIFFUSE.empty.ux_error*100).toFixed(4)+' %. Тест Куэтта '+(wallCheck.DIFFUSE.couette.max_error*100).toFixed(2)+' % от скорости стены. Тесты проверяют решатель. Данных натурных испытаний нет.</small>';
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
const windGlass=new T.MeshStandardMaterial({color:0x61788a,roughness:.26,side:T.DoubleSide,transparent:true,opacity:.32,depthWrite:false});
const pointSheet=document.createElement('canvas');pointSheet.width=pointSheet.height=32;
const brush=pointSheet.getContext('2d');brush.fillStyle='#fff';brush.beginPath();brush.arc(16,16,15,0,Math.PI*2);brush.fill();
const windPoints=new T.PointsMaterial({map:new T.CanvasTexture(pointSheet),alphaTest:.4,color:0xffffff,vertexColors:true,size:3.6,sizeAttenuation:false,toneMapped:false});
const ductGhost=new T.MeshBasicMaterial({color:0x14829a,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false});
const swaps=new Map();
function restoreWind(){for(let [o,m] of swaps)o.material=m;swaps.clear()}
function windLook(){
 restoreWind();
 if($('flowSeed').selectedIndex===1)for(let o of parts.cooling.children)if(o.name.startsWith('outlet')){swaps.set(o,o.material);o.material=ductGhost}
 if($('flowSeed').selectedIndex===7)for(const o of styled.children)if(/^Skin_(crown|wing-|tub|vent)/.test(o.name)){swaps.set(o,o.material);o.material=ductGhost}
 if(!$('clayWind').checked)return;
 for(let group of [parts.panels,styled,bodyTrim,parts.lid,parts.glass])group.traverse(o=>{
  if(!o.isMesh||(!o.material.color)||swaps.has(o))return;
  let c=o.material.color;
  if(group!==parts.glass&&c.r<.13)return;
  swaps.set(o,o.material);o.material=group===parts.glass||o.name.startsWith("window")?windGlass:windClay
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
 $('liveNote').textContent=packet.mean?(packet.variant==='fan8'?'R8 с вентиляторами. Расчёт при 100 км/ч, напор до 250 Па, свободный расход 0,55 м³/с на борт.':(packet.variant==='long9'?'R9 L':packet.variant==='short8'?'Архив R8 S':'Архив R8')+' с движущейся дорогой. Онлайн пересчитываются пути частиц. При смене скорости поле масштабируется.'):'Эксперимент 56 мм. BGK, подвижный пол, низкий Re. Не используется для сил. Начало с шага '+warmStep+'.';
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
   const showPath=[kind!==1&&kind!==6&&kind!==7&&kind!==8,kind===1||kind===(packet.mean?6:3),kind===2,kind===0&&path[0][2]<=285,kind===3,kind===4,kind===7,kind===8];
   if(!showPath[seed])continue;
   for(let s of (seed===1||seed===4||seed===6||seed===7?[-1]:[-1,1])){
    let prev=null,segment=0;
    for(let [x,y,z,u,clock] of path){
     let pos=[x,s*y,z],col=kind===8?(prev&&z<prev[0][2]?[.99,.16,.03]:[.015,.33,.79]):kind===6?[.55,.006,.93]:windInk(u).toArray();
     if(prev){
      const before=prev[0];v.push(...before,...pos);c.push(...prev[1],...col);
      if(++segment%(kind===8?10:46)===(kind===8?3:19)){
       const tangent=new T.Vector3(x-before[0],pos[1]-before[1],z-before[2]).normalize();
       const normal=new T.Vector3().crossVectors(tangent,Math.abs(tangent.y)>.9?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
       for(const side of [-1,1]){
        const end=new T.Vector3(...pos).addScaledVector(tangent,kind===8?-19:-47).addScaledVector(normal,side*(kind===8?7:16));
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
   const showPoint=[src!==6&&src!==7&&src!==8,src===1||src===5||src===6,src===2,src!==6&&z<=305,src===1||src===3,src===4,src===7,src===8];
   if(!showPoint[seed])continue;
   for(let side of (seed===1||seed===4||seed===6||seed===7?[-1]:[-1,1])){
    markers.push(x,side*y,z);
    colors.push(...(back?[1,.01,.004]:src===7?[.01,.26,.88]:src===6?[.9,.005,.9]:src===5?[0,.87,.96]:src===1?(tag?[.01,.92,.16]:[1,.26,.01]):src===2?[.12,.54,1]:[.015,.095,.23]))
   }
  }
  let m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(markers,3));m.setAttribute('color',new T.Float32BufferAttribute(colors,3));liveLines.add(new T.Points(m,windPoints));
  draw()
 }else paintFlow(packet)
}
$('dirView').onclick=()=>{$('windMode').selectedIndex=3;$('section').selectedIndex=0;$('windMode').onchange();windJob?.postMessage({slice:0,run:windRunning})};
let fullState;const meanData={};
async function runWind(){
 haltWind();windRunning=true;
 const mean=$('airEngine').selectedIndex===0,variant=mean?$('windVariant').value:'long9';
 $('flowSeed').options[7].disabled=!mean||variant!=='long9';
 if($('flowSeed').selectedIndex===7&&$('flowSeed').options[7].disabled)$('flowSeed').selectedIndex=0;
 $('windVariant').hidden=!mean;$('inputSpeed').disabled=variant==='fan8';
 if(variant==='fan8'){$('inputSpeed').value=100;$('vLive').textContent=100}
 $('airhint').textContent=mean?'Поле '+(variant==='long9'?'R9 L':variant==='short8'?'R8 S':variant==='fan8'?'R8 с вентиляторами':'R8')+' · 32 мм':'Эксперимент 56 мм';
 for(const id of ['rake','liveNote','windBalance','counts'])$(id).textContent='';

 const url=URL.createObjectURL(new Blob(['('+(mean?meanTunnel:windTunnel).toString()+')()'],{type:'text/javascript'}));
 windJob=new Worker(url);URL.revokeObjectURL(url);
 windJob.onmessage=e=>{if(job===windJob)updateWind(e.data)};
 windJob.onerror=e=>{$('liveStats').textContent='Ошибка расчёта. '+e.message};
 $('heatRead').textContent='Расчёт…';$('livePlay').textContent='Пауза';$('liveStats').textContent='Запуск расчёта…';
 const job=windJob;
 try{
  if(mean){
   if(!meanData[variant]){
    const compressed=Uint8Array.from(atob(packedFields[variant]),c=>c.charCodeAt(0));
    meanData[variant]=new Int16Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   }
   if(job!==windJob)return;
   const speed=+$('inputSpeed').value,r=forces[variant].find(r=>r.dx===32),k=speed/100;
   const other=variants[variant];
   const params={mean:true,variant,speed,stats:{speed,planes:other?.planes||[0,3,6].map(i=>checkFlow.planes[i])},flux:r.core*k,arch:r.arch*k,outlet:r.exit*k,dp:(other?.dp??ductTests.at(-1).dp)*.6125*(speed/3.6)**2,re:20000};
   job.postMessage({state:meanData[variant],planes:other?.fields||fields,density:$('density').selectedIndex+1,params,slice:$('section').selectedIndex,run:true});return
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
$('windVariant').onchange=$('airEngine').onchange=()=>{runWind();paintFlow()};$('inputSpeed').onchange=()=>{runWind();paintFlow()};$('liveReset').onclick=runWind;
$('livePlay').onclick=()=>{
 if(!windJob||windFrame?.step>=3600)return runWind();
 windRunning=!windRunning;windJob.postMessage({run:windRunning});$('livePlay').textContent=windRunning?'Пауза':'Продолжить'
};
$('windMode').onchange=()=>{clearWind();paintFlow();if(windFrame)updateWind(windFrame)};

$('flowSeed').onchange=$('windMode').onchange;
$('clayWind').onchange=()=>{windLook();draw()};

$('density').onchange=()=>windJob?.postMessage({density:$('density').selectedIndex+1,run:windRunning});
$('tracerOn').onchange=()=>{if(windFrame)updateWind(windFrame)};
