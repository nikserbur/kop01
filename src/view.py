from layout import root,out,p
from pathlib import Path
import json
from vehicle import weights
src=Path(__file__).parent
doc=(src/'view.html').read_text().replace('<!--PANELS-->',(src/'lab.html').read_text())
doc=doc.replace('</style>',"""header{pointer-events:none;width:calc(100vw - 345px)}nav,button,select{pointer-events:auto}
#balance{height:6px;background:#d56439;margin:7px 0}#balance div{background:#087884;height:100%}#frac{font:bold 23px Arial}#static{font-size:13px;margin:6px 0 15px}aside{width:242px;bottom:2.5vh;padding:14px}aside select{padding:7px;margin:6px 0 9px}#flowinfo{background:#fff;padding:6px 10px;margin-bottom:8px;font-size:13px}#flowinfo i{display:inline-block;width:90px;background:linear-gradient(90deg,#3745de,#2b98cf,#1fbc91,#89cd2e,#ffb31e,#d82410);height:7px}
@media(min-width:1050px){aside{top:3.5vh;bottom:auto}#plot canvas{transform:translateX(-5vw)}}
@media(max-width:1049px){header{width:94vw}aside{width:200px;bottom:10px;padding:8px}aside p{display:none}section{max-width:60vw}#frac{font-size:18px}#static{font-size:11px;margin:4px 0 7px}#wheel strong{font-size:14px}aside select{font-size:12px;padding:4px}#wheel div{padding:4px}}
@media(max-height:740px){h1{font-size:21px;margin:4px 0 7px}button{padding:6px 9px}section p,aside p{display:none}#wheel strong{font-size:15px}}
@media(max-width:560px){aside{width:154px}section{max-width:51vw}aside label{font-size:9px}#title{font-size:13px}#static,#last,#part{display:none}#modes button{font-size:11px;padding:5px}}
</style>""")
doc=doc.replace('<aside>',"""<aside><label for="crew">СТАТИКА · ПЕРЕД / ЗАД</label>
<select id="crew"><option value="0">Без экипажа</option><option value="1">Один · 80 кг</option><option selected value="2">Двое · 160 кг</option></select>
<select id="bat" aria-label="Расположение АКБ"><option value="578">АКБ 14 кг спереди</option><option value="3250">АКБ сзади · сравнить</option></select><div id="frac"></div><div id="balance"><div></div></div><div id="static"></div>""").replace('<div id="controls">','''<div id="flowinfo" hidden><select id="scalar" aria-label="Поле"><option value="live" selected>Аэротруба · онлайн</option><option value="direction">Где поток обратный</option><option value="velocity">Карта скорости</option><option value="arch">Арка переднего колеса</option><option value="inlet">Боковой радиатор</option><option value="pressure">Давление</option><option value="paths">Линии тока</option><option value="hood">Поток через капот</option><option value="core">Траектории на входе</option></select> <select id="section" aria-label="Сечение"><option>Центр · Y 16 мм</option><option>У края крыши · Y 560</option><option>Колёса и каналы · Y 816</option><option>За бортом · Y 1 072</option></select><br><span id="colorscale"></span> <i></i><br><div id="airread"></div><div id="airhint"></div><small>LBM · 32 мм · Re 20 000. Упрощённая оболочка без вращения колёс. Расход и теплоотдача не подтверждены.</small></div><div id="split" hidden> <input id="move" type="range" min="0" max="950"></div><div id="controls">''')
doc=doc.replace('views.forEach((v,i)',(src/'studio.js').read_text()+'\n'+(src/'body.js').read_text()+'\n'+(src/'detailview.js').read_text()+'\n'+(src/'finish.js').read_text()+'\n'+(src/'lab.js').read_text()+'\n'+(src/'advection.js').read_text()+'\n'+(src/'tunnel.js').read_text()+'\n'+(src/'online.js').read_text()+'\n'+(src/'flow.js').read_text()+'\n'+(src/'extra.js').read_text()+'\n'+(src/'dock.js').read_text()+'\n'+(src/'channel.js').read_text()+'\n'+(src/'study.js').read_text()+'\n'+(src/'refinement.js').read_text()+'\n'+(src/'kpi.js').read_text()+'\nviews.forEach((v,i)').replace('reset()}\n// Procedural','reset();extra(i)}\n// Procedural').replace('reset()}\nviews.forEach','reset();extra(i)}\nviews.forEach').replace('1.12,1.25/cam.aspect','1.25,1.42/cam.aspect').replace("$('case').onchange=read;read();","$('case').onchange=weights;weights();")
doc=doc.replace("?'active':'');reset()}","?'active':'');reset();extra(i)}")
assert 'extra(i)}' in doc
doc=doc.replace('/*SECTION_AUDIT*/',(out/'duct_check.json').read_text())
doc=doc.replace('/*REFINED*/',(root/'flow/refined.json').read_text())
import csv,base64,gzip
from field_pack import pack
doc=doc.replace('/*PACKAGE*/',json.dumps(json.loads((out/'pack_r9.json').read_text())['sweep']))
doc=doc.replace('/*R9*/',(out/'r9.json').read_text()).replace('/*R9_FLOW*/',(root/'flow/long9.json').read_text())
doc=doc.replace('/*SCENARIOS*/',(root/'flow/scenarios.json').read_text())
for tag in ('short8','fan8','long9'):
 doc=doc.replace('/*'+tag.upper()+'*/',base64.b64encode((root/'flow'/(tag+'.gz')).read_bytes()).decode())
doc=doc.replace('/*MEAN*/',base64.b64encode(gzip.compress(pack(),compresslevel=2,mtime=0)).decode())
start=json.loads((root/'flow/start56.json').read_text())
raw=(root/'flow/start56.bin').read_bytes()
assert len(raw)==165*39*43*19*4
doc=doc.replace('/*CHECKS*/',(out/'flow_checks.json').read_text()).replace('/*START_STEP*/',str(start['iteration'])).replace('/*WARM*/',base64.b64encode(gzip.compress(raw,compresslevel=2,mtime=0)).decode())
doc=doc.replace('</style>',(src/'dock.css').read_text()+'</style>').replace('<body>','<body>'+(src/'dock.html').read_text())
for tag,name in [('HDR','yard.hdr'),('ASPHALT','asphalt.jpg')]:
 doc=doc.replace('/*'+tag+'*/',base64.b64encode((root/'assets'/name).read_bytes()).decode())
doc=doc.replace('/*WALL*/',(out/'wall_tests.json').read_text())
doc=doc.replace('/*PORTS*/',(out/'aero.json').read_text()).replace('/*DUCT*/',(src/'duct.json').read_text()).replace('/*MASK*/',base64.b64encode((root/'flow/mask.bin').read_bytes()).decode()).replace('/*PRESSURE*/',(out/'pressure.json').read_text()).replace('/*HOOD*/',(root/'flow/hood.json').read_text())
doc=doc.replace('/*STEER*/',(out/'steer.json').read_text())
from layout import nodes,bars
doc=doc.replace('/*NODES*/',json.dumps(nodes)).replace('/*BARS*/',json.dumps([[a,b,p['sections_mm'][t][0]] for a,b,t in bars]))
def rows(name):
 with open(out/(name+'.csv'),encoding='utf-8-sig') as file:return list(csv.reader(file,delimiter=';'))[1:]
data=[]
for name,*numbers in rows('routing'):
 vertices=[list(map(float,row[2:])) for row in rows('route_points') if row[0]==name]
 center=[(min(q)+max(q))/2 for q in zip(*vertices)]
 span=max(max(q)-min(q) for q in zip(*vertices))
 data.append([name,*map(int,numbers),sum(row[0]==name for row in rows('clamps')),center,span])
doc=doc.replace('/*PATHS*/',json.dumps(data))
doc=doc.replace('/*WEIGHT*/',json.dumps([[i[0],*i[-2:]] for i in weights]))
# Typed mesh buffers, lossless at the 0.01 mm tessellation precision.
# Keep the offline viewer below GitHub's 100 MiB single-file limit.
import numpy as np
mesh=[];positions=[];indices=[]
for g,n,col,v,i in json.loads((root/'cad/scene.json').read_text()):
 assert not i or (min(i)>=0 and max(i)<min(65536,len(v)//3))
 mesh.append([g,n,col,len(v),len(i)])
 positions.extend(v);indices.extend(i)
xyz=np.rint(np.asarray(positions)*100).astype('<i4')
assert np.max(np.abs(xyz*.01-positions))<1e-6
for tag,data in [('VERTICES',xyz),('INDICES',np.asarray(indices,dtype='<u2'))]:
 doc=doc.replace('/*'+tag+'*/',base64.b64encode(data.tobytes()).decode())
doc=doc.replace('/*SCENE*/',json.dumps(mesh,separators=(',',':')))
for key,f in [('COMPARISON',root/'flow/comparison.json'),('FIELDS',root/'flow/sections.json'),('JETS',root/'flow/jets.json'),('THREE',src/'three.min.js'),('SHORT',root/'cad/short.json'),('CFG',root/'params.json'),('LINES',root/'flow/lines.json'),('RES',out/'results.json')]:doc=doc.replace('/*'+key+'*/',f.read_text().replace('</script>','<\\/script>'))
doc+='\n<!--\n'+(src/'THREE-LICENSE.txt').read_text()+'-->\n'
artifact=root/'Kop01.html.tmp'
artifact.write_text(doc)
assert artifact.stat().st_size<100*1024**2
artifact.replace(root/'Kop01.html')
