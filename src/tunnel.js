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
 function initialize(v){
  step=0;U=v*.00036;
  let init=wt.map((w,q)=>w*(1+3*U*dx[q]+4.5*(U*dx[q])**2-1.5*U*U));
  for(let i=0;i<N;i++)for(let q=0;q<19;q++)g[19*i+q]=f[19*i+q]=init[q]
 }
 function evolve(){
  const om=1/.574;
  for(let k=1;k<nz-1;k++)for(let j=0;j<ny-1;j++){
   let start=k*plane+j*nx;
   for(let l=start+1;l<start+nx-1;l++){
    if(mask[l]===1)continue;
    let rho=0,u=0,v=0,w=0,h=l*19;
    for(let q=0;q<19;q++){
     let a=l-offset[q],r=q;if(!j&&dy[q]===1){a+=nx;r=flip[q]}
     let x=mask[a]===1?f[h+opp[q]]:f[19*a+r];
     tmp[q]=x;rho+=x;u+=dx[q]*x;v+=dy[q]*x;w+=dz[q]*x
    }
    u/=rho;v/=rho;w/=rho;
    if(mask[l]===2){let t=1/(1+56/46*Math.sqrt(u*u+v*v+w*w)/om);u*=t;v*=t;w*=t}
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
 function emit(){
  let idx=[0,10,14,19][sl],velocity=[],pressure=[],vectors=[],traces=[],flux=0;
  const val=n=>Math.max(0,Math.min(254,Math.round(n*254)));
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
   let a=i+nx*idx+plane*k,[u,v,w,c]=sample(a),solid=mask[a]===1;
   let mag=Math.hypot(u,v,w);
   if(!Number.isFinite(mag)||mag>5){running=false;postMessage({error:true});return}
   velocity.push(solid?255:val(mag/1.6));pressure.push(solid?255:val((c+1.5)/3));vectors.push(Math.round(1000*u),Math.round(1000*w))
  }
  for(let j=14;j<=16;j++)for(let k=5;k<12;k++)flux+=sample(76+j*nx+k*plane)[0]*.056**2;
  for(let j of [0,6,14,18,21])for(let k of [3,7,11,15,19,23,27,31]){
   let x=8.5,y=j+.5,z=k+.5,line=[];
   for(let t=0;t<310;t++){
    if(x<1||x>=nx-2||y>=ny-1||z<1||z>=nz-1)break;
    let a=Math.floor(x)+nx*Math.floor(Math.abs(y))+plane*Math.floor(z);if(mask[a]===1)break;
    let [u,v,w]=sample(a),m=Math.hypot(u,v,w);
    if(!(m>.035))break;
    line.push([x*56-1904,y*56,z*56,m]);x+=u*.6/m;y+=v*.6/m;z+=w*.6/m
   }
   if(line.length>6)traces.push(line)
  }
  postMessage({step,flux,re:Math.round(U*(4100/56)/(.074/3)),traces,field:{velocity,pressure,vectors,x0:-1904,y:(idx+.5)*56,width:nx,height:nz,step:56}})
 }
 function loop(){
  if(!running)return;
  for(let t=0;t<5;t++)evolve();emit();
  if(step>=3600)running=false;
  if(running)clock=setTimeout(loop,5)
 }
 onmessage=e=>{
  let d=e.data;
  if(d.mask)mask=d.mask;
  if(d.speed)initialize(d.speed);
  if(d.slice!==undefined)sl=d.slice;
  clearTimeout(clock);running=!!d.run;
  if(running)loop();else emit()
 }
}
