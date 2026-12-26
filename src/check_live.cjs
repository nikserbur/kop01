// Exercise the same worker functions in Node. No visualization code, clamps or filtering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('src/tunnel.js','utf8');
const read=f=>fs.readFileSync('flow/'+f);
const report={};
function run(test,opts={}){
 const ctx={...opts,result:value=>Object.assign(report,value)};
 vm.runInNewContext(src.replace('function loop(){',test+'\n return;function loop(){')+';windTunnel()',ctx);
}
run(`
 mask=new Uint8Array(N);seal();initialize(100);
 for(let i=0;i<60;i++)evolve();
 let emptyMax=0;
 for(let a=0;a<N;a++){const [x,y,z]=sample(a);emptyMax=Math.max(emptyMax,Math.hypot(x-1,y,z))}
 result({emptyMax});
`);
run(`
 // Planar Couette flow: moving road u/U=1, stationary plate at k=5.
 // Prescribe the far-profile only on the two remote reservoir boundaries.
 mask=new Uint8Array(N);mask.fill(1,5*plane);seal();initialize(100);
 for(let k=0;k<5;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  if(i && j<ny-1)continue;
  const u=U*(1-(k+.5)/5);
  for(let q=0;q<19;q++){
   const ix=(i+nx*j+plane*k)*19+q,v=u*dx[q];
   f[ix]=g[ix]=wt[q]*(1+3*v+4.5*v*v-1.5*u*u)
  }
 }
 for(let i=0;i<1250;i++)evolve();
 const profile=Array.from({length:5},(_,k)=>sample(110+nx*8+plane*k)[0]);
 result({profile,couetteMax:Math.max(...profile.map((u,k)=>Math.abs(u-(1-(k+.5)/5))))});
`);
console.log(report);
assert(report.emptyMax<1e-4);
assert(report.couetteMax<.01);
const checkpoint=JSON.parse(read('start56.json'));
run(`
 mask=m;seal();initialize(100,initial);
 function rate(i){return across(i,true)}
 function stored(){
  let sum=0;
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=87;i<=105;i++){
   let l=k*plane+j*nx+i;if(mask[l]<2)continue;
   for(let q=0;q<19;q++)sum+=f[19*l+q]
  }
  return sum*2*.056**2/U*speed/3.6
 }
 let net=0,s0=stored();let samples=[];
 for(let i=0;i<=120;i++){
  if(i%30===0)samples.push([i,rate(86),rate(94),rate(105)]);
  if(i===120)break;
  net+=rate(86)-rate(105);evolve()
 }
 const residual=(stored()-s0-net)/120;
 let planes=[6,116,158].map(planeStats);
 result({samples,planes,residual});
`,{m:read('mask.bin'),initial:new Float32Array(new Uint8Array(read('start56.bin')).buffer)});
console.log(report.samples,report.planes,report.residual);
assert(report.planes.every(p=>p.mean>0));
assert(report.planes[0].reverse===0 && report.planes[2].reverse===0);
assert(Math.abs(report.residual)<1e-5);
const first=report.samples[0].slice(1);
assert(first.every(x=>x>0));
assert((Math.max(...first)-Math.min(...first))/Math.max(...first)<.05);
assert(first.every((x,j)=>Math.abs(x-checkpoint.flow[j])<1e-10));
report.iteration=checkpoint.iteration;
fs.writeFileSync('analysis/worker.json',JSON.stringify(report,null,2));
