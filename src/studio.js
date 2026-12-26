// Procedural studio environment, trim and surface finishes. The actual component meshes come from CAD.
const stage=new T.Group();scene.add(stage);
function canvasTex(w,h,paint){
 const e=document.createElement('canvas');e.width=w;e.height=h;paint(e.getContext('2d'),w,h);
 const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;return t
}
const studio=canvasTex(1024,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h);
 for(let [x,v] of [[0,'#e1e6e9'],[.29,'#c6cacf'],[.4,'#59616b'],[.49,'#272e37'],[.52,'#86878a'],[1,'#c6c4be']])g.addColorStop(x,v);
 c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff';
 for(let j=0;j<4;j++){c.fillRect(35+j*264,82,191,30);c.fillRect(56+j*264,158,150,9);c.fillRect(38+j*264,180,13,53)}
});studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;scene.environmentIntensity=.41;
hemi.intensity=1.27;grid.material.transparent=true;grid.material.opacity=.17;
const shade=canvasTex(256,256,(c,w,h)=>{let g=c.createRadialGradient(128,128,22,128,128,128);g.addColorStop(0,'#080c11');g.addColorStop(.55,'rgba(14,17,19,.61)');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)});
function shadow(x,y,a,b,o){let sh=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:shade,transparent:true,opacity:o,depthWrite:false}));sh.position.set(x,y,0);stage.add(sh)}
shadow(2100,0,5900,2870,.6);for(let x of [700,3380])for(let s of [-1,1])shadow(x,790*s,1020,575,.94);
const cosmetics=new T.Group();scene.add(cosmetics)
const metal=new T.MeshStandardMaterial({color:0x9ca3a9,metalness:.89,roughness:.27}),tire=new T.MeshStandardMaterial({color:0x141619,roughness:.86}),softBlack=new T.MeshStandardMaterial({color:0x1d2126,roughness:.5,metalness:.26}),chrome=new T.MeshStandardMaterial({color:0xd9d4c9,metalness:.85,roughness:.19});
function trim(geo,mat,pos,rot=[0,0,0],group=cosmetics){let ob=new T.Mesh(geo,mat);ob.position.set(...pos);ob.rotation.set(...rot);group.add(ob);return ob}
const hpi=Math.PI/2,ring=(r,t=3)=>new T.TorusGeometry(r,t,8,90);
for(let s of [-1,1]){
 for(let [x,y] of [[cfg.front,cfg.track_f/2],[cfg.rear,cfg.track_r/2]]){
  for(let r of [209,216,259,271])trim(ring(r,1.3),tire,[x,s*(y+(x===700?102:127)),293],[hpi,0,0]);
  for(let t of (x===700?[87,95]:[110,114]))trim(ring(196,5),softBlack,[x,s*(y+t),293],[hpi,0,0]);
  trim(ring(68,3),softBlack,[x,s*(y+56),293],[hpi,0,0]);
  trim(ring(36,2.5),metal,[x,s*(y+76),293],[hpi,0,0])
  for(let i=0;i<14;i++){let a=i*Math.PI/7;trim(ring(21,2.8),softBlack,[x+141*Math.cos(a),s*(y+55),293+141*Math.sin(a)],[hpi,0,0])}
 }
 trim(ring(87,3.8),chrome,[5,603*s,359],[0,hpi,0]);
 let lens=trim(new T.SphereGeometry(82,40,28),new T.MeshStandardMaterial({color:0xddd8cc,roughness:.24,metalness:.79}),[10,s*603,359]);lens.scale.x=.17
 for(let j=-70;j<=70;j+=7){let z=2*Math.sqrt(80**2-j*j);trim(new T.BoxGeometry(1,2.6,z),chrome,[7-13*Math.sqrt(1-(j/82)**2),603*s+j,359])}
 for(let y of [578,709])for(let r of [17,26,34])trim(ring(r,1.55),r==34?metal:new T.MeshStandardMaterial({color:0x941616}),[4070,y*s,614],[0,hpi,0]);
 for(let z of [270,410,550])trim(new T.BoxGeometry(5,16,5),metal,[2215,s*756,z]);
 for(let x of [172,875])trim(ring(23,3),metal,[x,s*448,x==172?625:751],[.9,0,0]);
}
let strap=trim(new T.TorusGeometry(33,8,12,48),new T.MeshStandardMaterial({color:0xf8ae11}),[-108,-415,228],[0,hpi,0]);strap.scale.y=.66;
trim(new T.BoxGeometry(96,33,12),metal,[-38,-415,248]);
const tmesh=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#15171a';c.fillRect(0,0,w,h);c.strokeStyle='#4b4e53';c.lineWidth=2;for(let i=-128;i<=256;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i,0);c.lineTo(i-128,128);c.stroke()}});
tmesh.wrapS=tmesh.wrapT=T.RepeatWrapping;
for(let g of Object.keys(parts))for(let o of parts[g].children){
 let n=o.name,m=o.material;
 if(n.startsWith('meshEngine')){
   const weave=canvasTex(128,128,c=>{c.clearRect(0,0,128,128);c.lineWidth=4;c.strokeStyle='#323538';c.beginPath();for(let x=-128;x<=256;x+=32){c.moveTo(x,0);c.lineTo(x+128,128);c.moveTo(x,0);c.lineTo(x-128,128)}c.stroke()});
   weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.anisotropy=8;
   m.map=weave;m.alphaTest=.19;m.color.setHex(0xb7b9ba);m.roughness=.61;m.side=T.DoubleSide;
   let a=o.geometry.attributes.position,U=[];for(let i=0;i<a.count;i++)U.push(a.getY(i)/91,a.getX(i)/91);
   o.geometry.setAttribute('uv',new T.Float32BufferAttribute(U,2))
 }
 if(m.color.getHex()==0xca302b){
  o.material=new T.MeshPhysicalMaterial({color:0xe9190b,metalness:.06,roughness:.37,clearcoat:.27,clearcoatRoughness:.31,side:T.DoubleSide});
 }
 if(g=='glass'||n.startsWith('window')){m.color.set(0x395066);m.roughness=.18;m.opacity=n.includes('roof')?.48:.29;m.metalness=.34;m.depthWrite=false}
 if(n.startsWith('slat'))o.material=softBlack;
 if(n.includes('_rim')||n.includes('_steel'))o.material=softBlack;
 if(n.includes('tyre'))o.material=tire;
 if(n.startsWith('mesh_')||n=='tailmesh'){
  let a=o.geometry.attributes.position,U=[];
  for(let i=0;i<a.count;i++){U.push(a.getY(i)/144,(n=='tailmesh'?a.getZ(i):a.getX(i))/144)}
  o.geometry.setAttribute('uv',new T.Float32BufferAttribute(U,2));m.map=tmesh;m.roughness=.74;m.needsUpdate=true
 }
 if(g=='panels'||g=='cabin'||g=='lid')for(let e of o.children)e.material.opacity=n.includes('fillet')?0:.1;
}
function studioView(i){
 stage.visible=[0,1,7,8,9].includes(i);cosmetics.visible=[0,1,9].includes(i);grid.visible=![0,1,9].includes(i);
 if(i===0)pose(-5150,-4490,640,[1820,0,510]);
 if(i===1)pose(4230,-4940,2360,[2490,0,792]);
 if(i===12)pose(-2540,-3120,1840,[2570,0,441]);
 if(i===13)pose(-3200,-1710,851,[170,0,376]);
 if(i===14)pose(1062,-2020,1440,[2662,240,433]);
 if(i===15)pose(-3360,-5910,2480);
}
const styled=new T.Group();cosmetics.add(styled);
const lacquer=new T.MeshPhysicalMaterial({color:0xe51a0e,metalness:.07,roughness:.28,clearcoat:.6,clearcoatRoughness:.22,side:T.DoubleSide});
const linerMat=new T.MeshStandardMaterial({color:0x11151b,side:T.DoubleSide,roughness:.89});
outerSkin((name,m,pts,indices)=>{
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setIndex(indices);geom.computeVertexNormals();
 let o=trim(geom,m==='paint'?lacquer:linerMat,[0,0,0],[0,0,0],styled);o.name='Skin_'+name
},cfg);
function setSkin(){
 let use=$('surface').checked;
 styled.visible=use;
 for(let o of parts.wheelair?.children||[])if(/^stud(L|R)(158|325)/.test(o.name))o.visible=!use;
 bodyTrim.visible=use;
 for(let o of parts.fixtures.children)if(/(door|arch|hinge|sill|outer_scoop)/.test(o.name))o.visible=!use;
 for(let o of parts.supports.children)if(/hinge/.test(o.name))o.visible=!use;
 for(let ob of parts.cabin.children)if(/^(pan|back|wing|belt)/.test(ob.name))ob.visible=!use;
 cabinLook.visible=use;
 let el=$('stylebox');el.hidden=mode!==0&&mode!==1;
 for(let obj of parts.panels.children){
  if(obj.name==='chinShort'){obj.visible=false;continue}
  if(/^(archDuct|liner.*700|chin|returnPanel|returnBelt|front_arch|rear_arch|fillet_|ridge|cap-?1_|haunch|bonnet|door|beltline|stem|mirror|pull|cheek|windowFrame|exit|vent_|bar|sill|rear_skirt|scoop_|outer_scoop|throat|aft_return|duct)/.test(obj.name))obj.visible=!use;
 }
 for(let obj of parts.cooling.children)if(obj.name.startsWith('inlet_mouth'))obj.visible=!use;
 draw()
}
$('surface').onchange=setSkin;

