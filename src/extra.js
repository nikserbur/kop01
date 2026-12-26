const lines=/*LINES*/,massItems=/*WEIGHT*/;
let stream=new T.Group();scene.add(stream);
const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.86});
function velocity(v){return new T.Color().setHSL(Math.max(.01,Math.min(.63,.61-(v-.42)*.76)),.8,.43)}
for(let row of lines.filter(l=>[0,862,1030].includes(l[0][1])))for(let s of (row[0][1]===0?[1]:[-1,1])){
 let coords=[],colors=[];
 for(let [x,y,z,v] of row){coords.push(x,s*y,z);colors.push(...velocity(v).toArray())}
 let buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(coords,3));buf.setAttribute('color',new T.Float32BufferAttribute(colors,3));stream.add(new T.Line(buf,mat));
}
lines.splice(0,lines.length,...lines.filter(l=>[0,862,1030].includes(l[0][1])));
let flowDots=new T.BufferGeometry(),dotsA=new Float32Array(lines.length*2*3);flowDots.setAttribute('position',new T.BufferAttribute(dotsA,3));
let dots=new T.Points(flowDots,new T.PointsMaterial({color:0x154374,size:3.6,sizeAttenuation:false}));dots.frustumCulled=false;stream.add(dots);
let phase=lines.map((l,i)=>Math.random()*(l.length-1)),clock0=0;
function advance(ms){if(!stream.visible)return;let dt=Math.min(.05,(ms-clock0)/1000);clock0=ms;
 lines.forEach((row,i)=>{let ix=Math.floor(phase[i]),a=row[ix],b=row[ix+1]||a;let frac=phase[i]-ix;for(let j=0;j<3;j++){let v=a[j]+(b[j]-a[j])*frac;dotsA[6*i+j]=v;dotsA[6*i+3+j]=j==1?-v:v}phase[i]=(phase[i]+dt*24*a[3])%(row.length-1)});
 flowDots.attributes.position.needsUpdate=true;draw();airTimer=requestAnimationFrame(advance)}
const cg=new T.Group();scene.add(cg);
function marker(a,b,r,color){let u=new T.Vector3(...a),d=new T.Vector3(...b).sub(u);let obj=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),14),new T.MeshBasicMaterial({color}));obj.position.copy(u.addScaledVector(d,.5));obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());cg.add(obj)}
marker([0,-880,0],[0,880,0],10,0x0b7d77);marker([0,0,-440],[0,0,800],9,0x0b7d77);
const globe=new T.Mesh(new T.SphereGeometry(69,26,24),new T.MeshBasicMaterial({color:0xe35224}));cg.add(globe);
function weights(){
 let occ=+$('crew').value,bx=+$('bat').value,pack=massItems.map(row=>row.slice());pack.find(v=>v[0].includes('АКБ'))[2]=bx;
 let mass=pack.reduce((t,v)=>t+v[1],0)+80*occ, x=(pack.reduce((t,v)=>t+v[1]*v[2],0)+80*occ*1815)/mass;
 let r=(x-cfg.front)/(cfg.rear-cfg.front),f=1-r;
 $('balance').innerHTML='<div style="width:'+100*f+'%"></div>';$('frac').textContent=(f*100).toFixed(1)+'%  /  '+(r*100).toFixed(1)+'%';$('static').textContent=(f*mass).toFixed(0)+' кг спереди  ·  '+(r*mass).toFixed(0)+' кг сзади';
 cg.position.set(x,occ==1?-80*330/mass:0,cfg.cg_z);if(parts.battery)parts.battery.position.x=mode==8?bx-578:0;
 let z=res.loads[+$('case').value],delta=z[1]*cfg.cg_z/(cfg.rear-cfg.front),l=mass*9.81,front=l*(f-delta),rear=l-front,dy=l*cfg.cg_z*z[2],d1=dy*.45/cfg.track_f,d2=dy*.55/cfg.track_r;
 // Equal left/right component masses except for an optional driver 330 mm left of center.
 let left=occ==1?80*9.81*330:0,ratio=(1815-cfg.front)/(cfg.rear-cfg.front);d1-=left*(1-ratio)/cfg.track_f;d2-=left*ratio/cfg.track_r;
 $('wheel').innerHTML=[front/2-d1,front/2+d1,rear/2-d2,rear/2+d2].map((v,i)=>'<div>'+['Перед. лев.','Перед. прав.','Зад. лев.','Зад. прав.'][i]+'<strong>'+Math.round(v).toLocaleString('ru')+'</strong></div>').join('');
 $('help').textContent=mass+' кг · Xцм '+Math.round(x)+' мм · '+z[1]+' g продольно, '+z[2]+' g влево.';
 $('last').textContent=bx>578?'АКБ сзади только для сравнения.':'Модель без прижима, высота ЦМ 460 мм принята условно.';draw()
}
const all='panels extractor wheelair hvac glazing frame rear links wheels drive lid cabin floor glass battery fixtures pipes clips cooling lighting tank supports';
views[0][2]='Силуэт GT40 · база 2 680 · днище 145 · бампер 96 мм';
views[3][2]='Два места · наклон от вертикали 51° · шаблон шлема Ø300';
views[0][1]=views[1][1]=all;views[2][1]+=' fixtures';views[4][1]+=' rear links battery cooling tank supports lighting';views[5][1]='frame rear';
views.push(['Корма','rear','Единая рама · задние раскосы'],['Подвеска','links wheels frame rear','Шины 205 и 255 мм · колея 1 555 и 1 710 мм'],['Развесовка','frame rear wheels drive battery cabin','Центр масс и аккумулятор'],['Поток',all,'Обтекание · R9 L'],['Магистрали','frame rear pipes clips battery drive','Трассы и опоры'],['Крепёж','frame rear fixtures clips supports lighting','Крепёж по группам']);
views.push(['Охлаждение','cooling pipes','Два радиатора в боковых каналах'],['Оптика','lighting','Опоры фар и задних фонарей'],['Бак','tank','Контейнер · 20 л · проверка размещения'],['Стенд','', 'Подвеска · 7 степеней свободы'],['Кручение','', 'Рама · МКЭ · линейный отклик']);
function extra(i){if(i!==24&&ductView.visible)channelScreen(i);if(i!==9){haltWind();ctl.enableRotate=true;for(let g of ['cooling','extractor'])for(let o of parts[g].children)o.visible=true}
 studioView(i);setupLab(i);setSkin();
 $('linepanel').hidden=i!=10;
 for(let g of ['pipes','clips'])for(let o of parts[g].children)o.visible=true;
 if(i==10)routeView();
 if(i==12)for(let o of parts.pipes.children)o.visible=o.name.startsWith('Cool');
 stream.visible=i==9;cg.visible=i==8;
 flowPlane.visible=false;
 $('flowinfo').hidden=i!=9;$('split').hidden=true;
 $('move').value=0;
 if(parts.rear)parts.rear.position.x=+$('move').value;
 if(i==9)paintFlow();
 if(i==6)pose(2490,-3300,1950,[3100,0,574]);
 if(i==8)pose(-1300,-7800,3150);
 if(i==7)pose(-2200,-2200,1400,[720,-190,370]);
 weights();display(i)
}
$('crew').onchange=$('bat').onchange=weights;
const paths=/*PATHS*/;
const ru=['ОЖ · горячая Л','ОЖ · холодная Л','Тормоз · передний левый','Тормоз · задний левый','ОЖ · горячая П','ОЖ · холодная П','Тормоз · передний правый','Тормоз · задний правый','Бензин · подача','Бензин · обратка','Силовой кабель АКБ','Трос КПП','Масло · подача','Масло · слив','Вентиляция бака','Проводка · фара Л','Проводка · фонари Л','Проводка · фара П','Проводка · фонари П'];
$('circuit').add(new Option('Все трассы',''));
paths.forEach(([key],j)=>$('circuit').add(new Option(ru[j],key)));
function routeView(recenter=true){
 let key=$('circuit').value,info=paths.find(r=>r[0]==key),solo=$('isolate').checked;
 for(let g of ['frame','rear','battery','drive','tank','lighting','cooling'])parts[g].visible=!solo;
 for(let g of ['pipes','clips'])for(let ob of parts[g].children){
   ob.visible=!key||ob.name==key||ob.name==key+'_clips'||(!solo&& !paths.some(r=>ob.name.startsWith(r[0])));
 }
 let n=info?[info]:paths,len=n.reduce((s,r)=>s+r[2],0),clips=n.reduce((s,r)=>s+r[5],0);
 $('routeinfo').textContent=(info?'Ø '+info[1]+' мм':paths.length+' трасс')+' · '+(len/1000).toFixed(2).replace('.',',')+' м · Хомуты '+clips;
 if(recenter){
 let center=info?info[6]:[1770,0,340], d=info?Math.max(1240,info[7]*2.05):7600;
 pose(-.26*d,-.47*d,.83*d,center);
 }
 draw()
}
$('circuit').onchange=()=>routeView();$('isolate').onchange=()=>routeView(false);
const codes=['body','motor','cabin','fit','chassis','frame','back','suspension','mass','flow','lines','mounts','cool','lights','fuel','rig','torsion'];
function openLink(){show(Math.max(0,codes.indexOf(location.hash.slice(1))))}
window.addEventListener('hashchange',openLink);
