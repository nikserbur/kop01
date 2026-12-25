from optim import *
rows=[]
for mode in ['single','cross']:
 if mode=='cross':floor_x(nodes,bars)
 K,m=assembler(nodes,bars);k,b=runs(K,nodes)
 rows.append([mode,m,k,b])
print(rows)
dump('floor_test','layout kg K_Nm_deg B_N_mm',rows)
