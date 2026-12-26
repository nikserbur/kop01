// One-way nested 3D windows. Interpolate the parent *fluid only* and blend
// back to its equilibrium in a buffer. No forces are fed back to the parent.
#define main parent_main
#include "air.cpp"
#undef main
#include <array>
struct Parent {
 int nx,ny,nz; double h;
 vector<array<float,4>> data;
 vector<unsigned char> mask;
 Parent(const char* name,int step):h(step){
  FILE *fp=fopen(name,"rb");if(!fp)abort();
  fread(&nx,4,1,fp);fread(&ny,4,1,fp);fread(&nz,4,1,fp);
  if(nx!=12300/step)abort();
  int n=nx*ny*nz;data.resize(n);mask.resize(n);
  if(fread(data.data(),16,n,fp)!=n||fread(mask.data(),1,n,fp)!=n)abort();
  fclose(fp);
 }
 array<float,4> sample(double x,double y,double z){
  double X=(x+3400)/h-.5,Y=y/h-.5,Z=max(0.,z/h-.5);
  int a=floor(X),b=floor(Y),c=floor(Z);
  array<float,4> res={0,0,0,0}; float sum=0;
  for(int dz=0;dz<2;dz++)for(int dy=0;dy<2;dy++)for(int dx=0;dx<2;dx++){
   int i=a+dx,j=b+dy,k=c+dz;int t=i+nx*(max(j,0)+ny*k);
   if(mask[t])continue;
   float s=(1-fabs(i-X))*(1-fabs(j-Y))*(1-fabs(k-Z));
   sum+=s;
   for(int q=0;q<4;q++)res[q]+=s*data[t][q]*((j<0&&q==1)?-1:1);
  }
  if(sum>1e-6)for(float &v:res)v/=sum;
  return res;
 }
};
inline Cell eq(float rho,float u,float v,float w){
 Cell F;
 #pragma clang loop unroll(full)
 for(int q=0;q<19;q++){
  float e=cx[q]*u+cy[q]*v+cz[q]*w;
  F.f[q]=rho*weight(q)*(1+3*e+4.5f*e*e-1.5f*(u*u+v*v+w*w));
 }
 return F;
}
int main(int argc,char** argv){
 if(argc!=9)return 1;
 int h=atoi(argv[1]),nt=atoi(argv[2]),steps=atoi(argv[3]);
 bool tail=atoi(argv[4])==1, empty=atoi(argv[4])==2;
 mesh=h;
 Parent parent(argv[5],atoi(argv[6]));
 int pad=atoi(argv[7]),x0=(tail?3456:-672)-pad,z0=tail?816-pad:0;
 int nx=((tail?4560:528)+pad-x0)/h,ny=(1104+pad)/h,nz=((tail?1584:384)+pad-z0)/h,N=nx*ny*nz;
 vector<Cell> f(N),g(N);vector<unsigned int> bounce(N);
 vector<unsigned char> mask(N);vector<float> fields(4*N,0);
 struct Buffer {int i;float mix;Cell ref;};
 vector<vector<Buffer>> zones(nt);
 int delta[19];for(int q=0;q<19;q++)delta[q]=cx[q]+nx*(cy[q]+ny*cz[q]);
 Cell belt=eq(1,U,0,0);
 for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){
  int l=i+nx*(j+ny*k);double X=x0+h*(i+.5),Y=h*(j+.5),Z=z0+h*(k+.5);
  mask[l]=!empty&&solid(X,Y,Z);
  if(mask[l])continue;
  auto t=parent.sample(X,Y,Z);
  f[l]=g[l]=empty?belt:eq(1+1.5*U*U*t[3],U*t[0],U*t[1],U*t[2]);
  int r=min({i,nx-1-i,ny-1-j,nz-1-k,tail?k:nz});
  double b=max(0.,1.-r*h/104.);
  if(b>0&&r>0)zones[k%nt].push_back({l,float(.25*b*b),f[l]});
 }
 for(int k=tail;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int i=1;i<nx-1;i++){
  int l=i+nx*(j+ny*k);
  if(mask[l])continue;
  for(int q=1;q<19;q++){
   if(!k&&cz[q]==1)continue;
   if(mask[l-delta[q]+(!j&&cy[q]==1?nx:0)])bounce[l]|=1u<<q;
  }
 }
 float tau=.5f+3*U*(4100.f/h)/20000.f;
 int count=0;std::barrier gate(nt);vector<thread> threads;
 for(int n=0;n<nt;n++)threads.emplace_back([&,n]{
  for(int step=1;step<=steps;step++){
   bool capture=step>steps*2/3&&step%8<=1;
   if(n==0&&capture)count++;
   for(int k=n;k<nz-1;k+=nt){
    if(tail&&k==0)continue;
    for(int j=0;j<ny-1;j++)for(int i=1+nx*(j+ny*k),end=i+nx-2;i<end;i++){
     if(mask[i])continue;
     float rho=0,u=0,v=0,w=0,ff[19];
     float flow=k?0:6*(f[i].f[6]+f[i].f[12]+f[i].f[13]+f[i].f[16]+f[i].f[17]);
     #pragma clang loop unroll(full)
     for(int q=0;q<19;q++){
      int a=i-delta[q],r=q;if(!j&&cy[q]==1){a+=nx;r=flip[q];}
      float t=(!k&&cz[q]==1)?flow*belt.f[q]:(bounce[i]&(1u<<q))?f[i].f[back[q]]:f[a].f[r];
      ff[q]=t;rho+=t;u+=cx[q]*t;v+=cy[q]*t;w+=cz[q]*t;
     }
     if(!(rho>.75f&&rho<1.25f))abort();
     float inv=1/rho;u*=inv;v*=inv;w*=inv;
     if(capture){
      fields[i*4]+=u/U;fields[i*4+1]+=v/U;fields[i*4+2]+=w/U;fields[i*4+3]+=(rho-1)/(1.5f*U*U);
     }
     regularize(ff,rho,u,v,w,tau,g[i]);
    }
   }
   for(auto &b:zones[n]){
    #pragma clang loop unroll(full)
    for(int q=0;q<19;q++)g[b.i].f[q]+=(b.ref.f[q]-g[b.i].f[q])*b.mix;
   }
   gate.arrive_and_wait();if(!n){f.swap(g);if(step%500==0)fprintf(stderr,"local %d %d %d/%d\n",tail,h,step,steps);}gate.arrive_and_wait();
  }
 });
 for(auto &t:threads)t.join();
 for(auto &v:fields){v/=count;if(!isfinite(v))return 2;}
 auto F=fopen(argv[8],"wb");int dims[]={nx,ny,nz,x0,z0,h,steps,count};fwrite(dims,4,8,F);fwrite(fields.data(),16,N,F);fwrite(mask.data(),1,N,F);fclose(F);
}
