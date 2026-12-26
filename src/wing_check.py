"""Geometric interfaces, with no claims about load capacity or strength."""
def check(parts,out):
 import json
 panels={n:t for n,t,_ in parts['panels']}
 rows=[]
 def pair(a,b,mate):
  x=panels[a];y=panels[b]
  d=x.distance(y);vol=x.intersect(y).Volume()
  rows.append(dict(parts=[a,b],gap_mm=round(d,4),overlap_mm3=round(vol,4),expected_contact=mate))
 for side in ['-1','1']:
  root='foilbase'+side;arm='foilstand'+side;shoe='foilSaddle'+side
  pair('lip',root,True);pair(root,arm,True);pair(arm,shoe,True)
  pair(shoe,'aerofoil',True);pair(arm,'aerofoil',False)
  pair('deckClose'+side,'lip',True)
  for n in panels:
   if n.startswith('foilbolt'+side+'_'):
    pair(n,arm,False)
 pair('lip','deckRunout',True)
 (out/'wing_fit.json').write_text(json.dumps(rows,indent=2))
 assert all(p['overlap_mm3']<.1 and (p['gap_mm']<.01)==p['expected_contact'] for p in rows),rows
