"""Mount stations and service envelopes. No thread, material, weld or preload definition."""
register=[]
def part(g,n,sh,c=steel):add(g,n,sh,c)
def stud(g,name,a,axis,d=6,l=24,carrier='bracket'):
 v=np.array(axis,dtype=float);v/=np.linalg.norm(v);q=np.array(a,dtype=float)
 h=lambda t:q+v*t
 number='A%03d'%(len(register)+1)
 sh=assemble([cyl(h(-l),h(0),d*.48),tube(h(-1),h(1),d*2.7,d*.84),cyl(h(1),h(1+.57*d),.88*d),tube(h(3-l),h(3+d*.8-l),2*d,d*.49)])
 part(g,number+'_'+name,sh,al);register.append([number,g,name,carrier,*q.round(1),*v.round(3),d,l])
def stay(g,name,a,b,d=20,c=steel):
 part(g,name,tube(np.array(a),np.array(b),d,min(2,d/4)),c)
def rounded(x,y,z,l,w,h,r):
 return cq.Workplane("XY").newObject([rect(x,y,z,l,w,h)]).edges("|Z").fillet(r).val()
# FT3-1999 reference SA-AA-030, internal space 339 x 339 x 234. No claim for container approval.
g='tank'
part(g,'container',rect(2660,270,267,343,343,238).cut(rect(2660,270,269,339,339,236)),steel)
part(g,'bladder_envelope',rounded(2660,270,269,339,339,234,24),'#ad8039')
part(g,'lid',rect(2660,270,503,343,343,3),al)
part(g,'top_plate',rounded(2650,270,506,185,142,8,11),rim)
part(g,'filler',cyl((2689,270,514),(2689,270,566),36),al)
part(g,'cap',cyl((2689,270,566),(2689,270,578),44),red)
part(g,'roll_valve',cyl((2580,278,514),(2580,278,563),12),orange)
for j,(x,y) in enumerate([(2592,225),(2610,314)]):part(g,'port'+str(j),cyl((x,y,514),(x,y,525),9),steel)
for y in [128,413]:
 stay(g,'cradle'+str(y),(2460,y,252),(2840,y,252),25)
 for x in [2508,2812]:stud(g,'tank_rail',(x,y,515),(0,0,1),8,24,'tank strap')
 part(g,'strap'+str(y),rect(2660,y,507,344,22,4),rim)
 for x in [2486,2834]:part(g,'band'+str((x,y)),rect(x,y,248,4,22,264),rim)
for x in [2481,2842]:
 part(g,'bulkhead'+str(x),rect(x,270,221,3,382,422),al)
 for y in [100,440]:stud(g,'partition',(x+2,y,590),(1,0,0),6,16,'partition return')
part(g,'fire_partition',rect(2661,82,220,362,3,424),al)
wall=rect(2661,458,220,362,3,424)
for name,a,bq,rad in [('feed',(2610,314,525),(2610,530,600),5),('return',(2655,486,615),(2640,412,582),4),('vent',(2540,480,621),(2570,300,615),6)]:
 a=np.array(a);u=np.array(bq)-a;pos=a+(458-a[1])/u[1]*u;u=u/np.linalg.norm(u)
 wall=wall.cut(cyl(pos-35*u,pos+35*u,rad+4))
 part(g,'gland_'+name,tube(pos-9*u,pos+9*u,2*rad+8,3.8),bk)
part(g,'outboard_wall',wall,al)
part(g,'lower_tray',rect(2661,270,220,362,380,3),al)
part(g,'service_roof',rect(2661,270,644,362,380,3).cut(cyl((2689,270,640),(2689,270,652),55)),al)
part(g,'service_hatch',cyl((2689,270,647),(2689,270,650),65),rim)
# Lampholders on a separate front bridge. Optical unit and ring removable.
g='lighting'
stay(g,'bridge',(132,-780,247),(132,780,247),26)
for s in [-1,1]:
 k=str(s);y=s*603
 stay(g,'foot'+k,(265,s*495,245),(132,s*535,247),24)
 stay(g,'stay'+k,(265,s*480,490),(97,s*518,458),20)
 part(g,'cup'+k,tube((42,y,405),(125,y,405),180,3),rim)
 part(g,'cupBack'+k,cyl((125,y,405),(130,y,405),89),steel)
 part(g,'rim'+k,tube((5,y,405),(43,y,405),186,8),al)
 part(g,'gasket'+k,tube((5,y,405),(23,y,405),172,3),ink)
 plate0=rect(95,y,241,5,243,285).cut(cyl((90,y,405),(110,y,405),92))
 for angle in [90,210,330]:
  a=math.radians(angle);u=y+106*math.cos(a);z=405+106*math.sin(a)
  plate0=plate0.cut(cyl((90,u,z),(106,u,z),3.5))
  stud(g,'aim',(30,u,z),(-1,0,0),6,86,'headlamp cup')
  part(g,'spring'+k+str(angle),assemble([tube((x,u,z),(x+2,u,z),13,2) for x in range(45,90,6)]),steel)
 part(g,'headlamp_plate'+k,plate0,steel)
 for a in [-102,102]:
  stud(g,'lamp_base',(145,y+a,247),(1,0,0),8,58,'front bridge')
  stay(g,'footplate'+str((s,a)),(96,y+a,247),(132,y+a,247),18)
 for j in [578,709]:
  part(g,'tail_cup'+str((s,j)),tube((3980,s*j,614),(4041,s*j,614),76,4),steel)
  part(g,'tail_ring'+str((s,j)),tube((4040,s*j,614),(4063,s*j,614),78,5),ink)
  for z in [570,658]:stud(g,'tail_plate',(4047,s*j,z),(1,0,0),5,27,'tail rail')
 for z in (568,658):
  part(g,'tail_rail'+str((s,z)),rect(4017,441*s,z,20,794,14),steel)
  stay(g,'tail_foot'+str((s,z)),(3865,s*620,689),(4014,s*620,z),18)
 stud(g,'rain_lamp',(4045,s*34,613),(1,0,0),5,24,'centre carrier')
 # Diagonal radiator. Flow comes in through a forward facing slot, leaves through the deck.
 g='cooling'
 def core(n,x1,y1,x2,y2,z,h,d,color):
  axis=np.array([x2-x1,y2-y1]);normal=np.array([-axis[1],axis[0]])/np.linalg.norm(axis)*d/2
  pts=[(x+normal[0]*i,s*(y+normal[1]*i),z) for x,y,i in [(x1,y1,-1),(x2,y2,-1),(x2,y2,1),(x1,y1,1)]]
  part(g,n+k,pr(pts,(0,0,h)),color)
 core('matrix',2460,906,2699,738,280,386,32,'#434951')
 for z in [340,598]:
  part(g,'neck'+str((s,z)),tube((2670,s*737,z),(2670,s*767,z),31,2),al)
 for z in [265,666]:core('header'+str(z),2456,909,2701,736,z,15,37,al)
 for j in range(1,28):core('fin'+str(j),2464,903,2695,741,277+j*14,2,34,steel)
 for x,y in [(2460,903),(2695,741)]:
  for z in [264,683]:
   part(g,'grommet'+str((s,x,z)),cyl((x,s*y,z-9),(x,y*s,z+9),12),bk)
   stud(g,'isolation',(x,s*y,z+11),(0,0,1),6,36,'sidepod cradle')
   stay(g,'bearer'+str((s,x,z)),(x,s*y,z),(x,s*707,z),17)
 part(g,'flare'+k,pr([(2395,975*s,269),(2395,979*s,269),(2460,917*s,269),(2460,913*s,269)],(0,0,410)),ink)
 part(g,'upper_duct'+k,plate(2390,685,2680,685,168,4,s*841),ink)
 part(g,'ramp'+k,plate(2710,270,2950,628,180,4,s*822),ink)
 part(g,'inner'+k,panel([(2445,269),(2445,679),(2710,726),(2950,738),(2950,628),(2710,269)],min(728*s,732*s),max(728*s,732*s)),rim)
 part(g,'pod_top'+k,plate(2680,685,2760,741,173,3,s*819),rim)
 part(g,'pod_exit'+k,plate(2760,741,2950,741,150,3,s*807),rim)
 # Four continuous walls over the arch, then down and inboard to slots beside the diffuser fins.
 stations=[(2950,735,879,628,738),(3210,735,879,654,738),(3550,735,879,654,738),(3660,735,879,520,680),(3760,735,879,304,461),(3910,347,490,192,311),(4000,347,490,180,223)]
 def shell_section(row,offset):
  x,yi,yo,zb,zt=row
  return cq.Wire.makePolygon([V(x,sgn*s,z) for sgn,z in [(yi-offset,zb-offset),(yo+offset,zb-offset),(yo+offset,zt+offset),(yi-offset,zt+offset)]],close=True)
 for j,(aa,bb) in enumerate(zip(stations,stations[1:])):
  def loft(gap):return Solid.makeLoft([shell_section(t,gap) for t in (aa,bb)],True)
  part(g,'outlet'+str((s,j)),loft(2.5).cut(loft(0)),rim)
 for x in [3000,3380,3610]:
  part(g,'duct_tab'+str((s,x)),rect(x,s*887,705,30,18,4),steel)
  stud(g,'duct_side',(x,s*892,712),(0,0,1),6,17,'arch support')
 part(g,'inlet_floor'+k,plate(2390,270,2710,270,168,4,s*840),ink)
 part(g,'inlet_mouth'+k,rect(2395,870*s,212,15,224,500).cut(rect(2395,870*s,267,32,208,412)),red)
 for j in [0,1]:
  center=np.array([2640,s*861,372+j*198]);a=np.array([.575,s*.818,0]);b=np.array([.818,-s*.575,0])
  part(g,'fan_ring'+str((s,j)),tube(center-a*9,center+a*6,166,5),bk)
  part(g,'fan_hub'+str((s,j)),cyl(center-a*13,center+a*16,24),rim)
  for i in range(6):
   angle=i*math.pi/3;v=b*math.cos(angle)+np.array([0,0,math.sin(angle)])
   part(g,'blade'+str((s,j,i)),cyl(center+v*21,center+v*70,8),bk)
 g='lighting'
# Chassis interfaces. Forks, bushings, cap plates and rack cradles.
for j,sub in enumerate(kin):
 for s in [-1,1]:
  d={k:np.array(v,dtype=float)*[1,s,1] for k,v in sub['pts'].items()}
  sign='L' if s==-1 else 'R';ax=6 if j else 1
  g='supports'
  for key in ['front','back','inner']:
   if not j and key=="inner":continue
   q=d[key];x,y,z=q;nm=sign+str(j)+key
   for a in [-1,1]:
    cheek=rect(x,y+23*a,z-20,49,5,49).cut(cyl(q-[0,32,0],q+[0,32,0],6.6))
    part(g,nm+str(a),cheek)
   stud(g,nm,(x,y+27,z),(0,1,0),12,70,'double shear')
   end=np.array(nodes[sign+'b'+str(ax)])
   stay(g,'saddle'+nm,q+[0,0,-15],end,26)
  x,y,z=d['mount'];q=np.array([x,y,z])
  part(g,sign+'tower'+str(j),rect(x,y,z,128,134,6).cut(cyl(q-1,q+[0,0,10],27)),steel)
  for a in np.arange(3)*2*math.pi/3:
   stud(g,'strut',(x+49*math.cos(a),y+49*math.sin(a),z+7),(0,0,1),10,30,'tower')
  stay(g,sign+'tower_knee'+str(j),q+[-57,0,0],nodes[sign+'u'+str(ax)],25)
# Cradles for power unit, cockpit, external composite panels.
g='supports'
for i,(a,b) in enumerate([((2900,508,342),(2700,631,175)),((3320,-609,386),(3495,-636,180)),((3440,377,370),(3495,636,180)),((3050,-321,285),(2700,-631,175))]):
 part(g,'rubber'+str(i),tube(a,np.array(a)+[0,0,39],66,26),bk)
 stay(g,'engine_link'+str(i),a,b,32)
 stud(g,'powertrain',np.array(a)+[0,0,42],(0,0,1),12,64,'subframe isolator')
for s in [-1,1]:
 for x in [1480,1760]:
  part(g,'seat_cross'+str((s,x)),rect(x,s*339,188,30,613,12),steel)
  for y in [107,553]:stud(g,'seat_rail',(x,y*s,205),(0,0,1),8,28,'seat crossmember')
 for x,y,z,name,base in [(1294,734,330,'hinge_low','u2'),(1294,734,636,'hinge_top','u2'),(2204,706,609,'striker','C'),(3852,543,744,'socket','u7'),(2740,543,957,'latch','u5'),(3810,454,537,'exhaust','b7')]:
  stay(g,name+str(s),(x,y*s,z),nodes[('L' if s==-1 else 'R')+base],18)
  stud(g,name,(x,s*y,z),(0,s,0),8,35,base)
 for x,z in [(1120,839),(1570,1128),(2130,1135),(2280,841)]:stud('fixtures','glass',(x,s*(708-95*(z-749)/421),z),(0,s,0),5,21,'window rail')
 for x,z in [(233,402),(1065,668),(2268,690),(3020,708),(3965,695)]:
  stud('fixtures','panel_tab',(x,864*s,z),(0,s,0),6,24,'fender land')
 for x in (1610,1780,1970,2150):stud('fixtures','sill',(x,731*s,180),(0,s,0),6,24,'sill rail')
 for x,y,z,name in [(1120,473,705,'dash'),(885,495,520,'pedals'),(380,79,265,'battery'),(2404,480,399,'bulkhead'),(1050,498,206,'footbox'),(1265,759,758,'mirror')]:
  stud('fixtures',name,(x,y*s,z),(0,0,1),6,24,'carrier')
dump('interfaces','id group component carrier X Y Z Nx Ny Nz diameter_mm length_mm',register)
# Cut the actual feed, return and vent passages into the three nominal sockets.
for i,(name,sh,color) in enumerate(parts['tank']):
 if name in ['port0','port1','roll_valve']:
  q={'port0':('FuelReturn',4.2,-1,-2),'port1':('FuelFeed',5.2,0,1),'roll_valve':('FuelVent',6.2,0,1)}[name]
  pts=[np.array(s[2:]) for s in guides if s[0]==q[0]]
  a=pts[q[2]];v=pts[q[3]]-a;v=v/np.linalg.norm(v)
  sh=sh.cut(cyl(a-v*5,a+v*40,q[1]))
  parts['tank'][i]=(name,sh,color)
