/* Gallo Azul 1.0 — sin librerías externas ni envío de movimientos a servidores. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const appPath=new URL('./',location.href).pathname;
  const KEY='gallo-azul.records.v1:'+appPath,META='gallo-azul.backup.v1:'+appPath;
  const METHODS=GA.METHODS;
  const channelIds=['amount-cash','amount-transfer','amount-card','amount-other'];
  const moneyFmt=new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:2,minimumFractionDigits:0});
  const centsFmt=new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2,maximumFractionDigits:2});
  const fmt=n=>(n%100?centsFmt:moneyFmt).format(n/100);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const short=d=>GA.date(d).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'});
  const fullDate=d=>GA.date(d).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'});
  const now=()=>GA.iso(new Date());
  const icons={
    dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    chart:'<path d="M4 3v17h17M8 15v-4M13 15V6M18 15V9"/>',
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    device:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
    income:'<path d="M4 16V7h9M4 7l11 11M15 7h5v13H7v-4"/>',expense:'<path d="M20 8v9h-9M20 17 9 6M9 17H4V4h13v4"/>',
    wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8V5l13-2v2m5 7h-6v4h6m-3-2h.1"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h3m4 0h3"/>',
    left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',print:'<path d="M7 8V3h10v5M7 17H3V9h18v8h-4M7 14h10v7H7zM17 11h.1"/>',
    spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>'
  };
  const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.list}</svg>`;
  function hydrate(){document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});}
  hydrate();
  let records=[],demoRecords=[],demo=false,storageLocked=false,page='resumen',mode='month',anchor=now(),listPage=1,editId=null,editVersion=null,entryType='closure',confirmCallback=null,imported=null;
  const activeRecords=()=>demo?demoRecords:records;
  let toastTimer;
  function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5000);}
  function lockStorage(message){storageLocked=true;$('storage-error').textContent=message;$('storage-error').hidden=false;$('save-status').textContent='Guardado no disponible';}
  try {
    const saved=localStorage.getItem(KEY);
    if(saved!==null){const data=JSON.parse(saved);if(data.version!==1)throw new Error('Versión desconocida.');records=GA.validateRecords(data.records);}
  } catch(e) {lockStorage('No se pudo leer el historial guardado. No se sobrescribirá. Descargá el archivo de recuperación desde Mis datos antes de restaurar un respaldo.');}
  async function persistenceStatus(){
    if(!navigator.storage?.persisted)return;
    try{if(await navigator.storage.persisted())$('persist-data').textContent='Almacenamiento persistente habilitado';}catch(e){/* Opcional según navegador. */}
  }
  function commit(next){
    if(demo){toast('Estás viendo un ejemplo. Salí del ejemplo para registrar datos reales.');return false;}
    if(storageLocked){toast('El historial está protegido por un error de lectura. Usá Mis datos para recuperarlo.');return false;}
    try{
      const checked=GA.validateRecords(next);
      const current=localStorage.getItem(KEY);
      if(current!==storageSnapshot){toast('Hubo cambios en otra pestaña. Se actualizó la pantalla; repetí la operación.');loadExternal();return false;}
      const saved=JSON.stringify({version:1,records:checked});
      localStorage.setItem(KEY,saved); // Primero persistir: ante errores, el historial en memoria permanece intacto.
      records=checked;storageSnapshot=saved;$('save-status').textContent=`Guardado · ${new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})}`;
      render();return true;
    }catch(e){toast(`No se pudo guardar: ${e.message} Descargá un respaldo y liberá espacio si hace falta.`);return false;}
  }
  let storageSnapshot=null;
  try{storageSnapshot=localStorage.getItem(KEY);}catch(e){}
  function loadExternal(){try{const value=localStorage.getItem(KEY);records=value?GA.validateRecords(JSON.parse(value).records):[];storageSnapshot=value;render();}catch(e){lockStorage('Los datos cambiaron en otra pestaña y no se pueden leer. Hacé una copia de recuperación desde Mis datos.');}}
  window.addEventListener('storage',e=>{if(e.key===KEY){loadExternal();toast('Historial actualizado desde otra pestaña.');}});
  $('anchor').value=anchor;
  $('report-start').value=GA.period('month',anchor).start;$('report-end').value=GA.period('month',anchor).end;
  $('today-label').textContent=new Date().toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'});
  GA.CATEGORIES.forEach(c=>{const op=document.createElement('option');op.value=c;op.textContent=c;$('filter-category').append(op);const op2=op.cloneNode(true);$('entry-category').append(op2);});
  function showPage(name){if(!['resumen','movimientos','informes','respaldo'].includes(name))name='resumen';page=name;document.querySelectorAll('.page').forEach(e=>e.hidden=e.id!==`page-${name}`);document.querySelectorAll('[data-page]').forEach(e=>{e.classList.toggle('active',e.dataset.page===name);e.setAttribute('aria-current',e.dataset.page===name?'page':'false');});$('crumb').textContent={resumen:'Resumen',movimientos:'Movimientos',informes:'Informes',respaldo:'Mis datos'}[name];render();window.scrollTo({top:0,behavior:'instant'});}
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>showPage(b.dataset.page));
  document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>showPage(b.dataset.goto));
  document.querySelector('.brand').onclick=e=>{e.preventDefault();showPage('resumen');};
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
  document.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>openEntry(b.dataset.new));
  document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{mode=b.dataset.period;document.querySelectorAll('[data-period]').forEach(el=>el.classList.toggle('selected',el===b));renderSummary();});
  $('anchor').onchange=()=>{if(!$('anchor').value)return;try{GA.date($('anchor').value);if(!$('anchor').validity.valid)throw new Error('Elegí una fecha entre 2000 y 2100.');anchor=$('anchor').value;renderSummary();}catch(e){toast(e.message);}};
  function movePeriod(n){try{const next=GA.move(mode,anchor,n);if(next<'2000-01-01'||next>'2100-12-31')throw new Error('Fuera de rango');anchor=next;$('anchor').value=anchor;renderSummary();}catch(e){toast('Elegí un período entre los años 2000 y 2100.');}}
  $('prev-period').onclick=()=>movePeriod(-1);$('next-period').onclick=()=>movePeriod(1);
  $('go-today').onclick=()=>{anchor=now();$('anchor').value=anchor;renderSummary();};
  function empty(title,description,actions=''){return `<div class="empty"><span class="empty-symbol">${icon('list')}</span><h3>${esc(title)}</h3><p>${esc(description)}</p>${actions?`<div class="actions">${actions}</div>`:''}</div>`;}
  function periodLabel(p){return mode==='day'?GA.date(p.start).toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):mode==='month'?GA.date(p.start).toLocaleDateString('es-AR',{month:'long',year:'numeric'}):`${fullDate(p.start)} al ${fullDate(p.end)}`;}
  function renderSummary(){
    const all=activeRecords(),p=GA.period(mode,anchor),items=GA.range(all,p.start,p.end),t=GA.totals(items);
    $('period-title').textContent=periodLabel(p);$('period-coverage').textContent=`${t.closures} ${t.closures===1?'día con cierre':'días con cierre'}${p.start<=now()&&p.end>=now()&&mode!=='day'?' · período en curso':''}`;
    $('stat-income').textContent=fmt(t.income);$('stat-expenses').textContent=fmt(t.expenses);$('stat-net').textContent=fmt(t.net);$('stat-average').textContent=fmt(t.average);
    const extras=items.filter(r=>r.type==='extra').length,expenses=items.filter(r=>r.type==='expense').length;
    $('income-detail').textContent=`${t.closures} ${t.closures===1?'cierre':'cierres'}${extras?` + ${extras} otros ingresos`:''}`;
    $('expense-detail').textContent=`${expenses} ${expenses===1?'gasto registrado':'gastos registrados'}`;
    $('average-detail').textContent=t.closures?'Ventas ÷ días con cierre':'Todavía no hay cierres';
    let prev;try{prev=GA.previous(mode,anchor);}catch(e){prev=null;}
    const prior=prev?GA.totals(GA.range(all,prev.start,prev.end)):null;
    $('comparison').textContent=prior?.sales?`Ventas ${((t.sales-prior.sales)/prior.sales*100)>=0?'+':''}${((t.sales-prior.sales)/prior.sales*100).toFixed(1).replace('.',',')}% vs. ${mode==='day'?'día':mode==='week'?'semana':'mes'} anterior completo${p.start<=now()&&p.end>=now()&&mode!=='day'?' · actual parcial':''}`:'Cargá tus cierres para comparar períodos.';
    renderChart(items,p);
    $('expense-breakdown').innerHTML=t.expenses?breakdown(items):empty('Sin gastos registrados','Los gastos aparecerán acá al cargarlos.');
    $('expense-ratio').innerHTML=t.ratio===null?'La relación gastos / ingresos se calcula cuando hay ingresos.':`Gastos / ingresos: <strong>${t.ratio.toFixed(1).replace('.',',')}%</strong><br>${t.ratio>100?'Los gastos registrados superan los ingresos.':'Por cada $100 de ingresos, registraste '+fmt(Math.round(t.ratio*100))+' de gastos.'}`;
    const recent=[...items].sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt.localeCompare(a.updatedAt)).slice(0,4);
    $('recent-list').innerHTML=recent.length?recent.map(r=>`<div class="recent-row"><span class="movement-symbol ${r.type==='expense'?'expense':''}">${icon(r.type==='expense'?'expense':'income')}</span><div class="recent-info"><strong>${esc(r.type==='closure'?'Cierre de caja':r.party||r.category)}</strong><span>${short(r.date)} · ${esc(r.type==='closure'?'Ventas del día':r.category)}</span></div><span class="recent-amount ${r.type==='expense'?'expense':''}">${r.type==='expense'?'−':'+'} ${fmt(r.amount)}</span></div>`).join(''):empty('Tu próximo movimiento empieza acá','Registrá el cierre de caja o el primer gasto del período.',`<button class="text-button" id="summary-demo">Ver un ejemplo</button>`);
    if($('summary-demo'))$('summary-demo').onclick=startDemo;
    $('business-tip').textContent=t.closures===0?'Cargá las ventas del día y cada gasto. El resto empieza a verse más claro.':t.net<0?'Los egresos superan los ingresos registrados. Revisá las categorías y si faltan cierres por cargar.':'Cerrá cada jornada y guardá un respaldo semanal. Tener el historial completo te ayuda a comparar.';
  }
  function breakdown(items){const expenses=items.filter(r=>r.type==='expense'),total=GA.totals(items).expenses;const sums={};expenses.forEach(r=>sums[r.category]=(sums[r.category]||0)+r.amount);return `<div class="breakdown-list">${Object.entries(sums).sort((a,b)=>b[1]-a[1]).map(([c,v],i)=>`<div class="breakdown-row"><div class="breakdown-label"><span>${esc(c)}</span><span><strong>${fmt(v)}</strong><small>${Math.round(v/total*100)}%</small></span></div><div class="bar-track"><div class="bar-fill" style="width:${v/total*100}%;background:${['#225f80','#5288a2','#79a4b8','#a0bbc9','#c0d2dc'][Math.min(i,4)]}"></div></div></div>`).join('')}</div>`;}
  function renderChart(items,p){
    if(!items.length){$('chart').innerHTML=`<div class="chart-empty">${empty('Tu historia empieza con un cierre','Los movimientos del período se van a ver acá.')}</div>`;return;}
    const days=[];for(let d=p.start;d<=p.end;d=GA.shift(d,1))days.push(d);
    const values=days.map(d=>({d,...GA.totals(items.filter(r=>r.date===d))}));
    const max=Math.max(1,...values.flatMap(v=>[v.income,v.expenses]));const w=700,h=250,left=65,right=14,top=20,bottom=35,plotW=w-left-right,plotH=h-top-bottom,slot=plotW/values.length;
    const compact=n=>new Intl.NumberFormat('es-AR',{notation:'compact',maximumFractionDigits:1}).format(n/100);
    let svg=`<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Ingresos y egresos del período. El detalle exacto está en Informes."><title>Ingresos y egresos por día</title>`;
    for(let i=0;i<4;i++){const y=top+plotH*i/3;svg+=`<path d="M${left} ${y}H${w-right}" stroke="#e9eff3" stroke-dasharray="3 4"/><text x="${left-9}" y="${y+4}" text-anchor="end" fill="#82929d" font-size="12" font-family="Arial">$${compact(max*(1-i/3))}</text>`;}
    const bw=Math.min(23,slot*.28);
    values.forEach((v,i)=>{const x=left+slot*(i+.5);['income','expenses'].forEach((k,j)=>{const height=v[k]/max*plotH;svg+=`<rect x="${x+(j===0?-bw-1:1)}" y="${top+plotH-height}" width="${bw}" height="${height}" rx="2" fill="${j===0?'#287994':'#d5a474'}"><title>${short(v.d)} · ${j===0?'Ingresos':'Egresos'}: ${fmt(v[k])}</title></rect>`;});if(values.length<=7||i%Math.ceil(values.length/7)===0)svg+=`<text x="${x}" y="${h-10}" text-anchor="middle" fill="#82929d" font-size="12" font-family="Arial">${short(v.d)}</text>`;});
    $('chart').innerHTML=svg+'</svg>';
  }
  function filtered(){const start=$('filter-start').value,end=$('filter-end').value,type=$('filter-type').value,category=$('filter-category').value,q=$('search').value.trim().toLocaleLowerCase('es');return activeRecords().filter(r=>(!start||r.date>=start)&&(!end||r.date<=end)&&(type==='all'||r.type===type)&&(category==='all'||r.category===category)&&(!q||`${r.category} ${r.party} ${r.note} ${r.method}`.toLocaleLowerCase('es').includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt.localeCompare(a.updatedAt));}
  function renderMovements(){
    const start=$('filter-start').value,end=$('filter-end').value;
    if(start&&end&&start>end){$('movement-table').innerHTML='<p class="error-text">La fecha inicial debe ser anterior o igual a la final.</p>';$('filter-summary').textContent='Revisá las fechas';$('pagination-label').textContent='';$('prev-page').disabled=true;$('next-page').disabled=true;return;}
    const items=filtered(),t=GA.totals(items),pages=Math.max(1,Math.ceil(items.length/20));listPage=Math.min(listPage,pages);const slice=items.slice((listPage-1)*20,listPage*20);
    $('filter-summary').textContent=`${items.length} movimientos · Balance: ${fmt(t.net)}`;
    $('movement-table').innerHTML=items.length?`<div class="table-scroll"><table><thead><tr><th>Fecha</th><th>Movimiento</th><th>Detalle</th><th class="numeric">Importe</th><th class="numeric">Acciones</th></tr></thead><tbody>${slice.map(r=>`<tr><td>${fullDate(r.date)}</td><td><span class="type-tag ${r.type==='expense'?'expense':''}">${r.type==='closure'?'Cierre de caja':r.type==='expense'?'Gasto':'Otro ingreso'}</span><span class="sub">${esc(r.category)}</span></td><td>${esc(r.type==='closure'?'Ventas del día':r.party||r.category)}<span class="sub">${r.type==='closure'?METHODS.filter(k=>r.channels[k]>0).map(k=>`${esc(k)}: ${fmt(r.channels[k])}`).join(' · '):esc(r.method)}</span>${r.note?`<span class="sub">${esc(r.note)}</span>`:''}</td><td class="numeric"><strong>${r.type==='expense'?'−':'+'} ${fmt(r.amount)}</strong></td><td><div class="row-actions"><button data-edit="${esc(r.id)}" aria-label="Editar ${esc(r.category)} del ${fullDate(r.date)}">Editar</button><button data-delete="${esc(r.id)}" aria-label="Eliminar ${esc(r.category)} del ${fullDate(r.date)}">Eliminar</button></div></td></tr>`).join('')}</tbody></table></div>`:empty('No hay movimientos para mostrar','Probá con otras fechas o cargá tu primer movimiento.');
    $('pagination-label').textContent=`Página ${listPage} de ${pages}`;$('prev-page').disabled=listPage<=1;$('next-page').disabled=listPage>=pages;
    document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const r=activeRecords().find(x=>x.id===b.dataset.edit);openEntry(r.type,r);});
    document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteEntry(b.dataset.delete));
  }
  ['search','filter-start','filter-end','filter-type','filter-category'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{listPage=1;renderMovements();}));
  $('clear-filters').onclick=()=>{['search','filter-start','filter-end'].forEach(id=>$(id).value='');$('filter-type').value='all';$('filter-category').value='all';listPage=1;renderMovements();};
  $('prev-page').onclick=()=>{listPage--;renderMovements();};$('next-page').onclick=()=>{listPage++;renderMovements();};
  function getReportItems(){const s=$('report-start').value,e=$('report-end').value;if(!s||!e)throw new Error('Elegí ambas fechas.');GA.date(s);GA.date(e);if(s>e)throw new Error('La fecha inicial debe ser anterior o igual a la final.');return GA.range(activeRecords(),s,e);}
  function renderReport(){
    let items;try{items=getReportItems();}catch(e){$('report-content').innerHTML=`<p class="error-text">${esc(e.message)}</p>`;return;}
    const t=GA.totals(items),days=[...new Set(items.map(r=>r.date))].sort().reverse();
    const best=items.filter(r=>r.type==='closure').sort((a,b)=>b.amount-a.amount)[0];
    const expenseSums={};items.filter(r=>r.type==='expense').forEach(r=>expenseSums[r.category]=(expenseSums[r.category]||0)+r.amount);const topCategory=Object.entries(expenseSums).sort((a,b)=>b[1]-a[1])[0];
    const channels=Object.fromEntries(METHODS.map(k=>[k,0]));items.filter(r=>r.type!=='expense').forEach(r=>{if(r.channels)METHODS.forEach(k=>channels[k]+=r.channels[k]);else channels[r.method]+=r.amount;});
    $('report-content').innerHTML=`<div class="print-heading"><h2>Gallo Azul · Informe de movimientos</h2><p>${fullDate($('report-start').value)} al ${fullDate($('report-end').value)} · ${items.length} movimientos${demo?' · DATOS DE EJEMPLO':''}</p></div><div class="report-stats"><article class="stat"><span>Ingresos</span><strong class="stat-value">${fmt(t.income)}</strong></article><article class="stat"><span>Egresos</span><strong class="stat-value">${fmt(t.expenses)}</strong></article><article class="stat balance"><span>Balance</span><strong class="stat-value">${fmt(t.net)}</strong></article></div><div class="report-insights"><article class="panel"><h2>Indicadores del período</h2><dl><dt>Días con cierre</dt><dd>${t.closures}</dd><dt>Ventas en cierres de caja</dt><dd>${fmt(t.sales)}</dd><dt>Venta promedio por cierre</dt><dd>${fmt(t.average)}</dd><dt>Gastos / ingresos</dt><dd>${t.ratio===null?'Sin ingresos':t.ratio.toFixed(1).replace('.',',')+'%'}</dd><dt>Mayor venta diaria</dt><dd>${best?`${short(best.date)} · ${fmt(best.amount)}`:'Sin cierres'}</dd><dt>Mayor categoría de gasto</dt><dd>${topCategory?`${esc(topCategory[0])} · ${fmt(topCategory[1])}`:'Sin gastos'}</dd></dl></article><article class="panel"><h2>Ingresos por medio de cobro</h2><dl>${METHODS.map(k=>`<dt>${k}</dt><dd>${fmt(channels[k])}</dd>`).join('')}</dl><p class="small-text">Incluye cierres y otros ingresos. Son cobros registrados; las tarjetas y transferencias pueden tener plazos o comisiones no cargados.</p></article></div><article class="panel"><div class="panel-heading"><h2>Gastos por categoría</h2></div>${t.expenses?breakdown(items):empty('Sin gastos','No hay gastos para las fechas elegidas.')}</article><article class="panel table-panel" style="margin-top:22px"><div class="panel-heading"><div><h2>Balance por día registrado</h2><p>Los días sin movimientos no se muestran.</p></div></div>${days.length?`<div class="table-scroll"><table><thead><tr><th>Fecha</th><th>Cierre</th><th class="numeric">Ingresos</th><th class="numeric">Egresos</th><th class="numeric">Balance</th></tr></thead><tbody>${days.map(d=>{const v=GA.totals(items.filter(r=>r.date===d));return `<tr><td>${fullDate(d)}</td><td>${v.closures?'Registrado':'Sin cierre'}</td><td class="numeric">${fmt(v.income)}</td><td class="numeric">${fmt(v.expenses)}</td><td class="numeric"><strong>${fmt(v.net)}</strong></td></tr>`;}).join('')}</tbody></table></div>`:empty('Sin movimientos','Seleccioná otro período o empezá a cargar datos.')}</article><p class="small-text">Balance = ingresos − egresos registrados. No equivale a ganancia contable ni saldo disponible. La compra de mercadería se registra al pagarse; no hay valoración de stock ni cuentas por pagar. Venta promedio = ventas de cierres ÷ días con cierre; no incluye otros ingresos.</p>`;
  }
  ['report-start','report-end'].forEach(id=>$(id).onchange=renderReport);
  $('report-this-month').onclick=()=>{const p=GA.period('month',now());$('report-start').value=p.start;$('report-end').value=p.end;renderReport();};
  $('print-report').onclick=()=>{try{getReportItems();window.print();}catch(e){toast(e.message);}};
  function openEntry(type,r=null){
    if(demo){toast('Salí del ejemplo para cargar o editar datos reales.');return;}
    if(storageLocked){toast('Recuperá tu historial desde Mis datos antes de registrar movimientos.');return;}
    entryType=type;editId=r?.id||null;editVersion=r?.updatedAt||null;$('entry-form').reset();$('entry-error').hidden=true;
    const closure=type==='closure',expense=type==='expense';
    $('entry-title').textContent=r?'Editar '+(closure?'cierre de caja':expense?'gasto':'otro ingreso'):(closure?'Cierre de caja':expense?'Registrar gasto':'Otro ingreso');
    $('entry-kicker').textContent=r?'CORREGIR MOVIMIENTO':'REGISTRO DIARIO';
    $('entry-help').textContent=closure?'Sumá las ventas cobradas por cada medio. Podés registrar un cierre por fecha.':expense?'Registrá cada salida de dinero del local.':'Para un ingreso que no sea una venta: indicá el concepto para distinguirlo.';
    $('closure-fields').hidden=!closure;$('ordinary-fields').hidden=closure;$('category-field').hidden=!expense;
    $('entry-amount').required=!closure;$('entry-party').required=type==='extra';$('party-caption').textContent=expense?'Proveedor / concepto (opcional)':'Concepto del ingreso';$('entry-party').placeholder=expense?'Ej.: proveedor de pollo':'Ej.: aporte del dueño';
    $('entry-date').value=r?.date||now();$('entry-category').value=r?.category||'Proveedores';$('entry-amount').value=r?(r.amount/100).toFixed(2):'';$('entry-method').value=r?.method==='Varios'?'Efectivo':r?.method||'Efectivo';$('entry-party').value=r?.party||'';$('entry-note').value=r?.note||'';
    channelIds.forEach((id,i)=>$(id).value=r?.channels?(r.channels[METHODS[i]]/100).toFixed(2):'');updateClosureTotal();
    $('save-entry').textContent=r?'Guardar cambios':closure?'Guardar cierre':expense?'Guardar gasto':'Guardar ingreso';
    $('entry-dialog').showModal();
    setTimeout(()=>{(closure?$('amount-cash'):$('entry-amount')).focus();},50);
  }
  function updateClosureTotal(){try{$('closure-total').textContent=fmt(channelIds.reduce((sum,id)=>sum+GA.money($(id).value||'0'),0));}catch(e){$('closure-total').textContent='Revisá los importes';}}
  channelIds.forEach(id=>$(id).oninput=updateClosureTotal);
  $('entry-form').onsubmit=e=>{
    e.preventDefault();try{
      const old=records.find(r=>r.id===editId),time=new Date().toISOString();
      if(editId&&!old)throw new Error('El movimiento ya no existe. Cerrá y volvé a abrir el formulario.');
      if(old&&old.updatedAt!==editVersion)throw new Error('Este movimiento cambió en otra pestaña. Cerrá y volvé a abrir el formulario para revisar la versión actual.');
      if($('entry-date').value>now())throw new Error('Registrá movimientos de hoy o de una fecha anterior.');
      if(entryType==='closure'&&channelIds.every(id=>$(id).value===''))throw new Error('Ingresá las ventas de al menos un medio. Si no hubo ventas, escribí 0 para registrar el cierre sin ventas.');
      const channels=Object.fromEntries(METHODS.map((k,i)=>[k,GA.money($(channelIds[i]).value||'0')]));
      const r={id:editId||crypto.randomUUID(),date:$('entry-date').value,type:entryType,amount:entryType==='closure'?Object.values(channels).reduce((a,b)=>a+b,0):GA.money($('entry-amount').value),category:entryType==='closure'?'Cierre de caja':entryType==='expense'?$('entry-category').value:'Otro ingreso',party:entryType==='closure'?'':$('entry-party').value.trim(),method:entryType==='closure'?'Varios':$('entry-method').value,note:$('entry-note').value.trim(),createdAt:old?.createdAt||time,updatedAt:time};
      if(entryType==='closure')r.channels=channels;
      const next=GA.upsert(records,r);if(commit(next)){$('entry-dialog').close();toast(old?'Movimiento actualizado.':'Movimiento guardado.');}
    }catch(error){$('entry-error').textContent=error.message.includes('dos cierres')?'Ya existe un cierre para esa fecha. Buscalo en Movimientos y elegí Editar.':error.message;$('entry-error').hidden=false;$('entry-error').scrollIntoView({block:'nearest'});}
  };
  function confirmAction(title,message,label,fn){$('confirm-title').textContent=title;$('confirm-message').textContent=message;$('confirm-action').textContent=label;confirmCallback=fn;$('confirm-dialog').showModal();}
  $('confirm-action').onclick=()=>{const fn=confirmCallback;confirmCallback=null;$('confirm-dialog').close();if(fn)fn();};
  function deleteEntry(id){if(demo){toast('El ejemplo no se puede modificar.');return;}const r=records.find(x=>x.id===id);if(!r)return;confirmAction('¿Eliminar este movimiento?',`${r.category} · ${fullDate(r.date)} · ${fmt(r.amount)}. Se quitará del historial y del balance.`,'Eliminar',()=>{if(commit(records.filter(x=>x.id!==id)))toast('Movimiento eliminado.');});}
  function download(content,type,name){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  function exportCSV(items){if(!items.length){toast('No hay movimientos para exportar.');return;}download(GA.csv(items),'text/csv;charset=utf-8',`gallo-azul-movimientos-${now()}${demo?'-ejemplo':''}.csv`);toast('CSV generado para abrir en Excel.');}
  $('export-csv').onclick=()=>{if($('filter-start').value&&$('filter-end').value&&$('filter-start').value>$('filter-end').value){toast('Revisá el rango de fechas.');return;}exportCSV(filtered());};
  $('report-csv').onclick=()=>{try{exportCSV(getReportItems());}catch(e){toast(e.message);}};
  function saveBackup(){
    if(demo){toast('Salí del ejemplo para respaldar tu historial real.');return false;}
    if(storageLocked){try{download(localStorage.getItem(KEY)||'{}','application/json',`gallo-azul-recuperacion-${now()}.json`);toast('Archivo de recuperación descargado; conservá el original antes de restaurar.');return true;}catch(e){toast('El navegador bloqueó el acceso al historial.');return false;}}
    const content=JSON.stringify(GA.backup(records),null,2);download(content,'application/json',`gallo-azul-respaldo-${now()}.json`);
    try{localStorage.setItem(META,JSON.stringify({at:new Date().toISOString(),content:JSON.stringify(records)}));}catch(e){/* El respaldo ya fue generado. */}
    renderBackup();toast('Respaldo generado. Verificá que el archivo se haya descargado.');return true;
  }
  $('download-backup').onclick=saveBackup;
  function renderBackup(){let meta=null;try{meta=JSON.parse(localStorage.getItem(META));}catch(e){}
    $('download-backup').textContent=storageLocked?'Descargar archivo de recuperación':'Descargar respaldo completo';
    $('backup-status').textContent=demo?'Estás en vista de ejemplo. Salí para respaldar tu historial.':storageLocked?'El historial no pudo leerse. Conservá el archivo de recuperación antes de restaurar.':meta?`Último respaldo generado: ${new Date(meta.at).toLocaleString('es-AR')}. ${meta.content===JSON.stringify(records)?'No hubo cambios desde entonces.':'Hay cambios para respaldar.'} Verificá que hayas guardado el archivo.`:`${records.length} movimientos guardados. Todavía no generaste una copia de seguridad.`;
    $('enter-demo').textContent=demo?'Salir del ejemplo':'Ver ejemplo';
  }
  $('import-file').onchange=async()=>{
    const file=$('import-file').files[0];$('import-file').value='';if(!file)return;
    if(demo){toast('Salí del ejemplo antes de restaurar datos.');return;}
    if(file.size>25*1024*1024){toast('El archivo supera los 25 MB permitidos.');return;}
    try{imported=GA.readBackup(JSON.parse(await file.text()));const t=GA.totals(imported),dates=imported.map(r=>r.date).sort();$('import-details').innerHTML=`<div class="info-box"><strong>${imported.length} movimientos</strong>${dates.length?` · ${fullDate(dates[0])} al ${fullDate(dates.at(-1))}`:''}<br>Ingresos: ${fmt(t.income)} · Egresos: ${fmt(t.expenses)}</div>`;$('replace-backup').disabled=true;$('merge-backup').disabled=storageLocked;$('import-dialog').showModal();}catch(e){imported=null;toast(`No se pudo abrir el respaldo: ${e.message}`);}
  };
  $('merge-backup').onclick=()=>{if(!imported)return;try{const result=GA.merge(records,imported);if(commit(result.records)){$('import-dialog').close();toast(`${result.added} agregados; ${result.skipped} repetidos o cierres existentes omitidos. Los actuales se conservaron.`);}}catch(e){toast(e.message);}};
  $('before-replace').onclick=()=>{if(saveBackup())$('replace-backup').disabled=false;};
  $('replace-backup').onclick=()=>{if(!imported||$('replace-backup').disabled)return;const chosen=imported;confirmAction('¿Reemplazar todo el historial?',`El historial de este equipo quedará con ${chosen.length} movimientos del respaldo. Confirmá que guardaste la copia anterior.`,'Reemplazar',()=>{
    const wasLocked=storageLocked;storageLocked=false;
    if(commit(chosen)){$('storage-error').hidden=true;$('import-dialog').close();toast('Historial restaurado.');}else storageLocked=wasLocked;
  });};
  $('persist-data').onclick=async()=>{if(!navigator.storage?.persist){toast('Este navegador no permite solicitar almacenamiento persistente. Conservá tus respaldos.');return;}try{const ok=await navigator.storage.persist();toast(ok?'Almacenamiento persistente habilitado. Seguí haciendo respaldos.':'El navegador no otorgó almacenamiento persistente. Seguí haciendo respaldos.');persistenceStatus();}catch(e){toast('No fue posible solicitar almacenamiento persistente.');}};
  function createDemo(){const result=[];const today=now(),month=GA.period('month',today);let i=0;
    for(let d=month.start;d<=today;d=GA.shift(d,1)){const stamp=d+'T21:00:00.000Z';const sales=(210000+(i*17000)%180000)*100;
      result.push({id:`demo-closure-${i}`,type:'closure',date:d,amount:sales,category:'Cierre de caja',party:'',method:'Varios',note:'Ejemplo de ventas del día',channels:{Efectivo:Math.round(sales*.5),Transferencia:Math.round(sales*.35),Tarjeta:Math.round(sales*.15),Otros:0},createdAt:stamp,updatedAt:stamp});
      if(i%2===0)result.push({id:`demo-expense-${i}`,type:'expense',date:d,amount:(125000+(i*8000)%70000)*100,category:'Proveedores',party:'Distribuidora · ejemplo',method:'Transferencia',note:'Compra de mercadería (ejemplo)',createdAt:stamp,updatedAt:stamp});
      if(i%7===0)result.push({id:`demo-service-${i}`,type:'expense',date:d,amount:(45000+i*1000)*100,category:i%14===0?'Servicios':'Insumos',party:'Gasto de ejemplo',method:'Efectivo',note:'Dato ficticio',createdAt:stamp,updatedAt:stamp});i++;}
    return GA.validateRecords(result);
  }
  function startDemo(){if(demo){endDemo();return;}demoRecords=createDemo();demo=true;mode='month';anchor=now();$('anchor').value=anchor;document.querySelectorAll('[data-period]').forEach(b=>b.classList.toggle('selected',b.dataset.period==='month'));$('demo-notice').hidden=false;showPage('resumen');toast('Vista de ejemplo. Tu historial real queda separado.');}
  function endDemo(){demo=false;demoRecords=[];$('demo-notice').hidden=true;render();toast('Volviste a tu historial real.');}
  $('enter-demo').onclick=startDemo;$('exit-demo').onclick=endDemo;
  function render(){if(page==='resumen')renderSummary();if(page==='movimientos')renderMovements();if(page==='informes')renderReport();renderBackup();}
  // Instalación y caché disponibles únicamente al servir por HTTPS o localhost.
  let installPrompt=null;
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  function installVisibility(show){$('install').hidden=!show;$('install-mobile').hidden=!show;}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installVisibility(!standalone());});
  async function install(){if(!installPrompt)return;await installPrompt.prompt();await installPrompt.userChoice;installVisibility(false);installPrompt=null;}
  $('install').onclick=install;$('install-mobile').onclick=install;
  window.addEventListener('appinstalled',()=>{installVisibility(false);installPrompt=null;});
  async function offlineStatus(){
    try{const reg=await navigator.serviceWorker.getRegistration();const ready=!!(reg?.active);$('offline-status').textContent=ready?'Aplicación preparada para usar sin conexión. Los respaldos siguen siendo necesarios.':'Preparando la aplicación para trabajar sin conexión…';if(!ready)setTimeout(offlineStatus,2000);}catch(e){$('offline-status').textContent='No fue posible verificar el uso sin conexión.';}
  }
  if('serviceWorker'in navigator && ['https:','http:'].includes(location.protocol)){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{offlineStatus();reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)toast('Hay una actualización lista. Cerrá todas las ventanas de Gallo Azul y volvé a abrir.');});});}).catch(()=>{$('offline-status').textContent='No se pudo preparar el modo sin conexión. Abrí la app desde su dirección HTTPS y volvé a intentar.';});
  }else{$('offline-status').textContent='Para instalar y usar sin conexión, publicá los archivos con GitHub Pages y abrí su dirección HTTPS.';}
  function connection(){ $('connection').textContent=navigator.onLine?'Guardado en este equipo':'Sin conexión · podés seguir cargando';}
  addEventListener('online',connection);addEventListener('offline',connection);connection();persistenceStatus();render();
})();
