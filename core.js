/* Lógica compartida entre la aplicación y sus pruebas. Importes en centavos. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GA = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const CATEGORIES = ['Proveedores', 'Servicios', 'Alquiler', 'Personal', 'Impuestos', 'Mantenimiento', 'Insumos', 'Otros'];
  const METHODS = ['Efectivo', 'Transferencia', 'Tarjeta', 'Otros'];
  const MAX = 99999999999;
  function money(value) {
    const text = String(value).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error('Ingresá un importe positivo con hasta dos decimales.');
    const [whole, frac = ''] = text.split('.');
    const result = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
    if (!Number.isSafeInteger(result) || result > MAX) throw new Error('El importe supera el máximo permitido.');
    return result;
  }
  function iso(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('La fecha no es válida.');
    const d = new Date(`${value}T12:00:00`);
    if (!Number.isFinite(d.getTime()) || iso(d) !== value || value < '1900-01-01' || value > '2200-12-31') throw new Error('La fecha está fuera del intervalo admitido.');
    return d;
  }
  function shift(value, days) { const d = date(value); d.setDate(d.getDate()+days); return iso(d); }
  function period(mode, anchor) {
    const d = date(anchor);
    if (mode === 'day') return {start:anchor,end:anchor};
    if (mode === 'week') {const start = shift(anchor,-((d.getDay()+6)%7)); return {start,end:shift(start,6)};}
    if (mode === 'month') return {start:iso(new Date(d.getFullYear(),d.getMonth(),1,12)),end:iso(new Date(d.getFullYear(),d.getMonth()+1,0,12))};
    throw new Error('Período desconocido.');
  }
  function previous(mode, anchor) {
    const p = period(mode,anchor);
    return period(mode,shift(p.start,-1));
  }
  function move(mode, anchor, n) {
    if (mode==='day') return shift(anchor,n);
    if (mode==='week') return shift(anchor,n*7);
    const d=date(anchor); return iso(new Date(d.getFullYear(),d.getMonth()+n,1,12));
  }
  function range(records,start,end) { return records.filter(r=>r.date>=start && r.date<=end); }
  function totals(records) {
    let income=0,expenses=0,sales=0,closures=0;
    records.forEach(r=>{if(r.type==='expense') expenses+=r.amount; else income+=r.amount; if(r.type==='closure'){sales+=r.amount;closures++;}});
    return {income,expenses,sales,closures,net:income-expenses,average:closures?Math.round(sales/closures):0,ratio:income?expenses/income*100:null};
  }
  function text(v,max,required=false) {if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw new Error('Hay un texto vacío o demasiado extenso.');return v.trim();}
  function cents(v) {if(!Number.isSafeInteger(v)||v<0||v>MAX)throw new Error('Hay un importe inválido.');return v;}
  function validateRecord(raw) {
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('Movimiento inválido.');
    const id=text(raw.id,100,true); if(!/^[A-Za-z0-9_-]+$/.test(id))throw new Error('Identificador inválido.');
    date(raw.date);
    if(raw.date<'2000-01-01'||raw.date>'2100-12-31')throw new Error('Usá una fecha entre 2000 y 2100.');
    if (!['closure','expense','extra'].includes(raw.type)) throw new Error('Tipo de movimiento inválido.');
    const amount=cents(raw.amount); if(amount===0&&raw.type!=='closure')throw new Error('El importe debe ser mayor a cero.');
    const record={id,date:raw.date,type:raw.type,amount,category:text(raw.category,80,true),party:text(raw.party,120),note:text(raw.note,500),method:text(raw.method,30,true)};
    if (raw.type==='closure') {
      if(record.category!=='Cierre de caja'||record.method!=='Varios'||!raw.channels||typeof raw.channels!=='object') throw new Error('Cierre de caja inválido.');
      record.channels={}; METHODS.forEach(k=>record.channels[k]=cents(raw.channels[k]));
      if(Object.values(record.channels).reduce((a,b)=>a+b,0)!==amount)throw new Error('El cierre no coincide con sus medios de cobro.');
    } else {
      if(!METHODS.includes(record.method))throw new Error('Medio de pago inválido.');
      if(raw.type==='expense'&&!CATEGORIES.includes(record.category))throw new Error('Categoría de gasto inválida.');
      if(raw.type==='extra'&&record.category!=='Otro ingreso')throw new Error('Categoría de ingreso inválida.');
      if(raw.type==='extra'&&!record.party)throw new Error('Indicá el concepto del ingreso.');
    }
    for(const key of ['createdAt','updatedAt']) {if(typeof raw[key]!=='string'||!Number.isFinite(Date.parse(raw[key])))throw new Error('Fecha de modificación inválida.');record[key]=raw[key];}
    return record;
  }
  function validateRecords(raw) {
    if(!Array.isArray(raw)||raw.length>50000)throw new Error('El respaldo debe contener hasta 50.000 movimientos.');
    const ids=new Set(),days=new Set();let total=0;
    return raw.map(item=>{const r=validateRecord(item); if(ids.has(r.id))throw new Error('Hay identificadores repetidos.');ids.add(r.id);
      if(r.type==='closure'){if(days.has(r.date))throw new Error(`Hay dos cierres para el ${r.date}.`);days.add(r.date);}
      total+=r.amount;if(!Number.isSafeInteger(total))throw new Error('El total supera el límite de cálculo seguro.'); return r;});
  }
  function upsert(records,raw) {const r=validateRecord(raw);return validateRecords([...records.filter(x=>x.id!==r.id),r]);}
  function backup(records) {return {app:'gallo-azul',version:1,exportedAt:new Date().toISOString(),records:validateRecords(records)};}
  function readBackup(raw) {if(!raw||raw.app!=='gallo-azul'||raw.version!==1)throw new Error('Este archivo no es un respaldo compatible de Gallo Azul.');return validateRecords(raw.records);}
  function merge(current,incoming) {
    // Conflictos de cierre por fecha conservan el dato actual. Se informa al usuario.
    const next=[...current],ids=new Set(current.map(r=>r.id)),days=new Set(current.filter(r=>r.type==='closure').map(r=>r.date));let skipped=0,added=0;
    for(const r of validateRecords(incoming)) {if(ids.has(r.id)||(r.type==='closure'&&days.has(r.date))){skipped++;continue;}next.push(r);ids.add(r.id);if(r.type==='closure')days.add(r.date);added++;}
    return {records:validateRecords(next),skipped,added};
  }
  function escapeCSV(value) {let s=String(value??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
  function csv(records) {
    const rows=[['Fecha','Tipo','Categoría','Proveedor / concepto','Medio','Ingreso ARS','Egreso ARS','Observaciones','Efectivo ARS','Transferencia ARS','Tarjeta ARS','Otros ARS']];
    const decimal=n=>(n/100).toFixed(2).replace('.',',');
    [...records].sort((a,b)=>a.date.localeCompare(b.date)).forEach(r=>rows.push([r.date,r.type==='closure'?'Cierre de caja':r.type==='expense'?'Gasto':'Otro ingreso',r.category,r.party,r.method,r.type!=='expense'?decimal(r.amount):'',r.type==='expense'?decimal(r.amount):'',r.note,...METHODS.map(k=>r.channels?decimal(r.channels[k]):'')]));
    return '\uFEFF'+rows.map(row=>row.map(escapeCSV).join(';')).join('\r\n');
  }
  return {CATEGORIES,METHODS,MAX,money,iso,date,shift,period,previous,move,range,totals,validateRecord,validateRecords,upsert,backup,readBackup,merge,csv};
});
