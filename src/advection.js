// Passive marker integration on the *same* time-averaged 32 mm lattice as the force report.
// The crop starts at i=56 in the parent mesh. Positions are in millimetres.
function meanTunnel(){
 const n=250,m=61,l=65,X0=-1608,D=32;
 const inlet=Math.round((2795-X0)/D),end=Math.round((4100-X0)/D);
 const inside=i=>i>=inlet&&i<end;
 let data,stats,slice=0,steps=0,density=2,run=false,clock,particles=[],hits=[0,0,0,0,0,0,0],traces=[],planes;
 function id(i,j,k){return 4*(i+n*(j+m*k))}
 function cell(x,y,z){
  const i=Math.floor((x-X0)/D),j=Math.floor(Math.abs(y)/D),k=Math.floor(z/D);
  return i<1||j>=m-1||k<0||i>=n-1||k>=l-1?1:data[id(i,j,k)+3]
 }
 function vel(x,y,z){
  const flag=cell(x,y,z);if(flag===1)return;
  const ax=(x-X0)/D-.5,ay=Math.max(0,Math.abs(y)/D-.5),az=Math.max(0,z/D-.5);
  const i=ax|0,j=ay|0,k=az|0,fx=ax-i,fy=ay-j,fz=az-k;
  let u=0,v=0,w=0;
  for(let q=0;q<8;q++){
   const a=q&1,b=(q>>1)&1,c=q>>2,o=id(i+a,j+b,k+c),other=data[o+3];
   if(other===1||inside(i)&&inside(i+1)&&((other>1)!==(flag>1)))continue;
   const h=(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz)/8000;
   u+=data[o]*h;v+=data[o+1]*h;w+=data[o+2]*h
  }
  v*=Math.max(-1,Math.min(1,y/16));w*=Math.min(1,z/16);
  return [u,v,w,Math.hypot(u,v,w),flag]
 }
 function advance(p,dt,arc){
  const {x,y,z}=p,a=vel(x,y,z);if(!a||a[3]<.00015)return;
  const h=arc?dt/a[3]:dt;
  const b=vel(x+.5*h*a[0],y+.5*h*a[1],z+.5*h*a[2]);if(!b||b[3]<.00015)return;
  const ds=arc?dt/b[3]:dt;
  let X=x+ds*b[0],Y=y+ds*b[1],Z=z+ds*b[2],f=cell(X,Y,Z);
  if(f===1)return;
  const port=(a0,b0,a1,b1)=>a0===1||a1===1||(a0>1)!==(a1>1)&&inside(Math.floor((b0-X0)/D))&&inside(Math.floor((b1-X0)/D));
  if(port(a[4],x,b[4],x+.5*h*a[0])||port(a[4],x,f,X))return;
  p.x=X;p.y=Y;p.z=Z;p.reverse=b[0]<0;
  return [a[3],a[4],f]
 }
 // Exhaustive regular rake, independent of the display density. Mark a
 // through path only after crossing the core, arch and downstream port in order.
 let rake,through=[];
 function checkPaths(ds=5){
  const count={total:0,core:0,arch:0,out:0,fastest:null};
  through=[];
  for(let i=0;i<32;i++)for(let j=0;j<39;j++){
   const p={x:2590,y:744+i*9,z:287+j*9},line=[];
   let time=0,tag=0;
   count.total++;
   for(let q=0;q<4500/ds;q++){
    const {x,y,z}=p,r=advance(p,ds,true);if(!r)break;
    line.push([x,y,z,r[0],time]);time+=ds*.001/(r[0]*100/3.6);
    if(!tag&&r[2]===2){count.core++;tag=1}
    if(tag===1&&p.x>=3380&&r[2]>1){count.arch++;tag=2}
    if(tag===2&&r[1]>1&&r[2]===0&&p.x>=X0+D*end){
     count.out++;line.push([p.x,p.y,p.z,r[0],time]);
     if(count.fastest===null||time<count.fastest)count.fastest=time;
     through.push(line);break
    }
    if(p.x>4100||p.x>=X0+D*inlet&&!r[2])break
   }
  }
  return count
 }
 function paths(){
  if(!rake)rake=checkPaths();
  traces=through.map(line=>[6,line]);
  function trace(x,y,z,kind){
   const line=[],p={x,y,z};
   for(let j=0;j<600;j++){
    const {x,y,z}=p,a=advance(p,kind?10:17,true);if(!a||a[0]<(kind?.00025:.022))break;
    line.push([x,y,z,a[0],j])
   }
   if(line.length>4)traces.push([kind,line])
  }
  if(stats.variant==='long9'){
   for(let x of [578,655,732,809])for(let y of [703,735,767,790]){
    // Trace on both sides of the actual free throat. Reverse only
    // the order of the upstream path so arrows always follow velocity.
    for(let i=0;i<density;i++){
     const pos={x:x+46*(i+.5)/density,y,z:656};
     const line=[];
     for(let sign of [-1,1]){
      const p={...pos},half=[];
      for(let j=0;j<88;j++){
       const q={...p},a=advance(p,sign*6,true);
       if(!a||a[0]<.00025)break;
       half.push([q.x,q.y,q.z,a[0],j])
      }
      line.push(...(sign<0?half.slice(1).reverse():half))
     }
     if(line.length>4)traces.push([8,line])
    }
   }
  }
  for(let y=16;y<1350;y+=222/density)for(let z=52;z<1550;z+=309/density)trace(-1290,y,z,0);
  for(let y=803;y<1030;y+=100/density)for(let z=308;z<1120;z+=190/density)trace(1410,y,z,7);
  for(let y=764;y<=998;y+=38)for(let z=310;z<675;z+=74)trace(2590,y,z,3);
  for(let y=730;y<950;y+=51)for(let z=312;z<658;z+=66)trace(2910,y,z,1);
  for(let y=727;y<=938;y+=64)for(let z=677;z<=820;z+=52)trace(3380,y,z,1);
  for(let y=470;y<747;y+=60)for(let z=286;z<430;z+=53)trace(4025,y,z,1);
  for(let y=8;y<320;y+=53)for(let z=350;z<500;z+=44)trace(65,y,z,2);
  for(let y=16;y<910;y+=152)for(let z=920;z<1420;z+=45)trace(3180,y,z,4)
 }
 function pulse(){
  const seed=(x,y,z,src)=>{particles.push({x,y,z,src,tag:0,born:steps});if(src===1)hits[0]++};
  if(stats.variant==='long9')for(let x of [601,678,755,832])for(let y of [710,746,781])seed(x,y,656,8);
  for(let y=18;y<1250;y+=84)for(let z=60;z<1540;z+=160)seed(-1330,y,z,0);
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const wave=steps/72;
    seed(2590,745+(i+((wave*7)%17)/17)*36,286+(j+((wave*11)%23)/23)*59,1)
  }
  for(let y=808;y<1030;y+=54)for(let z=326;z<1100;z+=119)seed(1410,y,z,7);
  for(let y=28;y<310;y+=65)for(let z=340;z<490;z+=60)seed(-86,y,z,2);
  for(let y=28;y<900;y+=168)for(let z=920;z<1400;z+=90)seed(3100,y,z,4);
  // Distinct internal markers are never counted as air that entered at the intake.
  if(steps%360===0)for(let x of [2930,3380,4010])for(let j=0;j<4;j++)for(let k=0;k<3;k++)
   seed(x,(x===4010?478:740)+j*(x===4010?77:53),(x===2930?334:x===3380?690:294)+k*(x===2930?124:48),5)
 }
 function tick(){
  if(steps%72===0)pulse();
  const dt=6*stats.speed/100;
  particles=particles.filter(p=>{
   const prev=p.x,r=advance(p,dt,false);
   if(!r||steps-p.born>3550){if(p.src===1&&p.tag!==4)hits[5]++;return false}
   if(p.src===1){
    if(!p.tag&&r[1]===0&&r[2]>1&&p.x>prev){p.tag=1;hits[1]++}
    if(p.tag===1&&r[2]===2){p.tag=2;hits[2]++}
    if(p.tag===2&&prev<3380&&p.x>=3380&&r[2]>1){p.tag=3;hits[3]++}
    if(p.tag===3&&r[1]>1&&r[2]===0&&p.x>prev){p.tag=4;hits[4]++}
    if(p.tag!==4&&p.x>=X0+D*end){hits[6]++;p.src=3}
   }
   return true
  });steps++
 }
 function send(){
  const points=particles.map(p=>[p.x,p.y,p.z,p.src,p.tag,p.reverse]);
  for(const path of through){
   const duration=path.at(-1)[4];
   for(let i=0;i<9;i++){
    const t=(steps*.000216*stats.speed/100+duration*i/9)%duration;
    let j=0;while(j<path.length-2&&path[j+1][4]<t)j++;
    let a=path[j],b=path[j+1],f=(t-a[4])/(b[4]-a[4]);
    points.push([...a.slice(0,3).map((u,k)=>u+f*(b[k]-u)),6,0,b[0]<a[0]])
   }
  }
  postMessage({...stats,step:steps,points,hits,rake,traces,field:planes[slice]});traces=null
 }
 function loop(){
  if(!run)return;
  for(let t=0;t<9;t++)tick();send();
  if(steps>=3600)run=false;
  if(run)clock=setTimeout(loop,54)
 }
 onmessage=e=>{
  const d=e.data;
  if(d.state){
   data=d.state;planes=d.planes;stats=d.params;
   if(data.length!==4*n*m*l||!(stats.speed>0&&stats.speed<=160))throw Error('Размер поля или скорость вне диапазона')
  }
  if(d.density){density=d.density;paths()}
  if(d.slice!==undefined)slice=d.slice;
  run=!!d.run;clearTimeout(clock);if(run)loop();else send()
 }
}
