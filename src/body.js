// Styling surface, millimetres. Independent of the load paths and of the simplified tooling envelopes.
function outerSkin(emit){
 function sample(a,x){
   let i=0;
   while(i<a.length-2&&x>a[i+1][0])i++;
   const slope=(j,k)=>(a[k][1]-a[j][1])/(a[k][0]-a[j][0]);
   const h=a[i+1][0]-a[i][0],u=Math.min(1,Math.max(0,(x-a[i][0])/h));
   let s=slope(Math.max(0,i-1),i+1),t=slope(i,Math.min(a.length-1,i+2));
   return a[i][1]+(a[i+1][1]-a[i][1])*u*u*(3-2*u)+h*u*(1-u)*((1-u)*s-u*t)
 }
 function patch(name,c,n,m,F){
  let P=[],I=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    P.push(...F(i/n,j/m));if(i<n&&j<m){let a=i*(m+1)+j; I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
  }emit(name,c,P,I)
 }
 for(let s of [-1,1]){
 for(let rear of [false,true]){
 let A=rear?2797:12,B=rear?4048:1045,X=rear?3380:700;
 let w=rear?[[2797,998],[2870,997],[2920,996],[3030,995],[3380,995],[3580,989],[3730,952],[4048,886]]:[[12,826],[139,838],[454,866],[700,880],[933,872],[1045,855]];
 let h=rear?[[2797,773],[2920,789],[3120,829],[3220,859],[3375,877],[3450,874],[3560,860],[3650,841],[3790,811],[4048,790]]:[[12,588],[139,635],[346,701],[666,756],[920,755],[1111,756]];
 const bounds=[A,B];
 for(let k=1;k<bounds.length;k++){
  let a=bounds[k-1],b=bounds[k],r=rear?54:69;
  let start=rear?620:564;
  const outer=(u,v)=>{
   let x=a+(b-a)*u,y=sample(w,x),z=sample(h,x);
   let hh=rear?Math.max(0,1-Math.pow((x-3350)/740,2)):Math.max(0,1-Math.pow((x-690)/670,2));
   let inner=start;
   // Rounded crowns taper into the central panel, keeping the headlamp and roof datums.
   if(!rear){
    const t=Math.max(0,Math.min(1,(x-12)/1033)),rise=32*Math.sin(t*Math.PI)**1.35;
    z+=rise*(v<.38?Math.sin(v/.38*Math.PI*.64):.905);
   }
   if(v<.38){let f=v/.38;return [x,s*(inner+(y-inner-r)*f),z+6*Math.sin(f*Math.PI*.85)-(rear?hh*16:58*Math.max(0,1-x/900)+hh*16)*(1-f)**2]}
   if(v<.62){let t=(v-.38)/.24*Math.PI/2;return [x,s*(y-r+r*Math.sin(t)),z-r+r*Math.cos(t)+2.72*(1-Math.sin(t))]}
   let q=(v-.62)/.38,bottom=Math.abs(x-X)<342?290+Math.sqrt(342**2-(x-X)**2):166;
   if(!rear&&x>=X+342)bottom=290;
   if(rear&&x>X+343)bottom=176+Math.max(0,(x-3730)*.62);
   let zSide=z-r+(bottom-z+r)*q;
   let flare=Math.max(0,Math.min(1,(zSide-160)/215));
   if(!rear&&x<255)x-=(1-x/255)**2*(179*q+11*Math.sin(q*Math.PI));
   return [x,s*(y-(rear?21:18)*(1-flare)**2+3*Math.sin(q*Math.PI)),zSide]
  };
  patch((rear?'quarter':'wing')+s+'_'+k,'paint',Math.ceil((b-a)/6),50,outer)
 }
 for(let j=0;j<2;j++)patch('arch'+rear+s+j,j?'black':'paint',100,3,(u,v)=>{
   let t=u*Math.PI,r=343+v*(j?-6:16),x=X+r*Math.cos(t);
   return [x,s*(sample(w,x)+(j?-7:1)-4*v+4*Math.sin(Math.PI*v)),290+r*Math.sin(t)]
 })
 }
 // Rounded corner beads return inwards. Front wheelhouse is open aft.
 for(let [x0,hw] of [[700,765],[3380,855]]){
  patch('tub'+s+x0,'black',88,4,(u,v)=>{
   let a=(x0===700?.94:0);let t=a+u*(Math.PI-a);
   return [x0+338*Math.cos(t),s*(hw+(x0===700?105:131)-(x0===700?215:305)*v),292+338*Math.sin(t)]
  });
  patch('inner'+s+x0,'black',72,3,(u,v)=>[x0+336*Math.cos(u*Math.PI),s*(hw-116),293+v*336*Math.sin(u*Math.PI)])
 }
 // A turned lip at the leading edge and a full-depth inlet, independent from the door.
 function rounded(a,b,r,t){
  let q=Math.min(3,Math.floor(t*4)),f=t*4-q,theta=q*Math.PI/2+Math.min(f/.25,1)*Math.PI/2;
  let u=[1,-1,-1,1][q],v=[1,1,-1,-1][q],p=(a-r)*u+r*Math.cos(theta),z=(b-r)*v+r*Math.sin(theta);
  if(f>.25){let frac=(f-.25)/.75;if(q%2==0)p-=(a-r)*u*2*frac;else z-=(b-r)*v*2*frac}
  return [p,z]
 }
 if(s==1){
 // One continuous fascia surround, lofted from the grille rebate to both shoulders.
 for(let rear of [false,true]){
  let prefix=rear?'tail':'nose';
  patch(prefix+'frame','paint',192,20,(t,f)=>{
   let [inY,inZ]=rear?rounded(823,111,39,t):rounded(788,125,34,t);
   let [outY,outZ]=rear?rounded(887,163,53,t):rounded(829,204,47,t);
   let f0=Math.min(f*1.25,1),y=inY+(outY-inY)*f0,z=inZ+(outZ-inZ)*f0;
   let x=10+12*(1-Math.sin(Math.PI*f0))+(f>.8?(f-.8)*235:0);
   // Tuck under the two lamps and project a rounded lower chin.
   let lip=rear?0:Math.pow(Math.max(0,(-z-85)/119),1.2)*178*Math.cos(y*.00078);
   if(!rear){
    const high=Math.max(0,z/204),fender=Math.min(1,Math.max(0,(Math.abs(y)-435)/240));
    z+=high**3*f0*(-45+58*fender);
    x-=33*Math.max(0,1-Math.abs(y/795)**2)*(1-high)*f0;
   }
   return [rear?4077-x:x-lip,y,z+(rear?606:381-10*f0)]
  });
  patch(prefix+'return','black',192,4,(t,f)=>{
   let [y,z]=rear?rounded(824,112,39,t):rounded(789,126,34,t);
   return [rear?4057-34*f:21+34*f,y,z+(rear?606:381)]
  });
 }
 }
 patch('rim'+s,'paint',144,10,(t,f)=>{
   let q=f*Math.PI,[y,z]=rounded(104+21*f,221+50*f,26+12*f,t);
   return [2800-21*Math.sin(q)+16*(1-f)+.00019*z*z,(873+y)*s,490+z]})
 patch('channel'+s,'black',144,9,(t,f)=>{let [y,z]=rounded(113+12*f,238-34*f,24,t);return [2815+43*f+.00019*z*z,s*(873-27*f+y),490+z]})
 patch('close'+s,'paint',12,12,(u,v)=>[2205+590*u,s*(784-27*u-22*Math.sin(v*Math.PI)**2*Math.sin(u*Math.PI)),210+552*v])
 patch('closeBelt'+s,'paint',10,10,(u,v)=>[2205+590*u,s*(784-27*u-137*v),762+9*Math.sin(v*1.52)])
 patch('door'+s,'paint',24,28,(u,v)=>[1340+859*u, s*(792+8*Math.sin(v*Math.PI)-13*(1-v)-22*Math.sin(1.05*v*Math.PI)**2*Math.sin(u*Math.PI)),213+530*v+19*u*v])
 patch('belt'+s,'paint',24,9,(u,v)=>[1340+859*u, s*(792-85*v),743+19*u+14*Math.sin(v*1.52)])

 }
 // Paired hood exits share the sealed front duct. Rounded central bridge.
 patch('bridge','paint',36,10,(u,v)=>{
  let x=318+349*u;
  let z=sample([[12,530],[139,567],[346,641],[666,730],[920,745]],x);
  let dip=Math.max(0,1-Math.pow((x-690)/670,2))*16;
  let surface=z-dip+3-32*Math.sin((x-12)*Math.PI/938)*Math.max(0,1-Math.abs(x-228)/380);
  return [x,(v-.5)*66,surface+5+5*Math.sin(Math.PI*v)+Math.min(1,u/.15,(1-u)/.15)*(38-21*u)]
 });
 for(let [n,a,b,lo,hi] of [[0,12,358,-564,564],[1,358,636,-564,-328],[2,358,636,328,564],[3,636,950,-564,564]])
 patch('bonnet'+n,'paint',24,36,(u,v)=>{
   let x=a+(b-a)*u,y=lo+(hi-lo)*v;
   let upper=sample([[12,530],[139,567],[346,641],[666,730],[920,745],[1111,756],[1181,754]],x);
   let dip=Math.max(0,1-Math.pow((x-690)/670,2))*16;
   return [x,y,upper-dip+26*Math.pow(Math.abs(y/564),3)*Math.sin(Math.PI*x/950)+3*Math.cos(Math.PI*y/1128)-32*Math.cos(y*Math.PI/1128)*Math.sin((x-12)*Math.PI/938)*Math.max(0,1-Math.abs(x-228)/380)]
 });
 // A swept, raised sill returning into the paired exits. No surface spans either nozzle.
 for(const s of [-1,1]){
  patch('nostril'+s,'paint',40,8,(u,v)=>{
   const x=358+278*u,z=sample([[12,530],[139,567],[346,641],[666,730],[920,745]],x);
   const y=328+v*62;
   return [x,s*y,z-16*Math.max(0,1-((x-690)/670)**2)+Math.sin(Math.PI*u)*(28-31*v)+5];
  });
  patch('flyingbuttress'+s,'paint',44,16,(u,v)=>{
   let x=2310+1552*u,a=sample([[2310,1153],[2500,1091],[2800,967],[3130,859],[3500,827],[3862,792]],x);
   let b=sample([[2310,1139],[2540,761],[2797,771],[2970,783],[3140,826],[3400,857],[3610,813],[3862,762]],x);
   return [x,s*(608+v*(x<2797?95:72)+8*Math.sin(v*Math.PI)),a+(b-a)*v**1.5];
  });
  // Swept outer and inner returns for the headlamp recesses.
  for(const [name,y0,y1] of [['cheek',731,824],['partition',422,471]]){
   patch('pod'+s+name,'paint',24,12,(u,v)=>{
    let y=y0+(y1-y0)*v, bend=7*Math.sin(Math.PI*v);
    let z=name==='cheek'?214+u*335:258+u*258;
    return [(name==='cheek'?-124+u*144:-76+u*98)-bend*Math.sin(u*Math.PI),s*y,z+v*10];
   });
  }
  patch('nosePlane'+s,'paint',36,9,(u,v)=>{
   let y=u*812,front=-209+32*u**2;
   return [front*(1-v)+v*16,s*y,159+(1-v)*(2+u*2)+v*(107-17*u*u)+17*Math.sin(v*Math.PI)];
  });
 }

}
