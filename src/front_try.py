from optim import *
def tryme(pos,t):
 n=dict(nodes);e=list(bars)
 e.remove(('Lb1','Rb1','main'))
 if pos:
  for s,d in [('L',-1),('R',1)]:
   n[s+'V']=(700,d*pos,170)
   e+=[(s+'b1',s+'V','main'),(s+'V',s+'u1',t)]
  e.append(('LV','RV','main'))
 else:
  n['FV']=(700,0,170)
  for s in 'LR':e+=[(s+'b1','FV','main'),('FV',s+'u1',t)]
 K,m=assembler(n,e);k,b=runs(K,n)
 return [pos,t,m,k,b]
for pos in [0,80,150,240]:
 for t in ['brace','thin','main']:print(tryme(pos,t))
