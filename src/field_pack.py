"""Small signed velocity volume for the browser. Do not mask negative velocities."""
import numpy as np
from layout import root
import json
def pack(data=None):
 if data is None:data=np.load(root/'flow/mean32.npz')
 crop=np.s_[:65,:61,56:306]
 vel=np.array(data['mean'][crop][:,:,:,:3],dtype=float)
 mask=data['solid'][crop].astype('i2')
 assert mask.shape==(65,61,250)
 st=np.array(json.loads((root/'src/duct.json').read_text()))
 z,y,x=np.ogrid[:65,:61,:250]
 X=(x+.5)*32-1608;Y=(y+.5)*32;Z=(z+.5)*32
 a,b,c,d=[np.interp(X,st[:,0],col) for col in st.T[1:]]
 inside=(X>=2795)&(X<=4100)&(Y>=a)&(Y<=b)&(Z>=c)&(Z<=d)
 assert not mask[inside].any()
 mask[inside]=3
 mask[inside&(abs(X-2925)<28)]=2
 v=np.rint(vel*8000)
 assert np.isfinite(v).all() and abs(v).max()<32768
 return np.concatenate([v,mask[...,None]],axis=-1).astype('<i2').tobytes()
if __name__=='__main__':print(len(pack()))
