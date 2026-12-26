// Run the actual browser tracer on the published 32 mm volume, without a renderer.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const cp=require('node:child_process');
const test=process.argv[2]||'road8';
assert(['road8','fan8','short8','long9'].includes(test));
const buf=test!=='road8'?require('node:zlib').gunzipSync(fs.readFileSync('flow/'+test+'.gz')):cp.execFileSync('.venv/bin/python',['-c',"import sys;sys.path.insert(0,'src');import field_pack;sys.stdout.buffer.write(field_pack.pack())"],{maxBuffer:12e6});
const state=new Int16Array(new Uint8Array(buf).buffer);
let measures=[],frames=0;
const ctx={setTimeout:()=>{},clearTimeout:()=>{},postMessage(d){
 for(const [kind,path] of d.traces||[]){
  assert(path.every(pt=>pt.every(Number.isFinite)));
  if(kind===6){
   assert(path[0][0]===2590 && path.at(-1)[0]>=4088);
   assert(path.every((pt,j)=>!j||pt[4]>path[j-1][4]));
  }
 }
 assert(d.points.every(pt=>pt.slice(0,5).every(Number.isFinite)));
 assert(d.hits.slice(1,5).every((n,i)=>n<=d.hits[i]));
 frames++;
},state,save:r=>measures.push(r)};
let source=fs.readFileSync('src/advection.js','utf8');
vm.runInNewContext(source.replace(' function paths(){', ' data=state;for(const step of [10,5,2.5])save({step,...checkPaths(step)}); function paths(){')+';meanTunnel()',ctx);
ctx.onmessage({data:{state,planes:[null],density:2,params:{speed:100},slice:0,run:true}});
for(let i=0;i<6;i++)ctx.onmessage({data:{run:true}});
for(const m of measures)assert(m.total===1248&&m.core>=m.arch&&m.arch>=m.out&&m.out>0&&m.fastest>0);
console.log(measures);
fs.writeFileSync('analysis/tracer_check'+(test==='road8'?'':'_'+test)+'.json',JSON.stringify({measures,frames},null,2));
