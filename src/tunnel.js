// Three-dimensional pull-streaming LBM, half model. Runs in a dedicated worker.
function windTunnel(){
 const nx=165,ny=39,nz=43,plane=nx*ny,N=nx*ny*nz;
 const dx=[0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0],
 dy=[0,0,0,1,-1,0,0,1,-1,-1,1,0,0,0,0,1,-1,1,-1],
 dz=[0,0,0,0,0,1,-1,0,0,0,0,1,-1,-1,1,1,-1,-1,1],
 opp=[0,2,1,4,3,6,5,8,7,10,9,12,11,14,13,16,15,18,17],
 flip=[0,1,2,4,3,5,6,9,10,7,8,11,12,13,14,18,17,16,15],
 wt=dx.map((_,q)=>q===0?1/3:q<=6?1/18:1/36),offset=dx.map((v,q)=>v+nx*dy[q]+plane*dz[q]);
 let f=new Float32Array(19*N),g=new Float32Array(19*N),tmp=new Float32Array(19),mask,step=0,running=false,sl=0,U=.04,clock=0;
 const bounce=new Uint32Array(N);
 // Voxel walls can be thinner than 56 mm. Seal all links through the four duct skins.
 function seal(){
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=1;i<nx-1;i++){
   let l=i+j*nx+k*plane;
   if(mask[l]===1)continue;
   for(let q=1;q<19;q++){
    if(!k&&dz[q]===1)continue;
    let b=l-offset[q];if(!j&&dy[q]===1)b+=nx;
    let wall=(mask[l]>1)!==(mask[b]>1)&&Math.min(i,i-dx[q])>=84&&Math.max(i,i-dx[q])<=106;
    if(wall||mask[b]===1)bounce[l]|=1<<q
   }
  }
 }
 let speed=100,warm=false;
 function initialize(v,state){
  // Unit conversion only. Same low-Mach, fixed-Re calculation at every display speed.
  step=0;speed=v;U=.036;warm=!!state;
  if(state){
   if(state.length!==f.length)throw Error('Размер поля не совпал');
   f.set(state);g.set(state);return
  }
  let init=wt.map((w,q)=>w*(1+3*U*dx[q]+4.5*(U*dx[q])**2-1.5*U*U));
  for(let i=0;i<N;i++)for(let q=0;q<19;q++)g[19*i+q]=f[19*i+q]=init[q]
 }
 function evolve(){
  const om=1/.574;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++){
   let start=k*plane+j*nx;
   for(let l=start+1;l<start+nx-1;l++){
    if(mask[l]===1)continue;
    let rho=0,u=0,v=0,w=0,h=l*19;
    const wallMass=k?0:6*(f[h+6]+f[h+12]+f[h+13]+f[h+16]+f[h+17]);
    for(let q=0;q<19;q++){
     let a=l-offset[q],r=q;if(!j&&dy[q]===1){a+=nx;r=flip[q]}
     let x=(!k&&dz[q]===1)?f[h+opp[q]]+6*wallMass*wt[q]*U*dx[q]:(bounce[l]&(1<<q))?f[h+opp[q]]:f[19*a+r];
     tmp[q]=x;rho+=x;u+=dx[q]*x;v+=dy[q]*x;w+=dz[q]*x
    }
    u/=rho;v/=rho;w/=rho;
    if(mask[l]===2){let t=1/(1+2*Math.sqrt(u*u+v*v+w*w)/om);u*=t;v*=t;w*=t}
    let a=1-1.5*(u*u+v*v+w*w);
    for(let q=0;q<19;q++){
     let c=u*dx[q]+v*dy[q]+w*dz[q];
     g[h+q]=(1-om)*tmp[q]+om*rho*wt[q]*(a+3*c+4.5*c*c)
    }
   }
   for(let q=0;q<19;q++)g[19*(start+nx-1)+q]=g[19*(start+nx-2)+q]
  }
  let swap=g;g=f;f=swap;step++
 }
 function sample(i){
  let x=0,y=0,z=0,rho=0;
  for(let q=0;q<19;q++){let v=f[19*i+q];rho+=v;x+=v*dx[q];y+=v*dy[q];z+=v*dz[q]}
  let m=1/(U*rho);return [x*m,y*m,z*m,(rho-1)/(1.5*U*U)]
 }
 // Net mass crossing the links between consecutive layers. Include diagonals
 // only where both voxels are open to one another; sum prior to streaming.
 function across(i,ductOnly){
  let sum=0;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++){
   const a=i+nx*j+plane*k;
   if(mask[a]===1 || (ductOnly && mask[a]<2))continue;
   for(let q of [1,7,9,11,13]){
    let b=a+offset[q],r=opp[q];
    if(k+dz[q]<0 || k+dz[q]>=nz-1 || j+dy[q]>=ny-1)continue;
    if(j+dy[q]<0){b+=nx;r=flip[r]}
    if(mask[b]===1||bounce[a]&(1<<opp[q]))continue;
    sum+=f[19*a+q]-f[19*b+r]
   }
  }
  return 2*.056**2*sum/U*speed/3.6
 }
 function planeStats(i){
  let positive=0,negative=0,count=0,minimum=Infinity,reverse=0;
  for(let a=i;a<N;a+=nx)if(mask[a]!==1){
   const u=sample(a)[0];minimum=Math.min(minimum,u);
   if(u<0){negative+=u;reverse++}else positive+=u;
   count++
  }
  return {x:(i+.5)*56-1904,mean:(positive+negative)/count,minimum,reverse:reverse/count}
 }
 let last=0,spawned=-1,particles=[],hits=[0,0,0,0,0,0,0],density=2;
 function emit(){
  let idx=[0,10,14,19][sl],velocity=[],pressure=[],vectors=[],traces=[],flux=0;
  const val=n=>Math.max(0,Math.min(254,Math.round(n*254)));
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
   let a=i+nx*idx+plane*k,[u,v,w,c]=sample(a),solid=mask[a]===1;
   let mag=Math.hypot(u,v,w);
   if(!Number.isFinite(mag)||mag>5){running=false;postMessage({error:true});return}
   velocity.push(solid?255:val(mag/1.6));pressure.push(solid?255:val((c+1.5)/3));vectors.push(Math.round(1000*u),Math.round(1000*w))
  }
  // Net flow through both matrix planes and the slots. Sign is positive aft.
  function volume(i){
   let sum=0;
   for(let j=0;j<ny;j++)for(let k=1;k<nz;k++){
    let a=i+j*nx+k*plane;
    if(mask[a]>1)sum+=sample(a)[0]
   }
   return 2*.056*.056*sum*speed/3.6
  }
  let core=across(86,true),outlet=across(105,true),arch=across(94,true);
  flux=core;
  // Total pressure sample just ahead of inlet; outlet static pressure in wake.
  function probe(i,j0,j1,k0,k1,total){
   let sum=0,n=0;
   for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++){
    let a=i+j*nx+k*plane;if(mask[a]===1)continue;
    let [u,v,w,c]=sample(a);sum+=c+(total?u*u+v*v+w*w:0);n++
   }
   return sum/Math.max(1,n)
  }
  let dp=.6125*(speed/3.6)**2*(probe(82,14,16,5,11,true)-probe(108,8,12,5,7,false));
  // Trilinear interpolation guarded by solid-voxel and port tests. Midpoint integration.
  let cache=new Map();
  function get(a){if(cache.has(a))return cache.get(a);let v=sample(a);cache.set(a,v);return v}
  function vector(x,y,z){
   if(x<1||x>=nx-2||y<0||y>=ny-1||z<.5||z>=nz-1)return;
   let a=Math.floor(x)+nx*Math.floor(y)+plane*Math.floor(z);if(mask[a]===1)return;
   x-=.5;y=Math.max(y-.5,0);z-=.5;
   let i=x|0,j=y|0,k=z|0,du=x-i,dv=y-j,dw=z-k,u=0,v=0,w=0;
   for(let l=0;l<8;l++){
    let b=i+(l&1)+nx*(j+((l>>1)&1))+plane*(k+(l>>2));
    if(mask[b]===1||((mask[b]>1)!==(mask[a]>1)&&i>=84&&i<106))continue;
    let weight=(l&1?du:1-du)*(l&2?dv:1-dv)*(l&4?dw:1-dw),r=get(b);
    u+=r[0]*weight;v+=r[1]*weight;w+=r[2]*weight
   }
   let m=Math.hypot(u,v,w);
   if(m>.0001)return [u/m,v/m,w/m,m,mask[a]>1]
  }
  function trace(x,y,z,kind,sign=1){
   let line=[],dist=0;
   for(let t=0;t<310;t++){
    let a=vector(x,y,z);if(!a||a[3]<(kind?.00012:.025))break;
    let d=sign*(kind?.31:.58),b=vector(x+a[0]*d/2,y+a[1]*d/2,z+a[2]*d/2);
    if(!b|| (x>=84&&x<107&&a[4]!==b[4]))break;
    line.push([x*56-1904,y*56,z*56,a[3],dist]);
    dist+=Math.abs(d)/Math.max(.06,a[3]);x+=b[0]*d;y+=b[1]*d;z+=b[2]*d;
    if(x>84&&x<107&&a[4]!== (mask[(x|0)+nx*(y|0)+plane*(z|0)]>1))break
   }
   if(line.length>4)traces.push([kind,line])
  }
  // Lagrangian passive tracers. Every fifth lattice step, use the most recent field.
  // Samples seeded ahead of the side inlet have their own counters. No attribution
  // to the inlet if a marker enters from the wake or a source inside the duct.
  const dt=(step-last)*U;
  if(step>=5&&step!==last){
   let wave=Math.floor((step-5)/180);
   if(wave>spawned){
    spawned=wave;
    function seed(x,y,z,src){
     particles.push({x,y,z,src,tag:0});
     if(src===1)hits[0]++;
    }
    for(let i=0;i<20;i++)for(let j=0;j<9;j++)seed(14+((i*3+j*5)%11)*1.5,.4+i*1.1,1.66+j*2.85,0);
    for(let i=0;i<8;i++)for(let j=0;j<6;j++)seed(80.25,13.55+i*.72,5.25+j*1.22,1);
    for(let i=0;i<5;i++)for(let j=0;j<7;j++)seed(59.3,14.4+i*.84,6+j*2.15,7);
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)seed(24.7,1.5+2.6*i,16.3+j*1.1,4);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)seed(32.4,.4+i*1.17,6.1+j*1.14,2);
   }
   let keep=[];
   for(let p of particles){
    let {x,y,z}=p,a=vector(x,y,z);
    if(!a){if(p.src===1)hits[5]++;continue}
    let h=dt*a[3]*.5,b=vector(x+a[0]*h,Math.abs(y+a[1]*h),z+a[2]*h);
    if(!b|| (x>=84&&x<107&&a[4]!==b[4])){if(p.src===1)hits[5]++;continue}
    p.reverse=b[0]<0;
    let xn=x+dt*b[0]*b[3],yn=Math.abs(y+dt*b[1]*b[3]),zn=z+dt*b[2]*b[3];
    let l=(xn|0)+nx*(yn|0)+plane*(zn|0),inside=mask[l]>1;
    if(xn<1||xn>=nx-2||yn>=ny-1||zn<.5||zn>=nz-1||mask[l]===1||
       (Math.min(xn,x)>=84&&Math.max(xn,x)<107&&a[4]!==inside)){
      if(p.src===1)hits[5]++;continue
    }
    if(p.src===1){
     if(!p.tag&&x<84&&xn>=84&&inside){p.tag=1;hits[1]++}
     if(p.tag===1&&mask[l]===2){p.tag=2;hits[2]++}
     if(p.tag===2&&x<94&&xn>=94&&inside){p.tag=3;hits[3]++}
     if(p.tag===3&&x<107&&xn>=107&&a[4]){p.tag=4;hits[4]++}
     if(p.tag<4&&x<107&&xn>=107&&!a[4]){hits[6]++;p.src=3}
    }
    Object.assign(p,{x:xn,y:yn,z:zn});keep.push(p)
   }
   particles=keep;last=step
  }
  if(step%15!==0&&step>120&&running)return;
  let points=particles.map(p=>[p.x*56-1904,p.y*56,p.z*56,p.src,p.tag,p.reverse]);
  let ys=density===1?[.5,4.5,8.5,12.5,15,17,19.5,22]:density===2?[.5,3.5,6.5,9.5,12,13.5,14.7,16,17.4,18.6,20,22]:Array.from({length:18},(_,i)=>.45+i*1.3);
  for(let y of ys)for(let z=1.65;z<26;z+=(density===1?3:density===2?2.45:1.75))trace(17,y,z,0);
  for(let y of [13.8,14.7,15.6,16.5,17.4,18.3,19.2])for(let z of [5.4,7,8.6,10.2,11.8])trace(78,y,z,3);
  for(let y of [13,14.5,16])for(let z of [6,8.5,10.5])trace(86.5,y,z,1);
  for(let y of [13.5,15.5])for(let z of [11.65,12.65,13.65,14.55])trace(94.5,y,z,1);
  for(let y of [9,10,11,12])for(let z of [5.2,6.1,7])trace(105.5,y,z,1);
  for(let y of [.5,2.6,4.7])for(let z of [6.3,7.5,8.5])trace(34.85,y,z,2);
  for(let y of [1,4.2,7.5,11,13,15.6])for(let z=16.5;z<=23;z+=.7)trace(93.7,y,z,4);
  for(let y=14.3;y<18.5;y+=1)for(let z=6;z<19;z+=2)trace(59.3,y,z,7);
  const stats={planes:[6,116,158].map(planeStats),speed,warm,raw:[volume(86),volume(94),volume(105)]};
  postMessage({step,stats,points,hits,flux,arch,outlet,dp,re:Math.round(U*(4100/56)/(.074/3)),traces,field:{velocity,pressure,vectors,x0:-1904,y:(idx+.5)*56,width:nx,height:nz,step:56}})
 }
 function loop(){
  if(!running)return;
  for(let t=0;t<5;t++)evolve();emit();
  if(step>=3600)running=false;
  if(running)clock=setTimeout(loop,5)
 }
 onmessage=e=>{
  let d=e.data;
  if(d.density)density=d.density;
  if(d.mask){mask=d.mask;seal()}
  if(d.speed)initialize(d.speed,d.state);
  if(d.slice!==undefined)sl=d.slice;
  clearTimeout(clock);running=!!d.run;
  if(running)loop();else emit()
 }
}
