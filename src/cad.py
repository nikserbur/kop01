"""Parametric packaging assembly. Units mm. Frame members are theoretical axes with untrimmed ends."""
from layout import *
import cadquery as cq
from cadquery import Vector as V, Solid
from collections import defaultdict
folder=root/'cad';folder.mkdir(exist_ok=True)
parts=defaultdict(list)
bk='#242930';rim='#464f57';red='#ca302b';dark='#282c31';al='#b4c1c8';steel='#697b89';glass='#9cc2c9';orange='#e29a37';ink='#15181c'
def add(g,n,sh,col):
 assert sh.isValid() and sh.Volume()>0,(g,n)
 parts[g].append((n,sh,col))
def box(x,y,z,dx,dy,dz):return Solid.makeBox(dx,dy,dz,(x,y,z))
def cyl(a,b,r):
 a=tuple(a);b=tuple(b);u=V(b)-V(a);return Solid.makeCylinder(r,u.Length,a,u.normalized())
def pr(ps,vec):
 return Solid.extrudeLinear(cq.Wire.makePolygon([V(o) for o in ps],close=True),[],V(vec))
def panel(xz,y0,y1):
 return pr([(x,y0,z) for x,z in xz],(0,y1-y0,0))
def plate(x1,z1,x2,z2,w,h,y=0):
 return panel([(x1,z1),(x2,z2),(x2,z2-h),(x1,z1-h)],y-w/2,y+w/2)
def rect(x,y,z,l,w,h):return box(x-l/2,y-w/2,z,l,w,h)
exec((root/'src/details.py').read_text())
def chassis():
 R=p['wheel_R'];wid=p['tire'];f=p['floor']
 for j,(x,track) in enumerate([(p['front'],p['track_f']),(p['rear'],p['track_r'])]):
  for s in [-1,1]:
   y=s*track/2;t=('F' if j==0 else 'R')+('L' if s<0 else 'R')
   def C(r,a,b):return cyl((x,y+s*a,R),(x,y+s*b,R),r)
   a=(p['rear_tire'] if j else wid)/2;sh=C(R,-a,a).cut(C(196,-a-1,a+1))
   sh=sh.fillet(15,[e for e in sh.Edges() if e.Length()>1700])
   add('wheels',t+'_tyre',sh,ink)
   add('wheels',t+'_rim',C(200,-114 if j else -87,114 if j else 87).cut(C(189,-115,115)),rim)
   sh=C(190,44,55)
   for r0,count,r in [(141,14,20),(49,4,8)]:
    for m in range(count):
     angle=m*2*math.pi/count;xx=x+r0*math.cos(angle);zz=R+r0*math.sin(angle)
     sh=sh.cut(cyl((xx,y+s*41,zz),(xx,y+s*58,zz),r))
   add('wheels',t+'_steel',sh,bk)
   add('wheels',t+'_hub',C(34,54,76),steel)
   add('wheels',t+'_disc',C(130,-34,-14),steel)
   if j:add('drive',t+'_shaft',C(15,-585,-40),steel)
   suspension(j,s,t)
 add('floor','undershield',box(2,-584,f,3508,1168,5),bk)
 ramp=plate(3510,f+6,4040,f+96,1314,6)
 add('floor','diffuser',ramp,ink)
 for yy in [-501,-175,175,501]:add('floor',f'fin{yy}',panel([(3520,f),(4040,f+90),(4040,f)],yy,yy+5),bk)
 # Removable nose. Fixed floor and splitter share a butt seam at X=2.
 # The 75 mm module unbolts from the common mounting flange.
 base=pr([(x,y,145) for x,y in [(2,-870),(288,-870),(288,-584),(2,-584),(2,584),(288,584),(288,870),(2,870),(0,870),(0,-870)]],(0,0,15))
 add('floor','apron',base,bk)
 shape=[(-440,123),(-379,90),(-330,75),(-292,75),(-240,83),(-95,118),(0,145),(0,166),(-145,159),(-300,154),(-377,152),(-440,141)]
 footprint=pr([(x,y,0) for x,y in [(-440,-645),(-323,-870),(0,-870),(0,870),(-323,870),(-440,645)]],(0,0,250))
 lip=panel(shape,-870,870).intersect(footprint)
 add('floor','splitter',lip,bk)
 add('panels','chin',panel([(-165,159),(-165,164),(0,228),(0,166)],-810,810),red)
 for sg in (-1,1):
  tip=panel([(-320,82),(-320,171),(-18,210),(-18,134),(-95,117),(-240,82)],min(846*sg,854*sg),max(846*sg,854*sg)).cut(lip)
  add('floor','endplate'+str(sg),tip,bk)
  pad=rect(-76,sg*828,165,103,36,4)
  add('floor','angle'+str(sg),pad,steel)
  add('floor','sideLip'+str(sg),pr([(x,y*sg,f) for x,y in [(1240,730),(1240,819),(1360,865),(2760,865),(2810,835),(2810,730)]],(0,0,7)),bk)
 wall=box(2400,-651,155,8,1302,589)
 for y,z,d in [(-58,234,5),(-34,234,5),(49,248,15),(0,278,12)]:
  wall=wall.cut(cyl((2398,y,z),(2411,y,z),d/2+4))
 add('floor','firewall',wall,al)
 add('glass','rear_window',box(2400,-551,744,6,1102,310),glass)
 add('cabin','gear_link',box(1530,-26,310,78,52,10),bk)
 add('cabin','lever',cyl((1570,0,318),(1600,0,492),9),steel)
 add('cabin','knob',Solid.makeSphere(30,(1600,0,492),angleDegrees1=-90),bk)
 add('cabin','dash',box(1150,-640,560,185,1280,161),bk)
 for s in [-1,1]:
  y=s*p['seat_spacing']/2;w=p['seat_w'];x=p['hip_x'];z=p['hip_z'];u=str(s)
  xx,zz,zh=envelope(p['torso_angle'])
  # Keep a neck space behind the shoulder and tapered shell. Passenger geometry mirrors driver.
  add('cabin','pan'+u,panel([(x-397,z-35),(x-34,z-82),(x+50,z-81),(x+54,z-98),(x-30,z-98),(x-397,z-81)],y-196,y+196),dark)
  add('cabin','back'+u,panel([(x+20,z-81),(xx+118,zz-25),(xx+116,zh+63),(xx+143,zh+63),(xx+152,zz-39),(x+66,z-96)],y-196,y+196),bk)
  for t in [-1,1]:
   yy=y+t*(w/2-22)
   add('cabin','wing'+u+str(t),panel([(x-385,z+23),(x-100,z+62),(xx-29,zz+43),(xx+112,zz+84),(xx+130,zz-44),(x+80,z-95),(x-380,z-79)],yy-23,yy+23),rim)
   add('cabin','belt'+u+str(t),panel([(x-104,z+7),(xx+56,zz+45),(xx+76,zz+42),(x-78,z+6)],y+t*93-23,y+t*93+23),red)
  add('fit','helmet'+u,Solid.makeSphere(150,(xx,y,zh),angleDegrees1=-90),orange)
  add('fit','torso'+u,cyl((x,y,z),(xx,y,zz),99),orange)
  add('cabin','footwell'+u,box(762,y-220,199,704,440,3),al)
  if s==1:
   d=p['passenger_foot_x'];add('cabin','rest',plate(d-36,409,d+85,211,370,7,y),steel)
  else:
   add('cabin','steer',Solid.makeTorus(149,14,(1540,y,732),(1,0,.32)),ink)
   add('cabin','shaft',cyl((1290,y,648),(1540,y,732),21),steel)
   for j in range(3):
    a=j*2*math.pi/3;add('cabin',f'spoke{j}',cyl((1540,y,732),(1540-45*math.sin(a),y+149*math.cos(a),732+142*math.sin(a)),12),rim)
   for j,dy in enumerate([-108,0,105]):
    d=p['pedals_x'];yy=y+dy
    add('cabin',f'arm{j}',cyl((d-34,yy,540),(d-7,yy,322),8),rim)
    add('cabin',f'pedal{j}',rect(d-5,yy,290 if j<2 else 260,10,67 if j<2 else 40,68 if j<2 else 117),bk)
 add('drive','engine_envelope',box(2860,-190,210,575,700,432),'#a9563e')
 add('drive','head',box(2930,-124,642,230,575,78),rim)
 for j in range(4):add('drive',f'coil{j}',cyl((3040,-55+135*j,720),(3040,-55+135*j,736),35),dark)
 add('drive','transaxle',box(3060,-596,269,550,406,294),steel)
 add('drive','turbo_space',cyl((2744,-122,493),(2744,11,493),97),orange)
 add('drive','muffler',cyl((3736,-460,470),(3736,432,470),72),steel)
 add('drive','pipe63',cyl((3736,-171,402),(4067,-171,402),31.5).cut(cyl((3736,-171,402),(4069,-171,402),28)),al)
chassis()
fitout()
def cladding():
 D=p['roof']-1160;f=p['floor']
 for s in [-1,1]:
  def edge(label,points,dist,h=6,co=red,group='panels'):
   y=s*dist;add(group,label+str(s),panel(points,min(y,y-s*h),max(y,y-s*h)),co)
  def fender(label,points,dist,xc):
   # Each shoulder is a developable quarter-round swept over straight segments.
   rad=36 if xc==700 else 46
   corners=points[1:5] if xc==700 else points[1:-2]
   points=[points[0]]+[(x,z-rad) for x,z in corners]+points[len(corners)+1:]
   sh=panel(points,s*dist-4,s*dist+4)
   for j,((a,h),(b,k)) in enumerate(zip(corners,corners[1:])):
    curve=[(a,s*(dist+4-rad+r*math.sin(ang)),h-rad+r*math.cos(ang)) for r,angles in [(rad,np.linspace(0,math.pi/2,15)),(rad-6,np.linspace(math.pi/2,0,15))] for ang in angles]
    add('panels',f'fillet_{label}_{s}_{j}',pr(curve,(b-a,0,k-h)),red)
   cut=cyl((xc,-1100,286),(xc,1100,286),345).fuse(box(xc-345,-1100,-50,690,2200,337))
   add('panels',label+str(s),sh.cut(cut),red)
  fender('front_arch',[(24,f+16),(24,574),(358,685),(672,735),(1100,746),(1085,652),(1000,521),(1000,170) ],876,p['front'])
  fender('rear_arch',[(2920,187),(2920,771),(2960,772),(3120,812),(3220,843),(3300,860),(3450,860),(3560,842),(3650,787),(3750,750),(4010,760),(4050,506),(3720,187)],991,p['rear'])
  edge('returnPanel',[(2212,206),(2212,750),(2791,750),(2791,206)],779,7)
  add('panels','returnBelt'+str(s),rect(2503,710*s,744,582,140,8),red)
  edge('door',[(1294,212),(1315,730),(2210,730),(2210,212)],778,12)
  edge('pull',[(2010,608),(2010,648),(2140,648),(2140,608)],794,20,ink)
  edge('sill',[(1055,152),(1055,208),(3012,208),(3012,152)],774,8)
  def glazing(n,outline):
   add('glass',n+str(s),pr([(x,s*(706-95*(z-749)/386),z) for x,z in outline],(0,-s*5,0)),glass)
  glazing('sideglass',[(950,744),(1595,1135),(2199,1135),(2199,749)])
  add('panels','outer_scoop'+str(s),rect(2859,993*s,202,82,9,541),red)
  add('panels','Bpost'+str(s),cyl((2209,s*700,749),(2209,s*608,1133),10),bk)
  add('panels','windowbase'+str(s),rect(1690,s*710,738,1050,15,12),ink)
  glazing('rear_quarter',[(2219,749),(2219,1135),(2320,1135),(2530,757)])
  edge('exit',[(1035,197),(1051,694),(1298,720),(1278,197)],675,9,ink)

  # Arched exit is open in the direction of travel. Rear deflector only.
  add('panels','exit_back'+str(s),rect(1290,s*781,201,10,106,503),ink)
  add('panels','vent_b'+str(s),plate(1096,721,1300,732,220,10,701*s),red)
  add('panels','vent_c'+str(s),rect(1185,s*797,190,228,127,9),red)
  add('panels','beltline'+str(s),rect(1760,s*744,720,908,69,13),red)
  add('panels','scoop_return'+str(s),rect(2907,s*986,212,24,6,512),red)
  add('panels','scoop_top'+str(s),plate(2795,750,2865,754,273,9,s*857),red)
  add('panels','scoop_bottom'+str(s),plate(2795,211,2860,208,273,9,s*857),red)
  for xc in [700,3380]:
   top=344;rr=347
   t0=.99 if xc==700 else 0
   shape=[(xc+r*math.cos(th),286+r*math.sin(th)) for r,aa in [(rr,np.linspace(t0,math.pi,48)),(rr+3,np.linspace(math.pi,t0,48))] for th in aa]
   width=873 if xc==700 else 987
   add('panels','liner'+str((s,xc)),panel(shape,min(678*s,width*s),max(678*s,width*s)),ink)
  for z in [330,510]:add('panels',f'bar{s}_{z}',rect(1173,760*s,z,232,168,6),steel)
  add('panels','nearwing'+str(s),plate(2334,755,3875,754,34,11,636*s),red)
  for z in [202,733]:add('panels',f'duct{s}_{z}',rect(2814,860*s,z,50,264,10),red)
  for j,(a,b,c,d) in enumerate([(24,574,358,685),(358,685,672,735),(672,735,1100,746),(1100,746,1310,745)]):
   w=294 if j<3 else 199
   add('panels',f'cap{s}_{j}',plate(a,b,c,d,w,6,(565+w/2)*s),red)
  contour=[(2830,766),(2960,772),(3120,812),(3220,843),(3300,860),(3450,860),(3560,842),(3650,787),(3750,750),(4010,760)]
  for j,((a,b),(c,d)) in enumerate(zip(contour,contour[1:])):
   add('panels',f'haunch{s}_{j}',plate(a,b,c,d,317,6,s*814.5),red)
  add('panels',f'headlamp_{s}',cyl((8,s*603,405),(29,s*603,405),85),'#eee6cc')
  for j in [578,709]:add('panels',f'tail{s}_{j}',cyl((4040,s*j,614),(4070,s*j,614),33),'#ff3e1a')
  def roundbody(dx,dy,dz,r,x,y,z):return cq.Workplane("XY").box(dx,dy,dz).edges().fillet(r).val().translate((x,y,z))
  def swept(sh):return sh.rotate((1274,s*854,857),(1274,s*854,858),s*17)
  add('panels','mirror'+str(s),swept(roundbody(65,164,85,22,1260,s*854,857)),ink)
  add('panels','mirrorLens'+str(s),swept(roundbody(7,139,65,3,1294,s*854,857)),al)
  add('panels','mirrorFoot'+str(s),roundbody(83,52,15,7,1265,s*759,750),ink)
  add('panels','stem'+str(s),cyl((1265,759*s,748),(1257,839*s,831),11),bk)
  yp=s*645;add('panels','cheek'+str(s),panel([lid(u,v) for u,v in lidpts],yp-10,yp+10),red)
  add('panels','rearSocket'+str(s),rect(3840,s*543,737,38,32,26).cut(cyl((3840,s*543,735),(3840,s*543,768),5.4)),steel)
 for j,(a,b,c,d) in enumerate([(24,574,358,671),(358,671,672,723),(672,723,950,744)]):
  add('panels','bonnet'+str(j),plate(a,b,c,d,1128,6).cut(box(358,-328,509,278,656,271)),red)
  for s in [-1,1]:
   bb=[574,685,735,746][j];dd=[685,735,742,737][j]
   add('panels',f'ridge{j}{s}',panel([(a,b-8),(c,d-8),(c,dd),(a,bb)],s*565-3,s*565+3),red)
 add('panels','bonnetBridge',plate(358,671,636,723,66,6),red)
 add('panels','scuttle',plate(950,738,1180,723,1128,7),red)
 def surround(x,y,z,dx,w,h,r):
  return cq.Workplane("XY").newObject([box(x,y,z,dx,w,h)]).edges("|X").fillet(r).val()
 face=surround(10,-875,160,50,1750,414,42).cut(surround(2,-770,266,68,1540,246,36))
 add('panels','nose_mask',face,red)
 grille=surround(47,-770,265,8,1540,246,36).cut(box(45,-328,323,14,656,178))
 for sg in (-1,1):grille=grille.cut(cyl((1,sg*603,405),(69,sg*603,405),94))
 for sg in [-1,1]:grille=grille.cut(rect(51,sg*752,324,17,30,151))
 add('panels','grille',grille,ink)
 for i in range(8):add('panels','slat'+str(i),box(22,-504,291+27*i,26,1008,5),bk)
 # Bounded duct with no cooler, outlet 278 x 656 through the bonnet.
 # Quadratic reverse camber. A wide throat turns the flow gradually towards the hood.
 lower=[(x,323+393*((x-55)/581)**2) for x in np.linspace(55,636,41)]
 upper=[(x,501+126*((x-55)/303)**2) for x in np.linspace(55,358,23)]
 for label,pts in [('lower',lower),('upper',upper)]:
  add('extractor',label,panel(pts+[(x,z-3) for x,z in reversed(pts)],-328,328),ink)
 for s in [-1,1]:
  y=s*328
  add('extractor','cheek'+str(s),panel(lower+[(358,668)]+list(reversed(upper)),min(y,y+3*s),max(y,y+3*s)),ink)
 add('extractor','deflector',plate(322,664,358,692,670,5),bk)
 for y in [-341,341]:
  for x in [370,615]:
   z=671+52*(x-358)/314
   add('extractor',f'tab{x}_{y}',rect(x,y,z-11,23,23,4),steel)
   add('extractor',f'fast{x}_{y}',cyl((x,y,z-18),(x,y,z+1),3),steel)
 add('glass','windshield',pr([(950,-706,744),(1595,-611,1135),(1595,611,1135),(950,706,744)],(4,0,-5)),glass)
 add('glass','cowl',plate(940,742,950,744,1412,5),bk)
 add('glass','roof',plate(1595,1135,1690,1175,1222,8),glass)
 add('glass','roof2',plate(1690,1175,2250,1175,1222,8),glass)
 add('glass','roof3',plate(2250,1175,2330,1155,1222,8),glass)
 for s in (-1,1):
  add('glass','roofReturn'+str(s),panel([(1595,1135),(1690,1175),(2250,1175),(2330,1155),(2320,1135)],s*611-3,s*611+3),glass)
 for s in [-1,1]:
  add('panels','aft_return'+str(s),panel([(3717,166),(3727,623),(4020,553),(4060,491),(3950,371)],min(916*s,924*s),max(916*s,924*s)).cut(cyl((3380,-1100,286),(3380,1100,286),345)),red)
  add('panels','rear_skirt'+str(s),pr([(4051,s*y,z) for y,z in [(835,505),(925,506),(807,342),(762,305),(762,447),(0,447),(0,485)]],(-39,0,0)),red)
 add('panels','tailmesh',box(4030,-843,503,15,1686,230),ink)
 add('panels','rain',box(4045,-50,583,20,100,62),'#ff401d')
 add('panels','lip',plate(3880,755,4100,800,1720,25),red)
 # Inverted section above the fixed ducktail. 8 mm fore-aft gap to the removable cover.
 def foil(u,side):
  th=2+27*math.sqrt(4*u*(1-u))*(1.3-.6*u)
  return (3880+320*u,1090+84*u-82*u*(1-u)+side*th)
 stations=[(1-math.cos(i*math.pi/48))/2 for i in range(49)]
 section=[foil(u,1) for u in stations]+[foil(u,-1) for u in reversed(stations)]
 add('panels','aerofoil',panel(section,-860,860),bk)
 for sg in (-1,1):
  y=734*sg
  def foot(x):return 755+(x-3880)*45/220
  shoe=plate(3902,foot(3902)+7,4068,foot(4068)+7,39,7,y)
  for xx in (3920,4050):
   shoe=shoe.cut(cyl((xx,y,730),(xx,y,805),3.5))
  add('panels','foilbase'+str(sg),shoe,steel)
  underside=[foil(u,-1) for u in reversed(stations[14:25])]
  strut=panel([(3942,foot(3942)+7),(4033,foot(4033)+7)]+underside,y-5,y+5)
  add('panels','foilstand'+str(sg),strut.cut(cyl((3985,y-9,857),(3985,y+9,857),21)),bk)
  add('panels','foilend'+str(sg),panel([(3880,1060),(3880,1117),(4200,1177),(4200,1144),(3977,1040)],min(860*sg,865*sg),max(860*sg,865*sg)),red)
 for s in [-1,1]:add('panels','tailcorner'+str(s),rect(4031,s*912,499,47,146,238),red)
 add('panels','transom',box(4003,-862,728,38,1724,30),red)
 add('panels','tail_under',box(4003,-830,466,38,1660,40),red)
 add('panels','diffuser_end',plate(3880,294,4050,421,550,12).cut(cyl((3865,-171,402),(4072,-171,402),47)),bk)
 for i,(a,b) in enumerate(zip(cappts[:2],cappts[1:3])):
  x,z=lid(*a);xx,zz=lid(*b)
  hatch=plate(x,z,xx,zz,1198,6).cut(cyl((3840,543,735),(3840,543,820),5.2)).cut(cyl((3840,-543,735),(3840,-543,820),5.2)).cut(cyl((2740,543,966),(2740,543,1070),5.2)).cut(cyl((2740,-543,966),(2740,-543,1070),5.2))
  if not i:
   # Five rear-facing louvres. Separate splash guards feed two longitudinal rain gutters.
   def deckZ(u):return 785+(3872-u)*.08
   for j in range(5):
    xs=3240+109*j;tag=str(j);top=deckZ(xs)
    hatch=hatch.cut(box(xs,-440,750,50,880,115))
    shade=[(xs-21,top+1.68),(xs+1,top+21),(xs+74,top+22),(xs+74,top+13),(xs+71,top+13),(xs+71,top+19),(xs+1,top+18),(xs-17,top+1.36)]
    add('lid','louvre'+tag,panel(shade,-458,458),dark)
    for sg in (-1,1):
     add('lid',f'cap{sg}_{j}',panel([(xs-19,top+1.52),(xs+1,top+19),(xs+71,top+19),(xs+71,top-5.68)],sg*454-1.6,sg*454+1.6),dark)
     # Horizontal drip shelf slopes towards the gutters at Y ±480.
     add('lid',f'drip{sg}_{j}',pr([(xs-11,0,top-25),(xs+62,0,top-25),(xs+62,0,top-27),(xs-11,0,top-27)],(0,sg*481,-9)),steel)
     add('lid',f'dripTab{sg}_{j}',rect(xs+57,sg*452,top-34,8,7,24),steel)
   for sg in (-1,1):
    for k,(y,w,h) in enumerate([(480,36,2),(463,2,14),(497,2,14)]):
     add('lid',f'gutter{sg}_{k}',plate(3220,deckZ(3220)-39+h,3805,deckZ(3805)-39+h,w,h,sg*y),rim)
    for xs in (3230,3788):add('lid',f'gutterTab{sg}_{xs}',rect(xs,sg*497,deckZ(xs)-30,14,2,24),steel)
  add('lid',('window' if i else 'ventedCover')+str(i),hatch,glass if i else dark)
  for sg in (-1,1):
   add('lid',f'seal{sg}_{i}',plate(x,z+1,xx,zz+1,18,8,sg*609),bk)
   for no in range(4):
    u=a[0]+(b[0]-a[0])*(no+0.5)/4;v=a[1]+(b[1]-a[1])*(no+0.5)/4;tx,tz=lid(u,v)
    add('lid',f'fast{sg}_{i}_{no}',cyl((tx,sg*609,tz-9),(tx,sg*609,tz+4),4.8),al)
 x0,z0=lid(*cappts[-1])
 add('glass','upper_backlight',plate(x0-5,z0+1,2330,1155,1222,6),glass)
 for s in [-1,1]:
  # The polymer pane is separately sealed to its frame.
  for j,(u,v) in enumerate(zip(cappts[:2],cappts[1:])):
   a,b=lid(*u);d,e=lid(*v)
   add('lid','side_rail'+str(s)+str(j),plate(a,b-6,d,e-6,24,8,543*s),red)
cladding()
exec((root/'src/mounts.py').read_text())
exec((root/'src/equipment.py').read_text())
exec((root/'src/mechanisms.py').read_text())
exec((root/'src/weather.py').read_text())
def rotated(s,angle):
 return s.translate((0,0,angle))
def export(name,groups,theta=0):
 ass=cq.Assembly(name=name);n=0
 for g in groups:
  sub=cq.Assembly(name=g)
  for nm,sh,col in parts[g]:
   if g=='lid' and theta:sh=rotated(sh,theta)
   sub.add(sh,name=nm,color=cq.Color(*[int(col[j:j+2],16)/255 for j in (1,3,5)],.29 if g=='glass' or (g=='lid' and nm.startswith('window')) else 1.))
   n+=1
  ass.add(sub)
 ass.export(str(folder/(name+'.step')))
 print(name,n,flush=True)
def verify():
 total=0
 for a,b in [('wheelair','wheels'),('wheelair','lighting'),('wheelair','links'),('hvac','frame'),('hvac','steering'),('hvac','pipes'),('extractor','frame'),('extractor','lighting'),('extractor','battery'),('extractor','pipes'),('pipes','frame'),('pipes','rear'),('pipes','wheels'),('pipes','panels'),('pipes','floor'),('steering','frame'),('steering','wheels'),('pipes','steering'),('pipes','tunnel'),('tank','pipes'),('tank','rear'),('tank','frame'),('tank','drive'),('cooling','floor'),('cooling','panels'),('cooling','frame'),('cooling','rear'),('cooling','drive'),('lighting','wheels'),('cooling','wheels'),('tank','wheels'),('battery','frame'),('drive','rear'),('cabin','rear'),('lid','rear'),('fit','floor'),('fit','frame'),('fit','lid'),('fit','glass'),('wheels','frame'),('wheels','panels'),('wheels','rear'),('drive','frame'),('cabin','frame'),('cabin','glass'),('lid','frame'),('drive','lid'),('lid','glass'),('glass','frame'),('cooling','links'),('floor','wheels'),('floor','links'),('floor','frame')]:
  pairs=[]
  for n,s,_ in parts[a]:
   if a=='fit' and 'helmet' not in n:continue
   if a=='wheels' and 'tyre' not in n:continue
   for m,t,_ in parts[b]:
    if b=='wheels' and 'tyre' not in m:continue
    aa=s.BoundingBox();bb=t.BoundingBox()
    if any(getattr(aa,k+'max')<=getattr(bb,k+'min') or getattr(aa,k+'min')>=getattr(bb,k+'max') for k in 'xyz'):continue
    if a=='pipes':
     def overlaps(e):
      box=e.BoundingBox()
      return all(getattr(box,k+'max')>getattr(bb,k+'min') and getattr(box,k+'min')<getattr(bb,k+'max') for k in 'xyz')
     vol=sum(u.intersect(t).Volume() for u in s.Solids() if overlaps(u))
    else:vol=s.intersect(t).Volume()
    if vol>0.1:pairs.append((n,m,round(vol,1)))
  total+=len(pairs)
  print(a,b,len(pairs),pairs[:8]);yield [a,b,pairs]
def mesh():
 m=[]
 for g,ls in parts.items():
  for nm,sh,col in ls:
   verts,tri=sh.tessellate(.75,.24)
   m.append([g,nm,col,[round(v,2) for pt in verts for v in pt.toTuple()],[v for t in tri for v in t]])
 (folder/'scene.json').write_text(json.dumps(m,separators=(',',':')))
if __name__=='__main__':
 mesh()
 body=[g for g in parts if g!='fit']
 export('Kop01',body)
 export('Frame',['frame','rear'])
 export('Body',['glazing','wheelair','extractor','panels','glass','lid','floor','fixtures'])
 export('Systems',['glazing','hvac','wheelair','extractor','tunnel','tank','pipes','clips','cooling','lighting','battery','injection'])
 export('RunningGear',['links','wheels','steering'])
 export('Service',body,p['lift_angle'])
 (out/'contacts.json').write_text(json.dumps(list(verify()),indent=2))
 if '--check' in sys.argv:
  import runpy
  sys.modules['cad']=sys.modules[__name__]
  runpy.run_path(str(root/'src/validate.py'))
