# Rack housing, bellows and pinion are packaging parts, not a measured replacement rack.
g='steering'
def cylinder(name,a,b,d,mat=steel):
 part(g,name,cyl(a,b,d/2),mat)
def coretube(n,y,t,r,m):cylinder(n,(822,y,260),(822,t,260),r,m)
coretube('housing',-266,266,48,al)
coretube('slide',-360,360,24,steel)
for s in [-1,1]:
 for j in range(10):
  coretube('boot'+str((s,j)),s*(263+j*10),s*(270+j*10),64-j*2.9,bk)
  coretube('bellows'+str((s,j)),s*(270+j*10),s*(273+j*10),53-j*2.9,rim)
 coretube('gaiter'+str(s),s*356,s*364,42,al)
 coretube('saddle'+str(s),s*191,s*223,64,rim)
 part(g,'plate'+str(s),rect(822,s*207,221,115,48,8),steel)
 for x in [781,863]:stud(g,'rack',(x,s*207,231),(0,0,1),10,33,'rack saddle')
 part(g,'rack_support'+str(s),tube((822,s*207,221),(700,s*298,170),23,2).cut(cyl((700,-556,170),(700,556,170),19)),steel)
 a=np.array([822,s*360,260]);u=np.array([5,316.5*s,14]);u=u/np.linalg.norm(u)
 for i in [138,181]:
  part(g,'adjuster'+str((s,i)),tube(a+u*i,a+u*(i+21),25,4),al)
 part(g,'rod_end'+str(s),cyl((827,s*676.5,254),(827,s*676.5,296),11),steel)
for i,(a,b,diam,mat) in enumerate([((822,-142,260),(895,-138,378),55,rim),((895,-138,378),(965,-149,494),23,steel),((965,-149,494),(1290,-330,648),22,al),((1014,-176,517),(1171,-264,590),32,steel),((1290,-330,648),(1480,-330,712),49,rim)]):
 cylinder('column'+str(i),a,b,diam,mat)
for i,(x,y,z) in enumerate([(965,-149,494),(1290,-330,648)]):
 part(g,'joint'+str(i),Solid.makeSphere(22,(x,y,z),angleDegrees1=-90),steel)
 cylinder('cross'+str(i),(x,y-26,z),(x,y+26,z),20,al)
 cylinder('journal'+str(i),(x-22,y,z),(x+22,y,z),14,al)
part(g,'column_support',tube((1290,-330,648),(990,-330,726),27,2).cut(cyl((990,-666,726),(990,666,726),19)),steel)
# Fuel service hardware, nominal envelopes.
g='injection'
cylinder('fuel_rail',(2932,-113,695),(2932,432,695),23,'#0c8079')
for y in [-57,78,213,348]:
 cylinder('injector'+str(y),(2932,y,692),(2970,y,653),19,bk)
cylinder('regulator',(2932,383,676),(2932,383,725),33,rim)
cylinder('pump_in_cell',(2610,314,288),(2610,314,496),38,al)
cylinder('filter',(2610,344,535.4),(2610,413,559.4),30,rim)
for y in [12,307]:stud(g,'rail',(2946,y,707),(0,0,1),6,27,'intake')
for x,y,z in [(2610,314,525),(2592,225,525),(2580,278,563),(2932,432,695),(2932,383,694)]:
 cylinder('union'+str((x,y)),(x,y,z-8),(x,y,z+6),16,al)
dump('interfaces','id group component carrier X Y Z Nx Ny Nz diameter_mm length_mm',register)
