const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
test('el modo sin conexión sirve la app desde caché en una subcarpeta de GitHub Pages',async()=>{
  const handlers={},scope='https://ejemplo.github.io/gallo-azul/',requests=[];
  const cache={addAll:async files=>{requests.push(...files);},match:async req=>String(req.url||req).endsWith('app.js')?'APP-OFFLINE':undefined};
  const context={URL,encodeURIComponent,fetch:async()=>{throw new Error('Sin conexión');},self:{location:{origin:'https://ejemplo.github.io'},registration:{scope},clients:{claim:async()=>{}},addEventListener:(event,fn)=>handlers[event]=fn},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{}}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),context);
  let install;handlers.install({waitUntil:p=>install=p});await install;assert.ok(requests.includes('index.html'));assert.ok(requests.includes('assets/icon-192.png'));
  let result;handlers.fetch({request:{method:'GET',url:scope+'app.js',mode:'cors'},respondWith:p=>result=p});assert.equal(await result,'APP-OFFLINE');
  result=null;handlers.fetch({request:{method:'GET',url:'https://otro.com/app.js'},respondWith:p=>result=p});assert.equal(result,null);
});
test('una actualización no elimina el caché de otra app ni de otro repositorio',async()=>{
  const scope='https://ejemplo.github.io/gallo-azul/',prefix='gallo-azul-'+encodeURIComponent(scope)+'-',handlers={},deleted=[];
  const context={URL,encodeURIComponent,self:{registration:{scope},clients:{claim:async()=>{}},addEventListener:(name,fn)=>handlers[name]=fn},caches:{keys:async()=>[prefix+'v0.9',prefix+'v1.0.0','otra-app-v1','gallo-azul-otro-scope-v1'],delete:async name=>deleted.push(name)}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),context);let work;handlers.activate({waitUntil:p=>work=p});await work;
  assert.deepEqual(deleted,[prefix+'v0.9']);
});
