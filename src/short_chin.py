"""Interchangeable short bumper, coordinates shared with the main assembly."""
from pathlib import Path
import json
import cadquery as cq
from cadquery import Solid,Vector
root=Path(__file__).resolve().parents[1]
def prism(ps,vec):
 return Solid.extrudeLinear(cq.Wire.makePolygon([Vector(o) for o in ps],close=True),[],Vector(vec))
def panel(xz,y0,y1):
 return prism([(x,y0,z) for x,z in xz],(0,y1-y0,0))
def variant():
 shape=[(-305,128),(-269,108),(-232,98),(-175,98),(-70,123),(0,145),(0,244),(-44,201),(-105,184),(-225,177),(-284,167),(-305,143)]
 footprint=prism([(x,y,0) for x,y in [(-305,-650),(-256,-854),(0,-854),(0,854),(-256,854),(-305,650)]],(0,0,300))
 chin=panel(shape,-854,854).intersect(footprint)
 cavity=panel([(-299,131),(-267,112),(-232,102),(-175,102),(-72,127),(-4,148),(-4,234),(-42,205),(-105,180),(-224,173),(-282,163),(-299,141)],-850,850)
 cavity=cavity.intersect(prism([(x,y,0) for x,y in [(-301,-650),(-252,-850),(0,-850),(0,850),(-252,850),(-301,650)]],(0,0,300)))
 return chin.cut(cavity)
def export():
 obj=variant()
 assert obj.isValid() and len(obj.Solids())==1 and abs(obj.BoundingBox().zmin-98)<.01
 path=root/'cad/ChinShort.step'
 cq.exporters.export(obj,str(path))
 obj=cq.importers.importStep(str(path)).val()
 assert obj.isValid() and abs(obj.BoundingBox().xmax)<.01
 verts,tri=obj.tessellate(.75,.24)
 mesh=[['panels','chinShort','#242930',[round(v,2) for pt in verts for v in pt.toTuple()],[v for t in tri for v in t]]]
 (root/'cad/short.json').write_text(json.dumps(mesh,separators=(',',':')))
if __name__=='__main__':export()
