"""Coordinates are mm: X aft, Y right, Z up. Beam axes, not a cut list."""
from pathlib import Path
import math,json
import numpy as np
root=Path(__file__).resolve().parents[1]
p=json.loads((root/'params.json').read_text())
out=root/'analysis';out.mkdir(exist_ok=True)
nodes={};bars=[]
def node(n,x,y,z):nodes[n]=(x,y,z)
def link(a,b,t='main'):
 assert a!=b and not any({a,b}=={i,j} for i,j,_ in bars)
 bars.append((a,b,t))
def chain(ns,t='main'):
 for i,j in zip(ns,ns[1:]):link(i,j,t)
X=[265,p['front'],1110,1630,2360,2700,p['rear'],3865]
S=p['cabin_clear']/2+26
for char,sg in [('L',-1),('R',1)]:
 for j,x in enumerate(X):
  for key,ww,zz in [('b',[495,556,539,S,S,631,636,615],[205,170,170,170,170,175,180,505]),('u',[480,560,S,S,S,603,645,620],[315,620,684,360,394,687,684,689])]:
   node(f'{char}{key}{j}',x+({3:-220,6:115}.get(j,0) if key=='b' else 0),sg*ww[j],zz[j]+p['floor']-145)
  if j==2:node(char+'u2',990,sg*666,726)
  link(f'{char}b{j}',f'{char}u{j}')
 for key in 'bu':chain([f'{char}{key}{j}' for j in range(len(X))])
 link(char+'u1',char+'b2','brace')
 for j in [0,2,3,4,5,6]:link(f'{char}b{j}',f'{char}u{j+1}','brace')
 node(char+'A',1635,sg*571,p['roof']-58)
 node(char+'B',2350,sg*558,p['roof']-66)
 node(char+'C',2360,sg*651,692)
 chain([char+'u2',char+'A',char+'B',char+'C',char+'u4'],'hoop')
 link(char+'B',char+'u5');link(char+'C',char+'u5','brace')
for i in [0,1,2,3,4,5,6,7]:link('Lb'+str(i),'Rb'+str(i))
for i in [0,1,2,5,7]:link('Lu'+str(i),'Ru'+str(i))
for i in ['A','B','C']:link('L'+i,'R'+i,'hoop')
for i in [0,1,2,4,5]:link('Lb'+str(i),'Rb'+str(i+1),'brace')
for a,b in [('Lb0','Ru0'),('Lb4','RC'),('LB','RC'),('Lb7','Ru7')]:link(a,b,'hoop' if a=='LB' else 'brace')
def sec(t):
 D,h=p['sections_mm'][t]; d=D-2*h
 return np.pi*(D**2-d**2)/4,np.pi*(D**4-d**4)/64
def length(a,b):return math.dist(nodes[a],nodes[b])
def lid(u,v,angle=0):
 x,z=p['hinge']; a=math.radians(angle)
 return (x-u*math.cos(a)+v*math.sin(a),z+u*math.sin(a)+v*math.cos(a))
roof_slope=(1155-p['tail_deck_z'])/(p['tail_transition_x']-p['roof_break_x'])
def deck_z(x):return p['tail_deck_z']+roof_slope*(p['tail_transition_x']-x)
lidpts=[(0,0),(1542,1542*roof_slope),(1342,766-p['hinge'][1]),(0,754-p['hinge'][1])]
def envelope(a):
 r=math.radians(a);x,z=p['hip_x'],p['hip_z']
 return (x+490*math.sin(r),z+490*math.cos(r),z+490*math.cos(r)+280)
if __name__=='__main__':print(len(nodes),len(bars))

# Add a triangulated upper front bay, roof diagonal and under-seat diagonal.
for a,b,section in [('LA','RB','hoop'),('Lu0','Ru1','brace'),('Lu1','Ru2','brace'),('Lb3','Rb4','brace')]:link(a,b,section)
original=bars[:];before=dict(nodes)
# One continuous weldment. Two converging rear V braces keep the engine centre open.
def rear(n):return n in ('arch','tail') or n[-1] in '567'
bars.remove(('Lu7','Ru7','main'))
node('arch',2740,0,935)
node('tail',3865,0,689)
for s in 'LR':
 link(s+'B',s+'u6','main')
 link(s+'u5','arch','brace');link(s+'u6','arch','brace')
 link(s+'u6','tail','brace');link(s+'u7','tail','main')
standard=bars[:]
def group(a,b,t):
 if t in ['hoop','joint'] or (not rear(a) and not rear(b) and max(nodes[a][0],nodes[b][0])>1110):return 'fixed'
 return ('rear' if rear(a) and rear(b) else 'front')+('_web' if t=='brace' else '_rail')
def apply(mapping):
 bars[:]=[(a,b,mapping.get(group(a,b,t),t)) for a,b,t in standard]
def final_sections():
 c=json.loads((out/'choice.json').read_text());apply(c['sections']);q=c.get('refinement',{});nodes['arch']=tuple(c.get('arch',nodes['arch']))
 for i,(a,b,t) in enumerate(bars):
  if rear(a) and rear(b):
   key='arch' if 'arch' in (a,b) else ('tail_cross' if '6' in a else 'tail_top') if 'tail' in (a,b) else 'bay_brace' if group(a,b,t)=='rear_web' else ''
   bars[i]=a,b,q.get(key,t)
if (out/'choice.json').exists():final_sections()
front_u=p['hinge'][0]-p['lid_front']
cappts=[(0,0),(542,542*roof_slope),(front_u,front_u*roof_slope)]

# A physical node at the crossing avoids two intersecting, uncoupled beams.
def roof_package(coords,members,cross=True,fan=True,fan_profile='main'):
 if cross:
  coords['roofX']=(1997,0,p['roof']-62)
  members.remove(('LA','RB','hoop'))
  for k in ('LA','RB','RA','LB'):members.append((k,'roofX','hoop'))
 if fan:
  for k in ('LB','RB'):members.append((k,'arch',fan_profile))
import sys
if Path(sys.argv[0]).stem not in ['optim','refine','comparison']:
 roof_package(nodes,bars)
def front_v(n,e):
 n['FV']=(700,0,170)
 e.remove(('Lb1','Rb1','main'))
 for s in 'LR':e.extend([(s+'b1','FV','main'),('FV',s+'u1','brace')])
def rear_set(a,b):
 if 'arch' in (a,b):return 'junction' if a.endswith('B') else 'arch'
 if 'tail' in (a,b):return 'tail_cross' if '6' in a else 'tail_top'
 if rear(a) and rear(b) and a[-1]!=b[-1] and a[1]!=b[1]:return 'web'
 return 'base'
if Path(sys.argv[0]).stem not in ['optim','refine','comparison','front_try']:
 front_v(nodes,bars)
 if (out/'tail_final.json').exists() and Path(sys.argv[0]).stem!='rear_search':
  cfg=json.loads((out/'tail_final.json').read_text())['profiles']
  bars[:]=[(a,b,cfg.get(rear_set(a,b),t)) for a,b,t in bars]
def floor_x(coords,members):
 coords['floorX']=(1885,0,170)
 members.remove(('Lb3','Rb4','brace'))
 for key in ('Lb3','Rb4','Rb3','Lb4'):members.append((key,'floorX','brace'))
if Path(sys.argv[0]).stem not in ['optim','refine','comparison','front_try','rear_search','floor_test']:floor_x(nodes,bars)

# R3.6 local section search, same topology. All left/right substitutions are paired.
def local_size(els,mask):
 pairs=[('u1','u2'),('b6','u6'),('u3','u4'),('b6','b6'),('b3','u4')]
 for j,(a,b,t) in enumerate(els):
  if a[0] not in 'LR' or b[0] not in 'LR':continue
  for k,key in enumerate(pairs):
   if (mask>>k)&1 and (a[1:],b[1:])==key and (a[0]==b[0])==(k!=3):
    els[j]=a,b,'big'
if Path(sys.argv[0]).stem not in ['optim','refine','comparison','front_try','rear_search','local_size']:
 local_size(bars,json.loads((out/'local_size.json').read_text())['mask'] if (out/'local_size.json').exists() else 0)
