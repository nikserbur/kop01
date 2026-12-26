const cabinLook=new T.Group();cabinLook.position.x=-35;parts.cabin.add(cabinLook);
const bodyTrim=new T.Group();cosmetics.add(bodyTrim);
function roundedPart(target,xyz,dims,r,mat,rot=[0,0,0]){
 return trim(new window.RoundedBox(...dims,4,r),mat,xyz,rot,target)
}
function pathGeo(g,p,d,m){
 const path=new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q)));
 return trim(new T.TubeGeometry(path,Math.max(14,p.length*6),d,10,false),m,[0,0,0],[0,0,0],g)
}
const fabric=new T.MeshStandardMaterial({color:0x202126,roughness:.98,side:T.DoubleSide});
const suede=new T.MeshStandardMaterial({color:0x313336,roughness:1}),redWeb=new T.MeshStandardMaterial({color:0xb8241c,roughness:.9});
const seal=new T.MeshStandardMaterial({color:0x151719,roughness:.66});
for(let s of [-1,1]){
 const y=s*330;
 const recline=new T.Group();cabinLook.add(recline);
 recline.rotation.y=5*Math.PI/180;
 const hp=new T.Vector3(1810,0,290);recline.position.copy(hp).sub(hp.clone().applyQuaternion(recline.quaternion));
 roundedPart(cabinLook,[1638,y,241],[439,400,82],39,fabric,[0,.15,0]);
 roundedPart(cabinLook,[1557,y,287],[247,341,31],14,suede,[0,.15,0]);
 roundedPart(recline,[2014,y,492],[73,399,640],31,fabric,[0,.67,0]);
 roundedPart(recline,[2224,y,832],[78,296,297],38,fabric,[0,.22,0]);
 roundedPart(recline,[2176,y,888],[46,252,174],22,suede,[0,.22,0]);
 for(let f of [-1,1]){
  roundedPart(cabinLook,[1654,y+f*214,286],[497,66,148],32,fabric,[0,.12,-f*.017]);
  roundedPart(recline,[1899,y+f*201,509],[182,81,535],39,fabric,[0,.66,0]);
  roundedPart(recline,[2104,y+f*199,689],[196,117,185],51,fabric,[0,.53,0]);
  roundedPart(recline,[2112,y+f*87,735],[39,97,68],18,softBlack,[0,.52,0]);
  roundedPart(recline,[2092,y+f*87,746],[10,75,44],4,seal,[0,.52,0]);
  roundedPart(recline,[1885,y+f*89,514],[19,49,607],8,redWeb,[0,.71,0]);
  roundedPart(recline,[1885,y+f*89,532],[25,57,72],6,metal,[0,.71,0]);
  roundedPart(recline,[1872,y+f*89,543],[9,45,40],4,redWeb,[0,.71,0]);
  pathGeo(recline,[[1413,y+f*217,319],[1501,y+f*223,360],[1788,y+f*222,339],[1996,y+f*229,662],[2064,y+f*210,749],[2186,y+f*140,792],[2240,y+f*125,969]],3.4,suede);
 }
 for(let q=0;q<3;q++)roundedPart(recline,[1859+77*q,y,410+95*q],[49,316,110],24,suede,[0,.66,0]);
 const mirrorPod=new T.Group();mirrorPod.position.set(1274,854*s,857);mirrorPod.rotation.z=.297*s;bodyTrim.add(mirrorPod);
 const reflect=new T.MeshStandardMaterial({color:0xbad2e4,roughness:.073,metalness:.97,envMapIntensity:1.75});
 roundedPart(mirrorPod,[-14,0,0],[65,164,85],23,softBlack);
 roundedPart(mirrorPod,[16,0,0],[14,154,77],6,seal);
 roundedPart(mirrorPod,[23,0,0],[3,139,65],1.45,reflect);
 const capMirror=trim(new T.SphereGeometry(1,36,24),softBlack,[-20,0,1],[0,0,0],mirrorPod);capMirror.scale.set(43,79,41);
 roundedPart(bodyTrim,[1265,759*s,759],[83,52,15],7,softBlack);
 pathGeo(bodyTrim,[[1265,759*s,759],[1263,786*s,774],[1258,822*s,811],[1257,839*s,831]],11,softBlack);
 for(let x of [1236,1294])trim(new T.CylinderGeometry(4,4,3,12),metal,[x,759*s,767],[Math.PI/2,0,0],bodyTrim);
 roundedPart(bodyTrim,[2063,s*798,676],[149,17,51],8,seal);
 roundedPart(bodyTrim,[2063,s*809,686],[128,23,21],9,softBlack);
 trim(new T.CylinderGeometry(11,11,8,24),metal,[2114,s*799,609],[0,0,0],bodyTrim);
 pathGeo(bodyTrim,[[1240,s*714,754],[1540,s*713,764],[1910,s*710,775],[2210,s*714,782]],8,seal);
 for(let z of [881,1047]){
  roundedPart(bodyTrim,[1860,s*(710-95*(z-749)/386),z],[346,13,16],5,metal);
  for(let x of [1705,2017])trim(new T.CylinderGeometry(4,4,8,12),metal,[x,s*(717-95*(z-749)/386),z],[0,0,0],bodyTrim)
 }
 for(let x of [1690,2030])roundedPart(bodyTrim,[x,s*657,964],[10,8,170],4,metal,[s*.241,0,0]);
 roundedPart(bodyTrim,[1858,s*659,964],[331,4,150],2,new T.MeshStandardMaterial({color:0x4c6375,transparent:true,opacity:.23,roughness:.2}),[s*.241,0,0]);
 const rearC=[ [2540,705,767],[2270,613,1145],[2330,611,1155],[3130,646,847],[3880,650,786],[3887,661,746] ];
 let outline=new T.Shape(rearC.map(([x,yy,z])=>new T.Vector2(x,z)));
 let cover=trim(new T.ExtrudeGeometry(outline,{depth:12,bevelEnabled:true,bevelSize:6,bevelThickness:6,bevelSegments:5}),lacquer,[0,s*622,0],[0,0,0],bodyTrim);
 cover.rotation.x= Math.PI/2;cover.position.y=s*622;
 
 
 pathGeo(bodyTrim,[[1390,s*753,179],[1700,s*759,179],[2220,s*756,179],[2490,s*743,185]],21,seal);
 pathGeo(bodyTrim,[[2210,773*s,732],[2210,774*s,636],[2210,779*s,331],[2210,778*s,219]],5,seal);
 
}
for(let ob of parts.cabin.children)if(/^(pan|back|wing|belt)/.test(ob.name))ob.visible=false;
for(let ob of parts.panels.children)if(/^slat/.test(ob.name))ob.material=seal;
renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.04;


for(let o of cabinLook.children)if(o.position.z>440){o.position.z-=32;if(o.position.z<625)o.rotation.y+=.07}
