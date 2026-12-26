const fs=require('node:fs'),path=require('node:path');
const cfg=require('../params.json');
let first=1,lines=['# K01 / exterior appearance only, mm'];
function emit(name,mat,p,t){
 lines.push('g '+name);
 for(let i=0;i<p.length;i+=3)lines.push('v '+p.slice(i,i+3).map(v=>v.toFixed(3)).join(' '));
 for(let i=0;i<t.length;i+=3)lines.push('f '+t.slice(i,i+3).map(v=>v+first).join(' '));
 first+=p.length/3;
}
eval(fs.readFileSync(path.join(__dirname,'body.js'),'utf8')+';outerSkin(emit,cfg)');
fs.writeFileSync(path.join(__dirname,'../cad/Surface.obj'),lines.join('\n')+'\n');
