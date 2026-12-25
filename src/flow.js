const fields=/*FIELDS*/,jets=/*JETS*/;
const flowPlane=new T.Group();scene.add(flowPlane);
let activeSlice=null,airTimer=0;
function paintFlow(packet=null){
 let live=$('scalar').value==='live',paths3=live&&$('windMode').selectedIndex===1;
 $('windUI').hidden=!live;$('pressureUI').hidden=live;
 $('flowinfo').querySelector('small').hidden=live;
 if(!live)haltWind();else if(!windJob)runWind();
 cancelAnimationFrame(airTimer);if(!packet)perspective();
 let what=$('scalar').value,local=['arch','inlet'].includes(what),key=what==='pressure'?'pressure':'velocity';
 if(live)key=$('windMode').selectedIndex===2?'pressure':'velocity';
 let f=packet?.field||fields[local?2:$('section').selectedIndex];
 for(let obj of flowPlane.children){if(obj.material.map)obj.material.map.dispose();obj.geometry.dispose();obj.material.dispose()}
 flowPlane.clear();activeSlice=null;
 let core=['core','hood'].includes(what),plane=!core&&what!=='paths'&&!paths3;
 $('section').hidden=!plane||local;ctl.enableRotate=!plane;
 const stops=key==='pressure'?['#2041aa','#458ada','#e0e6ea','#f2ac6b','#c83224']:['#12274d','#235d94','#129b9e','#b8cf58','#ffcd48','#d7461d'];
 const keyMap=$('flowinfo').querySelector('i');keyMap.style.cssText='display:block;width:100%;margin:3px 0 7px;background:linear-gradient(to right,'+stops.join(',')+');height:8px';keyMap.hidden=!plane;
 $('colorscale').textContent=plane?(key==='pressure'?'−1,5   ·   давление Cp   ·   +1,5':'0     ·     скорость V / U∞     ·     1,6'):core?'Синие линии от входа в канал':'Синий — медленнее, красный — быстрее';
 $('airread').textContent=plane?'Наведите на карту для замера':'';
 $('airhint').textContent=({live:'Живой расчёт R3 · D3Q19. Скорость задаёт условный режим.',hood:'Расчётные траектории из передней решётки. Линия может отклониться от входа или остановиться у стенки.',velocity:'Нос слева. Стрелки показывают местное направление в плоскости. Тёмный контур обозначает машину. При V / U∞ = 1 скорость равна набегающей.',pressure:'Приведённое давление относительно потока вдали от автомобиля. Синий ниже фонового, красный выше.',arch:'Срез через шину и проём за ней, Y 816 мм. Стрелки показывают проекцию скорости на срез. Выход поперёк экрана здесь не виден.',inlet:'Воздух входит слева. Жёлтая штриховка отмечает условное ядро. После ядра канал проходит над аркой к диффузору. Мелкие стрелки не означают, что охлаждения хватит.',core:'Каждая линия обрывается при очень малой скорости, у границы или по лимиту шагов. Попадание воздуха в ядро не гарантировано.',paths:'Показаны только три ряда стартовых точек и их отражение. Точки движутся вдоль линий среднего поля. Время условное.'})[what];
 for(let g of Object.keys(parts))parts[g].visible=core?(what==='hood'?['extractor','lighting','battery'].includes(g):g==='cooling'):!plane&&all.split(' ').includes(g);
 cosmetics.visible=!plane&&!core&&nativeLook.checked;stage.visible=false;grid.visible=false;
 stream.visible=what==='paths';flowPlane.visible=!stream.visible;
 if(paths3){faceParts(nativeLook.checked);pose(-3580,-7710,4030,[2180,0,560])}
 if(stream.visible){faceParts(nativeLook.checked);pose(540,-9080,1860,[1860,0,735]);airTimer=requestAnimationFrame(advance)}
 if(plane){
 let zoom=what==='arch'?[-150,1680,1100]:what==='inlet'?[1830,3280,1080]:[f.x0,f.x0+f.width*f.step,f.height*f.step];
 let [x0,x1,H]=zoom,W=x1-x0;
 let S=(live?1180:2300)/W;
 let tex=canvasTex(live?1180:2300,Math.round(S*H),(c,w,h)=>{
 c.setTransform(S,0,0,-S,-S*x0,h);
 const colors=Array.from({length:255},(_,j)=>{let v=j/254*(stops.length-1),k=Math.min(Math.floor(v),stops.length-2);return '#'+new T.Color(stops[k]).lerp(new T.Color(stops[k+1]),v-k).getHexString()});
 let D=f.step,step=local?2:6;
 for(let pass=0;pass<2;pass++)for(let r=0;r<f.height;r++)for(let j=0;j<f.width;j++){
 let n=r*f.width+j,val=f[key][n],x=f.x0+j*D,z=r*D;
 if(x<x0-D||x>x1||z>H)continue;
 if(!pass){c.fillStyle=val===255?'#192328':colors[val];c.fillRect(x,z,D+.6,D+.6);continue}
 if(!f.vectors||val===255||r%step!==1||j%step!==1)continue;
 let a=f.vectors[n*2]/1000,b=f.vectors[n*2+1]/1000,L=Math.hypot(a,b);if(L<.007)continue;
 c.save();c.translate(x+D*.5,z+D*.5);c.rotate(Math.atan2(b,a));let len=step*D*(.24+.44*Math.min(L,1.25));c.scale(len,len);
 c.beginPath();c.moveTo(-.5,0);c.lineTo(.5,0);c.lineTo(.19,.16);c.moveTo(.5,0);c.lineTo(.19,-.16);
 c.lineWidth=.11;c.strokeStyle='#152a4377';c.stroke();c.lineWidth=.053;c.strokeStyle='#ffffffed';c.stroke();c.restore()
 }
 if(what==='inlet'){c.fillStyle='#ffcb4c55';c.fillRect(2548,270,80,406);c.strokeStyle='#ffe68d';c.lineWidth=2;for(let z=273;z<646;z+=26){c.beginPath();c.moveTo(2548,z);c.lineTo(2628,z+28);c.stroke()}}
 function note(x,z,str){c.save();c.translate(x,z);c.scale(1/S,-1/S);c.font=live?'bold 20px Arial':'bold 30px Arial';let tw=c.measureText(str).width;c.fillStyle='#0c1924da';c.fillRect(-tw/2-18,-36,tw+36,54);c.fillStyle='#ffffff';c.textAlign='center';c.fillText(str,0,2);c.restore()}
 if(what==='arch'){note(694,297,'ШИНА');note(1140,754,'ВЫХОД ИЗ АРКИ')}
 else if(what==='inlet'){note(2050,556,'ВХОД →');note(2588,196,'ЯДРО');note(2850,866,'К ДИФФУЗОРУ →')}
 else {note(-390,2150,'ПОТОК  →');if(f.y<600)note(2020,575,'КУЗОВ');note(5120,1340,'ЗА МАШИНОЙ')}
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
  if(what==='hood')pose(590,-2360,1180,[496,0,511]);else pose(-980,-1330,885,[2630,-835,535]);
 }
 draw()
}
renderer.domElement.addEventListener('pointermove',e=>{
 if(mode!==9||!activeSlice)return;
 let {f,x0,W,H,mesh}=activeSlice,b=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),orthoOn?ortho:cam);
 let q=ray.intersectObject(mesh)[0];if(!q)return;
 let n=Math.floor((q.point.x-f.x0)/f.step)+f.width*Math.floor(q.point.z/f.step);
 $('airread').textContent=f.velocity[n]===255?'Граница модели':'V / U∞ = '+(f.velocity[n]*1.6/254).toFixed(2)+'    Cp = '+(f.pressure[n]*3/254-1.5).toFixed(2)
});
$('scalar').onchange=()=>paintFlow();
$('section').onchange=()=>windJob?windJob.postMessage({slice:$('section').selectedIndex,run:windRunning}):paintFlow();
