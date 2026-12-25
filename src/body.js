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
 let A=rear?2387:12,B=rear?4048:1045,X=rear?3380:700;
 let w=rear?[[2387,984],[2460,987],[2550,988],[2840,989],[3380,990],[3730,970],[4048,886]]:[[12,826],[139,838],[454,879],[700,895],[933,883],[1045,869]];
 let h=rear?[[2387,778],[2460,785],[2920,798],[3330,807],[3610,775],[3840,760],[4048,764]]:[[12,574],[139,617],[346,683],[666,735],[920,745],[1111,756]];
 const bounds=[A,B];
 for(let k=1;k<bounds.length;k++){
  let a=bounds[k-1],b=bounds[k],r=rear?44:38;
  let start=rear?620:564;
  const outer=(u,v)=>{
   let x=a+(b-a)*u,y=sample(w,x),z=sample(h,x);
   let hh=rear?Math.max(0,1-Math.pow((x-3350)/740,2)):Math.max(0,1-Math.pow((x-690)/670,2));
   let inner=start;
   if(v<.38){let f=v/.38;return [x,s*(inner+(y-inner-r)*f),z+6*Math.sin(f*Math.PI*.85)-hh*16*(1-f)**2]}
   if(v<.62){let t=(v-.38)/.24*Math.PI/2;return [x,s*(y-r+r*Math.sin(t)),z-r+r*Math.cos(t)+2.72*(1-Math.sin(t))]}
   let q=(v-.62)/.38,bottom=Math.abs(x-X)<342?290+Math.sqrt(342**2-(x-X)**2):166;
   if(!rear&&x>=X+342)bottom=290;
   if(rear&&x>X+343)bottom=176+Math.max(0,(x-3730)*.62);
   let zSide=z-r+(bottom-z+r)*q;
   let flare=Math.max(0,Math.min(1,(zSide-160)/215));
   return [x,s*(y-(rear?28:20)*(1-flare)**2+3*Math.sin(q*Math.PI)),zSide]
  };
  patch((rear?'quarter':'wing')+s+'_'+k,'paint',Math.ceil((b-a)/6),50,outer)
 }
 for(let j=0;j<2;j++)patch('arch'+rear+s+j,j?'black':'paint',100,3,(u,v)=>{
   let t=u*Math.PI,r=343+v*(j?-6:16),x=X+r*Math.cos(t);
   return [x,s*(sample(w,x)+(j?-7:1)-4*v+5*Math.sin(Math.PI*v)),290+r*Math.sin(t)]
 })
 }
 // Rounded corner beads return inwards. Front wheelhouse is open aft.
 for(let [x0,hw] of [[700,780],[3380,800]]){
  patch('tub'+s+x0,'black',88,4,(u,v)=>{
   let a=(x0===700?.94:0);let t=a+u*(Math.PI-a);
   return [x0+338*Math.cos(t),s*(hw+(x0===700?105:180)-(x0===700?215:290)*v),292+338*Math.sin(t)]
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
   return [rear?4077-x:x,y,z+(rear?606:381-10*f0)]
  });
  patch(prefix+'return','black',192,4,(t,f)=>{
   let [y,z]=rear?rounded(824,112,39,t):rounded(789,126,34,t);
   return [rear?4057-34*f:21+34*f,y,z+(rear?606:381)]
  });
 }
 }
 patch('rim'+s,'paint',144,10,(t,f)=>{
   let q=f*Math.PI,[y,z]=rounded(107+14*f,238+34*f,19+11*f,t);
   return [2390-12*Math.sin(q)+16*(1-f)+.00019*z*z,(866+y)*s,490+z]})
 patch('channel'+s,'black',144,9,(t,f)=>{let [y,z]=rounded(107-30*f,238-23*f,24,t);return [2405+43*f+.00019*z*z,s*(866-27*f+y),490+z]})
 patch('close'+s,'paint',12,12,(u,v)=>[2205+180*u,s*(784-12*u+4*Math.sin(v*Math.PI)),210+552*v])
 patch('closeBelt'+s,'paint',10,10,(u,v)=>[2205+180*u,s*(784-12*u-159*v),762+9*Math.sin(v*1.52)])
 patch('door'+s,'paint',24,28,(u,v)=>[1340+859*u, s*(792+8*Math.sin(v*Math.PI)-13*(1-v)),213+530*v+19*u*v])
 patch('belt'+s,'paint',24,9,(u,v)=>[1340+859*u, s*(792-85*v),743+19*u+14*Math.sin(v*1.52)])

 }
 for(let [n,a,b,lo,hi] of [[0,12,358,-564,564],[1,358,636,-564,-328],[2,358,636,328,564],[3,636,950,-564,564]])
 patch('bonnet'+n,'paint',24,36,(u,v)=>{
   let x=a+(b-a)*u,y=lo+(hi-lo)*v;
   let upper=sample([[12,574],[139,617],[346,683],[666,735],[920,745],[1111,756],[1181,754]],x);
   let dip=Math.max(0,1-Math.pow((x-690)/670,2))*16;
   return [x,y,upper-dip+3*Math.cos(Math.PI*y/1128)]
 });
}
