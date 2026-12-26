// Linear heave/pitch/roll plus four independent wheel centres. SI units.
// Excitation is a raised cosine with zero slope at the two ends of the bump.
const rig=new T.Group();scene.add(rig);
const corners=['FL','FR','RL','RR'];
let roadWheels=[],roadSensors=[],timeId=0,tNow=0,records=[],rigBody=new T.Group();rig.add(rigBody);
for(let group of ['frame','rear'])for(let o of parts[group].children)rigBody.add(o.clone());
for(let j of corners){
 let b=new T.Group();rig.add(b);roadWheels.push(b);
 for(let o of parts.wheels.children)if(o.name.startsWith(j))b.add(o.clone());
 const k=corners.indexOf(j),x=k<2?700:3380,y=(k%2?1:-1)*((k<2?cfg.track_f:cfg.track_r)/2);
 roadSensors.push(trim(new T.BoxGeometry(516,304,27),new T.MeshStandardMaterial({color:0x127c84}),[x,y,-14],[0,0,0],rig))
}
function runRoad(){
 const ms=res.m-4*33,xx=res.x*.001,dx=[.7-xx,.7-xx,3.38-xx,3.38-xx],dy=[-cfg.track_f,cfg.track_f,-cfg.track_r,cfg.track_r].map(v=>v/2000),k=+$('springK').value*1000,c=+$('damperC').value,sp=+$('km').value/3.6,height=+$('bump').value/1000;
 const eps=.0005,kt=200000,both=$('road').value=='pair',Y=new Float64Array(14);records=[];let min=Infinity,peak=0,maxacc=0;
 function calc(t){
  let a=[0,0,0,0,0,0,0],loads=[],road=[],travel=[];
  for(let i=0;i<4;i++){
   let x=(t-.22)*sp-(i<2?0:2.68),r=(x<0||x>1.2||(!both&&i%2))?0:height*(1-Math.cos(2*Math.PI*x/1.2))*.5;
   let dz=Y[i+3]-Y[0]-dx[i]*Y[1]-dy[i]*Y[2],v=Y[i+10]-Y[7]-dx[i]*Y[8]-dy[i]*Y[9],f=k*dz+c*v;
   let stat=res.loads[0][3+i],contact=Math.max(-stat,kt*(r-Y[i+3]));
   loads.push(stat+contact);road.push(r);travel.push(dz);a[0]+=f/ms;a[1]+=dx[i]*f/1350;a[2]+=dy[i]*f/424;a[i+3]=(contact-f)/33;
  }
  for(let i=0;i<7;i++){Y[7+i]+=eps*a[i];Y[i]+=eps*Y[i+7]}
  min=Math.min(min,...loads);peak=Math.max(peak,...travel.map(Math.abs));maxacc=Math.max(maxacc,Math.abs(a[0]));
  return {Y:Y.slice(0,7),loads,road,travel}
 }
 for(let i=0;i<=6000;i++){let a=calc(i*eps);if(i%10==0)records.push(a)}
 $('labNumbers').textContent='Ход до '+Math.round(1000*peak)+' мм · min Fz '+Math.round(min)+' Н · пик '+(maxacc/9.81).toFixed(2)+' g';
 $('alert').textContent=min<1?'Есть отрыв колеса. За пределами линейной модели.':peak>.035?'Проверить ограничители хода.':'Проверить по датчикам хода и весам.';
 $('labSettings').textContent=(sp*3.6).toFixed()+' км/ч   ·   '+Math.round(height*1000)+' мм   ·   '+k/1000+' Н/мм   ·   '+c+' Н·с/м';
 tNow=0;roadAt(0)
}
function roadAt(index){
 let a=records[index],f=+$('mag').value;
 let y=a.Y;
 rigBody.rotation.set(y[2]*f,-y[1]*f,0);rigBody.position.set(0,0,(y[0]*1000-y[1]*res.x)*f);
 for(let i=0;i<4;i++){roadWheels[i].position.z=1000*f*y[3+i];roadSensors[i].position.z=-14+1000*f*a.road[i]}
 let cv=$('chart'),ctx=cv.getContext('2d');ctx.clearRect(0,0,700,160);ctx.lineWidth=1;ctx.strokeStyle='#cfd8d9';ctx.beginPath();
 for(let h of [25,80,135]){ctx.moveTo(0,h);ctx.lineTo(700,h)}ctx.stroke();
 let max=Math.max(.02,...records.map(r=>Math.max(...r.travel.map(Math.abs))));
 for(let j of [0,2]){ctx.beginPath();ctx.strokeStyle=j?'#cb4722':'#00767b';ctx.lineWidth=3.5;records.forEach((v,k)=>ctx.lineTo(k*700/600,80-v.travel[j]*68/max));ctx.stroke()}
 ctx.fillStyle='#192e36';ctx.fillRect(index*698/600,0,2,160);
 $('elapsed').textContent=(index*.005).toFixed(2)+' с   /   '+(1000*a.travel[0]).toFixed(1)+' мм спереди   /   '+(1000*a.travel[2]).toFixed(1)+' мм сзади';
 $('playhead').value=index;draw()
}
function play(){
 cancelAnimationFrame(timeId);let start=performance.now();
 function step(t){if(mode!=15)return;let i=Math.min(600,Math.floor((t-start)/11));roadAt(i);if(i<600)timeId=requestAnimationFrame(step)}
 timeId=requestAnimationFrame(step)
}
for(let id of ['road','km','bump','springK','damperC','mag'])$(id).oninput=()=>{cancelAnimationFrame(timeId);runRoad()};
$('replay').onclick=play;$('playhead').oninput=e=>{cancelAnimationFrame(timeId);roadAt(+e.target.value)};
const deflected=new T.Group();scene.add(deflected);
const femnodes=/*NODES*/,feBars=/*BARS*/;
function torsion(){
 let torque=+$('torque').value,scale=+$('factor').value;
 if(!deflected.children.length){
  for(let [a,b,d] of feBars)trim(new T.CylinderGeometry(d/2,d/2,1,16),new T.MeshStandardMaterial({color:0x118889}),[0,0,0],[0,0,0],deflected)
 }
 function node(n){return new T.Vector3(...femnodes[n]).addScaledVector(new T.Vector3(...res.deflections[n]),scale*torque/1000)}
 feBars.forEach(([a,b],j)=>{
  let pa=node(a),pb=node(b),o=deflected.children[j],v=pb.clone().sub(pa);
  o.scale.y=v.length();o.position.copy(pa.lerp(pb,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  let u=(Math.hypot(...res.deflections[a])+Math.hypot(...res.deflections[b]))/2;
  o.material.color.setHSL(.56-Math.min(.55,u*Math.abs(torque)*.00039),.72,.44)
 });
 $('Fresult').textContent='K = '+Math.round(res.k).toLocaleString('ru')+' Н·м/° · '+res.frame_kg.toFixed(1)+' кг труб · '+torque+ ' Н·м   /   '+(torque/res.k).toFixed(3)+'°   /   '+(torque/res.k*Math.PI/180*1120).toFixed(2)+' мм между опорами';
 $('scale').textContent='Перемещения ×'+scale+' · цвет по смещению';draw()
}
$('torque').oninput=$('factor').oninput=torsion;
function setupLab(i){
 cancelAnimationFrame(timeId);rig.visible=i===15;deflected.visible=i===16;
 $('rig').hidden=i!==15;$('fem').hidden=i!==16;document.querySelector('aside').hidden=[9,10,11,12,13,14,15,16].includes(i);
 if(i===15){runRoad();play()}if(i===16)torsion()
}
