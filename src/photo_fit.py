"""Fit an ordinary pinhole camera to manually picked landmarks. No scaling of the model."""
import numpy as np
from math import *
pts=np.array([[700,-875,293,661,575],[3380,-895,293,1203,490],[20,603,359,101,513],[20,-603,359,451,533],[30,-882,165,531,641],[35,880,165,46,620],[1290,-708,734,800,351],[1190,706,737,303,355],[1670,-565,1250,798,180],[1670,565,1250,536,180],[2220,-782,736,1021,338],[4030,-920,756,1280,302],[700,-780,0,657,724],[3380,-800,0,1192,600]],float)
def err(p):
 a,h,r,f,tx,tz=p;u=np.array([sin(a),-cos(a),0]);v=np.array([sin(h)*cos(a),sin(h)*sin(a),cos(h)]);look=np.cross(v,u);q=pts[:,:3]-[tx,0,tz]
 return ((q@np.array([u,-v]).T)*f/(r+q@look)[:,None]+[662,415]-pts[:,3:]).ravel()
p=np.array([.78,.09,8100.,3120.,1800.,545.])
for i in range(25):
 J=np.array([(err(p+e)-err(p))*1e5 for e in np.eye(6)*1e-5]).T;p-=np.linalg.lstsq(J,err(p),rcond=None)[0]*.7
print(p,err(p).round(0))
