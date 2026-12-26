"""Detailed concept hardware. Nominal packaging only. All paths use the shared model coordinates."""
def tube(a,b,d,t):
 return cyl(a,b,d/2).cut(cyl(a,b,d/2-t))
def hexagon(a,b,y,z,r):
 return pr([(a,y+r*math.cos(j*math.pi/3),z+r*math.sin(j*math.pi/3)) for j in range(6)],(b-a,0,0))
for i,(a,b,typ) in enumerate(bars):
 d,t=p['sections_mm'][typ];name=f'T{i+1:03}_{a}_{b}'
 g='rear' if rear(a) or rear(b) else 'frame'
 add(g,name,tube(nodes[a],nodes[b],d,t),'#197483' if typ=='hoop' else ('#9d5731' if g=='rear' else steel if d<38 else rim))
kin=json.loads((out/'suspension.json').read_text())
def suspension(j,s,t):
 d={k:np.array(v,dtype=float)*[1,s,1] for k,v in kin[j]['pts'].items()}
 def detail(tag,shape,color=steel):add('links',t+'_'+tag,shape,color)
 for k in ['front','back','inner','outer','base','joint','mount']:
  if not j and k=="inner":continue
  detail(k,Solid.makeSphere(14,tuple(d[k]),angleDegrees1=-90),steel)
 for a,b,r in [('joint','front',12),('joint','back',13),('inner','outer',8),('base','outer',13),('joint','base',21),('base','hub',17)]:
  detail(a+b,cyl(d[a],d[b],r),rim if a=='joint' else steel)
 base=d['base'];axis=d['mount']-base;u=axis/np.linalg.norm(axis)
 detail('damper',cyl(base,base+axis*.68,22),rim)
 detail('rod',cyl(base+axis*.68,d['mount'],10),al)
 detail('springSeat',cyl(base+axis*.36,base+axis*.36+u*5,49),rim)
 detail('topSeat',cyl(base+axis*.88,base+axis*.88+u*5,49),rim)
 ht=np.linalg.norm(axis)*.52-11
 helix=cq.Wire.makeHelix(ht/6,ht,42)
 spring=cq.Workplane('XZ').center(42,0).circle(4.5).sweep(helix,isFrenet=True).val()
 spring=spring.rotate((0,0,0),tuple(np.cross([0,0,1],u)),math.degrees(math.acos(u[2]))).translate(tuple(base+axis*.36+u*8))
 detail('spring',spring,'#d79838')
 detail('topBracket',cyl(d['mount'],nodes[('L' if s<0 else 'R')+('u6' if j else 'u1')],19),steel)
 x,y,z=d['hub'];detail('caliper',rect(x-111,y-s*22,z-45,53,70,90),'#983925')
 for q in range(4):
  xx=x+49*math.cos(q*math.pi/2);zz=z+49*math.sin(q*math.pi/2)
  detail(f'lug{q}',cyl((xx,y+s*55,zz),(xx,y+s*71,zz),8.7),al)
 for k in ['front','back','inner']:
  if not j and k=="inner":continue
  a=d[k];detail('bush'+k,tube(a-[0,19,0],a+[0,19,0],31,6),dark)
def fitout():
 # Battery tray and hold-down. 14 kg included in the 34 kg electrical group.
 add('battery','tray',rect(575,0,238,216,196,6),al)
 add('battery','starter_battery',rect(578,0,244,207,175,180),'#275279')
 add('battery','cover',rect(578,0,424,207,175,10),bk)
 add('battery','crossbar',rect(578,0,435,28,193,5),al)
 for s in [-1,1]:
  add('battery','terminal'+str(s),cyl((647,64*s,434),(647,64*s,448),10),red if s==1 else bk)
  add('battery','tie'+str(s),cyl((578,92*s,238),(578,92*s,445),4),steel)
  add('battery','carrier'+str(s),cyl((578,92*s,238),(700,300*s,171),10).cut(cyl((700,-556,170),(700,556,170),21)),steel)
  y=s*330
  for k in [-1,1]:
   yy=y+k*223
   side=rect(1628,yy,200,356,6,81)
   for j in [1510,1750]:
    hole=cyl((j,yy-11,239),(j,yy+11,239),5.5)
    side=side.cut(hole)
    add('cabin','seat_bolt_'+str(yy)+'_'+str(j),cyl((j,yy-10,239),(j,yy+10,239),5),al)
   add('cabin','seat_mount_'+str(yy),side,steel)
 for i in range(4):
  y=-65+133*i
  add('drive',f'runner{i}',cyl((2905,y,591),(2960,y,663),23),steel)
  add('drive',f'plug{i}',cyl((3040,y,730),(3040,y,755),11),bk)
 add('drive','intake',cyl((2905,-134,590),(2905,450,590),42),steel)
 add('drive','turbo',Solid.makeTorus(61,27,(2744,-137,493),(0,1,0)),al)
 add('drive','turbo_center',cyl((2744,-181,493),(2744,-122,493),35),rim)
 add('drive','turbo_pipe',cyl((2744,-164,553),(2744,-439,553),25.5),'#52769c')
 for j in range(5):
  add('drive',f'case_rib_{j}',box(3100+j*101,-587,560,12,370,42),rim)
 for y in [-330,-173,-95,-17]:
  add('cabin',f'gauge_{y}',cyl((1334,y,646),(1348,y,646),44 if y==-330 else 29),steel)
  add('cabin',f'dial_{y}',cyl((1348,y,646),(1350,y,646),40 if y==-330 else 26),ink)
