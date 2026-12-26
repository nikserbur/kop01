"""Mounting envelopes. Bolt station coordinates are for packaging only, not a drill file."""
from solve import dump
hardware=[]
def assemble(shapes):return cq.Compound.makeCompound(shapes)
def fix(group,component,site,axis,d=6,spacing=15,depth=6,rubber=False):
 q=np.array(site,dtype=float);v=np.array(axis,dtype=float);v/=np.linalg.norm(v)
 point=lambda u:tuple(q+u*v)
 radius=(d+1.0)/2; key=f'M{len(hardware)+1:03}'
 for j,(nm,sh,col) in enumerate(parts[group]):
  if nm==component:
   sh=sh.cut(cyl(point(-depth-4),point(5),radius+(1 if rubber else 0)))
   parts[group][j]=nm,sh,col;break
 else:raise KeyError(component)
 cap=cyl(point(2),point(2+d*.62),d*.9)
 stud=cyl(point(-spacing-depth),point(2),d*.48)
 washer=tube(point(0),point(2),d*3.4,d*1.7-radius)
 land=tube(point(-depth-5),point(-depth),d*4.8,d*2.4-radius)
 nut=tube(point(-depth-11),point(-depth-5),2*d,d*.51)
 g='lid' if group=='lid' else 'fixtures'
 if component=='undershield':
  # Flat-head screw and counterbore kept above the lower face
  cap=Solid.makeCone(5.5,2.95,2.7,tuple(q),tuple(-v))
  stud=cyl(point(-spacing-depth),point(-2.6),2.88)
  washer=tube(point(-depth-2),point(-depth),16,4.7)
  for j,(nm,sh,col) in enumerate(parts[group]):
   if nm==component:parts[group][j]=nm,sh.cut(Solid.makeCone(5.8,3.45,2.7,tuple(q),tuple(-v))),col
 add(g,key+'_'+component,assemble([cap,stud,washer,land,nut]),al if not rubber else rim)
 hardware.append([key,component,*np.round(q,2),d,'isolated' if rubber else 'standard'])
for s in [-1,1]:
 for j in [0,2]:
  x,z=[(174,574+(174-24)*97/334),(0,0),(875,723+(875-672)*21/278)][j]
  fix('panels','bonnet'+str(j),(x,448*s,z),(0,0,1),8,22,7)
 for x in [1734,1910,2100,2210]:fix('glass','roof2',(x,557*s,1175),(0,0,1),5,18,9,True)
 for name,y,xx in [('front_arch',880,[190,535,850,1020]),('rear_arch',995,[2930,2970,3120,3520,3770,3950])]:
  for x in xx:fix('panels',name+str(s),(x,s*y,502 if x==190 else 651 if name=='front_arch' else 705),(0,s,0),6,18,8)
 for x in [1170,1590,2050,2610,2830]:
  fix('floor','undershield',(x,s*530,145),(0,0,-1),6,17,5)
 for x in (1330,1734,2184,2710):fix('floor','sideLip'+str(s),(x,747*s,152),(0,0,1),6,9,7)
 for y in [808,831]:fix('panels','chin',(0,y*s,187),(1,0,0),6,9,4)
 for x in [35,222]:fix('floor','apron',(x,659*s,160),(0,0,1),8,20,15)
 for z in [302,622]:
  add('fixtures','hinge_'+str(s)+'_'+str(z),assemble([rect(1318,746*s,z,57,22,65),cyl((1294,760*s,z-5),(1294,760*s,z+70),8)]),steel)
  for zz in [z+10,z+50]:fix('panels','door'+str(s),(1332,s*778,zz),(0,s,0),8,19,16)
 add('fixtures','strike'+str(s),cyl((2202,683*s,609),(2202,764*s,609),6),al)
 for x in [2810,2844]:
  for z in [249,690]:fix('panels','outer_scoop'+str(s),(x,997.5*s,z),(0,s,0),5,16,9)
 for x in [3540,3740]:hardware.append([f'Wing{s}_{x}','foilbase'+str(s),x,543*s,round(deck_z(x)+8,2),8,'rail'])
 fix('lid','side_rail'+str(s)+'1',(2740,s*543,deck_z(2740)-6),(0,0,1),8,15,16)
 fix('lid','side_rail'+str(s)+'0',(3840,s*543,deck_z(3840)-6),(0,0,1),8,15,16)
 diff=p['diffuser']; slope=diff['rise']/(diff['end']-diff['start'])
 for j in [3590,3860]:
  fix('floor','diffuser_side'+str(s),(j,557*s,p['floor']+diff['thickness']+(j-diff['start'])*slope),(-slope,0,1),6,16,diff['thickness'])
 slope=diff['center_rise']/(diff['center_end']-diff['start'])
 for j in [3610,3850,4015]:
  fix('floor','diffuser_center',(j,352*s,p['floor']+diff['thickness']+(j-diff['start'])*slope),(-slope,0,1),6,16,diff['thickness'])
dump('mounts','id part X Y Z nominal_mm pad',hardware)
# Reinforced bulkhead volume, separate fuel enclosure; no fluid line traverses the cockpit.
add('pipes','master_envelope',box(480,-258,313,151,134,94),steel)
routes=[];fixings=[];connectors=[];tabdata=[]
for i,(y,z,d) in enumerate([(-58,234,5),(-34,234,5),(49,248,15),(0,278,12)]):
 add('clips','seal'+str(i),tube((2398,y,z),(2411,y,z),d+8,3.8),bk)
for y in [-79,-17,23,79]:
 add('tunnel','rib'+str(y),rect(1660,y,196,1474,2,112),al)
add('tunnel','tray',rect(1660,0,193,1474,160,3),al)
add('tunnel','lid',rect(1660,0,308,1474,160,3).cut(cyl((1568,0,300),(1568,0,319),27)),rim)
for x in [968,1175,1390,1700,1940,2170,2360]:
 for s in [-1,1]:
  add('tunnel','cap'+str((x,s)),cyl((x,s*77,303),(x,s*77,315),4),steel)
def route(label,d,pts,color,step=310):
 pieces=[];clamps=[];total=0
 for a,b in zip(pts,pts[1:]):
  delta=np.subtract(b,a);L=np.linalg.norm(delta);u=delta/L;total+=L
  pieces.append(cyl(a,b,d/2))
  if L>110:
   count=math.ceil(L/step)
   for i in range(count):
    q=np.array(a)+(i+.5)*delta/count
    fixed=952<q[0]<2396 and abs(q[1])<80
    # wheel end and engine service loops are flexible, without a rigid mid-span mount
    if 'Brake' in label and b==pts[-1]:continue
    clamps.append(tube(q-6*u,q+6*u,d+6,3))
    if fixed:
     center=np.array([q[0],q[1]+(9 if q[1]<0 else 13),199]);normal=np.array([0,0,1.])
     clamps.extend([rect(q[0],q[1],196,13,4,q[2]-d/2-196),rect(q[0],q[1]+7,196,13,24,3),cyl(center-normal*6,center+normal*4,3)])
    else:
     # Local foot of a cushioned P-clip with an M6 clearance hole and a captive nut.
     # The support behind this interface requires the scanned donor, leave it open.
     normal=np.array([0.,0.,1.]) if abs(u[2])<.87 else np.array([0.,1.,0.])
     normal=normal-u*(normal@u);normal/=np.linalg.norm(normal)
     across=np.cross(u,normal)
     anchor=q-(d/2+2)*normal
     center=anchor+(d/2+11)*across
     corners=[anchor-7*u,anchor+7*u,center+7*u+8*across,center-7*u+8*across]
     foot=pr([tuple(c) for c in corners],tuple(-2*normal)).cut(cyl(center+normal,center-3*normal,3.3))
     clamps.extend([foot,cyl(center-11*normal,center+normal,2.9),cyl(center,center+4*normal,5.2),tube(center-9*normal,center-3*normal,11,2.4)])
    tabdata.append([label,len(fixings)+1,*center.round(2),*normal.round(4),'M6','rail' if fixed else 'support TBD'])
    fixings.append([label,len(fixings)+1,*q.round(1),d,'rail + M6' if fixed else 'support TBD'])
  if a!=pts[0]:pieces.append(Solid.makeSphere(d/2,a,angleDegrees1=-90))
  if a[0]==2410 and label!='ShiftCable':
   q=np.array(a);clamps.append(tube(q-12*u,q+12*u,d+10,5))
   for w in (-17,17):clamps.append(tube(q+(w-4)*u,q+(w+4)*u,d+6,3))
   connectors.append([label,*q,d,'section envelope'])
 for q0,q1 in [(pts[0],pts[1]),(pts[-1],pts[-2])]:
  q=np.array(q0);u=np.subtract(q1,q0);u=u/np.linalg.norm(u)
  clamps.append(tube(q+2*u,q+16*u,d+6,3))
 add('pipes',label,assemble(pieces),color)
 if clamps:add('clips',label+'_clips',assemble(clamps),al)
 routes.append([label,d,round(total),len(pts),step])
 for i,(x,y,z) in enumerate(pts):guides.append((label,i+1,x,y,z))
guides=[]
for s in [-1,1]:
 m=lambda y:int(y*s)
 route('CoolHot'+str(s),27,[(2920,m(486),612),(2925,m(555),611),(2925,m(656),598)],'#d8411e',185)
 route('CoolCold'+str(s),27,[(2925,m(656),443),(2925,m(579),442),(2960,m(501),382)],'#2680c1',185)
 route('FrontBrake'+str(s),5,[(525-m(19),-248,407),(525-m(19),-248,451),(570-m(19),m(394),448),(608,m(500),397),(580,m(651),312),(590,m(736),304)],'#9e53af',240)
 route('RearBrake'+str(s),5,[(631,-190+m(32),332),(655,-151+m(26),355),(770,-46+m(12),334),(874,-46+m(12),326),(950,-46+m(12),234),(2410,-46+m(12),234),(2429,-46+m(12),234),(2453,m(525),240),(2524,m(571),243),(2770,m(712),251),(2940,m(655),282),(3033,m(534),301),(3190,m(560),323),(3268,m(778),322)],'#9e53af',245)
route('FuelFeed',10,[(2610,314,525),(2610,530,600),(2660,533,623),(2720,510,629),(2790,495,676),(2932,432,695)],'#339560',200)
route('FuelReturn',8,[(2932,383,694),(2820,398,691),(2792,476,671),(2716,490,627),(2655,486,615),(2640,412,582),(2592,225,525)],'#339560',200)
route('BatteryPlus',15,[(647,64,442),(707,62,426),(771,49,372),(879,49,336),(956,49,248),(2419,49,248),(2438,49,311),(2452,560,368),(2705,668,457),(2820,590,472),(3040,508,495)],'#e4b428',210)
route('ShiftCable',12,[(1560,0,278),(2180,0,278),(2310,0,278),(2410,0,278),(2540,0,269),(2720,0,226),(2770,-242,226),(2945,-345,308),(3060,-345,351)],'#507db4',245)
route('OilFeed',8,[(2890,-190,522),(2920,-223,581),(2782,-223,586),(2744,-166,518)],'#e9965d',190)
route('OilReturn',16,[(2744,-167,449),(2751,-173,402),(2840,-138,338)],'#e9965d',190)
route('FuelVent',12,[(2580,278,563),(2570,300,615),(2540,480,621),(2570,512,592),(2560,566,345),(2601,570,187)],'#52836a',210)
for s in [-1,1]:
 route('LampF'+str(s),9,[(399,95*s,389),(354,134*s,373),(315,150*s,362),(205,392*s,332),(149,603*s,405)],'#244054',200)
 route('LampR'+str(s),9,[(3805,460*s,635),(3910,518*s,626),(3980,578*s,614),(3980,709*s,614)],'#244054',200)
dump('routing','id OD_mm polyline_mm points nominal_clip_pitch_mm',routes)
dump('route_points','id no X Y Z',guides)

dump('clamps','path station X Y Z OD_mm interface',fixings)
dump('couplers','path X Y Z OD_mm status',connectors)
dump('clip_interfaces','path station X Y Z Nx Ny Nz size interface',tabdata)
