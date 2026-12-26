#define main runDetailed
#include "air.cpp"
#undef main
int main(int argc,char** argv){
 FILE *f=fopen(argv[1],"wb");
 for(int k=0;k<43;k++)for(int j=0;j<39;j++)for(int i=0;i<165;i++){
 double x=(i+.5)*56-1904,y=(j+.5)*56,z=(k+.5)*56;
 // A rapidly turning slot at the tail can vanish where the voxel centre misses
 // the passage. Keep centre samples, plus quarter-filled cells in this turn.
 // Only the numerical mask changes. The larger numerical section is reported.
 bool open=duct(x,y,z);
 if(x>3750 && x<3940 && y<950 && z>200 && z<640){
  int n=0;
  for(int a=-3;a<=3;a+=2)for(int b=-3;b<=3;b+=2)for(int c=-3;c<=3;c+=2)
   n+=duct(x+7*a,y+7*b,z+7*c);
  open|=n>=16;
 }
 fputc(open?(matrix(x,y,z)?2:3):solid(x,y,z)?1:0,f);
 }
 fclose(f);return 0;
}
