const {test}=require('node:test');
const assert=require('node:assert/strict');
const GA=require('../core.js');
const stamp='2026-11-29T18:00:00.000Z';
function closure(overrides={}){return {id:'c1',date:'2026-11-29',type:'closure',amount:150050,category:'Cierre de caja',party:'',note:'',method:'Varios',channels:{Efectivo:100025,Transferencia:50025,Tarjeta:0,Otros:0},createdAt:stamp,updatedAt:stamp,...overrides};}
function expense(overrides={}){return {id:'e1',date:'2026-11-29',type:'expense',amount:20025,category:'Proveedores',party:'Proveedor A',note:'',method:'Efectivo',createdAt:stamp,updatedAt:stamp,...overrides};}
test('dinero decimal exacto y rechazo de valores ambiguos o inválidos',()=>{
  assert.equal(GA.money('1500,50'),150050);assert.equal(GA.money('0.29'),29);assert.equal(GA.money('10'),1000);assert.equal(GA.money('0'),0);
  for(const value of ['-1','Infinity','1e5','1.234,00','2.001','',NaN])assert.throws(()=>GA.money(value));
});
test('balance, medios, venta promedio y otros ingresos no mezclan ventas con aportes',()=>{
  const records=GA.validateRecords([closure(),expense(),{...expense({id:'x1',type:'extra',category:'Otro ingreso',amount:10000,party:'Aporte'})}]);
  assert.deepEqual(GA.totals(records),{income:160050,expenses:20025,sales:150050,closures:1,net:140025,average:150050,ratio:20025/160050*100});
  assert.equal(GA.totals([expense()]).ratio,null);
});
test('semanas lunes a domingo cruzan mes y año; febrero bisiesto correcto',()=>{
  assert.deepEqual(GA.period('week','2027-01-01'),{start:'2026-12-28',end:'2027-01-03'});
  assert.deepEqual(GA.period('month','2024-02-11'),{start:'2024-02-01',end:'2024-02-29'});
  assert.deepEqual(GA.previous('month','2026-03-31'),{start:'2026-02-01',end:'2026-02-28'});
  assert.equal(GA.move('month','2026-01-31',1),'2026-02-01');
  assert.throws(()=>GA.date('2026-02-30'));
});
test('filtros usan ambos extremos del período sin errores de zona horaria',()=>{
  const items=[closure({date:'2026-11-01'}),expense({date:'2026-11-30'}),expense({id:'e2',date:'2026-12-01'})];
  assert.equal(GA.range(items,'2026-11-01','2026-11-30').length,2);
  assert.equal(GA.iso(GA.date('2026-11-29')),'2026-11-29');
});
test('un cierre por día, edición sin duplicado y suma de canales obligatoria',()=>{
  assert.throws(()=>GA.upsert([closure()],closure({id:'c2'})),/dos cierres/);
  assert.equal(GA.upsert([closure()],closure({note:'Corregido'})).length,1);
  assert.throws(()=>GA.validateRecord(closure({amount:100})),/no coincide/);
  assert.throws(()=>GA.validateRecord(expense({amount:1.5})));
  assert.throws(()=>GA.validateRecord(expense({category:'inventada'})));
});
test('un cierre explícito sin ventas cuenta como día con cierre; un gasto cero se rechaza',()=>{
  const zero=GA.validateRecord(closure({amount:0,channels:{Efectivo:0,Transferencia:0,Tarjeta:0,Otros:0}}));
  assert.equal(GA.totals([zero]).closures,1);assert.equal(GA.totals([zero]).average,0);
  assert.throws(()=>GA.validateRecord(expense({amount:0})),/mayor a cero/);
});
test('respaldo íntegro, unión sin doble conteo y rechazo previo de archivo defectuoso',()=>{
  const data=[closure(),expense()];const restored=GA.readBackup(JSON.parse(JSON.stringify(GA.backup(data))));assert.deepEqual(restored,data);
  const merged=GA.merge(data,[closure({id:'otra-copia'}),expense(),expense({id:'e2',date:'2026-11-28'})]);
  assert.equal(merged.added,1);assert.equal(merged.skipped,2);assert.equal(merged.records.length,3);
  assert.throws(()=>GA.readBackup({app:'otro',version:1,records:[]}));
  assert.throws(()=>GA.readBackup({...GA.backup(data),records:[expense(),expense()]}));
});
test('CSV conserva centavos, separa canales y neutraliza fórmulas en notas',()=>{
  const csv=GA.csv([closure(),expense({note:'=HYPERLINK("x")'})]);
  assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"1500,50"'));assert.ok(csv.includes('"1000,25"'));assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
});
