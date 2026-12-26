#define main runDetailed
#include "air.cpp"
#undef main
int main(int argc,char** argv){
 FILE *f=fopen(argv[1],"wb");
 for(int k=0;k<43;k++)for(int j=0;j<39;j++)for(int i=0;i<165;i++){
 double x=(i+.5)*56-1904,y=(j+.5)*56,z=(k+.5)*56;
 bool open=duct(x,y,z);
 fputc(open?(matrix(x,y,z)?2:3):solid(x,y,z)?1:0,f);
 }
 fclose(f);return 0;
}
