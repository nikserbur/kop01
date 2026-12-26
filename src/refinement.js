// Detail fields use the 32 mm parent, with no transfer of forces back to it.
const localStudy=/*REFINED*/;
const detailButton=makeBtn($('dock').querySelector('.quick'),'Сетка 8 мм · нос и крыло',()=>{
 tabTo(2);$('scalar').value='detail';jump(9)
});
detailButton.id='fineGrid';detailButton.style.gridColumn='1/-1';
$('scalar').add(new Option('Сетка 8–16 мм','detail'),1);
$('scalar').insertAdjacentHTML('afterend',`<div id="detailUI" hidden>
 <select id="patchZone" aria-label="Область сгущения"><option value="nose">Под носом · R8</option><option value="short">Под носом · R8 S</option><option value="wing">Профиль крыла</option><option value="mount">Стойка крыла</option></select>
 <select id="patchKey" aria-label="Поле в зоне"><option value="pressure">Давление Cp</option><option value="velocity">Скорость V / U∞</option><option value="direction">Направление Ux</option></select>
 <select id="patchStep" aria-label="Локальный шаг"><option value="8">8 мм</option><option value="12">12 мм</option><option value="16">16 мм</option></select>
</div>`);
for(let key of ['patchZone','patchKey','patchStep'])$(key).onchange=()=>paintFlow();
function fineInfo(f){
 const key=$('patchZone').value,nose=key==='nose'||key==='short',e=localStudy.tests[nose?key:'wing'];
 const rows=e.cases.map(v=>{
  const vals=nose?[v.step,v.min_cells,zoneFmt(v.cp_lower,3)]:[v.step,zoneFmt(v.cp_lower,3),zoneFmt(v.cp_delta,3)];
  return vals.map(x=>'<span style="'+(v.step===f.step?'color:#086a69;background:#daefee;font-weight:bold':'')+'">'+x+'</span>').join('')
 }).join('');
 const caption=nose?'В зазоре '+(key==='short'?98:96)+' мм показано число ячеек по высоте. Cp снизу усреднён на участке от −180 до 230 мм.':'ΔCp = Cp сверху − Cp снизу. Положительная разность означает местную нагрузку вниз. Замер по профилю от 3 900 до 4 170 мм.';
 $('airhint').innerHTML='<b>R8'+(key==='short'?' S':'')+' · Y '+f.y+' мм · 100 км/ч</b><div class="gridTest"><b>мм</b>'+(nose?'<b>Зазор</b><b>Cp снизу</b>':'<b>Cp снизу</b><b>ΔCp</b>')+rows+'</div>'+caption+' Замер в пределах ±500 мм от центра, без стоек. Цвет за пределами шкалы насыщен.'+
 '<p>При расширении области на 96 мм изменение '+(nose?'Cp':'ΔCp')+' на сетке 12 мм составило '+zoneFmt(e.shift,3)+'.</p>'+
 '<small>Границы из среднего поля 32 мм. Внешняя полоса 104 мм плавно возвращает поток к этому полю. Шаг 8 мм действует только здесь. Силы на осях рассчитываются на общей сетке.</small>'
}
