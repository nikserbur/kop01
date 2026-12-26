// D3Q19 lattice Boltzmann, BGK. Coordinates in millimetres. Half width by symmetry.
// The body mask is an external envelope, including static wheels, side ducts and a moving floor.
#include <cstdio>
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
 double inner=interp(x,{{2795,760},{2900,676},{2950,676},{3010,688},{3050,694},{3120,700},{3220,710},{3300,710},{3450,710},{3560,717},{3650,727},{3750,697},{3830,596},{3930,369},{4050,301}});
 double outer=interp(x,{{2795,988},{2900,974},{2950,974},{3010,970},{3050,967},{3120,951},{3220,942},{3300,938},{3450,938},{3560,932},{3650,916},{3750,884},{3830,740},{3930,556},{4050,497}});
 double lower=interp(x,{{2795,270},{2900,270},{2950,270},{3010,280},{3050,427},{3120,535},{3220,609},{3300,641},{3450,641},{3560,603},{3650,523},{3750,365},{3830,260},{3930,251},{4050,256}});
 double upper=interp(x,{{2795,676},{2900,676},{2950,685},{3010,716},{3050,730},{3120,737},{3220,738},{3300,738},{3450,738},{3560,738},{3650,704},{3750,506},{3830,348},{3930,363},{4050,363}});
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
 if(y>860 || x<3880 || x>4100)return false;
 double u=(x-3880)/220,zc=1056+54*u-60*u*(1-u);
 double ht=1.5+17*sqrt(4*u*(1-u))*(1.3-.6*u);
 if(fabs(z-zc)<=max(ht,mesh*.50001))return true;
 return fabs(y-734)<mesh*.5 && fabs(x-3985)<46 && z>765 && z<zc;
}
bool solid(double x,double y,double z){
 #ifndef NO_WING
 if(wing(x,y,z))return true;
 #endif
 #ifndef BASE_NOSE
 // Passive chin and side lips, symmetric high-pressure ledges. Fixed ground clearance.
 #ifdef CLASSIC
 if(x>=-235+max(0.,y-750)*.6&&x<50&&y<=870&&fabs(z-152.5)<max(7.5,mesh*.501))return true;
 if(x>=-155&&x<8&&fabs(y-861)<=mesh*.501&&z>145&&z<260+.52*x)return true;
 if(x>=1240&&x<2810&&y>=730&&y<=865&&fabs(z-152.5)<max(7.5,mesh*.501))return true;
 if(x>=355&&x<638&&y<33&&z>=606&&z<=715)return true;
 #else

 if(x>=-155&&x<=125&&y<=870&&fabs(z-157)<=max(12.,mesh*.501))return true;
 if(x>=-140&&x<70&&fabs(y-861)<=mesh*.501&&z>145&&z<235+.41*x)return true;

 #endif
 #ifdef LOUVRE
 if(x>390&&x<840&&y>679&&y<830&&z>560)return false;
 #endif
 #endif
 if(x<0||x>4100||extractor(x,y,z)||duct(x,y,z))return false;
 double w=interp(x,{{0,850},{360,880},{1100,880},{1300,778},{2785,752},{2795,1000},{2870,998},{3060,995},{3380,995},{3750,970},{4050,861}});
 double top=interp(x,{{0,574},{358,676},{672,729},{1110,749},{2220,752},{3060,774},{3750,750},{4010,760},{4100,800}});
 double cabin=interp(x,{{950,744},{1595,1135},{1690,1175},{2250,1175},{2330,1155},{3130,845},{3880,785}});
 if((fabs(y-765)<103&&hypot(x-700,z-293)<293)||(fabs(y-855)<127.5&&hypot(x-3380,z-293)<293))return true;
 if(z<145+max(0.,x-3510)*90/530)return false;
 if(x>1000&&x<1295&&y>675&&z>207&&z<653)return false;
 if(y>675&&hypot(x-700,z-293)<344)return false;
 // The liner isolates the two volumes. Use a one-cell numerical wall at coarse resolution.
 if(x>=2840&&x<4050&&y>=660&&y<966&&z<=top&&
    z>interp(x,{{2900,222},{3010,230},{3050,363},{3120,479},{3220,553},{3300,585},{3450,585},{3560,547},{3650,467},{3750,309},{3830,205}}))return true;
 if(y>675&&hypot(x-3380,z-293)<339)return false;
 if(y<341&&x>321&&x<361&&z<671&&z>600)return true;
 if(x<390 && y>710 && y<816 && z>323 && z<465)return false;
 if(y<w&&z<=top)return true;
 return x>=950&&x<=3880&&z<=cabin&&y<718-.207*max(0.,z-737);
}
int main(int argc,char** argv){
 int dx=atoi(argv[1]);mesh=dx;int nx=12300/dx,ny=3400/dx,nz=2900/dx,N=nx*ny*nz;
 int steps=atoi(argv[2]),nt=atoi(argv[3]),avg=steps/4;
 float tau=.5f+3*U*(4100.f/dx)/720.f,om=1/tau;
 int delta[19];Cell initial;
 for(int q=0;q<19;q++){delta[q]=cx[q]+nx*(cy[q]+ny*cz[q]);float e=cx[q]*U;initial.f[q]=weight(q)*(1+3*e+4.5f*e*e-1.5f*U*U);}
 vector<Cell> f(N,initial),g(N,initial);vector<unsigned char> mask(N),core(N),inside(N);vector<unsigned int> bounce(N);vector<float> fields(4*N,0);
 for(int z=0;z<nz;z++)for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
 int l=x+nx*(y+ny*z);double X=(x+.5)*dx-3400,Y=(y+.5)*dx,Z=(z+.5)*dx;
 mask[l]=solid(X,Y,Z);core[l]=matrix(X,Y,Z);inside[l]=duct(X,Y,Z);
 }
 // Seal the sub-grid wall against diagonal and axial leakage. Only the two ports are open.
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int x=1;x<nx-1;x++){
  int i=x+nx*(j+ny*k);
  if(mask[i])continue;
  for(int q=0;q<19;q++){
   if(!k&&cz[q]==1)continue;
   int a=i-delta[q];if(!j&&cy[q]==1)a+=nx;
   bool wall=inside[i]!=inside[a]&&min(x,x-cx[q])>=int(2795.0/dx+3400.0/dx+0.5)&&max(x,x-cx[q])<int(7500.0/dx+.5);
   if(wall||mask[a])bounce[i]|=1u<<q;
  }
 }
 std::barrier sync(nt);vector<thread> threads;
 for(int t=0;t<nt;t++)threads.emplace_back([&,t]{
 for(int step=1;step<=steps;step++){
 for(int k=t;k<nz-1;k+=nt)for(int j=0;j<ny-1;j++){
 int b=nx*(j+ny*k);
 for(int i=b+1;i<b+nx-1;i++){
 if(mask[i])continue;
 float rho=0,u=0,v=0,w=0,ff[19];
 #pragma clang loop unroll(full)
 for(int q=0;q<19;q++){
 int a=i-delta[q],r=q;if(!j&&cy[q]==1){a+=nx;r=flip[q];}
 float h=(!k&&cz[q]==1)? f[i].f[back[q]]+6*weight(q)*U*cx[q] : (bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
 ff[q]=h;rho+=h;u+=cx[q]*h;v+=cy[q]*h;w+=cz[q]*h;
 }
 float inv=1/rho;u*=inv;v*=inv;w*=inv;
 // Semi-implicit isotropic form drag. Nominal K=2 through the 46 mm porous strip;
 // not a manufacturer's measured pressure drop curve.
 if(core[i]){
 float drag=1.f/(1.f+(dx/46.f)*sqrtf(u*u+v*v+w*w));
 u*=drag;v*=drag;w*=drag;
 }
 if(!(rho>.55f&&rho<1.45f)){fprintf(stderr,"unstable %d %d %g\n",i,step,rho);abort();}
 if(step>steps-avg&&step%5==0){
 fields[i*4]+=u/U;fields[i*4+1]+=v/U;fields[i*4+2]+=w/U;fields[i*4+3]+=(rho-1)/(1.5f*U*U);}
 // Project non-equilibrium onto the 2nd-order Hermite moments (regularized BGK).
 float xx=0,yy=0,zz=0,xy=0,xz=0,yz=0;
 #pragma clang loop unroll(full)
 for(int q=1;q<19;++q){
  xx+=cx[q]*cx[q]*ff[q];yy+=cy[q]*cy[q]*ff[q];zz+=cz[q]*cz[q]*ff[q];
  xy+=cx[q]*cy[q]*ff[q];xz+=cx[q]*cz[q]*ff[q];yz+=cy[q]*cz[q]*ff[q];
 }
 xx-=rho*(1.f/3+u*u);yy-=rho*(1.f/3+v*v);zz-=rho*(1.f/3+w*w);
 xy-=rho*u*v;xz-=rho*u*w;yz-=rho*v*w;
 float term=1-1.5f*(u*u+v*v+w*w);
 #pragma clang loop unroll(full)
 for(int q=0;q<19;q++){float e=u*cx[q]+v*cy[q]+w*cz[q];
 float h=cx[q]*cx[q]*xx+cy[q]*cy[q]*yy+cz[q]*cz[q]*zz-(xx+yy+zz)/3.f+
      2*(cx[q]*cy[q]*xy+cx[q]*cz[q]*xz+cy[q]*cz[q]*yz);
 g[i].f[q]=weight(q)*(4.5f*(1-om)*h+rho*(term+3*e+4.5f*e*e));}
 }
 g[b+nx-1]=g[b+nx-2];
 }
 sync.arrive_and_wait();if(!t){f.swap(g);if(step%250==0){fprintf(stderr,"dx=%d %d/%d tau=%.6f\n",dx,step,steps,tau);fflush(stderr);}}sync.arrive_and_wait();
 }});
 for(auto &t:threads)t.join();
 for(auto &x:fields){x/=(steps/5-(steps-avg)/5);if(!isfinite(x))return 2;}
 auto F=fopen(argv[4],"wb");fwrite(&nx,4,1,F);fwrite(&ny,4,1,F);fwrite(&nz,4,1,F);fwrite(fields.data(),4,fields.size(),F);fwrite(mask.data(),1,N,F);fclose(F);return 0;
}
