// Pinned reference speed. This panel is independent of the speed of the animation.
function kpi150(r){
 const v=150/3.6,k=1.5**2,drag=r.drag*k,front=r.front*k,rear=r.rear*k,down=front+rear;
 return {front,rear,down,drag,cda:drag/(.6125*v*v),power:drag*v/1000,ratio:down/drag,
  balance:front>0&&rear>0?100*front/down:null,cooling:r.core*1.5};
}
function refreshKpi(){
 const name=$('kpiCase').value,baseline=$('kpiRef').value;
 const fmt=(n,d=0)=>n==null?'—':n.toLocaleString('ru',{minimumFractionDigits:d,maximumFractionDigits:d});
 const grids=forces[name].filter(r=>forces[baseline].some(b=>b.dx===r.dx));
 const sel=$('kpiMesh');
 for(const opt of sel.options)opt.disabled=!grids.some(r=>r.dx===+opt.value);
 if(!grids.some(r=>r.dx===+sel.value))sel.value=grids[0].dx;
 const row=grids.find(r=>r.dx===+sel.value),a=kpi150(row),ref=h=>forces[baseline].find(b=>b.dx===h),b=kpi150(ref(row.dx));
 const limit=Number($('kpiLimit').value);
 const sign=x=>Math.abs(x)<.5?'0':x>0?'↓ '+fmt(x):'↑ '+fmt(-x);
 const diff=(n,d)=>((+n.toFixed(d))>0?'+':'')+fmt(n,d);
 const verdict=(key,goal=1)=>{
  const changes=grids.map(r=>goal*(kpi150(r)[key]-kpi150(ref(r.dx))[key]));
  const i={front:0,rear:1,drag:2,down:0}[key];
  const drift=r=>key==='down'?r.window_delta[0]+r.window_delta[1]:r.window_delta[i];
  const width=grids.map(r=>2.25*(drift(r)+drift(ref(r.dx))));
  if(grids.length<2)return '';
  return changes.every((v,j)=>v>width[j])?'gain':changes.every((v,j)=>v< -width[j])?'loss':'';
 };
 const line=(key,title,d=0,axle=false)=>{
  const x=a[key],y=b[key];
  return '<span>'+title+'</span><b>'+(axle?sign(x):fmt(x,d))+'</b><span class="'+verdict(key,key==='drag'?-1:1)+'">'+diff(x-y,d)+'</span>'
 };
 const min=k=>Math.min(...forces[name].map(r=>r[k]-r.window_delta[k==='front'?0:1]/2))*2.25;
 const testAxis=k=>forces[name].length>1&&min(k)>0;
 const flip=forces[name].some(t=>t.down*row.down<0);
 const notice=flip?'Суммарная сила меняет знак при изменении сетки.':'';

 const dragPass=forces[name].every(t=>kpi150(t).cda<=limit),need=60/(1.225*1.005*30);
 const badge=(ok,msg)=>'<li class="'+(ok?'gain':'loss')+'">'+(ok?'✓ ':'! ')+msg+'</li>';
 const rec=r=>r.vents?.reduce((v,z)=>v+z.one_side_m3s,0)*1500;
 const trend=verdict('down'),resistance=verdict('drag',-1);
 const result=name===baseline?'Выбрана одна версия':grids.length<2?'Для вывода нужна вторая сетка':
   (trend==='gain'?'Прижим растёт':trend==='loss'?'Прижим падает':'Прирост прижима не подтверждён')+' · '+
   (resistance==='gain'?'сопротивление падает':resistance==='loss'?'сопротивление растёт':'выигрыш по сопротивлению не подтверждён');
 const pressureNote=row.ramp?'<details><summary>Давление под диффузором</summary><div class="gridTest"><b>X, мм</b><b>Cp</b><b>Назад</b>'+
   row.ramp.map(t=>'<span>'+t.x+'</span><span>'+fmt(t.cp,3)+'</span><span>'+fmt(100*t.reverse,1)+' %</span>').join('')+
   '</div><small>Среднее по полосе ±400 мм между первым слоем сетки и высотой 145 мм. Рост Cp от 3480 до 4000 мм означает восстановление давления в этой полосе. Одной этой величины недостаточно для оценки прижима.</small></details>':'';
 $('kpiNumbers').innerHTML='<div class="kpiTable"><strong>Сила, Н</strong><strong>150 км/ч</strong><strong>Δ к базе</strong>'+
    line('front','Перед',0,true)+line('rear','Зад',0,true)+line('down','Сумма',0,true)+line('drag','Сопротивление')+'</div>'+
    '<div class="kpiStats"><span>CdA, м²<b>'+fmt(a.cda,3)+'</b></span><span>Мощность<b>'+fmt(a.power,1)+' кВт</b></span><span>Прижим / сопр.<b>'+fmt(a.ratio,3)+'</b></span><span>Доля спереди<b>'+(a.balance==null?'—':fmt(a.balance,1)+' %')+'</b></span></div>'+
    '<div class="verdict">'+result+'</div>'+
    (notice?'<strong class="loss">'+notice+'</strong>':'')+
    '<small>Проекция со 100 км/ч. На модели R9 L. Цели проекта указаны ниже.</small>'+
    '<small>↓ Прижим &nbsp; ↑ Разгрузка. Δ со знаком, плюс увеличивает нагрузку или сопротивление.</small>'+
    '<ul>'+badge(testAxis('front'),'Прижим спереди на всех сетках и в обеих половинах замера')+
    badge(testAxis('rear'),'Прижим сзади на всех сетках и в обеих половинах замера')+
    badge(dragPass,'CdA до '+fmt(limit,2)+' м² на всех сетках')+
    badge(forces[name].every(t=>kpi150(t).cooling>=need),'Охлаждение '+fmt(a.cooling,2)+' из '+fmt(need,2)+' м³/с на выбранной сетке')+'</ul>'+
    '<details><summary>Разброс по сеткам</summary><div class="gridTest"><b>мм</b><b>Перед, Н</b><b>Зад, Н</b>'+
      forces[name].map(t=>'<span>'+t.dx+'</span><span>'+sign(kpi150(t).front)+'</span><span>'+sign(kpi150(t).rear)+'</span>').join('')+'</div>'+
      '<p>Дрейф перед / зад '+fmt(row.window_delta[0]*2.25,1)+' / '+fmt(row.window_delta[1]*2.25,1)+' Н. Только интеграл давления даёт '+sign(row.pressure.front*2.25)+' / '+sign(row.pressure.rear*2.25)+' Н. В таблице выше учтён полный обмен импульсом.</p>'+
      (row.vents?'<p>Прорези левой арки '+fmt(rec(row),1)+' л/с. Плюс означает выход вверх. Изменение Cp под днищем '+diff(row.delta_cp,3)+'.</p>':'')+
      '<small>Цвет Δ появляется, когда знак совпадает на общих сетках и изменение сильнее суммарного дрейфа половин окна. Это фильтр сравнения. Точность эксперимента неизвестна.</small></details>'+pressureNote;
}
function showKpi(on){
 $('kpiCard').hidden=!on;
 document.body.classList.toggle('comparing',on);
 if(matchMedia('(max-width:640px)').matches){resizeView();if(mode===0&&!orthoOn)portrait()}
 $('kpiToggle').setAttribute('aria-expanded',String(on));
 $('kpiToggle').classList.toggle('active',on);
 if(on){refreshKpi();$('scroll').scrollTop=0}
 try{localStorage.setItem('kop01-kpi',on?'1':'0')}catch{}
}
for(const [id,value] of [['kpiCase','long9'],['kpiRef','road8']]){
 for(const [key,label] of Object.entries(kpiNames))$(id).add(new Option(label,key));
 $(id).value=value;$(id).onchange=refreshKpi
}
function compareOnModel(){
 refreshKpi();
 if(mode===23){
  $('roadMode').value=$('kpiCase').value;
  $('shell').value=$('kpiMesh').value;
  $('forceSpeed').value=150;
  forceResults()
 }
}
$('kpiCase').onchange=$('kpiMesh').onchange=$('kpiRef').onchange=compareOnModel;
$('kpiLimit').onchange=()=>{
 const el=$('kpiLimit');
 if(!el.value||!el.checkValidity())el.value=.72;
 try{localStorage.setItem('kop01-limit',el.value)}catch{}
 refreshKpi()
};
$('kpiToggle').onclick=()=>showKpi($('kpiCard').hidden);
$('kpiClose').onclick=()=>showKpi(false);
$('kpiCsv').onclick=()=>{
 const rows=[['Вариант','Сетка, мм','Перед, Н','Зад, Н','Сумма, Н','Сопротивление, Н','CdA, м²','Мощность, кВт','Прижим/сопротивление','Доля спереди, %','Расход, м³/с']];
 for(let [key,label] of Object.entries(kpiNames))for(let r of forces[key])rows.push([label,r.dx,...Object.values(kpi150(r)).map(x=>x==null?'':x.toFixed(5).replace('.',','))]);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(v=>v.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download='Kop01-150.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
function startKpi(){
 let show=false;
 try{show=localStorage.getItem('kop01-kpi')==='1';$('kpiLimit').value=localStorage.getItem('kop01-limit')||.72}catch{}
 if(activeProbe==='kpi'||new URLSearchParams(location.search).get('kpi')==='1')show=true;
 if(show&&(!activeProbe||activeProbe==='kpi'||new URLSearchParams(location.search).has('kpi')))showKpi(true)
}

// Keep a deliberate jump to another tool visible, including on narrow screens.
for(const button of document.querySelectorAll('#tabs button,.quick button:not(#kpiToggle)')){
 button.addEventListener('click',()=>{if(!$('kpiCard').hidden)showKpi(false)},{capture:true})
}
