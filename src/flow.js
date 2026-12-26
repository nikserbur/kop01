const checkFlow=/*CHECKS*/;
const fields=/*FIELDS*/,jets=/*JETS*/;
const flowPlane=new T.Group();scene.add(flowPlane);
let activeSlice=null,airTimer=0;
function paintFlow(packet=null){
 let live=$('scalar').value==='live',paths3=live&&$('windMode').selectedIndex===1;
 const detail=$('scalar').value==='detail';$('detailUI').hidden=!detail;$('fineGrid').classList.toggle('active',detail);
 const study=$('scalar').value==='study',zone=zoneDefs[$('zoneSelect').value];
 $('zoneUI').hidden=!study;
 $('study').classList.toggle('active',study);
 $('quickFlow').classList.toggle('active',!study&&!detail);
 $('windUI').hidden=!live;
 $('flowinfo').querySelector(':scope > small').hidden=live||detail;
 for(const o of parts.floor.children)o.visible=true;
 restoreWind();$('options3').hidden=!paths3;
 if(!live)haltWind();else if(!windJob)runWind();
 cancelAnimationFrame(airTimer);if(!packet)perspective();
 let what=$('scalar').value,signed=what==='direction'||live&&$('windMode').selectedIndex===3,local=['arch','inlet'].includes(what),key=what==='pressure'?'pressure':'velocity';
 if(live)key=$('windMode').selectedIndex===2?'pressure':'velocity';
 if(study){local=true;signed=$('zoneWhat').value==='direction';key=signed?'velocity':'pressure'}
 if(detail){local=true;signed=$('patchKey').value==='direction';key=signed?'velocity':$('patchKey').value}
 let f=detail?localStudy.planes[$('patchZone').value][$('patchStep').value]:study?zoneFields[$('zoneVersion').value][zone.slice]:packet?.field||(live&&$('airEngine').selectedIndex===0?variants[$('windVariant').value]?.fields||fields:fields)[local?2:$('section').selectedIndex];
 for(let obj of flowPlane.children){if(obj.material.map)obj.material.map.dispose();obj.geometry.dispose();obj.material.dispose()}
 flowPlane.clear();activeSlice=null;
 let core=['core','hood'].includes(what),plane=!core&&what!=='paths'&&!paths3;
 $('section').hidden=!plane||local;ctl.enableRotate=!plane;
 const stops=signed?['#901f1a','#ff7030','#f8eaca','#7ab6cb','#07518d']:key==='pressure'?['#2041aa','#458ada','#e0e6ea','#f2ac6b','#c83224']:['#12274d','#235d94','#129b9e','#b8cf58','#ffcd48','#d7461d'];
 const keyMap=$('flowinfo').querySelector('i');keyMap.style.cssText='display:block;width:100%;margin:3px 0 7px;background:linear-gradient(to right,'+stops.join(',')+');height:8px';keyMap.hidden=!plane;
 $('colorscale').textContent=signed?'−0,30   ·   0   ·   +1,30    Ux / U∞':plane?(key==='pressure'?'−1,5   ·   давление Cp   ·   +1,5':'0     ·     скорость V / U∞     ·     1,6'):core?'Синие линии от входа в канал':'Синий — медленнее, красный — быстрее';
 if((study||detail)&&key==='pressure')$('colorscale').textContent='−0,4    ·    давление Cp    ·    +0,4';
 $('airread').textContent=plane?'Наведите на карту для замера':'';
 $('airhint').textContent=({live:'R9 L · ось X направлена к корме.',hood:'Расчётные траектории из передней решётки. Линия может отклониться от входа или остановиться у стенки.',velocity:'Нос слева. Стрелки показывают местное направление в плоскости. Тёмный контур обозначает машину. При V / U∞ = 1 скорость равна набегающей.',pressure:'Приведённое давление относительно потока вдали от автомобиля. Синий ниже фонового, красный выше.',arch:'Срез через шину и проём за ней, Y 816 мм. Стрелки показывают проекцию скорости на срез. Выход поперёк экрана здесь не виден.',inlet:'Воздух входит слева. Жёлтая штриховка отмечает условное ядро. После ядра канал проходит над аркой к диффузору. Мелкие стрелки не означают, что охлаждения хватит.',core:'Каждая линия обрывается при очень малой скорости, у границы или по лимиту шагов. Попадание воздуха в ядро не гарантировано.',paths:'Показаны только три ряда стартовых точек и их отражение. Точки движутся вдоль линий среднего поля. Время условное.'})[what];
 if(live&&$('airEngine').selectedIndex)Array.from($('section').options).forEach((op,j)=>op.textContent=['Центр','У крыши','Колёса и каналы','За бортом'][j]+' · Y '+[28,588,812,1092][j]+' мм');
 else Array.from($('section').options).forEach((op,j)=>op.textContent=['Центр','У крыши','Колёса и каналы','За бортом'][j]+' · Y '+fields[j].y+' мм');
 if(detail)fineInfo(f);
 else if(study)studyInfo(f,signed);
 else if(signed){
  const p=checkFlow.planes[3];
  $('airhint').innerHTML='Синий — к корме, оранжевый — обратно к носу. Нулю соответствует светлая полоса. Цвета насыщаются за пределами шкалы.'+
  (live?'':'<p><b>Среднее поле · 32 мм</b></p>По всему сечению в '+(p.x-4100)+' мм за кормой обратный ход занимает '+(100*p.reverse).toFixed(1)+' % площади. При 100 км/ч вперёд по потоку '+p.forward_m3s.toFixed(1)+' м³/с, обратно '+Math.abs(p.backward_m3s).toFixed(1)+' м³/с. Это сечение всей области, включая воздух по сторонам и над машиной.<p>Дальше по потоку, в '+(checkFlow.planes[6].x-4100)+' мм за кормой, обратного хода на этом срезе нет. Дисбаланс средних осевых скоростей между дальними сечениями '+checkFlow.axial_difference_pct.toFixed(2)+' %. Боковые границы открыты.</p>')
 }
 for(let g of ['cooling','extractor'])for(let o of parts[g].children)o.visible=!(g==='cooling'&&o.name.startsWith('inlet_mouth')&&nativeLook.checked&&!core);
 for(let o of rimExtras)o.visible=!plane&&!core;
 for(let g of Object.keys(parts))parts[g].visible=core?(what==='hood'?['extractor','lighting','battery'].includes(g):g==='cooling'):!plane&&all.split(' ').includes(g);
 cosmetics.visible=!plane&&!core&&nativeLook.checked;stage.visible=false;grid.visible=false;
 stream.visible=what==='paths';flowPlane.visible=!stream.visible;
 swapChin(live&&$('airEngine').selectedIndex===0&&$('windVariant').value==='short8');
 if(paths3){
  let seed=$('flowSeed').selectedIndex;
  faceParts(nativeLook.checked);
  for(let o of rimExtras)o.visible=seed!==1&&seed!==2;
  if(seed===1||seed===2){
   cosmetics.visible=false;
   for(let g of Object.keys(parts))parts[g].visible=seed===1?g==='cooling'||g==='floor':g==='extractor'||g==='battery';
   for(let o of parts.cooling.children)o.visible=!o.name.startsWith('inlet_mouth');
   for(let o of parts.extractor.children)o.visible=!o.name.startsWith('cheek');
   if(seed===1){
    for(const o of parts.floor.children)o.visible=/^(diffuser|fin)/.test(o.name);
    for(const o of parts.cooling.children){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.min.y>=0)o.visible=false}
    pose(-520,-3200,770,[3400,-600,510]);$('tally').open=true
   }
   else pose(-840,-1900,880,[390,0,461]);
  }else if(seed===4){pose(-1720,-1700,510,[2810,-825,479]);$('tally').open=true}
  else if(seed===7){
   pose(-510,-1150,843,[737,-716,656]);

  }
  else if(seed===6)pose(-1240,-3150,500,[2240,-741,685]);
  else if(seed===5)pose(1350,-3800,705,[3860,0,878]);
  else if(seed===3)pose(-2320,-6870,-2640,[2150,0,218]);
  else pose(-3990,-6260,3630,[2140,0,600]);
  windLook();keyMap.hidden=seed===7;keyMap.style.background='linear-gradient(to right,'+speedColors.map(v=>'#'+v.getHexString()).join(',')+')';
  $('colorscale').textContent='0,25    ·    V / U∞    ·    1,45';
  $('airhint').textContent=($('airEngine').selectedIndex?'BGK · 56 мм. ':'Движущаяся дорога · 32 мм. ')+['Стрелки показывают направление, цвет линий — скорость. Красные точки движутся к носу.','Левый канал. Линии из ядра, над аркой и у сопла. Фиолетовый путь проходит все три сечения.','Старт за решёткой. Боковины скрыты для обзора поворота струи.','Старт у дороги. Вид снизу на выход диффузора.','Точки запускаются перед раструбом. Счётчик показывает реально пересечённые сечения.','Линии у крыла и след за ним. Угол и толщина профиля переданы приближённо.','Слева от машины. Старт у переднего края двери. Виден обход стойки и раструба. Счётчик радиатора запускается отдельно.','Синий участок идёт вверх, оранжевый вниз.'][seed];
  if(seed===7){
   const rows=forces.long9[0].vents;
   $('colorscale').textContent='Вертикальная скорость · синяя вверх, оранжевая вниз';
   $('airhint').innerHTML='Левая арка · л/с на плоскости Z '+rows[0].z+' мм'+rows.map((r,j)=>{
     let flow=r.one_side_m3s*10*+$('inputSpeed').value;
     return '<div class="loadRow">Окно '+(j+1)+' от носа<b>'+(flow>0?'↑ наружу ':flow<0?'↓ внутрь ':'')+Math.abs(flow).toFixed(2).replace('.',',')+'</b></div>'
   }).join('')+'<small>При шаге 32 мм в длине окна 1–2 ячейки. Направление требует более мелкой сетки. Частицы запущены в самих окнах.</small>';
  }
 }
 const source=live?($('airEngine').selectedIndex?'R9 L · эксперимент':$('windVariant').selectedOptions[0].textContent):detail?'Архив R8 · локальная сетка':study?'Сравнение версий':'Архив R8';
 $('title').textContent=source;
 if(stream.visible){faceParts(nativeLook.checked);pose(540,-9080,1860,[1860,0,735]);airTimer=requestAnimationFrame(advance)}
 if(plane){
 let zoom=study?zone.window:what==='arch'?[-150,1680,1100]:what==='inlet'?[2200,3820,1080]:[f.x0,f.x0+f.width*f.step,f.height*f.step];
 let [x0,x1,H]=zoom,W=x1-x0;
 let S=(live?1180:2300)/W;
 let tex=canvasTex(live?1180:2300,Math.round(S*H),(c,w,h)=>{
 c.setTransform(S,0,0,-S,-S*x0,h);
 const colors=Array.from({length:255},(_,j)=>{let v=j/254*(stops.length-1),k=Math.min(Math.floor(v),stops.length-2);return '#'+new T.Color(stops[k]).lerp(new T.Color(stops[k+1]),v-k).getHexString()});
 let D=f.step,step=detail?Math.max(2,Math.round(36/D)):study&&zone===zoneDefs.roof?3:local?2:signed?4:6;
 for(let pass=0;pass<2;pass++)for(let r=0;r<f.height;r++)for(let j=0;j<f.width;j++){
 let n=r*f.width+j,val=f[key][n],x=f.x0+j*D,z=r*D;
 if(signed&&val!==255){
  const ux=f.vectors[n*2]/1000;
  val=Math.round(127+127*Math.max(-1,Math.min(1,ux/(ux<0?.30:1.30))))
 }
 if((study||detail)&&key==='pressure'&&val!==255)val=Math.max(0,Math.min(254,Math.round((val-127)*1.5/.4+127)));
 if(x<x0-D||x>x1||z>H)continue;
 if(!pass){c.fillStyle=val===255?'#192328':colors[val];c.fillRect(x,z,D+.6,D+.6);continue}
 if(!f.vectors||val===255||r%step!==1||j%step!==1)continue;
 let a=f.vectors[n*2]/1000,b=f.vectors[n*2+1]/1000,L=Math.hypot(a,b);if(L<.007)continue;
 c.save();c.translate(x+D*.5,z+D*.5);c.rotate(Math.atan2(b,a));let len=step*D*(.24+.44*Math.min(L,1.25));c.scale(len,len);
 c.beginPath();c.moveTo(-.5,0);c.lineTo(.5,0);c.lineTo(.19,.16);c.moveTo(.5,0);c.lineTo(.19,-.16);
 c.lineWidth=(study||detail)?.15:.11;c.strokeStyle=(study||detail)?'#ffffffb0':'#152a4377';c.stroke();c.lineWidth=(study||detail)?.066:.053;c.strokeStyle=(study||detail)?'#172e46dd':'#ffffffed';c.stroke();c.restore()
 }
 if(what==='inlet'||study&&zone===zoneDefs.sill){c.fillStyle='#ffcb4c55';c.fillRect(2902,270,46,406);c.strokeStyle='#ffe68d';c.lineWidth=2;for(let z=273;z<646;z+=26){c.beginPath();c.moveTo(2902,z);c.lineTo(2948,z+28);c.stroke()}}
 function note(x,z,str){c.save();c.translate(x,z);c.scale(1/S,-1/S);c.font=live?'bold 20px Arial':'bold 30px Arial';let tw=c.measureText(str).width;c.fillStyle='#0c1924da';c.fillRect(-tw/2-18,-36,tw+36,54);c.fillStyle='#ffffff';c.textAlign='center';c.fillText(str,0,2);c.restore()}
 if(detail){
  note(x0+W*.15,H*.89,'ПОТОК  →');
  note(x0+W*.82,H*.89,(['short','nose'].includes($('patchZone').value)?'НОС':$('patchZone').value==='wing'?'КРЫЛО':'СТОЙКА')+'  ·  '+f.step+' ММ');
 }else if(study)studyOutline(c,zone,x0,H,note);
 else if(what==='arch'){note(694,297,'ШИНА');note(1140,754,'ВЫХОД ИЗ АРКИ')}
 else if(what==='inlet'){note(2470,556,'ВХОД →');note(2925,196,'ЯДРО');note(3240,866,'К ДИФФУЗОРУ →')}
 else {if(signed){
  c.strokeStyle='#fffe';c.setLineDash([35,23]);c.lineWidth=5;c.beginPath();c.moveTo(live?4620:4616,0);c.lineTo(live?4620:4616,1250);c.stroke();c.setLineDash([])
 }
 note(-390,2150,'ПОТОК  →');if(f.y<600)note(2020,575,'КУЗОВ');note(signed?4616:5120,1340,signed?'СЕЧЕНИЕ СЛЕДА':'ЗА МАШИНОЙ')}
 });
 let mesh=trim(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}),[x0+W/2,0,H/2],[Math.PI/2,0,0],flowPlane);
 activeSlice={f,x0,W,H,mesh};
 if(!packet||!orthoOn){orthoOn=true;unitWidth=Math.max(W*1.065,H*cam.aspect*1.26);ctl.target.set(x0+W/2,0,H/2);cam.position.copy(ctl.target).add(new T.Vector3(0,-9000,0));ctl.update()}
 }
 if(core){
  for(let track of (what==='hood'?hoodPaths:jets))for(let s of [1,-1]){
   let pts=track.map(([x,y,z])=>new T.Vector3(x,s*y,z));
   trim(new T.TubeGeometry(new T.CatmullRomCurve3(pts),track.length,3,6,false),new T.MeshBasicMaterial({color:0x168ceb}),[0,0,0],[0,0,0],flowPlane)
  }
  if(what==='hood')pose(590,-2360,1180,[496,0,511]);else pose(-980,-1330,885,[2920,-835,535]);
 }
 draw()
}
renderer.domElement.addEventListener('pointermove',e=>{
 if(mode!==9||!activeSlice)return;
 let {f,x0,W,H,mesh}=activeSlice,b=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),orthoOn?ortho:cam);
 let q=ray.intersectObject(mesh)[0];if(!q)return;
 if(q.point.x<f.x0||q.point.x>=f.x0+f.step*f.width||q.point.z<0||q.point.z>=f.step*f.height)return;
 let n=Math.floor((q.point.x-f.x0)/f.step)+f.width*Math.floor(q.point.z/f.step);
 $('airread').textContent=f.velocity[n]===255?'Граница модели':(f.z0===undefined?'':'X '+Math.round(q.point.x)+' · Z '+Math.round(q.point.z+f.z0)+' мм · ')+'Ux / U∞ = '+(f.vectors[2*n]/1000).toFixed(3)+' · V / U∞ = '+(f.velocity[n]*1.6/254).toFixed(2)+'    Cp = '+(f.pressure[n]*3/254-1.5).toFixed(2)
});
$('scalar').onchange=()=>paintFlow();
$('section').onchange=()=>windJob?windJob.postMessage({slice:$('section').selectedIndex,run:windRunning}):paintFlow();
