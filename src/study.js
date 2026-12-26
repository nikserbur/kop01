// Planar cuts and volume probes are taken from the same five 32 mm fields.
const zoneFields={.../*COMPARISON*/,road8:fields,long9:variants.long9.fields};
const zoneDefs={
 roof:{title:'Скат за крышей',slice:4,window:[1730,4870,1690],box:[2410,3820,753,1350],label:[2920,525,'КОРМА'],unit:'Давление Cp'},
 screen:{title:'Низ лобового стекла',slice:4,window:[250,2170,1480],box:[840,1570,725,1280],label:[1120,480,'ОСНОВАНИЕ СТЕКЛА']},
 sill:{title:'Порог у радиатора',slice:2,window:[1670,3460,960],box:[2230,2795,146,435],label:[2510,82,'ВХОД В РАДИАТОР →']}
};
const studyButton=makeBtn($('dock').querySelector('.quick'),'Три зоны потока',()=>{tabTo(2);$('scalar').value='study';jump(9)});
studyButton.id='study';
$('quickDuct').style.gridColumn='';
$('scalar').add(new Option('Сравнить три зоны','study'),1);
$('scalar').insertAdjacentHTML('afterend',`<div id="zoneUI" hidden>
 <select id="zoneSelect" aria-label="Область сравнения"><option value="roof">Скат за крышей</option><option value="screen">Низ лобового стекла</option><option value="sill">Порог у радиатора</option></select>
 <select id="zoneWhat" aria-label="Измерение"><option value="pressure">Давление Cp</option><option value="direction">Направление Ux</option></select>
 <select id="zoneVersion" aria-label="Профиль"><option value="road6">А · короткий скат</option><option value="long6">Б · удлинённый скат</option><option value="road7">В · R7 в сборе</option><option value="cut7">Г · проход под входом</option><option value="road8">Д · R8 в сборе</option><option value="long9" selected>Е · R9 L</option></select></div>`);
function selectStudy(name){
 $('scalar').value='study';$('zoneSelect').value=name;$('zoneWhat').value=name==='roof'?'pressure':'direction';
}
$('zoneSelect').onchange=()=>{selectStudy($('zoneSelect').value);paintFlow()};
$('zoneWhat').onchange=$('zoneVersion').onchange=()=>paintFlow();
const zoneFmt=(x,d=1)=>x.toFixed(d).replace('.',',');
function studyInfo(f,signed){
 const zone=$('zoneSelect').value,which=$('zoneVersion').value;
 const labels={road6:'А',long6:'Б',road7:'В',cut7:'Г',road8:'Д',long9:'Е'};
 const rows=Object.entries(labels).map(([id,name])=>{
   const t=forces[id].find(x=>x.dx===32).zones[zone];
   return [name,zoneFmt(t.cp,3),zoneFmt(100*t.reverse)+' %',zoneFmt(t.low_l,0)].map(s=>'<span style="'+(id===which?'color:#096660;font-weight:700;background:#d6eeea':'')+'">'+s+'</span>').join('')
 }).join('');
 const near=signed?'Оранжевый — к носу, синий — к корме.':'Синий — разрежение, красный — повышенное давление.';
 const grids=forces[which].map(r=>{let b=r.zones[zone];return '<span>'+r.dx+'</span><span>'+zoneFmt(b.cp,3)+'</span><span>'+zoneFmt(b.reverse*100)+' %</span>'}).join('');
 $('airhint').innerHTML='<b>Срез Y '+f.y+' мм · 100 км/ч</b><br>'+near+
 (which==='cut7'?'<div class="warning">Проба Г · только расчёт. В CAD стоит Е.</div>':'')+
 '<div class="gridTest studyGrid"><b>32</b><b>Cp</b><b>Ux &lt; 0</b><b>Литры</b>'+rows+'</div>'+
 'Среднее Cp, доля ячеек с Ux &lt; 0 и объём при Cp &lt; −0,2. Пунктир ограничивает зону замера.'+
 (zone==='sill'?'<div class="loadRow">Через ядра · 32 мм<b>'+zoneFmt(forces[which].find(a=>a.dx===32).core,3)+' м³/с</b></div>':'')+
 '<details><summary>Что сравниваем</summary><p>Б меняет только скат. В добавляет переход к стеклу, направляющие у порогов и верхнее крепление крыла. Г заменяет направляющую на подрез снизу до Z 218 мм. Д сохраняет подрез и меняет нос, высоту крыла и опоры.</p><p>'+
 ({roof:'X 2 410–3 820 мм, от оси до 500 мм с каждой стороны, над длинным скатом до высоты 1 350 мм.',screen:'X 840–1 570 мм, от оси до 595 мм с каждой стороны, над обтекателем и стеклом.',sill:'X 2 230–2 795 мм, по обе стороны на 740–1 030 мм от оси и 146–435 мм над дорогой, вне направляющей.'})[zone]+
 '</p><div class="gridTest"><b>мм</b><b>Cp</b><b>Ux &lt; 0</b>'+grids+'</div>Результат зависит от сетки. Порог Cp выбран для сравнения.</details>';
}
function studyOutline(c,zone,x0,H,note){
 let [a,b,z0,z1]=zone.box;
 const line=(x,z)=>c.lineTo(x,z);
 const hood=x=>Math.max(744,744+(x-950)*391/645);
 c.save();c.beginPath();
 if(zone===zoneDefs.roof){c.moveTo(a,1155-(a-2330)*365/1720);line(b,1155-(b-2330)*365/1720);line(b,z1);line(a,z1)}
 if(zone===zoneDefs.screen){c.moveTo(a,773);line(850,776);line(950,814);line(1050,856);line(1160,871);line(b,hood(b));line(b,hood(b)+160);line(950,904);line(a,904)}
 if(zone===zoneDefs.sill){c.moveTo(a,z0);line(2350,z0);line(2350,182);line(2420,188);line(2610,219);line(b,265);line(b,z1);line(a,z1)}
 c.closePath();c.strokeStyle='#19282d';c.lineWidth=5;c.stroke();c.setLineDash([17,11]);c.lineWidth=3.4;c.strokeStyle='#fff';c.stroke();c.restore();
 note(...zone.label);note(x0+(zone.window[1]-x0)*.15,H*.91,'ПОТОК  →');
}
function wingCamera(view='mount'){
 if(mode!==0)jump(0);
 if(!parts.lid.visible){parts.lid.visible=true;sync()}
 const [camera,target,info]=({
  foot:[[-90,-480,298],[3640,-543,893],'Два крепления на сторону. Под крышкой проходит продольное ребро с ответной пластиной.'],
  saddle:[[-285,-311,248],[3980,-543,1196],'Верхняя площадка повторяет профиль. Четыре винта входят в закладные.'],
  rail:[[49,-465,-256],[3640,-543,858],'Крышка поднята на 620 мм. Снизу видны прижимная пластина и гайки.'],
  lift:[[1810,-3860,1320],[3290,0,380],'Крыло снимается вместе с крышкой. Короткий хвостовой выступ остаётся на кузове.'],
  mount:[[-525,-2050,695],[3810,-255,985],'Стойки опираются на усиленные края крышки. Прочность креплений и замков требует отдельного расчёта.']
 })[view];
 $('mountTools').hidden=false;
 if(view==='lift'||view==='rail'){$('open').value=620;turn()}
 $('mountHint').textContent=info;
 target[2]+=+$('open').value;
 perspective();cabinet();pose(...camera,target)
}
for(const v of ['foot','saddle','rail','lift'])$(v+'View').onclick=()=>wingCamera(v);

$('mountView').onclick=()=>wingCamera();
$('wakeView').onclick=()=>{selectStudy('roof');studyButton.click()};
