// Optional end-to-end check. Run from the project root against serve.py.
const fs=require('node:fs'),path=require('node:path');
const output=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'kop01-view-'));
console.log('Screenshots',output);
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=metal']});
 try{
 const read=file=>JSON.parse(require('fs').readFileSync('analysis/'+file+'.json')), F=read('pressure');
 const label=r=>Math.round(Math.abs(r.front))+' Н';
 const base='http://127.0.0.1:8768/?r=808';
 let p=await b.newPage({viewport:{width:1512,height:916}}),errors=[];
 p.setDefaultTimeout(75000);p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon')&&!e.text().includes('404'))errors.push(e.text().slice(0,200))});
 let shot=async n=>{await p.waitForTimeout(330);await p.screenshot({path:output+'/'+n+'.jpg',quality:94});console.log('OK',n)};
 let click=id=>p.locator('#'+id).click(),get=id=>p.locator('#'+id).innerText(),sel=(id,v)=>p.selectOption('#'+id,v);
 let set=(id,x)=>p.locator('#'+id).evaluate((o,x)=>{o.value=x;o.dispatchEvent(new Event('input'))},x);
 await p.goto(base+'&probe=profile#body');await p.locator('#profileScale text').first().waitFor();
 assert((await p.locator('#profileScale').textContent()).includes('1 254'));await shot('dimensions');await click('reset');await shot('hero');
 await click('mountView');await shot('swan');
 const heights=()=>p.evaluate(()=>['foilstand-1','aerofoil','ventedCover0','lip'].map(n=>scene.getObjectByName(n).getWorldPosition(new T.Vector3()).z));
 const before=await heights();await click('saddleView');await shot('bolt');await click('footView');await shot('foot');
 await click('railView');const after=await heights();assert.deepEqual(after.map((v,i)=>Math.round(v-before[i])),[620,620,620,0]);await shot('rail');await click('liftView');await shot('lift');
 await set('open',0);assert.deepEqual(await heights(),before);
 await click('quickForce');
 for(let version of ['slip7','road8','short8']){
  await sel('roadMode',version);
  for (let r of F[version]){
   await sel('shell',String(r.dx));assert((await get('forceRes')).includes(label(r)));
   assert.equal(await p.evaluate(()=>scene.getObjectByName('chinShort').visible),version==='short8');
   assert.equal(await p.evaluate(()=>scene.getObjectByName('throatTray').visible),version!=='short8');
  }
  if(version==='short8'){await sel('shell','32');await shot('shortForce');await click('noseView');await shot('chinShort')}
 }
 await set('forceSpeed',0);assert(!(await get('forceRes')).includes('↓'));await set('forceSpeed',200);console.log(await get('forceRes'));await set('forceSpeed',100);
 await sel('roadMode','road8');await shot('chinLong');await click('axleView');await shot('movingForce');
 await click('quickDuct');assert((await get('ductReport')).includes(F.road8[0].core.toFixed(5).replace('.',',')));await click('ductRotate');await shot('duct8');
 for(let key of Object.keys(read('duct_check'))){
   await sel('auditGrid',key);assert((await get('signedFlow')).includes(read('duct_check')[key][1].reverse_area_pct.toFixed(1).replace('.',',')+' %'));
 }
 await sel('ductSource',{index:0});await set('ductSpeed',0);assert((await get('ductReport')).includes('Покой'));await set('fanPa',260);assert((await get('ductReport')).includes('Вход → сопло'));
 await click('fanFlow');
 for(const key of ['fan8','short8','road8']){
  if(key!=='fan8')await sel('windVariant',key);
  await p.waitForFunction(k=>windFrame?.variant===k&&windFrame.rake,key);
  const a=await p.evaluate(()=>[windFrame.variant,windFrame.rake.out,windFrame.flux,scene.getObjectByName('chinShort').visible,document.getElementById('inputSpeed').disabled]);
  console.log(key,a);assert.equal(a[1],read('tracer_check'+(key==='road8'?'':'_'+key)).measures[1].out);
  assert.equal(a[2],F[key][0].core);assert.equal(a[3],key==='short8');assert.equal(a[4],key==='fan8');
  await shot(key+'Flow');await sel('windMode',{index:2});await p.waitForFunction(()=>activeSlice!=null);
  await sel('windMode',{index:1});
 }
 await click('dirView');await shot('realDirection');
 await sel('airEngine',{index:1});await p.waitForFunction(()=>document.querySelector('#liveStats').textContent.startsWith('Шаг'));console.log('online',await get('liveStats'));
 await click('study');
 for(const k of ['roof','screen','sill']){
  await sel('zoneSelect',k);
  for(const version of ['long6','road6','cut7','road7','road8']){
    await sel('zoneVersion',version);
    const v=F[version].find(d=>d.dx===32).zones[k].reverse;
    assert((await get('airhint')).includes((100*v).toFixed(1).replace('.',',')+' %'));
    const stat=await p.evaluate(()=>[activeSlice.f.y,activeSlice.f===zoneFields[document.querySelector('#zoneVersion').value][zoneDefs[document.querySelector('#zoneSelect').value].slice],document.querySelector('#zoneUI').hidden]);
    assert.deepEqual(stat,[k==='sill'?816:304,true,false])
  }
 }
 await click('fineGrid');
 for(const key of ['nose','wing','mount','short']){
  await sel('patchZone',key);
  for(const h of ['16','12','8']){
   await sel('patchStep',h);
   assert.equal(await p.evaluate(()=>activeSlice.f.step),+h);
  }
  await shot(key+'8');
 }
 await sel('patchKey','direction');await click('quickForce');
 for(const [probe,hash,selector,expected] of [
   ['mount','body','#mountTools'],['lift','body','#open','620'],['short','downforce','#roadMode','short8'],
   ['fan','flow','#windVariant','fan8'],['shortFlow','flow','#windVariant','short8'],
   ['short8','flow','#patchZone','short'],['wing8','flow','#patchZone','wing']
 ]){
   await p.goto(base+'&probe='+probe+'#'+hash);
   await p.locator(selector).waitFor();
   if(expected)assert.equal(await p.locator(selector).inputValue(),expected);
   if(selector==='#windVariant')await p.waitForFunction(k=>windFrame?.variant===k,expected);
   if(probe==='mount')await shot('launch');
 }
 console.log('errors',errors.slice(0,4));assert.equal(errors.length,0);
 }finally{await b.close()}
})()
