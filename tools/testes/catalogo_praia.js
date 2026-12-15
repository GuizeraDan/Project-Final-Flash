// node tools/testes/catalogo_praia.js
const assert = require('node:assert/strict');
const dados = require('../../data/pesca.json');
const praia = dados.locais.praia;
const mar = dados.fish.filter(f => f.local === 'praia');
assert.deepEqual(dados.fish.map(f => f.id), Array.from({length:40}, (_,i) => i));
assert.equal(mar.length,25);
assert.equal(new Set(mar.map(f => f.name)).size,25);
assert.equal(new Set(mar.map(f => f.forma)).size,25);
assert.deepEqual([0,1,2,3,4].map(r => mar.filter(f => f.r === r).length),[7,6,5,4,3]);
global.window = {};
require('../../js/ui/peixes_mar.js');
for (const f of mar) {
  assert.equal(typeof window.PeixesMar.ESPECIES[f.forma], 'function', f.name);
  assert.ok(f.zonas.length && f.zonas.every(nome => praia.zonas.some(z => z.nome === nome)), f.name);
  assert.ok(f.min > 0 && f.max > f.min);
  for (const [k,n] of Object.entries(f.buff)) assert.ok(dados.atributos[k] && n > 0, f.name);
}
assert.equal(praia.chances.length, dados.baits.length);
for (const [i, chances] of praia.chances.entries()) {
  assert.equal(chances.length,5);
  assert.ok(chances.every(v => v > 0));
  assert.equal(chances.reduce((a,b)=>a+b),100);
  if (i) assert.ok(chances[4] > praia.chances[i-1][4]);
}
for (const zona of praia.zonas) {
  const [x,y] = zona.rotulo;
  assert.ok(praia.agua[Math.floor(y/8)].some(([a,n])=>x/8>=a && x/8<a+n), zona.nome);
  const peixes = mar.filter(f=>f.zonas.includes(zona.nome));
  const niveis = [...new Set(peixes.map(f=>f.r))].sort();
  assert.deepEqual(niveis,Array.from({length: niveis.length},(_,i)=>i));
  assert.equal(niveis.includes(4),['Recife','Fundo'].includes(zona.nome));
  console.log(zona.nome, peixes.length, 'espécies');
}
global.FF = window.FF = {};
global.FF_BUNDLE = window.FF_BUNDLE = {'data/pesca.json':dados};
require('../../js/ui/pesca.js');
const antigo = {money:123, caught:Array(30).fill(0), rec:Array(30).fill(0)};
antigo.caught[29]=3;
antigo.rec[29]=171;
FF.Save = {get:()=>({pesca:antigo})};
const novo = FF.Pesca.inventario(false);
assert.equal(novo.money,123);
for (const chave of ['caught','rec']) assert.deepEqual(novo[chave],antigo[chave].concat(Array(10).fill(0)));
console.log('Catálogo, raridades, iscas e migração do diário verificados.');
