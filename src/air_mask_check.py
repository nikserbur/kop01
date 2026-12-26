"""Rebuild every voxel mask from source, including the two wing mounts."""
import json, tempfile, subprocess, sys
from pathlib import Path
import numpy as np
from layout import root,out
masks={}
def compare(src,folder,flags,steps):
 with tempfile.TemporaryDirectory() as work:
  program=str(Path(work)/'mask')
  subprocess.run(['c++','-std=c++20','-O2','-DCLASSIC',*['-D'+f for f in flags],str(src/'mask_check.cpp'),'-o',program],check=True)
  for step in steps:
   with (folder/f'field{step}.bin').open('rb') as f:
    n=np.prod(np.fromfile(f,'i4',3))
    f.seek(16*n,1)
    raw=np.fromfile(f,'u1',n)
   expected=np.frombuffer(subprocess.check_output([program,str(step)]),'u1')
   mismatch=int((expected!=raw).sum())
   print(folder.name,step,mismatch,flush=True)
   masks[f'{folder.name}_{step}']=dict(occupied=int(raw.sum()),mismatch=mismatch)
   assert mismatch==0
if __name__=='__main__':
 directory=Path(sys.argv[1])
 for name,options in [('reference5','R5'),('road6',''),('long6','FASTBACK'),('road7','FASTBACK FILLETS'),('lower7','FASTBACK FILLETS LOWMOUNT'),('cut7','FASTBACK FILLETS UNDERCUT'),('slip7','SLIP FASTBACK FILLETS'),('fan7','FAN FASTBACK FILLETS'),('slip6','SLIP'),('fan6','FAN'),('road8','FASTBACK FILLETS UNDERCUT R8'),('fan8','FASTBACK FILLETS UNDERCUT R8 FAN'),('short8','FASTBACK FILLETS UNDERCUT R8 SHORT_RETURN')]:
  compare(root/'src',directory/name,options.split(),(32,30,28) if name in ("short8","road8") else (32,) if name=="fan8" else (45,36,32) if name in ('road6','long6','road7') else (45,32) if name=='cut7' else (45,))
 (out/'air_masks.json').write_text(json.dumps(masks,indent=2))
