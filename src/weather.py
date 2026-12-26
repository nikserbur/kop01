"""HVAC package, windshield frame lands and wheelhouse ventilation envelope."""
def profile(row,e):
 x,yi,yo,lo,hi=row
 return cq.Wire.makePolygon([V(x,sg*y,z) for y,z in [(yi-e,lo-e),(yo+e,lo-e),(yo+e,hi+e),(yi-e,hi+e)]],close=True)
def hose(g,key,coords,d):
 shapes=[]
 for i,(a,b) in enumerate(zip(coords,coords[1:])):
  shapes.append(tube(a,b,d,1.4))
  if i:shapes.append(Solid.makeSphere(d/2,a,angleDegrees1=-90).cut(Solid.makeSphere(d/2-1.4,a,angleDegrees1=-90)))
 add(g,key,assemble(shapes),rim)
for sg,ss in [(-1,'L'),(1,'R')]:
 # Thin inner arch fence with service apertures at upright and tie rod.
 y=sg*654
 def arch_section(x,b,h):
  return cq.Wire.makePolygon([V(x,sg*a,z) for a,z in [(b-2,158),(b+2,158),(b+2,h),(b-2,h)]],close=True)
 inner=Solid.makeLoft([arch_section(*row) for row in [(350,542,370),(466,542,566),(600,578,642),(700,618,642),(780,604,642),(898,548,590),(1010,542,541),(1040,542,165)]],True)
 for xx,zz,l,h in [(699,159,260,447),(825,209,106,141)]:
  inner=inner.cut(rect(xx,sg*591,zz,l,180,h))
 add('wheelair','shield'+ss,inner,ink)
 # Two flared ducts outside the headlamp cups.
 st=[(54,738,767,324,475),(152,740,827,324,475),(328,717,837,302,444),(340,721,835,294,436)]
 for j,(aa,bb) in enumerate(zip(st,st[1:])):
  def loft(g):return Solid.makeLoft([profile(row,g) for row in (aa,bb)],True)
  add('wheelair','supply'+ss+str(j),loft(2).cut(loft(0)),rim)
 for x,y,z in [(158,835,414),(325,847,385),(428,537,420),(898,543,422)]:
  add('wheelair','stud'+ss+str(x),cyl((x,sg*y,z),(x,sg*(y+10),z),4),steel)
 # Support tab terminates on surface of cage. No drillings in the main hoop.
 def tab(n,a,b):
  v=np.subtract(b,a).astype(float);v/=np.linalg.norm(v)
  add('glazing','saddle'+ss+n,cyl(np.array(a)+v*22.5,np.array(a)+v*26,18),steel)
  add('glazing','post'+ss+n,tube(np.array(a)+v*25,b,16,2),steel)
  add('glazing','pad'+ss+n,cyl(b,np.array(b)+v*4,15),bk)
 for i,x in enumerate((1734,1910,2100,2210)):
  tab('roof'+str(i),(x,sg*(571-13*(x-1635)/715),1117-8*(x-1635)/715),(x,sg*557,1163))
 for i,k in enumerate([.19,.57,.93]):
  a=np.array(nodes[ss+'u2'])*(1-k)+np.array(nodes[ss+'A'])*k
  # Parallel A-post, short bonded land tangent to the inside of the windscreen.
  normal=np.array([-391.,0,645]);normal/=np.linalg.norm(normal)
  add('glazing','land'+ss+str(i),cyl(a+normal*20.8,a+normal*25.8,16),steel)
  add('glazing','gasket'+ss+str(i),cyl(a+normal*25.8,a+normal*29.68,16),bk)
 for i,k in enumerate([.20,.76]):
  a=np.array(nodes[ss+'C'])*(1-k)+np.array(nodes[ss+'B'])*k
  tab('side'+str(i),a,(2211,(691-95*(a[2]-749)/386)*sg,a[2]))
 for i,z in enumerate([789,988]):
  k=(z-692)/417
  a=np.array(nodes[ss+'C'])*(1-k)+np.array(nodes[ss+'B'])*k
  tab('rear'+str(i),a,(2394,sg*539,z))
# PTC module on passenger side under dash, provisional 600 W.
g='hvac'
add(g,'heater_shell',rounded(1238,277,402,191,254,144,14).cut(rect(1238,277,396,178,242,160)),rim)
for i in range(13):add(g,'PTC_'+str(i),rect(1160+i*13,284,461,4,210,61),'#bc6932')
add(g,'impeller_shroud',tube((1238,277,392),(1238,277,454),138,5),bk)
for i in range(9):add(g,'vane'+str(i),rect(1274,277,408,53,9,21).rotate((1238,277,403),(1238,277,404),i*40),steel)
add(g,'motor',cyl((1238,277,389),(1238,277,422),20),bk)
add(g,'plenum',rounded(1238,277,527,185,235,26,10),ink)
hose(g,'hot',[(1230,276,547),(1090,276,556),(1144,276,594),(1144,276,716),(1106,276,741)],42)
add(g,'header',tube((1106,-559,741),(1106,559,741),42,2),rim)
for sg in (-1,1):
 for i,yy in enumerate([125,391]):
  add(g,'demist'+str((sg,i)),rect(1106,sg*yy,727,29,221,31).cut(rect(1106,sg*yy,722,22,214,44)),ink)
  for j in range(6):add(g,'guide'+str((sg,i,j)),rect(1106,sg*yy-90+36*j,730,24,2,23),steel)
 hose(g,'side'+str(sg),[(1106,sg*555,741),(1129,sg*605,733),(1157,sg*642,752),(1177,sg*658,765)],33)
 for x in [1174,1305]:
  add(g,'heater_ear'+str((sg,x)),rect(x,277+sg*121,547,24,29,13),steel)
  add(g,'screw'+str((sg,x)),cyl((x,277+sg*121,540),(x,277+sg*121,569),4),al)
