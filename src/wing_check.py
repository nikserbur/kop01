"""Geometric interfaces, with no claims about load capacity or strength."""
def check(parts,out):
 import json
 panels={n:t for n,t,_ in parts['panels']+parts['lid']}
 rows=[]
 def pair(a,b,mate):
  x=panels[a];y=panels[b]
  d=x.distance(y);vol=x.intersect(y).Volume()
  rows.append(dict(parts=[a,b],gap_mm=round(d,4),overlap_mm3=round(vol,4),expected_contact=mate))
 for side in ['-1','1']:
  root='foilbase'+side;arm='foilstand'+side;shoe='foilSaddle'+side
  pair('ventedCover0',root,True);pair(root,arm,True);pair(arm,shoe,True)
  pair('side_rail'+side+'0','foilBacking'+side,True)
  pair('ventedCover0','side_rail'+side+'0',True)
  pair('foilend'+side,'aerofoil',True)
  for x in ['3540','3740']:
   bolt='foilFootBolt'+side+'_'+x
   nut='foilNut'+side+'_'+x
   pair(nut,'foilBacking'+side,True);pair(nut,bolt,False)
   pair(root,bolt,True)
   for member in ['ventedCover0','side_rail'+side+'0','foilBacking'+side]:pair(bolt,member,False)
  pair(shoe,'aerofoil',True);pair(arm,'aerofoil',False)
  pair('deckClose'+side,'lip',True)
  for n in panels:
   if n.startswith('foilbolt'+side+'_'):
    insert=n.replace('foilbolt','foilInsert')
    pair(n,arm,False);pair(n,shoe,True)
    pair(insert,'aerofoil',True);pair(insert,n,True);pair(n,'aerofoil',False)
 pair('lip','deckRunout',True)
 (out/'wing_fit.json').write_text(json.dumps(rows,indent=2))
 assert all(p['overlap_mm3']<.1 and (p['gap_mm']<.01)==p['expected_contact'] for p in rows),rows
