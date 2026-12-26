// Paddock garage wall, environment reflection and small details. No photographs are used for geometry.
const wallSet=new T.Group();scene.add(wallSet);
const shutter=canvasTex(1536,768,(c,w,h)=>{
 c.fillStyle='#827e76';c.fillRect(0,0,w,h);
 for(let y=0;y<768;y+=28){let gr=c.createLinearGradient(0,y,0,y+28);
 for(let [t,col] of [[0,'#44423f'],[.11,'#767677'],[.25,'#afaead'],[.87,'#a6a4a2'],[1,'#686664']])gr.addColorStop(t,col);
 c.fillStyle=gr;c.fillRect(0,y,w,28)}
 let image=c.getImageData(0,0,w,h);for(let i=0;i<image.data.length;i+=4){let a=(Math.random()-.5)*12;for(let j=0;j<3;j++)image.data[i+j]+=a}c.putImageData(image,0,0)
 let shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#16161bb0');shade.addColorStop(.24,'#171b2200');shade.addColorStop(.96,'#14182206');shade.addColorStop(1,'#14182272');c.fillStyle=shade;c.fillRect(0,0,w,h)
});
const plaster=new T.MeshStandardMaterial({color:0x92908b,roughness:.98});
for(let i=-5;i<6;i++){
 let X=i*4850+1900;
 trim(new T.PlaneGeometry(4820,2890),new T.MeshStandardMaterial({map:shutter,roughness:.88}),[X,5200,1440],[Math.PI/2,0,0],wallSet);
 trim(new T.BoxGeometry(203,283,3420),plaster,[X-2425,5080,1695],[0,0,0],wallSet);
 trim(new T.BoxGeometry(4850,454,194),plaster,[X,4990,2920],[0,0,0],wallSet)
}
const lensMap=canvasTex(384,384,(c,w,h)=>{
 let gr=c.createLinearGradient(0,0,0,h);for(let [f,col] of [[0,'#353435'],[.22,'#ae9983'],[.45,'#655749'],[.49,'#292824'],[.66,'#eee4c6'],[.85,'#aaa291'],[1,'#312c29']])gr.addColorStop(f,col);
 c.fillStyle=gr;c.fillRect(0,0,w,h);
 for(let x=0;x<w;x+=11){c.fillStyle='#fff9e584';c.fillRect(x,0,2,h);c.fillStyle='#241f1547';c.fillRect(x+5,0,2,h)}
 for(let y=25;y<h;y+=48){c.fillStyle='#ffffff43';c.fillRect(0,y,w,4)}
 c.fillStyle='#fff8e59c';c.beginPath();c.ellipse(137,90,65,21,-.37,0,7);c.fill()
});
for(let s of [-1,1]){
 let lens=trim(new T.CircleGeometry(81,80),new T.MeshBasicMaterial({map:lensMap,toneMapped:false}),[-29,603*s,359],[Math.PI/2,-Math.PI/2,0],bodyTrim);
 trim(ring(82,5),chrome,[-24,603*s,359],[0,Math.PI/2,0],bodyTrim);
 
 roundedPart(bodyTrim,[2066,s*773,184],[1520,40,67],10,lacquer);
 roundedPart(bodyTrim,[1177,s*672,455],[297,8,508],3,seal);
 roundedPart(bodyTrim,[1316,s*738,455],[12,129,509],5,seal);
 for(let z of [330,510]){
  roundedPart(bodyTrim,[1195,s*756,z],[235,165,6],2.7,softBlack);
  pathGeo(bodyTrim,[[1078,s*838,z],[1176,s*835,z],[1312,s*800,z]],4,metal);
 }
 roundedPart(bodyTrim,[1187,s*791,209],[298,134,25],10,seal);
 for(let k=0;k<4;k++){
  let t=k*Math.PI/2;trim(new T.CylinderGeometry(11,11,14,6),chrome,[700+49*Math.cos(t),s*(cfg.track_f/2+77),293+49*Math.sin(t)],[0,0,0],bodyTrim);
  trim(new T.CylinderGeometry(11,11,14,6),chrome,[3380+49*Math.cos(t),s*932,293+49*Math.sin(t)],[0,0,0],bodyTrim)
 }
 for(let [x,y] of [[cfg.front,cfg.track_f/2],[cfg.rear,cfg.track_r/2]]){
  for(let i=0;i<72;i++){
   let a=i*Math.PI/36;trim(new T.BoxGeometry(4,x===700?176:227,3),tire,[x+292*Math.cos(a),s*y,293+292*Math.sin(a)],[0,-Math.PI/2-a,.18*Math.sin(i)],bodyTrim)
  }
 }
 const screen=(x,y,lift)=>[x,s*y,744+(x-950)*391/645+lift];
 pathGeo(bodyTrim,[screen(974,44,7),screen(986,304,7),screen(1000,574,7)],5.2,seal);
 pathGeo(bodyTrim,[screen(955,565,9),screen(971,451,16),screen(986,304,15)],4.4,softBlack);
 trim(new T.CylinderGeometry(11,11,9,16),softBlack,screen(955,565,6),[Math.PI/2,.545,0],bodyTrim);
 roundedPart(bodyTrim,[3949,s*838,508],[160,145,111],26,lacquer);
}
pathGeo(bodyTrim,[[950,-706,744],[950,0,744],[950,706,744]],5,seal);
for(let ob of cosmetics.children){
 if(ob.geometry?.type==='SphereGeometry'||(ob.geometry?.type==='BoxGeometry'&&Math.abs(ob.position.y)>500&&ob.position.x<18))ob.visible=false
}
for(let obj of parts.panels.children){
 if(obj.name.startsWith('slat'))obj.material=new T.MeshStandardMaterial({color:0x141418,metalness:.18,roughness:.68});
 if(obj.name.startsWith('tail')&&obj.material.color.getHex()===0xff3e1a)obj.material=new T.MeshStandardMaterial({color:0xba1013,metalness:.43,roughness:.21});
}
for(let group of [parts.panels,styled,bodyTrim])group.traverse(o=>{if(o.isMesh&&o.material.isMeshPhysicalMaterial){
 o.material.color.setHex(0xe10c0c);o.material.clearcoat=.24;o.material.clearcoatRoughness=.36;o.material.roughness=.45;o.material.specularIntensity=.17
}});
hemi.intensity=.73;scene.children.filter(o=>o.isDirectionalLight).forEach((o,j)=>o.intensity=j?.65:1.14);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.domElement.style.filter='contrast(1.1) saturate(1.12)';
// Curved fiberglass brow, full-height front vent returns, black perimeter seals.
for(let s of [-1,1]){
 // Separate wheel shoulders with inset, tapered light covers.
 const cov=new T.MeshPhysicalMaterial({color:0xbfe5f1,roughness:.18,metalness:.1,transparent:true,opacity:.085,clearcoat:1,depthWrite:false,side:T.DoubleSide});
 let lensCover=trim(new T.SphereGeometry(1,44,28),cov,[4,s*603,406],[0,0,0],bodyTrim);
 lensCover.scale.set(58,127,148);
 lensCover.position.x=-34;lensCover.rotation.y=.48;
 const surround=trim(new T.SphereGeometry(1,44,28),softBlack,[24,s*603,406],[0,.37,0],bodyTrim);
 surround.scale.set(9,124,133);surround.rotation.y=.04;surround.position.x=21;
 pathGeo(bodyTrim,[[27,s*469,504],[-37,s*459,409],[-83,s*486,305],[-95,s*542,277],[-95,s*668,277],[-74,s*718,315],[-14,s*731,456],[27,s*702,524]],3.5,lacquer);

 pathGeo(bodyTrim,[[28,s*473,540],[106,s*493,567],[262,s*518,621],[427,s*542,665],[693,s*558,734],[906,s*562,739]],2,seal);

 pathGeo(bodyTrim,[[-79,s*447,265],[-60,s*447,309],[-14,s*448,421],[26,s*449,512]],8,lacquer);
 roundedPart(bodyTrim,[1319,s*798,460],[30,31,514],12,lacquer);
 roundedPart(bodyTrim,[1189,s*781,737],[300,221,36],12,lacquer);
 roundedPart(bodyTrim,[2853,s*875,765],[115,232,26],12,lacquer);
 const meshPattern=tmesh.clone();meshPattern.repeat.set(2,4);meshPattern.needsUpdate=true;
 trim(new T.PlaneGeometry(228,410),new T.MeshStandardMaterial({color:0x232e36,map:meshPattern,transparent:true,opacity:.73,alphaTest:.17,side:T.DoubleSide}),[2870,s*869,473],[Math.PI/2,-Math.PI/2,0],bodyTrim);
 pathGeo(bodyTrim,[[2795,768*s,249],[2795,766*s,472],[2795,768*s,714]],7,seal);
 roundedPart(bodyTrim,[1129,s*604,741],[321,158,26],12,lacquer);
 for(let o of bodyTrim.children)if(Math.abs(o.position.y)===603&&o.position.x<6)o.position.z=405;
 for(let o of cosmetics.children)if(Math.abs(o.position.y)===603&&o.position.x<6)o.position.z=405;
}
for(let i=0;i<10;i++)roundedPart(bodyTrim,[29,0,276+i*24],[9,904,5],2,new T.MeshStandardMaterial({color:0x151619,metalness:.28,roughness:.62}));
const getStyleChoice=()=>nativeLook.checked;
function faceParts(on){
 for(let o of parts.panels.children){
  if(/^(grille|slat|nose_mask|tailcorner|transom|tail_under|headlamp_|bonnetBridge|bar|vent_|exit)/.test(o.name))o.visible=!on
 }
 for(let o of parts.lighting.children)o.visible=!on||!parts.panels.visible;
 for(let o of cosmetics.children)if(o.geometry?.type==='BoxGeometry'&&o.position.x<11)o.visible=false;
}

for(let s of [-1,1]){
 roundedPart(bodyTrim,[56,532*s,382],[9,402,252],4,seal);
 roundedPart(bodyTrim,[55,0,287],[9,668,71],3,seal);
 roundedPart(bodyTrim,[55,0,505],[10,678,12],4,seal);
 roundedPart(bodyTrim,[4016,s*809,421],[72,116,172],30,lacquer);

 for(let y of [578,709]){
  trim(new T.CylinderGeometry(48,48,20,48),seal,[4063,s*y,614],[0,0,Math.PI/2],bodyTrim);
  let glassTail=new T.MeshPhysicalMaterial({color:0xb90908,metalness:.18,roughness:.24,clearcoat:1,emissive:0x490202});
  trim(new T.CylinderGeometry(43,43,23,48),glassTail,[4073,s*y,614],[0,0,Math.PI/2],bodyTrim);
  for(let r of [14,22,32,40])trim(ring(r,1.5),glassTail,[4085,s*y,614],[0,hpi,0],bodyTrim)
 }
 pathGeo(bodyTrim,[[953,s*709,744],[1585,s*618,1128],[1700,s*610,1164],[2230,s*612,1164],[2320,s*611,1144]],10,lacquer);
 pathGeo(bodyTrim,[[950,s*706,744],[1595,s*611,1135],[1690,s*611,1174],[2245,s*611,1174],[2330,s*611,1155]],4.5,seal);
 pathGeo(bodyTrim,[[1329,788*s,210],[1341,787*s,207],[2201,788*s,208],[2210,790*s,218]],3,seal);
}

roundedPart(bodyTrim,[4064,0,615],[17,76,58],7,new T.MeshStandardMaterial({color:0xff2e0d,emissive:0x8e0804}));
for(let o of parts.glass.children)if(o.name==='windshield'||o.name.startsWith('sideglass')||o.name.startsWith('rear_quarter')){o.material.color.setHex(0x687078);o.material.opacity=.215}
for(let o of parts.lid.children)if(o.name.startsWith('louvre'))o.material=softBlack;
for(let o of parts.lid.children)if(o.name.startsWith('ventedCover'))o.material=softBlack;

// Flush header band and returning corner of the wraparound screen.
pathGeo(bodyTrim,[[1590,-612,1138],[1610,0,1148],[1590,612,1138]],13,lacquer);
pathGeo(bodyTrim,[[2320,-610,1149],[2320,0,1151],[2320,610,1149]],11,lacquer);
for(let s of [-1,1]){
 pathGeo(bodyTrim,[[975,s*692,757],[1250,s*649,915],[1595,s*607,1126]],6,seal);
 pathGeo(bodyTrim,[[2320,s*611,1144],[2350,s*615,1149],[2470,s*620,1125],[3000,s*620,1013],[3550,s*620,896],[3872,s*620,828]],8,lacquer);
 // Continuous recessed rubber edging, no fasteners through the viewing area.
 pathGeo(bodyTrim,[[2207,s*616,1135],[2320,s*616,1135]],6,seal);
 pathGeo(bodyTrim,[[2320,s*614,1135],[2530,s*705,766]],6,seal);
 pathGeo(bodyTrim,[[2530,s*707,766],[2207,s*707,766]],6,seal);
 pathGeo(bodyTrim,[[2209,s*706,762],[2209,s*615,1135]],13,seal);
 pathGeo(bodyTrim,[[2204,s*786,751],[2204,s*785,480],[2204,s*784,215]],5,seal);
}

const aeroSatin=new T.MeshStandardMaterial({color:0x242a30,roughness:.36,metalness:.49,side:T.DoubleSide});
const mountAlloy=new T.MeshStandardMaterial({color:0x868c92,roughness:.32,metalness:.75,side:T.DoubleSide});
for(const o of styled.children)if(/^Skin_(bumper|return-?1$)/.test(o.name))o.material=linerMat;
for(const piece of parts.lid.children){
 if(/^(aerofoil|foilstand)/.test(piece.name))piece.material=aeroSatin;
 if(/^foilend/.test(piece.name)){
  // A single painted face. UVs follow the moving CAD part on both sides.
  const plus=piece.name==='foilend1',pos=piece.geometry.attributes.position,uv=[];
  for(let i=0;i<pos.count;i++)uv.push((pos.getX(i)-3870)/336,(pos.getZ(i)-1094)/168);
  piece.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const map=canvasTex(1344,672,c=>{
   c.scale(4,4);c.fillStyle='#d81012';c.fillRect(0,0,336,168);
   c.beginPath();c.moveTo(0,153);c.bezierCurveTo(53,162,210,91,340,50);c.lineTo(340,168);c.lineTo(0,168);c.fillStyle='#24282f';c.fill();
   c.strokeStyle='#ff8770';c.lineWidth=1.3;c.stroke();
   c.translate(73,119);c.rotate(-.16);c.scale(plus?-.91:.91,1);c.transform(1,0,-.17,1,0,0);
   c.font='900 48px Arial';c.fillStyle='#fff9ed';c.textAlign='center';c.textBaseline='middle';c.fillText('01',0,1)
  });
  map.anisotropy=4;
  piece.material=new T.MeshPhysicalMaterial({map,metalness:.1,roughness:.36,clearcoat:.32,side:T.DoubleSide});
 }
 if(/^foil(base|Saddle|Backing)/.test(piece.name))piece.material=mountAlloy;
}
