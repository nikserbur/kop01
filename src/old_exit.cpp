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
int cx[]={0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0};
int cy[]={0,0,0,1,-1,0,0,1,-1,-1,1,0,0,0,0,1,-1,1,-1};
int cz[]={0,0,0,0,0,1,-1,0,0,0,0,1,-1,-1,1,1,-1,-1,1};
int back[]={0,2,1,4,3,6,5,8,7,10,9,12,11,14,13,16,15,18,17};
int flip[]={0,1,2,4,3,5,6,9,10,7,8,11,12,13,14,18,17,16,15};
constexpr float U=.052f;
float weight(int q){return q==0?1.f/3:q<=6?1.f/18:1.f/36;}
double interp(double x, initializer_list<pair<double,double>> ps){
 auto a=ps.begin();if(x<=a->first)return a->second;
 for(auto b=ps.begin()+1;b!=ps.end();++b,++a)if(x<=b->first)return a->second+(x-a->first)*(b->second-a->second)/(b->first-a->first);
 return a->second;
}
// Full-height side pods behind doors. Entry, turning vane, oblique matrix and top discharge.
bool duct(double x,double y,double z){
 if(x<2385 || x>4000 || y<330|| y>978)return false;
 double inner=interp(x,{{2385,770},{2460,735},{3760,735},{3910,347},{4000,347}});
 double outer=interp(x,{{2385,976},{2460,912},{2710,912},{2950,879},{3760,879},{3910,490},{4000,490}});
 if(y<inner||y>outer)return false;
 double lower=interp(x,{{2220,270},{2710,270},{2950,628},{3210,654},{3550,654},{3660,520},{3760,304},{3910,192},{4000,180}});
 double upper=interp(x,{{2220,676},{2680,676},{2760,738},{3550,738},{3660,680},{3760,461},{3910,311},{4000,223}});
 return z>=lower&&z<=upper;
}
bool matrix(double x,double y,double z){
 return x<2720&&duct(x,y,z)&&fabs(x-2460-(906-y)*1.421)<40;
}
// Separate passage from grille to bonnet, half-width 328 mm, no front radiator.
bool extractor(double x,double y,double z){
 if(y>=328||x<0||x>636)return false;
 double floor=interp(x,{{0,323},{62,323},{224,514},{354,550},{482,583},{636,696}});
 double ceiling=interp(x,{{0,501},{62,501},{224,592},{354,648},{390,800},{636,820}});
 return z>floor && z<ceiling;
}
bool solid(double x,double y,double z){
 if(x<0||x>4100||extractor(x,y,z)||duct(x,y,z))return false;
 double w=interp(x,{{0,870},{360,895},{1100,895},{1300,778},{2375,778},{2385,989},{2460,990},{3060,990},{3750,970},{4050,861}});
 double top=interp(x,{{0,574},{358,676},{672,729},{1110,749},{2220,752},{3060,774},{3750,750},{4010,760},{4100,800}});
 double cabin=interp(x,{{950,744},{1595,1170},{1690,1210},{2250,1210},{2330,1190},{3130,845},{3880,785}});
 if((fabs(y-780)<103&&hypot(x-700,z-293)<293)||(fabs(y-800)<118&&hypot(x-3380,z-293)<293))return true;
 if(z<145+max(0.,x-3510)*90/530)return false;
 if(x>1000&&x<1295&&y>675&&z>207&&z<653)return false;
 if(y>675&&hypot(x-700,z-293)<344)return false;
 if(y>675&&hypot(x-3380,z-293)<344)return false;
 if(y<341&&x>321&&x<361&&z<671&&z>600)return true;
 if(x<390 && y>710 && y<816 && z>323 && z<465)return false;
 if(y<w&&z<=top)return true;
 return x>=950&&x<=3880&&z<=cabin&&y<718-.19*max(0.,z-737);
}
int main(int argc,char** argv){
 int dx=atoi(argv[1]);int nx=14200/dx,ny=4200/dx,nz=3800/dx,N=nx*ny*nz;
 int steps=atoi(argv[2]),nt=atoi(argv[3]),avg=steps/4;
 float tau=.5f+3*U*(4100.f/dx)/380.f,om=1/tau;
 int delta[19];Cell initial;
 for(int q=0;q<19;q++){delta[q]=cx[q]+nx*(cy[q]+ny*cz[q]);float e=cx[q]*U;initial.f[q]=weight(q)*(1+3*e+4.5f*e*e-1.5f*U*U);}
 vector<Cell> f(N,initial),g(N,initial);vector<unsigned char> mask(N),core(N);vector<float> fields(4*N,0);
 for(int z=0;z<nz;z++)for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
 int l=x+nx*(y+ny*z);double X=(x+.5)*dx-3400,Y=(y+.5)*dx,Z=(z+.5)*dx;
 mask[l]=solid(X,Y,Z);core[l]=matrix(X,Y,Z);
 }
 std::barrier sync(nt);vector<thread> threads;
 for(int t=0;t<nt;t++)threads.emplace_back([&,t]{
 for(int step=1;step<=steps;step++){
 for(int k=t+1;k<nz-1;k+=nt)for(int j=0;j<ny-1;j++){
 int b=nx*(j+ny*k);
 for(int i=b+1;i<b+nx-1;i++){
 if(mask[i])continue;
 float rho=0,u=0,v=0,w=0,ff[19];
 for(int q=0;q<19;q++){
 int a=i-delta[q],r=q;if(!j&&cy[q]==1){a+=nx;r=flip[q];}
 float h=mask[a]?f[i].f[back[q]]:f[a].f[r];
 ff[q]=h;rho+=h;u+=cx[q]*h;v+=cy[q]*h;w+=cz[q]*h;
 }
 float inv=1/rho;u*=inv;v*=inv;w*=inv;
 // Semi-implicit isotropic form drag. Nominal K=2 through the 46 mm porous strip;
 // not a manufacturer's measured pressure drop curve.
 if(core[i]){
 float drag=1.f/(1.f+(dx/46.f)*sqrtf(u*u+v*v+w*w)/om);
 u*=drag;v*=drag;w*=drag;
 }
 if(step>steps-avg&&step%5==0){
 fields[i*4]+=u/U;fields[i*4+1]+=v/U;fields[i*4+2]+=w/U;fields[i*4+3]+=(rho-1)/(1.5f*U*U);}
 float term=1-1.5f*(u*u+v*v+w*w);
 for(int q=0;q<19;q++){float e=u*cx[q]+v*cy[q]+w*cz[q];
 g[i].f[q]=(1-om)*ff[q]+om*rho*weight(q)*(term+3*e+4.5f*e*e);}
 }
 g[b+nx-1]=g[b+nx-2];
 }
 sync.arrive_and_wait();if(!t){f.swap(g);if(step%250==0){fprintf(stderr,"dx=%d %d/%d tau=%.6f\n",dx,step,steps,tau);fflush(stderr);}}sync.arrive_and_wait();
 }});
 for(auto &t:threads)t.join();
 for(auto &x:fields){x/=(steps/5-(steps-avg)/5);if(!isfinite(x))return 2;}
 auto F=fopen(argv[4],"wb");fwrite(&nx,4,1,F);fwrite(&ny,4,1,F);fwrite(&nz,4,1,F);fwrite(fields.data(),4,fields.size(),F);fwrite(mask.data(),1,N,F);fclose(F);
}
