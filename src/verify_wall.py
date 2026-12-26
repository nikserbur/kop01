"""Small problem verification. Same streaming, wall update, and collision as the car."""
from pathlib import Path
import tempfile,subprocess
import numpy as np
from layout import root,out,json

def test(path,flag,mode):
    cmd=['c++','-O3','-ffast-math','-std=c++20','-DCLASSIC','-D'+flag, '-D'+mode,'src/air.cpp','-o',str(path/'lb')]
    subprocess.run(cmd,cwd=root,check=True)
    shear=mode.startswith('CHANNEL')
    n=2500 if shear else 750
    subprocess.run([str(path/'lb'),'80',str(n),'1' if shear else '4',str(path/'field'),'20000'],check=True,stderr=subprocess.DEVNULL)
    with (path/'field').open('rb') as f:
        nx,ny,nz=np.fromfile(f,'i4',3)
        field=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)[:-1,:-1,1:-1]
        solid=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)[:-1,:-1,1:-1]
    assert np.isfinite(field).all()
    if shear:
        u=field[:5,:,:,0]
        ref=1-(np.arange(5)+.5)/5
        return dict(steps=n,tau=.57,profile=u.mean((1,2)).tolist(),target=ref.tolist(),max_error=float(abs(u-ref[:,None,None]).max()))
    assert not solid.any()
    diff=abs(field-[1,0,0,0]).max(axis=(0,1,2))
    return dict(steps=n,ux_error=float(diff[0]),uy_error=float(diff[1]),uz_error=float(diff[2]),cp_error=float(diff[3]),
                floor_mean=float(field[0,:,:,0].mean()))

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        result={}
        for flag in ['LEGACY','SLIP','DIFFUSE']:
            row=dict(empty=test(Path(d),flag,'EMPTY'))
            if flag!='SLIP':row['couette']=test(Path(d),flag,'CHANNEL=5')
            result[flag]=row
            print(flag,row,flush=True)
        for key in ['SLIP','DIFFUSE']:
            r=result[key]['empty']
            assert max(r['ux_error'],r['uy_error'],r['uz_error'])<.001 and r['cp_error']<.005,r
        assert result['DIFFUSE']['couette']['max_error']<.02
        (out/'wall_tests.json').write_text(json.dumps(result,indent=2))
        (out/'empty.json').write_text(json.dumps(result['DIFFUSE']['empty'],indent=2))
