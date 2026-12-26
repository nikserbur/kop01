// Reproducible checkpoint using the actual Web Worker kernel. Optional continuation:
// node src/warm.cjs 13500 6000  (only if an existing checkpoint is at step 6000).
const fs=require('node:fs'),vm=require('node:vm');
const m=fs.readFileSync('flow/mask.bin'),steps=+(process.argv[2]||13500),start=+(process.argv[3]||0);
const src=fs.readFileSync('src/tunnel.js','utf8');
if (!src.includes('function loop(){'))throw Error('worker entry');
const ctx={m,steps,start,initial:start?new Float32Array(new Uint8Array(fs.readFileSync('flow/start56.bin')).buffer):null,save(i,state,vol){
 console.log(i,vol.join(' '));
 if(i===steps||i%3000===0){
  fs.writeFileSync('flow/start56.bin.tmp',Buffer.from(state.buffer));
  fs.renameSync('flow/start56.bin.tmp','flow/start56.bin');
  fs.writeFileSync('flow/start56.json',JSON.stringify({iteration:i,speed:100,flow:vol}));
 }
}};
vm.runInNewContext(src.replace('function loop(){',`
 mask=m;seal();initialize(100,initial);
 for(let i=start+1;i<=steps;i++){
  evolve();
  if(i%300===0||i===steps)save(i,f,[86,94,105].map(x=>across(x,true)));
 }
 return;
 function loop(){`)+ ';windTunnel()',ctx);
