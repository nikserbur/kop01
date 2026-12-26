// D3Q19 lattice Boltzmann, regularized BGK with Smagorinsky closure. Coordinates in millimetres. Half width by symmetry.
// Envelope incl. stationary wheels & shrouded cooling ducts. DIFFUSE is a moving
// Maxwell wall. SLIP is the shear-free control. LEGACY isolates the failing R5 wall.
#if !defined(SLIP) && !defined(DENSITY) && !defined(LEGACY) && !defined(DIFFUSE)
#define DIFFUSE
#endif
#include <cstdio>
#include <string>
#include <cstdlib>
#include <cmath>
#include <thread>
#include <vector>
#include <algorithm>
#include <barrier>
using namespace std;
struct Cell{float f[19];};
constexpr int cx[]={0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0};
constexpr int cy[]={0,0,0,1,-1,0,0,1,-1,-1,1,0,0,0,0,1,-1,1,-1};
constexpr int cz[]={0,0,0,0,0,1,-1,0,0,0,0,1,-1,-1,1,1,-1,-1,1};
constexpr int back[]={0,2,1,4,3,6,5,8,7,10,9,12,11,14,13,16,15,18,17};
constexpr int flip[]={0,1,2,4,3,5,6,9,10,7,8,11,12,13,14,18,17,16,15};
constexpr int zflip[]={0,1,2,3,4,6,5,7,8,9,10,13,14,11,12,17,18,15,16};
constexpr float U=.052f;
float weight(int q){return q==0?1.f/3:q<=6?1.f/18:1.f/36;}
double interp(double x, initializer_list<pair<double,double>> ps){
 auto a=ps.begin();if(x<=a->first)return a->second;
 for(auto b=ps.begin()+1;b!=ps.end();++b,++a)if(x<=b->first)return a->second+(x-a->first)*(b->second-a->second)/(b->first-a->first);
 return a->second;
}
// Two ducts over the arches exhausting above the continuous ramp, into the base.
bool duct(double x,double y,double z){
 if(x<2795 || x>4100 || y<295|| y>1023)return false;
#if defined(R43)
 double inner=interp(x,{{2795,760},{2900,676},{2950,676},{3010,688},{3050,694},{3120,700},{3220,710},{3300,710},{3450,710},{3560,717},{3650,727},{3750,697},{3830,596},{3930,369},{4050,301}});
 double outer=interp(x,{{2795,988},{2900,974},{2950,974},{3010,970},{3050,967},{3120,951},{3220,942},{3300,938},{3450,938},{3560,932},{3650,916},{3750,884},{3830,740},{3930,556},{4050,497}});
 double lower=interp(x,{{2795,270},{2900,270},{2950,270},{3010,280},{3050,427},{3120,535},{3220,609},{3300,641},{3450,641},{3560,603},{3650,523},{3750,365},{3830,260},{3930,251},{4050,256}});
 double upper=interp(x,{{2795,676},{2900,676},{2950,685},{3010,716},{3050,730},{3120,737},{3220,738},{3300,738},{3450,738},{3560,738},{3650,704},{3750,506},{3830,348},{3930,363},{4050,363}});
#elif defined(R5)
 double inner=interp(x,{{2795,760},{2900,676},{2950,676},{3010,688},{3050,694},{3120,700},{3220,700},{3300,700},{3450,700},{3560,700},{3650,694},{3750,675},{3800,617},{3830,550},{3880,441},{3950,345},{4050,301}});
 double outer=interp(x,{{2795,988},{2900,974},{2950,974},{3010,970},{3050,967},{3120,961},{3220,958},{3300,958},{3450,958},{3560,938},{3650,912},{3750,882},{3800,848},{3830,829},{3880,796},{3950,767},{4050,738}});
 double lower=interp(x,{{2795,270},{2900,270},{2950,270},{3010,280},{3050,427},{3120,535},{3220,609},{3300,641},{3450,641},{3560,603},{3650,523},{3750,365},{3800,270},{3830,255},{3880,251},{3950,251},{4050,256}});
 double upper=interp(x,{{2795,676},{2900,676},{2950,685},{3010,716},{3050,750},{3120,790},{3220,821},{3300,838},{3450,838},{3560,819},{3650,767},{3750,624},{3800,481},{3830,449},{3880,437},{3950,432},{4050,431}});
#else
 double inner=interp(x,{{2795,760},{2900,676},{2950,676},{3010,688},{3050,690},{3120,684},{3220,679},{3300,679},{3450,679},{3560,679},{3650,678},{3750,677},{3800,673},{3830,670},{3880,659},{3950,572},{4050,454}});
 double outer=interp(x,{{2795,988},{2900,974},{2950,974},{3010,970},{3050,968},{3120,963},{3220,961},{3300,961},{3450,961},{3560,946},{3650,918},{3750,891},{3800,875},{3830,864},{3880,849},{3950,804},{4050,748}});
 double lower=interp(x,{{2795,270},{2900,270},{2950,270},{3010,280},{3050,427},{3120,535},{3220,609},{3300,641},{3450,641},{3560,603},{3650,523},{3750,365},{3800,326},{3830,303},{3880,279},{3950,263},{4050,256}});
 double upper=interp(x,{{2795,676},{2900,676},{2950,685},{3010,738},{3050,764},{3120,796},{3220,828},{3300,843},{3450,843},{3560,826},{3650,773},{3750,686},{3800,626},{3830,595},{3880,541},{3950,474},{4050,436}});
#endif
 return y>=inner&&y<=outer&&z>=lower&&z<=upper;
}
bool matrix(double x,double y,double z){
 return fabs(x-2925)<28 && duct(x,y,z);
}
// Separate passage from grille to bonnet, half-width 328 mm, no front radiator.
bool extractor(double x,double y,double z){
 if(y>=328||x<0||x>636)return false;
 double s=max(0.,x-55.);
 double floor=323+393*(s/581)*(s/581);
 double ceiling=x<358?501+126*(s/303)*(s/303):850;
 return z>floor && z<ceiling;
}
// Full-span inverted cambered section. Capture at least one layer in each
// chord column even where the trailing edge is thinner than a cell.
double mesh=56;
bool wing(double x,double y,double z){
 #ifdef R8
 // Swept saddles anchored directly above the removable hatch rails.
 if(fabs(y-543)<=max(6.,mesh*.501)){
   double a=interp(z,{{870,3564},{910,3579},{950,3626},{1000,3665},{1050,3699},{1100,3733},{1150,3774},{1190,3822},{1210,3860},{1227,3968}});
   double b=interp(z,{{870,3678},{910,3702},{950,3724},{1000,3753},{1050,3782},{1100,3809},{1150,3840},{1190,3914},{1197,4030},{1227,4030}});
   if(z>=875 && z<=1227 && x>=a && x<=b && (x<3880||z>=1182))return true;
 }
 if(y>860 || x<3880 || x>4200)return false;
 double u=(x-3880)/320,zc=1150+84*u-82*u*(1-u);
 double ht=2+27*sqrt(4*u*(1-u))*(1.3-.6*u);
 return fabs(z-zc)<=max(ht,mesh*.50001);
 #else
 #if defined(FILLETS) && !defined(LOWMOUNT)
 // Top saddle and swept upright. The sheet is represented by at least one voxel.
 if(fabs(y-734)<mesh*.5){
    if(z>771&&z<1148&&fabs(x-interp(z,{{771,3988},{862,3970},{1000,3835},{1100,3819},{1148,3854}}))<max(mesh*.6,29.))return true;
    if(x>=3819&&x<=4033&&fabs(z-interp(x,{{3819,1129},{3872,1150},{3980,1147},{4033,1144}}))<max(16.,mesh*.501))return true;
 }
 #endif
 if(y>860 || x<3880 || x>4200)return false;
 double u=(x-3880)/320,zc=1090+84*u-82*u*(1-u);
 double ht=2+27*sqrt(4*u*(1-u))*(1.3-.6*u);
 if(fabs(z-zc)<=max(ht,mesh*.50001))return true;
 #if defined(FILLETS) && !defined(LOWMOUNT)
 return false;
 #else
 return fabs(y-734)<mesh*.5 && fabs(x-3985)<46 && z>765 && z<zc;
 #endif
 #endif
}
#ifdef R9
constexpr double frontHub=777.5, halfTyre=102.5;
// Four transverse cuts per crown, through both shell and inner liner.
// Slot depth is resolved only on the global meshes, not on the 56 mm preview.
bool crownSlot(double x,double y,double z){
 if(y<684 || y>802 || z<590)return false;
 for(int start:{578,655,732,809})if(x>=start&&x<start+46)return true;
 return false;
}
#ifndef RAMP_RISE
#define RAMP_RISE 93
#endif
#else
constexpr double frontHub=765, halfTyre=103;
#endif
bool solid(double x,double y,double z){
 #ifndef NO_WING
 if(wing(x,y,z))return true;
 #endif
 #ifndef BASE_NOSE
 // Passive chin and side lips, symmetric high-pressure ledges. Fixed ground clearance.
 #ifdef CLASSIC
 #if defined(R8) && !defined(SHORT_RETURN)
 // Full-width, rounded lower fascia. A gradual recovery under the nose.
 if(x>=-305+max(0.,y-645)*.42 && x<398 && y<854){
   double bottom=interp(x,{{-305,166},{-293,144},{-260,124},{-201,105},{-139,96},{-35,96},{43,99},{155,113},{300,133},{398,145}});
   double top=interp(x,{{-305,166},{-290,183},{-250,191},{-184,196},{-108,210},{-38,239},{0,265}});
   if(z>=bottom && z<=top)return true;
 }
 #elif !defined(R5) && !defined(R43)
 // Rounded fibre-glass bumper and recessed throat, no splitter.
 if(x>=-305+max(0.,y-650)*.24 && x<0 && y<854){
   double bottom=interp(x,{{-305,128},{-269,108},{-232,98},{-175,98},{-70,123},{0,145}});
   double top=interp(x,{{-305,143},{-284,167},{-225,177},{-105,184},{-44,201},{0,244}});
   if(z>=bottom && z<=top)return true;
 }
 #elif defined(R43) || defined(FLAT)
 if(x>=-235+max(0.,y-750)*.6&&x<50&&y<=870&&fabs(z-152.5)<max(7.5,mesh*.501))return true;
 if(x>=-155&&x<8&&fabs(y-861)<=mesh*.501&&z>145&&z<260+.52*x)return true;
 #else
 // Removable, ground-effect front section. Main chassis stays at Z=145.
 if(x>=-440+max(0.,y-645)*.52&&x<8&&y<=870){
    double bottom=interp(x,{{-440,123},{-379,90},{-330,75},{-292,75},{-240,83},{-95,118},{2,145}});
    double top=interp(x,{{-440,141},{-377,152},{-300,154},{-145,159},{2,166}});
    if(fabs(z-(top+bottom)/2)<max((top-bottom)/2,mesh*.501))return true;
    if(fabs(y-850)<mesh*.501&&x>-365&&z>=75&&z<212+x*.12)return true;
 }
 #endif
 if(x>=1240&&x<2810&&y>=730&&y<=865&&fabs(z-152.5)<max(7.5,mesh*.501))return true;
 if(x>=355&&x<638&&y<33&&z>=606&&z<=715)return true;
 #else

 if(x>=-155&&x<=125&&y<=870&&fabs(z-157)<=max(12.,mesh*.501))return true;
 if(x>=-140&&x<70&&fabs(y-861)<=mesh*.501&&z>145&&z<235+.41*x)return true;

 #endif
 // Radiused undercut carried by the nose extension.
 #if defined(R5) || defined(R43)
 if(x>=-165&&x<0&&y<810 && z>=150&&z<=228+.45*x)return true;
 #endif
 #ifdef LOUVRE
 if(x>390&&x<840&&y>679&&y<830&&z>560)return false;
 #endif
 #endif
 #ifdef LONG_CENTER
 // The last 90 mm are exposed on both faces. Resolve the 6 mm skin
 // as a one-cell sheet on coarse meshes. Leave the two exits open.
 if(x>4100&&x<=4190&&y<440)
   return fabs(z-(148+(x-3510)*.20))<=max(3.,mesh*.501);
 #endif
 if(x<0||x>4100||extractor(x,y,z)||duct(x,y,z))return false;
 double w=interp(x,{{0,850},{360,880},{1100,880},{1300,778},{2785,752},{2795,1000},{2870,998},{3060,995},{3380,995},{3750,970},{4050,861}});
 double top=interp(x,{{0,574},{358,676},{672,729},{1110,749},{2220,752},{3060,774},{3750,750},{4010,760},{4100,800}});
 #ifndef R43
 if(y>641&&x>2795&&x<3890)top=max(top,interp(x,{{2795,756},{2960,772},{3120,812},{3220,843},{3300,860},{3450,860},{3560,842},{3650,787},{3750,750}}));
 #endif
 double cabin=interp(x,{{950,744},{1595,1135},{1690,1175},{2250,1175},{2330,1155},{3130,845},{3880,785}});
 #ifdef FILLETS
 // Continuous cowl to the tangent of the screen and twin sill ramps
 // ending beneath the cooler mouth. Neither closes an aperture.
 #ifndef R9
 if(x>=638&&x<=1160&&y<590&&z>=714&&z<=interp(x,{{638,723},{740,744},{850,776},{950,814},{1050,856},{1160,871}}))return true;
 #else
 if(crownSlot(x,y,z))return false;
 #endif
 #ifdef UNDERCUT
 // Separate trial. A short lower lip lets air escape under the leading
 // edge and into the wheel relief. Leave the cooler core and duct intact.
 if(x>=2795 && x<3020 && y>775 && z<218)return false;
 #else
 if(x>=2220&&x<2795&&y>=710&&y<=interp(x,{{2220,786},{2420,832},{2610,922},{2795,991}})&&
    z>=145&&z<=interp(x,{{2220,172},{2420,188},{2610,219},{2795,265}}))return true;
 #endif
 #endif
 #ifdef FASTBACK
 // The upper surface joins the roof to the root of the rear wing. No
 // additional fairing outside the shoulders or across the diffuser ports.
 if(x>=2330 && x<=4050 && y<620 && z>=729 && z<=1155-(x-2330)*365./1720)return true;
 #endif
 if((fabs(y-frontHub)<halfTyre&&hypot(x-700,z-293)<293)||(fabs(y-855)<127.5&&hypot(x-3380,z-293)<293))return true;
 #ifdef R9
 // Only the central tray rises. Keep the cooler ducts isolated above it.
 #ifdef LONG_CENTER
 if(y<440 && z<145+max(x-3510.,0.)*.20)return false;
 #endif
 if(z<145+(y<=657?clamp(x-3510.,0.,530.)*RAMP_RISE/530:0))return false;
 #elif defined(R5) || defined(R43)
 if(z<145+max(0.,x-3510)*90/530)return false;
 #else
 if(z<145+max(0.,x-3510)*66/530)return false;


 #endif
 if(x>1000&&x<1295&&y>675&&z>207&&z<653)return false;
 if(y>675&&hypot(x-700,z-293)<344)return false;
 // The liner isolates the two volumes. Use a one-cell numerical wall at coarse resolution.
 if(x>=2840&&x<4050&&y>=660&&y<
 #if defined(R5) || defined(R43)
 966
 #else
 min(w,966.)
 #endif
 &&z<=top&&
    z>interp(x,{{2900,222},{3010,230},{3050,363},{3120,479},{3220,553},{3300,585},{3450,585},{3560,547},{3650,467},{3750,309},{3830,205}}))return true;
 if(y>675&&hypot(x-3380,z-293)<339)return false;
 if(y<341&&x>321&&x<361&&z<671&&z>600)return true;
 if(x<390 && y>710 && y<816 && z>323 && z<465)return false;
 #ifndef R43
 if(x<950)top+=max(0.,1.-x/950.)*(-44+104*min(1.,max(0.,(y-400.)/240.)));
 #endif
 #if !defined(R5) && !defined(R43)
 if(x>1280&&x<2795)w=interp(x,{{1280,779},{1800,779},{2220,770},{2480,729},{2730,728},{2795,747}});
 if(x>2795&&x<3910)top=max(top,interp(x,{{2795,755},{2960,772},{3120,812},{3300,865},{3450,865},{3560,846},{3650,793},{3750,755}}));
 #endif
 #ifdef R9
 if(x>=358&&x<950){
   double verge=clamp((y-564)/100.,0.,1.);
   double bonnet=interp(x,{{358,671},{672,723},{950,744}});
   double shoulder=interp(x,{{358,685},{672,735},{950,742}});
   top=bonnet+(shoulder-bonnet)*verge;
 }
 #endif
 if(y<w&&z<=top)return true;
 #if !defined(R5) && !defined(R43)
 double side=706-.246*max(0.,z-749)+interp(x,{{2200,0},{2530,0},{2800,32},{3290,14},{3880,-42}});
 return x>=950&&x<=3880&&z<=cabin&&y<side;
 #else
 return x>=950&&x<=3880&&z<=cabin&&y<718-.207*max(0.,z-737);
 #endif
}
inline void regularize(const float (&ff)[19],float rho,float u,float v,float w,float tau,Cell& output){
 // Project non-equilibrium onto the 2nd-order Hermite moments (regularized BGK).
 float xx=0,yy=0,zz=0,xy=0,xz=0,yz=0;
 #pragma clang loop unroll(full)
 for(int q=1;q<19;++q){
  xx+=cx[q]*cx[q]*ff[q];yy+=cy[q]*cy[q]*ff[q];zz+=cz[q]*cz[q]*ff[q];
  xy+=cx[q]*cy[q]*ff[q];xz+=cx[q]*cz[q]*ff[q];yz+=cy[q]*cz[q]*ff[q];
 }
 xx-=rho*(1.f/3+u*u);yy-=rho*(1.f/3+v*v);zz-=rho*(1.f/3+w*w);
 xy-=rho*u*v;xz-=rho*u*w;yz-=rho*v*w;
 // Smagorinsky model with Cs=0.16. Solve tau_eff using the local
 // second non-equilibrium moment, evaluated before collision.
 float norm=sqrtf(2*(xx*xx+yy*yy+zz*zz+2*(xy*xy+xz*xz+yz*yz)));
 float om=2.f/(tau+sqrtf(tau*tau+18.f*.16f*.16f*norm/rho));
 #ifdef CHANNEL
 om=1.f/tau;
 #endif
 float term=1-1.5f*(u*u+v*v+w*w);
 #pragma clang loop unroll(full)
 for(int q=0;q<19;q++){float e=u*cx[q]+v*cy[q]+w*cz[q];
 float h=cx[q]*cx[q]*xx+cy[q]*cy[q]*yy+cz[q]*cz[q]*zz-(xx+yy+zz)/3.f+
      2*(cx[q]*cy[q]*xy+cx[q]*cz[q]*xz+cy[q]*cz[q]*yz);
 output.f[q]=weight(q)*(4.5f*(1-om)*h+rho*(term+3*e+4.5f*e*e));}
}
int main(int argc,char** argv){
 int dx=atoi(argv[1]);mesh=dx;int nx=12300/dx,ny=3400/dx,nz=2900/dx,N=nx*ny*nz;
 #ifdef CHANNEL
 nx=12;ny=7;nz=CHANNEL+2;N=nx*ny*nz;
 #endif
 int steps=atoi(argv[2]),nt=atoi(argv[3]),avg=steps/4;
 const float Re=argc>5?atof(argv[5]):20000.f;
 float tau=.5f+3*U*(4100.f/dx)/Re;
 #ifdef CHANNEL
 tau=.57f; // developed Couette in a small periodic box
 #endif
 int delta[19];Cell initial;
 for(int q=0;q<19;q++){delta[q]=cx[q]+nx*(cy[q]+ny*cz[q]);float e=cx[q]*U;initial.f[q]=weight(q)*(1+3*e+4.5f*e*e-1.5f*U*U);}
 vector<Cell> f(N,initial),g(N,initial);vector<unsigned char> mask(N),core(N),inside(N);vector<unsigned int> bounce(N);vector<float> fields(4*N,0);
 for(int z=0;z<nz;z++)for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
 int l=x+nx*(y+ny*z);double X=(x+.5)*dx-3400,Y=(y+.5)*dx,Z=(z+.5)*dx;
 if(X>-1800&&X<5900&&Y<1850&&Z<1960){
  float t=clamp(float(max({(-X-480)/1320,(X-4400)/1500,(Y-1070)/780,(Z-1220)/740})),0.f,1.f);
  float V=U*t*t*(3-2*t);
  for(int q=0;q<19;q++){float e=cx[q]*V;f[l].f[q]=g[l].f[q]=weight(q)*(1+3*e+4.5f*e*e-1.5f*V*V);}
 }
 #ifdef FANBOX
 // Dead-headed shroud. Exact still-air equilibrium either side of the disc.
 mask[l]=!(X>2450&&X<3600&&Y>470&&Y<950&&Z>280&&Z<740);
 inside[l]=!mask[l];
 float ratio=(x>int((2984.+3400.)/dx))?1+750.*U*U/(1.225*(100./3.6)*(100./3.6)):1;
 for(int q=0;q<19;q++)f[l].f[q]=g[l].f[q]=weight(q)*ratio;
 #elif defined(CHANNEL)
 mask[l]=(z>=CHANNEL);
 for(int q=0;q<19;q++)f[l].f[q]=g[l].f[q]=weight(q);
 #elif defined(EMPTY)
 f[l]=g[l]=initial;
 #else
 mask[l]=solid(X,Y,Z);core[l]=matrix(X,Y,Z);inside[l]=duct(X,Y,Z);
 #endif
 }
 // Seal the sub-grid wall against diagonal and axial leakage. Only the two ports are open.
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int x=1;x<nx-1;x++){
  int i=x+nx*(j+ny*k);
  if(mask[i])continue;
  for(int q=0;q<19;q++){
   #ifndef SLIP
   if(!k&&cz[q]==1)continue;
   #endif
   int a=i-delta[q];if(!k&&cz[q]==1)a+=nx*ny;
   if(!j&&cy[q]==1)a+=nx;
   bool wall=inside[i]!=inside[a]&&min(x,x-cx[q])>=int(2795.0/dx+3400.0/dx+0.5)&&max(x,x-cx[q])<int(7500.0/dx+.5);
   if(wall||mask[a])bounce[i]|=1u<<q;
  }
 }
 // Integrate momentum exchange separately from the pressure calculation.
 // Road links are not part of the car. Subtract ambient isotropic pressure.
 struct Wall{int i,q;double x,z;float move;};
 struct Port{int i,q,station;};
 vector<Wall> walls; vector<Port> ports; vector<int> cores;
 vector<int>spin(N,-1);vector<Cell> roll;
 #ifdef FAN
 // Uniform pressure-rise disc in a shroud. Assumed shutoff head (Pa) and
 // free flow per side (m^3/s), at 100 km/h. Includes reaction on the car.
 struct Link{int i,q;double z;};
 vector<Link> actuators;
 vector<unsigned int> boost(N);
 const int disc=int((2984.+3400.)/dx);
 float jump=0;
 #ifdef FANBOX
 jump=750.*U*U/(1.225*(100./3.6)*(100./3.6));
 #endif
 #endif
 const int station[]={int(6325./dx+.5)-1,int(6780./dx+.5)-1,int(7420./dx+.5)-1};
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int x=1;x<nx-1;x++){
  int i=x+nx*(j+ny*k);
  if(mask[i])continue;
  if(core[i])cores.push_back(i);
  #ifdef FAN
  if(x==disc&&inside[i])for(int q:{1,7,9,11,13}){
    int a=i+delta[q];if(!inside[a]||mask[a]||(bounce[i]&(1u<<back[q])))continue;
    actuators.push_back({i,q,(k+.5+.5*cz[q])*dx});
    boost[a]|=1u<<q;
    boost[i]|=1u<<back[q];
  }
  #endif
  if(bounce[i])for(int q=1;q<19;q++)if((bounce[i]>>q)&1u){
   double X=(x+.5-.5*cx[q])*dx-3400,Z=(k+.5-.5*cz[q])*dx;
   float move=0;
   #ifdef SPIN
   double t=X<2000?700:3380,Y=(j+.5-cy[q])*dx;
   if(fabs(Y-(t==700?frontHub:855))<(t==700?halfTyre:127.5)&&hypot(X-t-.5*cx[q]*dx,Z-293-.5*cz[q]*dx)<293){
    move=6*weight(q)*U*((293-Z)*cx[q]+(X-t)*cz[q])/293.;
    if(spin[i]<0){spin[i]=roll.size();roll.push_back({});}
    roll[spin[i]].f[q]=move;
   }
   #endif
   walls.push_back({i,q,X,Z,move});
  }
  if(inside[i])for(int a=0;a<3;a++)if(x==station[a])
   for(int q:{1,7,9,11,13})if(inside[i+delta[q]]&&!(bounce[i]&(1u<<back[q])))ports.push_back({i,q,a});
 }
 #ifdef SPIN
 // Stairs: remove spurious normal mass sources per connected patch.
 for(int i=0;i<N;i++)if(spin[i]>=0){
   auto &cell=roll[spin[i]];
   float amount=0,ws=0;
   for(int q=1;q<19;q++)if((bounce[i]>>q)&1u){amount+=cell.f[q];ws+=weight(q);}
   for(int q=1;q<19;q++)if((bounce[i]>>q)&1u)cell.f[q]-=amount*weight(q)/ws;
 }
 for(auto &e:walls)if(spin[e.i]>=0)e.move=roll[spin[e.i]].f[e.q];
 #endif
 FILE* log=fopen((string(argv[4])+".csv").c_str(),"w");
 fprintf(log,"step,front_N,rear_N,drag_N,core_m3s,arch_m3s,nozzle_m3s\n");
 auto diagnose=[&](int step){
  double down=0,drag=0,pitch=0,vol[3]={};const double k=2.*(dx*.001)*(dx*.001),v=100/3.6;
  for(const auto& e:walls){
   int q=e.q;
   double a=2.*(f[e.i].f[back[q]]-weight(q))+e.move;
   down+=cz[q]*a;drag-=cx[q]*a;pitch+=(cz[q]*(e.x-700)-cx[q]*e.z)*a;
  }
  for(const auto &p:ports)vol[p.station]+=f[p.i].f[p.q]-f[p.i+delta[p.q]].f[back[p.q]];
  for(int l:cores){
   float rho=0,X=0,Y=0,Z=0;
   for(int q=0;q<19;q++){
     float val=bounce[l]&(1u<<q)?f[l].f[back[q]]:f[l-delta[q]].f[q];
     rho+=val;X+=val*cx[q];Y+=val*cy[q];Z+=val*cz[q];
   }
   float mult=2.f*sqrtf(X*X+Y*Y+Z*Z)/rho/max(1,int(6353./dx+.5)-int(6297./dx+.5));
   double m=mult/(1.+mult);
   drag+=m*X;down-=m*Z;
   pitch+=m*(X*(l/(nx*ny)+.5)*dx-Z*((l%nx+.5)*dx-4100));
  }
  #ifdef FAN
  for(auto [i,q,z]:actuators){
    // Reaction to both opposed populations, including edge links.
    double force=2*weight(q)*jump;
    drag-=force;down+=cz[q]*force;
    pitch+=force*(cz[q]*((disc+1)*dx-4100)-z);
  }
  #endif
  double scale=k*1.225*v*v/(U*U);
  fprintf(log,"%d,%.8f,%.8f,%.8f,%.9f,%.9f,%.9f\n",step,(down-pitch/2680.)*scale,pitch/2680.*scale,drag*scale,vol[0]*k*v/U,vol[1]*k*v/U,vol[2]*k*v/U);
  fflush(log);
 };
 std::barrier sync(nt);vector<thread> threads;
 for(int t=0;t<nt;t++)threads.emplace_back([&,t]{
 for(int step=1;step<=steps;step++){
 for(int k=t;k<nz-1;k+=nt)for(int j=0;j<ny-1;j++){
 int b=nx*(j+ny*k);
 for(int i=b+1;i<b+nx-1;i++){
 if(mask[i])continue;
 float rho=0,u=0,v=0,w=0,ff[19];
 #if defined(DIFFUSE) || defined(DENSITY)
 float wallrho=k?0:6*(f[i].f[6]+f[i].f[12]+f[i].f[13]+f[i].f[16]+f[i].f[17]);
 #endif
 #pragma clang loop unroll(full)
 for(int q=0;q<19;q++){
 int a=i-delta[q],r=q;if(!j&&cy[q]==1){a+=nx;r=flip[q];}
 #ifdef DIFFUSE
 // Re-emit the *outgoing* normal mass flux at the belt equilibrium.
 // The five upward weights sum to 1/6. No normal mass source at k=0.
 float h=(!k&&cz[q]==1)?wallrho*initial.f[q]:(bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
 #elif defined(DENSITY)
 float h=(!k&&cz[q]==1)? f[i].f[back[q]]+6*weight(q)*U*cx[q]*wallrho : (bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
 #elif defined(SLIP)
 if(!k&&cz[q]==1){a+=nx*ny;r=zflip[r];}
 float h=(bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
 #else
 float h=(!k&&cz[q]==1)? f[i].f[back[q]]+6*weight(q)*U*cx[q] : (bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
 #endif
 #ifdef SPIN
 if(spin[i]>=0)h+=roll[spin[i]].f[q];
 #endif
 #ifdef FAN
 // A pressure jump is a paired, mass-conserving correction on links.
 // For a static planar disc it exactly joins equilibria separated by dp/cs².
 if(boost[i]&(1u<<q))h+=weight(q)*cx[q]*jump;
 #endif
 ff[q]=h;rho+=h;u+=cx[q]*h;v+=cy[q]*h;w+=cz[q]*h;
 }
 #ifdef BELT
 // On-node velocity boundary. Zero penetration and prescribed tangential
 // momentum. Correct opposite pairs equally and oppositely to conserve mass.
 if(!k){
   const float ax=.5f*(rho*U-u),ay=-.5f*v;
   ff[11]+=ax;ff[14]-=ax;
   ff[15]+=ay;ff[18]-=ay;
   u=rho*U;v=0;w=0;
 }
 #endif
 float inv=1/rho;u*=inv;v*=inv;w*=inv;
 // Nominal K=4 distributed over the rasterized core;
 // not a manufacturer's measured pressure drop curve.
 if(core[i]){
 float drag=1.f/(1.f+2.f*sqrtf(u*u+v*v+w*w)/float(max(1,int(2953./dx+3400./dx+.5)-int(2897./dx+3400./dx+.5))));
 u*=drag;v*=drag;w*=drag;
 }
 if(!(rho>.55f&&rho<1.45f)){fprintf(stderr,"unstable %d %d %g\n",i,step,rho);abort();}
 if(step>steps-avg&&step%10<=1){
 fields[i*4]+=u/U;fields[i*4+1]+=v/U;fields[i*4+2]+=w/U;fields[i*4+3]+=(rho-1)/(1.5f*U*U);}
 regularize(ff,rho,u,v,w,tau,g[i]);
 }
 #ifdef CHANNEL
 g[b]=g[b+nx-2];
 #endif
 g[b+nx-1]=g[b+nx-2];
 #ifdef CHANNEL
 g[b+nx-1]=g[b+1];
 if(j==ny-2)for(int ii=0;ii<nx;ii++)g[b+nx+ii]=g[b+ii];
 #endif
 }
 sync.arrive_and_wait();if(!t){f.swap(g);if(step%10<=1)diagnose(step);
 #ifdef FAN
 double qflow=0;
 for(auto [ix,q,z]:actuators)
   qflow+=f[ix].f[q]-f[ix+delta[q]].f[back[q]]+weight(q)*jump;
 double v=100./3.6;
 qflow=max(0.,qflow*dx*dx*1e-6*v/U);
 jump=3*250*max(0.,1-qflow*qflow/(.55*.55))*U*U/(1.225*v*v);
 #endif
 if(step%250==0){fprintf(stderr,"dx=%d %d/%d tau=%.6f\n",dx,step,steps,tau);fflush(stderr);}}sync.arrive_and_wait();
 }});
 for(auto &t:threads)t.join();
 fclose(log);for(auto &x:fields){x/=(steps/10-(steps-avg)/10+(steps+9)/10-(steps-avg+9)/10);if(!isfinite(x))return 2;}
 auto F=fopen(argv[4],"wb");fwrite(&nx,4,1,F);fwrite(&ny,4,1,F);fwrite(&nz,4,1,F);fwrite(fields.data(),4,fields.size(),F);fwrite(mask.data(),1,N,F);fclose(F);return 0;
}
