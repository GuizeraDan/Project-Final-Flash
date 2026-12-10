// Teste (10/12): ⇱ Separar de um sprite do acervo grava só a referência (sem cópia dos quadros) e o sprite novo
// carrega igual ao original, também depois de recarregar a página; editar a animação transforma em cópia.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  const url = 'file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=sprites';
  await p.goto(url);
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.EstudioSeparar, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  const A = 'bjus_goku_efeitos';
  const r = await p.evaluate(async (A) => {
    FF.Edicoes.enviar = async () => ({});
    const s = await FF.Assets.loadSprite(A);
    const N = Object.keys(s.def.anims).find(n => s.def.anims[n].frames.length > 3 && !FF.Mods.alterada(A, n));
    const [id] = await FF.EstudioSeparar.separar([{ sprite: A, anim: N }], { perguntar: false });
    const ent = FF.Edicoes.dados().spritesNovos[id];
    FF.Assets.descarregarSprite(id);
    const novo = await FF.Assets.loadSprite(id);
    const o = s.def._orig && s.def._orig[N] ? s.def._orig[N] : (FF.Assets.defCru(A).anims[N]);
    return { N, id, ent, tam: JSON.stringify(ent).length, quadros: novo.def.anims[N].frames.length, quadrosOrig: o.frames.length, atlas: novo.def.atlases.every(x => FF.Assets.defCru(A).atlases.includes(x)) };
  }, A);
  ok(r.ent && r.ent.ref === A + '#' + r.N && !r.ent.anims, 'grava só a referência (' + JSON.stringify(r.ent) + ', ' + r.tam + ' bytes)');
  ok(r.quadros === r.quadrosOrig && r.atlas, 'carrega com os quadros e imagens do original (' + r.quadros + ')');
  await p.reload();
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto, null, { timeout: 30000 });
  const r2 = await p.evaluate(async ([id, N]) => { const s = await FF.Assets.loadSprite(id); return s.def.anims[N] ? s.def.anims[N].frames.length : 0; }, [r.id, r.N]);
  ok(r2 === r.quadros, 'depois de recarregar continua carregando (' + r2 + ')');
  const r3 = await p.evaluate(async ([id, N]) => {
    FF.Edicoes.enviar = async () => ({});
    const s = await FF.Assets.loadSprite(id); const a = JSON.parse(JSON.stringify(s.def.anims[N])); a.fps = 23;
    FF.EstudioArq.salvarAnim(id, N, a);
    const e = FF.Edicoes.dados().spritesNovos[id];
    return { anims: !!(e.anims && e.anims[N]), fps: e.anims && e.anims[N].fps, sep: e.separadoDe };
  }, [r.id, r.N]);
  ok(r3.anims && r3.fps === 23 && r3.sep, 'editar transforma em cópia com a mudança (' + JSON.stringify(r3) + ')');
  await p.evaluate(() => localStorage.removeItem('ff_edicoes_pendentes'));
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
