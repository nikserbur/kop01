#define main runDetailed
#include "air.cpp"
#undef main
int main(int argc,char** argv){
 int dx=atoi(argv[1]);mesh=dx;
 for(int k=0;k<2900/dx;k++)for(int j=0;j<3400/dx;j++)for(int i=0;i<12300/dx;i++)
  putchar(solid((i+.5)*dx-3400,(j+.5)*dx,(k+.5)*dx));
 return 0;
}
