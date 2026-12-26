// One-dimensional section-average transport, using CAD stations and the pressure samples from the solver.
const ductStations=/*DUCT*/,ductTests=/*PORTS*/,ductView=new T.Group();
scene.add(ductView);ductView.visible=false;
const channelButton=makeBtn($('dock').querySelector('.quick'),'Радиаторы → диффузор',()=>{tabTo(2);jump(24)});
channelButton.style.gridColumn='1/-1';
tlinks.push('Каналы охлаждения');codes.push('duct');views.push(['Через радиаторы','cooling floor','Путь через левый радиатор']);
menuSets[2].push(24);
$('dyn').insertAdjacentHTML('beforeend',`<div id="channelUI" hidden>
<select id="ductSource" aria-label="Расход в канале"><option>Оценка потерь · 1D</option><option>Среднее ядра · 32 мм</option></select>
<label>Скорость <b id="ductV"></b> км/ч<input id="ductSpeed" type="range" min="0" max="200" step="5" value="100"></label>
<div id="fanPanel"><label>Добавка вентилятора <b id="ductP"></b> Па<input id="fanPa" type="range" min="0" max="300" step="5" value="0"></label></div>
<div id="ductReport"></div>
<div class="tools"><button id="ductPause">Пауза</button><button id="ductRotate">Оба канала</button></div>
<label>Масштаб времени<select id="ductTime"><option selected value="0.1">× 0,1 · замедлить</option><option value="1">× 1 · расчётное время</option><option value="10">× 10</option><option value="100">× 100</option></select></label>
<small>Схема переноса. Точки идут по расчётным средним скоростям сечений. Их путь ограничен стенками канала. Бирюзовый обозначает подвод, оранжевый — участок после ядра. Цвет не измеряет температуру.</small>
<details open><summary>Проверка по трём сечениям</summary><div id="ductAudit"></div></details>
<details><summary>Модель и ограничения</summary><p>Для каждого канала Q = √(2Δp / ρΣ(K/A²)). Вход 0,45, ядро 4, повороты 2,4, выход 1. Потери условные. Напор вентилятора задан как сценарий, без характеристики конкретной детали.</p><p>Полное давление до воздухозаборника и статика в следе взяты из среднего поля LBM и масштабируются по V². Время определяется объёмом канала и расходом. Это перенос по сечениям, без расчёта вихрей. Сопла заканчиваются над рампой, влияние на прижим не установлено.</p></details>
</div>`);
const ductOld=new Map(),ductFog=new T.MeshBasicMaterial({color:0x14829a,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false}),ductCore=new T.MeshStandardMaterial({color:0x346071,transparent:true,opacity:.37,side:T.DoubleSide,depthWrite:false});
let ductBoth=false,ductClock=0,lastDuct=0,ductFrame=0,ductRate=0,ductPaused=false;
const sectionAt=x=>{
 let i=1;while(i<ductStations.length-1&&x>ductStations[i][0])i++;
 const a=ductStations[i-1],b=ductStations[i],frac=(x-a[0])/(b[0]-a[0]);
 return a.map((v,k)=>v+frac*(b[k]-v));
};
const route=[],crossArea=r=>(r[2]-r[1])*(r[4]-r[3])*1e-6;
let volume=0;
for(let x=2795;x<=4050;x+=5){
 const r=sectionAt(x);
 if(route.length)volume+=.0025*(crossArea(r)+crossArea(route[route.length-1]));
 route.push([...r,volume])
}
function ductPoint(row,side,u,w){
 return new T.Vector3(row[0],side*(row[1]+u*(row[2]-row[1])),row[3]+w*(row[4]-row[3]));
}
const ducts=[-1,1].map(side=>{
 const g=new T.Group();ductView.add(g);
 const offsets=[];
 for(let u of [.17,.4,.6,.83])for(let w of [.17,.38,.62,.83]){
  const coords=[],colors=[];
  for(let r of route){coords.push(...ductPoint(r,side,u,w).toArray());colors.push(...new T.Color(r[0]<2925?0x00867c:0xed6819).toArray())}
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.add(new T.Line(geom,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.56,toneMapped:false})));
  for(let k=0;k<3;k++)offsets.push([u,w,(k+u*.36+w*.53+.08*k*k)/3]);
 }
 const geom=new T.BufferGeometry(),mat=new T.PointsMaterial({size:5.7,sizeAttenuation:false,vertexColors:true,toneMapped:false,depthTest:false});
 geom.setAttribute('position',new T.BufferAttribute(new Float32Array(offsets.length*3),3));
 geom.setAttribute('color',new T.BufferAttribute(new Float32Array(offsets.length*3),3));
 const dots=new T.Points(geom,mat);dots.frustumCulled=false;dots.renderOrder=10;g.add(dots);
 for(let [x,z,title] of [[2925,865,'01   Радиатор'],[3400,925,'02   Над аркой'],[4004,541,'03   Выход']]){
  let r=sectionAt(x),y=(r[1]+r[2])*.5*side;
  const tex=canvasTex(512,108,(c)=>{c.fillStyle='#182f3c';c.fillRect(0,0,512,108);c.fillStyle='white';c.font='600 52px Arial';c.textAlign='center';c.fillText(title,256,73)});
  const label=new T.Sprite(new T.SpriteMaterial({map:tex,toneMapped:false,depthTest:false}));
  label.scale.set(323,68,1);label.position.set(x,y,z);label.renderOrder=12;g.add(label);
  g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(x,y,r[4]),new T.Vector3(x,y,z-33)]),new T.LineBasicMaterial({color:0x426674})))
 }
 return {g,side,offsets,geom,dots}
});
function animateDuct(now){
 if(mode!==24)return;
 if(!ductPaused&&lastDuct)ductClock+=Math.min(.1,(now-lastDuct)/1000)*ductRate*Number($('ductTime').value)/volume;
 lastDuct=now;
 for(let {g,side,offsets,geom,dots} of ducts){
  if(!g.visible)continue;
  dots.visible=Math.abs(ductRate)>1e-10;
  const {position,color}=geom.attributes;
  offsets.forEach(([u,w,offset],j)=>{
   const target=((ductClock+offset)%1+1)%1*volume;
   let a=0,b=route.length-1;
   while(b-a>1){let mid=(a+b)>>1;if(route[mid][5]>target)b=mid;else a=mid}
   const r=route[a],t=route[b],frac=(target-r[5])/(t[5]-r[5]);
   const p=ductPoint(r.map((v,k)=>v+(t[k]-v)*frac),side,u,w);
   position.setXYZ(j,p.x,p.y,p.z);
   if(p.x<2925)color.setXYZ(j,0,.32,.5);else color.setXYZ(j,.83,.09,0)
  });
  position.needsUpdate=color.needsUpdate=true
 }
 draw();ductFrame=requestAnimationFrame(animateDuct)
}
function ductSettings(){
 const lbm=$('ductSource').selectedIndex===1,v=+$('ductSpeed').value,fan=lbm?0:+$('fanPa').value;
 const test=ductTests[ductTests.length-1],dp=test.dp*.6125*(v/3.6)**2;
 const loss=.45/.092568**2+4/.112712**2+2.4/.022116**2+1/.020972**2;
 ductRate=lbm?test.core*v/7.2:Math.sign(dp+fan)*Math.sqrt(Math.abs(dp+fan)/(.6125*loss));
 const format=(x,n=2)=>x.toLocaleString('ru',{minimumFractionDigits:n,maximumFractionDigits:n});
 const row=(name,val)=>'<div class="loadRow"><span>'+name+'</span><strong>'+val+'</strong></div>';
 $('ductV').textContent=v;$('ductP').textContent=fan;$('fanPanel').hidden=lbm;
 const total=2*ductRate;
 $('ductReport').innerHTML='<b>Оба канала · '+(lbm?'LBM':'1D')+'</b><div class="forceBig down">'+format(total,lbm?5:3)+' м³/с</div>'+
 row('Направление',total>0?'Вход → сопло':total<0?'Сопло → вход':'Покой')+row('Напор потока',format(dp,1)+' Па')+row('Время до сопла',ductRate?format(volume/Math.abs(ductRate),2)+' с':'нет потока')+
 row('Скорость в ядре',format(ductRate/.112712,lbm?4:2)+' м/с')+row('На выходе',format(ductRate/.020972,lbm?4:2)+' м/с')+
 '<small>'+(total<0?'Обратное течение. ':total===0?'Нет перепада. ':'')+'Для отвода 60 кВт при нагреве воздуха на 30 °C нужно около 1,62 м³/с. '+(total<1.625?'Расход недостаточен.':'Нужна тепловая проверка.')+'</small>';
 $('ductAudit').innerHTML='<p>Суммарный расход LBM, м³/с. Сетка '+test.dx+' мм, Re 720.</p>'+['core','arch','exit'].map((k,j)=>row(['Ядра','Арки','Выходы'][j],format(test[k]*v/3.6,5))).join('')+'<small>Сумма скоростей по центрам ячеек среднего поля. Онлайн-расчёт 56 мм измеряет перенос через границы. Расхождение на сечениях указывает на погрешность. В режиме LBM движение точек привязано к расходу через ядра. В режиме 1D давление то же, а потери заданы отдельно.</small>'
}
function ductCamera(){
 for(let [o,m] of ductOld){o.material=m;o.visible=true}ductOld.clear();
 ducts[1].g.visible=ductBoth;
 for(let o of parts.cooling.children){
  ductOld.set(o,o.material);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  o.visible=(ductBoth||o.geometry.boundingBox.min.y<0)&&!o.name.startsWith('inlet_mouth');
  if(o.name.startsWith('outlet'))o.material=ductFog;
  else if(/matrix|fin|fan/.test(o.name))o.material=ductCore;
 }
 for(let o of parts.floor.children)o.visible=/^(diffuser|fin)/.test(o.name);
 $('ductRotate').textContent=ductBoth?'Один канал':'Оба канала';
 perspective();if(ductBoth)pose(3150,-3060,2330,[3390,0,524]);else pose(-650,-2310,675,[3420,-705,502])
}
function channelScreen(i){
 cancelAnimationFrame(ductFrame);
 for(let [o,m] of ductOld){o.material=m;o.visible=true}ductOld.clear();
 for(let o of parts.floor.children)o.visible=true;
 ductView.visible=i===24;$('channelUI').hidden=i!==24;channelButton.classList.toggle('active',i===24);
 if(i===24){
  ductCamera();ductSettings();lastDuct=0;ductFrame=requestAnimationFrame(animateDuct)
 }
}
$('ductRotate').onclick=()=>{ductBoth=!ductBoth;ductCamera()};
$('ductPause').onclick=()=>{ductPaused=!ductPaused;$('ductPause').textContent=ductPaused?'Продолжить':'Пауза'};
$('ductSource').onchange=()=>{$('ductTime').value=$('ductSource').selectedIndex?'10':'0.1';ductSettings()};
$('ductSpeed').oninput=$('fanPa').oninput=ductSettings;
