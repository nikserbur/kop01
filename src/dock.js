const specs=/*STEER*/,groupDefs=[
 ['panels','Панели кузова'],['hvac','Печка и обдув'],['glazing','Опоры стёкол'],['wheelair','Каналы колёс и щитки'],['lid','Крышка и крыло'],['extractor','Канал капота'],['glass','Остекление'],['fixtures','Крепёж панелей'],['lighting','Оптика'],['wheels','Колёса'],['cabin','Салон'],['floor','Пол и перегородки'],['tunnel','Центральный тоннель'],['drive','Силовой агрегат'],['cooling','Радиаторы'],['tank injection','Топливный модуль'],['pipes','Магистрали'],['clips','Хомуты'],['battery','Аккумулятор'],['steering','Рулевая рейка'],['links','Подвеска'],['supports','Опоры'],['frame rear','Рама'],['fit','Шаблоны посадки']];
const panel=$('dock'),tree=$('tree'),nativeLook=$('surface'),dyn=$('dyn'),btns=$('buttons');
$('slot').appendChild(document.querySelector('section'));document.body.appendChild(btns);
document.querySelector('section p').hidden=true;
for(let el of [document.querySelector('aside'),$('rig'),$('fem')])dyn.appendChild(el);
dyn.insertAdjacentHTML('beforeend','<div id="rackUI" hidden><label>ХОД РЕЙКИ<input type="range" min="-42" max="42" value="0" id="rack"></label><div id="rackstatus"></div><small>Поворот при статической высоте. Ограничители требуют проверки.</small><small id="rackProbe"></small></div><div id="gasUI" hidden><select id="gas"><option value="">Три контура</option><option value="FuelFeed">Подача</option><option value="FuelReturn">Обратка</option><option value="FuelVent">Вентиляция</option></select><div id="gasstatus"></div><label><input id="ghost" type="checkbox" checked> Прозрачный кожух</label></div>');
let ortho=new T.OrthographicCamera(-1,1,1,-1,1,60000),orthoOn=false,unitWidth=4620;ortho.up.set(0,0,1);
let pendingDraw=false;
function redraw(){
 if(pendingDraw)return;
 pendingDraw=true;requestAnimationFrame(()=>{pendingDraw=false;renderFrame()});
}
function renderFrame(){
 let targetCam=cam;
 if(orthoOn){
  let aspect=cam.aspect,span=unitWidth*cam.position.distanceTo(ctl.target)/9000;
  ortho.left=-span/2;ortho.right=span/2;ortho.top=span/(2*aspect);ortho.bottom=-ortho.top;
  ortho.position.copy(cam.position);ortho.quaternion.copy(cam.quaternion);ortho.updateProjectionMatrix();targetCam=ortho;
  $('ruler').style.width=(500*$('plot').clientWidth/span)+'px'
 }
 renderer.render(scene,targetCam);profileScale(targetCam)
}
function resizeView(){
 let w=$('plot').clientWidth,h=$('plot').clientHeight;cam.aspect=w/h;
 renderer.setSize(w,h);cam.updateProjectionMatrix();draw()
}
const makeBtn=(parent,name,act)=>{let b=document.createElement('button');b.textContent=name;b.onclick=act;parent.appendChild(b);return b};
function cameraPlane(k){
 orthoOn=true;unitWidth=Math.max(k==1?2450:5510,(k==2?2310:k==1?1760:3010)*cam.aspect);
 ctl.target.set(1890,0,555);cam.position.copy(ctl.target).add(new T.Vector3(...[[0,-9000,0],[-9000,0,0],[0,-.00001,9000]][k]));ctl.update();$('ruler').hidden=false;cabinet();draw()
}
function perspective(){
 orthoOn=false;$('ruler').hidden=true;cam.fov=32;cam.updateProjectionMatrix()
}
function portrait(back=false){
 perspective();cabinet();cam.fov=2*Math.atan(Math.max(1730/(7410*cam.aspect),903/7410))*180/Math.PI;cam.updateProjectionMatrix();
 ctl.target.set(back?2220:1785,0,587);cam.position.copy(ctl.target).add(new T.Vector3(back?8150:-7580,-7280,back?1670:1110));ctl.update();draw()
}
$('top').onclick=()=>cameraPlane(2);$('side').onclick=()=>cameraPlane(0);$('reset').onclick=()=>{perspective();mode===0?portrait():mode===9?paintFlow():mode===23?axleView():mode===24?ductCamera():reset()};
makeBtn(btns,'Спереди',()=>cameraPlane(1));makeBtn(btns,'Сзади',()=>portrait(true));
$('collapse').onclick=()=>{let c=document.body.classList.toggle('closed');$('collapse').textContent=c?'Панель ‹':'Скрыть панель ›';resizeView();if(mode===0&&!orthoOn)portrait()};
const tlinks=['Кузов','Моторный отсек','Салон','Посадка в шлеме','Шасси','Рама','Задние раскосы','Подвеска','Развесовка','Поток воздуха','Все магистрали','Крепёж','Боковые радиаторы','Фары и фонари','Бак','Стенд подвески','Кручение рамы','Рулевое управление','Топливные магистрали','Центральный тоннель','Обдув и стёкла','Каналы колёс','Крест пола'];
views[0][1]+=' steering injection tunnel extractor hvac glazing wheelair';views[1][1]=views[0][1];views[4][1]+=' steering injection tunnel';views[2][1]='frame cabin floor tunnel steering hvac';views[7][1]+=' steering supports';
views.push(['Рулевое','steering wheels links cabin','Положение колёс'],['Топливо','pipes clips tank injection','Топливная система'],['Тоннель','tunnel pipes clips','Кабель, тормоза и трос КПП'],['Обдув','hvac glass glazing frame','Отопитель и крепления стёкол'],['Арки','wheelair extractor lighting wheels','Продувка арок и канал капота'],['Днище','frame rear tunnel','Х-образный пол · +2,8 % на стенде']);
codes.push('steer','fuel-lines','tunnel','heater','arches','floor-x');
let tabIndex=0,peakStack=0;
tlinks.push('Прижимная сила');codes.push('downforce');
views.push(['Прижим',views[0][1],'Прижимная сила по осям']);
const axleArrows=[0,1].map(()=>{
 const a=new T.Group();scene.add(a);a.visible=false;
 const m=new T.MeshBasicMaterial({toneMapped:false});
 trim(new T.CylinderGeometry(23,23,388,20),m,[0,0,194],[Math.PI/2,0,0],a);
 trim(new T.ConeGeometry(81,150,20),m,[0,0,460],[Math.PI/2,0,0],a);
 return a
});
function axleView(){perspective();pose(3500,-7060,1640,[2190,0,739]);draw()}
$('wingView').onclick=()=>{perspective();pose(2220,-2860,929,[3760,0,699])};
$('axleView').onclick=axleView;
$('quickForce').onclick=()=>{if(mode===9){
  $('forceSpeed').value=$('inputSpeed').value;
  const short=($('scalar').value==='detail'&&$('patchZone').value==='short')||($('scalar').value==='live'&&$('airEngine').selectedIndex===0&&$('windVariant').value==='short8');
  $('roadMode').value=short?'short8':$('scalar').value==='live'&&($('airEngine').selectedIndex||$('windVariant').value==='long9')?'long9':'road8';
 }tabTo(2);jump(23)};
$('quickFlow').onclick=()=>{if(mode===23){$('inputSpeed').value=Math.min(160,Math.max(40,Math.round($('forceSpeed').value/10)*10));$('vLive').textContent=$('inputSpeed').value}
 if(mode===23){$('windVariant').value=['short8','road8','slip7'].includes($('roadMode').value)?($('roadMode').value==='short8'?'short8':'road8'):'long9';if($('windVariant').value==='short8')$('airEngine').selectedIndex=0}
 $('scalar').value='live';tabTo(2);jump(9)};
const menuSets=[[],[0,1,2,20,21,22,17,18,19,10,12,13,14,7,5,6,11,4,3],[15,16,8,9,23]];
function tabTo(n){
 tabIndex=n;[...$('tabs').children].forEach((el,j)=>el.classList.toggle('active',j===n));
 $('layerpanel').hidden=n!==0;$('viewpick').replaceChildren();$('viewpick').hidden=n===0;
 if(n===0&&[8,9,15,16,17,18,19,10,12,23,24].includes(mode))jump(0);
 for(let id of menuSets[n]){if([9,23,24].includes(id))continue;let b=makeBtn($('viewpick'),tlinks[id],()=>jump(id));b.classList.toggle('active',id===mode)}
 $('scroll').scrollTop=0;sync()
}
[...$('tabs').children].forEach((b,j)=>b.onclick=()=>tabTo(j));
function jump(i){ctl.enableRotate=true;history.replaceState(null,'','#'+codes[i]);show(i);if(tabIndex){for(let b of $('viewpick').children)b.classList.toggle('active',b.textContent===tlinks[i]);$('scroll').scrollTop=0}}
const groupInputs=[];
for(let [names,label] of groupDefs){
 const keys=names.split(' '),div=document.createElement('div');div.className='layer';let cb=document.createElement('input');cb.type='checkbox';cb.id='see-'+keys[0];
 let l=document.createElement('label');l.textContent=label;l.htmlFor=cb.id;div.append(cb,l);
 cb.onchange=()=>{for(let k of keys)if(parts[k])parts[k].visible=cb.checked;sync()};
 makeBtn(div,'Только',()=>{for(let k in parts)parts[k].visible=keys.includes(k);sync()});
 tree.appendChild(div);groupInputs.push([keys,cb])
}
function inspectBody(which){
 if(mode!==0)jump(0);
 $('mountTools').hidden=true;
 $('open').value=0;turn();perspective();
 $('opacity').value=0;
 for(const o of parts.wheels.children)o.visible=true;
 for(const key of views[0][1].split(' '))if(parts[key])parts[key].visible=true;
 const slot=cfg.arch_slots,d=cfg.diffuser,angle=(Math.atan(d.rise/(d.end-d.start))*180/Math.PI).toFixed(2).replace('.',',');
 const hints={
  vents:'На каждом крыле '+slot.x.length+' окна по '+slot.length+' × '+(slot.y[1]-slot.y[0])+' мм. Каналы проходят через подкрылок.',
  cowl:'Капот заканчивается у нижнего уплотнителя. Передний канал остался открытым.',
  flush:'Колея '+cfg.track_f+' мм. Шины по '+cfg.tire+' мм. При прямых колёсах ширина по шинам и по крыльям '+cfg.front_width+' мм.',
  diffuser:'Центр '+(d.center_end-d.start)+' мм · уклон 20% (11,31°). Боковые каналы '+angle+'°. Сопла радиаторов выходят над ними.'
 };
 $('bodyHint').hidden=false;$('bodyHint').textContent=hints[which];
 sync();
 if(which==='flush')cameraPlane(1)
 if(which==='vents')pose(-750,-1110,997,[777,-622,634]);
 if(which==='cowl')pose(-2070,-1330,618,[850,0,782]);
 if(which==='diffuser'){
  cabinet();ground.visible=wallSet.visible=stage.visible=false;scene.background=null;document.body.classList.remove('studioMode');
  pose(1920,-1230,-579,[3630,0,227]);
 }
}
for(const key of ['cowl','vents','flush','diffuser'])$(key+'View').onclick=()=>inspectBody(key);
function sideCorner(){
 $('mountTools').hidden=true;if(mode!==0)jump(0);perspective();pose(-1240,-2490,420,[2380,-690,715]);
}
$('aftView').onclick=sideCorner;
$('aftWind').onclick=()=>{$('flowSeed').selectedIndex=6;$('windMode').selectedIndex=1;$('quickFlow').click()};
$('entire').onclick=()=>{peakStack=0;$('opacity').value=0;jump(0)};
$('less').onclick=()=>{const peel=['panels fixtures lighting extractor wheelair','glass lid glazing','wheels','cabin hvac','floor tunnel','drive cooling tank battery injection','pipes clips','links steering supports'];
 if(peakStack===peel.length)return $('entire').click();for(let key of peel[peakStack++].split(' '))if(parts[key])parts[key].visible=false;sync()};
const rimExtras=[...bodyTrim.children,...cosmetics.children].filter(o=>o.isMesh&&[700,3380].some(x=>Math.abs(o.position.x-x)<=294)&&Math.abs(o.position.y)>=764&&o.position.z<588);
function sync(){
 for(let o of rimExtras)o.visible=parts.wheels.visible;
 if(mode===9){cabinet();draw();return}
 const use=nativeLook.checked;
 for(let [keys,cb] of groupInputs)cb.checked=keys.some(k=>parts[k]?.visible);
 let outer=use&&parts.panels.visible;faceParts(outer);
 for(let g of ['frame','rear'])for(let o of parts[g].children){
   if(!o.userData.framePaint)o.userData.framePaint=o.material.color.clone();
   if(![5,6,22].includes(mode))o.material.color.copy(outer?new T.Color(0x343338):o.userData.framePaint)
 }
 cosmetics.visible=outer;bodyTrim.visible=styled.visible=outer;
 stage.visible=!!(parts.wheels.visible&&parts.panels.visible&&mode!==9);
 for(let obj of cosmetics.children){
  if(obj===bodyTrim||obj===styled)continue;
  if(obj.position.x===700||obj.position.x===3380)obj.visible=parts.wheels.visible;
 }
 const alpha=1-Number($('opacity').value)/100;
 for(let gr of [parts.panels,parts.lid,styled,bodyTrim])gr.traverse(o=>{if(!o.isMesh||o.material===metal||o.material===softBlack||o.material===chrome)return;
  if(!o.userData.finish){o.material=o.material.clone();o.userData.finish=[o.material.opacity,o.material.transparent]}
  o.material.opacity=o.userData.finish[0]*alpha;o.material.transparent=alpha<1||o.userData.finish[1];o.material.depthWrite=alpha===1
 });
 cabinet();draw()
}
$('opacity').oninput=sync;nativeLook.onchange=()=>{setSkin();sync()};
function cable(){
 let key=$('gas').value;
 for(let k of ['pipes','clips'])for(let o of parts[k].children){
  o.visible=key?o.name===key||o.name===key+'_clips':o.name.startsWith('Fuel');
  if(k==='pipes'&&o.visible){o.material.color.set(o.name==='FuelFeed'?0xe33523:o.name==='FuelReturn'?0x0b80cf:0x1da65a);o.material.emissive.copy(o.material.color).multiplyScalar(.22)}
 }
 for(let o of parts.tank.children){
  let fade=$('ghost').checked&&!/valve|gland|port|plate/.test(o.name);o.material.transparent=fade;o.material.opacity=fade?.14:1;o.material.depthWrite=!fade
 }
 let route=paths.find(r=>r[0]===key);$('gasstatus').innerHTML=route?'Ø '+route[1]+' мм · '+route[2]+' мм · '+route[5]+' хом.':'<span style="color:#c53d32">● Подача</span> &nbsp; <span style="color:#066796">● Обратка</span><br><span style="color:#077149">● Вентиляция с клапаном</span>';
 pose(760,1560,940,[2690,286,key?490:460]);draw()
}
$('ghost').onchange=$('gas').onchange=cable;
const rackSamples=/*PACKAGE*/;
function rackMove(){
 let [mm,L,R]=specs[42+Number($('rack').value)];
 $('rackstatus').textContent=mm+' мм  /  лев. '+L.angle.toFixed(1)+'°  /  прав. '+R.angle.toFixed(1)+'°';
 const samples=rackSamples.filter(a=>Math.abs(a.rack)===Math.abs(mm));
 $('rackProbe').textContent=samples.length?'Минимум по выборке от −40 до +35 мм хода подвески · '+Math.min(...samples.map(v=>v.min_mm)).toFixed(1)+' мм. Проверена оболочка шины по неподвижным деталям.':'Между проверенными точками. Расчёт зазора есть на 0, ±10, ±20, ±30 и ±42 мм.';
 for(let g of ['links','wheels','steering','cabin'])for(let o of parts[g].children){
  let n=o.name;
  if(!o.userData.neutral)o.userData.neutral=o.matrix.clone();
  let mat=o.userData.neutral.clone();
  if(g==='steering'&&n==='slide')mat.makeTranslation(0,mm,0);
  if(g==='cabin'&&/^(spoke|steer)/.test(n)){
   mat.makeTranslation(1540,-330,732).multiply(new T.Matrix4().makeRotationAxis(new T.Vector3(1,0,.32).normalize(),mm*.11)).multiply(new T.Matrix4().makeTranslation(-1540,330,-732))
  }
  if(g==='steering'&&/^(rod_end|adjuster)/.test(n)){
   const left=n.includes('-1'),r=left?L:R,z=specs[42][left?1:2];
   if(n.startsWith('rod_end')){
    const [a,b,c,d,e,f,g1,h,i]=r.R,[x,y,t]=r.x;
    mat.set(a,b,c,x,d,e,f,y,g1,h,i,t,0,0,0,1);
   }else{
    const axis=j=>new T.Vector3(...j.end).sub(new T.Vector3(...j.start)).normalize();
    mat.makeTranslation(...r.start).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axis(z),axis(r)))).multiply(new T.Matrix4().makeTranslation(...z.start.map(x=>-x)));
   }
  }
  if(n.startsWith('F')){
   let r=n.startsWith('FL')?L:R,[a,b,c,d,e,f,g1,h,i]=r.R,[x,y,z]=r.x;
   if(g==='wheels'||/_(hub|caliper|lug|base|outer|jointbase)/.test(n))mat.set(a,b,c,x,d,e,f,y,g1,h,i,z,0,0,0,1);
   if(n.endsWith('_innerouter')){
    let zero=specs[42][n.startsWith('FL')?1:2],u=new T.Vector3(...zero.start),v=new T.Vector3(...zero.end).sub(u).normalize(),target=new T.Vector3(...r.start),w=new T.Vector3(...r.end).sub(target).normalize();
    mat.makeTranslation(...r.start).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(v,w))).multiply(new T.Matrix4().makeTranslation(-u.x,-u.y,-u.z))
   }
  }
  o.matrix.copy(mat);o.matrixAutoUpdate=false;o.matrixWorldNeedsUpdate=true
 }draw()
}
$('rack').oninput=rackMove;
const floorMat=new T.MeshStandardMaterial({roughness:.96,color:0xbbbbbb});
let ground=trim(new T.PlaneGeometry(110000,110000),floorMat,[2050,0,-3],[0,0,0],scene);ground.visible=false;
let outdoors=null;
function cabinet(){
 let world=!orthoOn&&$('env').value==='yard'&&[0,1].includes(mode)&&parts.panels.visible;
 grid.visible=$('env').value==='grid'||(!world&&[5,6,7,15,16,17].includes(mode));
 wallSet.visible=world;ground.visible=world;scene.background=world?outdoors:null;scene.backgroundBlurriness=.065;scene.backgroundIntensity=.46;
 scene.environment=outdoors||studio;scene.environmentIntensity=outdoors?.32:.29;
 scene.backgroundRotation.set(Math.PI/2,0,0);scene.environmentRotation.copy(scene.backgroundRotation);
 document.body.classList.toggle('studioMode',world);
}
$('env').onchange=()=>{cabinet();draw()};
function startStudio(){
 let raw=atob('/*HDR*/'),u=new Uint8Array(raw.length);for(let i=0;i<u.length;i++)u[i]=raw.charCodeAt(i);
 let decoded=new window.HDRLoader().parse(u.buffer);
 outdoors=new T.DataTexture(decoded.data,decoded.width,decoded.height,T.RGBAFormat,decoded.type);
 outdoors.mapping=T.EquirectangularReflectionMapping;outdoors.colorSpace=T.LinearSRGBColorSpace;outdoors.flipY=true;outdoors.magFilter=T.LinearFilter;outdoors.minFilter=T.LinearFilter;outdoors.needsUpdate=true;
 let tex=new T.TextureLoader().load('data:image/jpeg;base64,/*ASPHALT*/',()=>draw());tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(28,28);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;floorMat.map=tex;floorMat.needsUpdate=true;
 cabinet();draw()
}
const review=document.createElement('div');$('slot').appendChild(review);
review.innerHTML='<button id="bayView">Выход за колесом</button> <button id="frameView">Крест и раскосы</button><div id="brNotes" hidden>Трубы выделены красным. По модели прибавка 6,08 кг и 19,4 % жёсткости на кручение. <br><button id="backFrame">Обычный вид</button></div>';
$('bayView').onclick=()=>{jump(0);perspective();pose(1280,-1080,426,[990,-767,482])};
$('frameView').onclick=()=>{if(!tabIndex)tabTo(1);jump(5);perspective();pose(3570,-3250,2530,[2160,0,733]);highlightFrame(true)};
$('backFrame').onclick=()=>highlightFrame(false);
function highlightFrame(on){
 for(let group of ['frame','rear'])for(let o of parts[group].children){if(o.userData.framePaint)o.material.color.copy(o.userData.framePaint)}
 for(let group of ['frame','rear'])for(let o of parts[group].children)if(/_(RA|LB)_roofX|_(LB|RB)_arch/.test(o.name)){
  o.userData.base??=o.userData.framePaint||o.material.color.clone();o.material.color.copy(on?new T.Color(0xe1290f):o.userData.base)
 }
 $('brNotes').hidden=!on;draw()
}
$('slot').insertAdjacentHTML('beforeend','<div id="fitWarn" hidden>От пола до верха дуги 986,5 мм. До ориентира FIA 259 §16.4 не хватает 33,5 мм. Класс не утверждён.</div>');
function display(i){
 $('mountTools').hidden=true;
 channelScreen(i);
 if(i!==23&&i!==9)swapChin(false);
 $('fitWarn').hidden=![3,5].includes(i);
 $('quickForce').classList.toggle('active',i===23);$('fineGrid').classList.toggle('active',i===9&&$('scalar').value==='detail');$('quickFlow').classList.toggle('active',i===9&&!['study','detail'].includes($('scalar').value));$('study').classList.toggle('active',i===9&&$('scalar').value==='study');
 $('pressureUI').hidden=i!==23;
 for(let arrow of axleArrows)arrow.visible=false;
 for(let o of parts.lid.children)if(/^(aerofoil|foil)/.test(o.name))o.visible=true;
 if(i===23){axleView();forceResults()}
 highlightFrame(false);review.hidden=![0,5,6].includes(i);
 $('bodyHint').hidden=true;
 $('bayView').hidden=i!==0;

 $('rackUI').hidden=i!==17;$('gasUI').hidden=i!==18;document.querySelector('aside').hidden=i!==8;
 if(i!==17){$('rack').value=0;rackMove()}
 for(let o of parts.tank.children){o.material.transparent=false;o.material.opacity=1;o.material.depthWrite=true}
 for(let g of ['wheels','links','cabin','steering'])for(let o of parts[g].children)o.visible=true;
 if(i===17){
 for(let g of ['wheels','links'])for(let o of parts[g].children)o.visible=o.name.startsWith('F');
 for(let o of parts.cabin.children)o.visible=/^(steer|spoke|shaft)/.test(o.name);rackMove();pose(1390,-2040,1580,[998,0,397])
 }else for(let ob of parts.cabin.children){if(/^(pan|back|wing|belt)/.test(ob.name))ob.visible=!nativeLook.checked;cabinLook.visible=nativeLook.checked}
 if(i===18)cable();
 if(i===19){
  for(let gr of ['pipes','clips'])for(let o of parts[gr].children)o.visible=/^(BatteryPlus|RearBrake|ShiftCable|seal)/.test(o.name);
  for(let o of parts.tunnel.children)o.visible=o.name!=='lid';
  pose(-1450,-2210,2690,[1680,0,243])
 }else for(let o of parts.tunnel.children)o.visible=true;
 if(i===20)pose(1945,-1560,970,[1380,0,700]);
 if(i===21)pose(-2040,-1710,1600,[535,0,414]);
 if(i===22){pose(840,-1240,-3500,[1810,0,230]);for(let o of parts.frame.children)if(o.name.endsWith('floorX'))o.material.color.setHex(0xe1290f)}
 if(!i)portrait();
 if(i===9){cabinet();return}
 sync()
}
window.onresize=resizeView;
resizeView();
// Orthographic dimensions projected from the model's actual world axes.
const profile=document.createElementNS('http://www.w3.org/2000/svg','svg');
profile.id='profileScale';$('plot').appendChild(profile);
function profileScale(camera){
 const W=$('plot').clientWidth,H=$('plot').clientHeight;
 const forward=camera.getWorldDirection(new T.Vector3());
 const active=orthoOn&&mode===0&&forward.y>.99999&&W>=595&&H>400;
 profile.style.display=active?'block':'none';if(!active)return;
 const at=(x,z)=>{let pt=new T.Vector3(x,0,z).project(camera);return [(pt.x+1)*W/2,(1-pt.y)*H/2]};
 const line=(x,y,X,Y,css='')=>'<path class="'+css+'" d="M'+x+' '+y+' L'+X+' '+Y+'"/>';
 const textAt=(x,y,t,css='')=>'<text class="'+css+'" x="'+x+'" y="'+y+'">'+t+'</text>';
 let result='';
 function dim(a,b,z,c,label,large=false){
  const [x,y]=at(a,z),X=at(b,z)[0];
  result+=line(x,y,X,y);
  for(const x0 of [x,X])result+=line(x0,y-4,x0,y+4)+line(x0,y,x0,at(0,c)[1],'ext');
  result+=textAt((x+X)/2,y-8,label,large?'overall':'')
 }
 dim(-305,950,1500,790,'Нос до стекла · 1 255');
 dim(950,2330,1500,1180,'Кабина · 1 380');
 dim(2330,4200,1500,1177,'Корма · 1 870');
 dim(700,3380,-276,0,'База · 2 680');
 dim(-305,4200,-539,-35,'Длина с крылом · 4 505 мм',true);
 const [x,y]=at(4430,0),Y=at(4430,1254)[1];
 result+=line(x,y,x,Y)+line(x-4,y,x+4,y)+line(x-4,Y,x+4,Y)+textAt(x,Y-8,'1 254');
 profile.innerHTML=result
}
