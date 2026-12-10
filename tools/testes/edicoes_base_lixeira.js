// Teste (10/12): a Lixeira do acervo mora na organização assada (data/acervo/organizacao.js, FF_EDICOES_BASE.sprites).
// O Estúdio lista as apagadas de lá; restaurar grava {"apagada": false} (senão a marca de baixo voltaria) e some das
// apagadas; apagar de novo volta a marcar. O jogo (index.html) não carrega a organização.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  const raiz = path.resolve(__dirname, '..', '..');
  await p.goto('file://' + raiz + '/estudio.html?aba=sprites');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  const r = await p.evaluate(() => {
    localStorage.removeItem('ff_edicoes_pendentes'); FF.Edicoes._cache = null;
    const B = (window.FF_EDICOES_BASE || {}).sprites || {};
    const id = Object.keys(B).find(k => Object.keys(B[k]).length);
    if (!id) return null;
    const anim = Object.keys(B[id])[0];
    const antes = FF.Mods.apagadas(id).includes(anim);
    FF.Edicoes.enviar = async () => ({});   // sem GitHub
    FF.Mods.restaurar(id, anim);
    const pend = FF.Edicoes.pendentes().find(m => m.c[1] === id && m.c[2] === anim);
    const depois = FF.Mods.apagadas(id).includes(anim);
    const nada = !((FF.Edicoes.dados().sprites || {})[id] || {})[anim];
    FF.Mods.apagar(id, anim);
    const deNovo = FF.Mods.apagadas(id).includes(anim);
    localStorage.removeItem('ff_edicoes_pendentes'); FF.Edicoes._cache = null;
    return { id, anim, antes, pend: pend && pend.v, depois, nada, deNovo, total: Object.values(B).reduce((n, m) => n + Object.keys(m).length, 0) };
  });
  ok(!!r, 'organização assada tem apagadas do acervo (' + (r && r.total) + ')');
  if (r) {
    ok(r.antes, 'Lixeira lista a apagada assada (' + r.id + '#' + r.anim + ')');
    ok(r.pend && r.pend.apagada === false, 'restaurar grava {"apagada": false}');
    ok(!r.depois && r.nada, 'restaurada some das apagadas e das edições');
    ok(r.deNovo, 'apagar de novo volta a marcar');
  }
  await p.goto('file://' + raiz + '/index.html');
  await p.waitForTimeout(1500);
  const jogo = await p.evaluate(() => ({ base: !!window.FF_EDICOES_BASE, tam: JSON.stringify(window.FF_EDICOES || {}).length }));
  ok(!jogo.base, 'o jogo não carrega a organização');
  ok(jogo.tam < 300 * 1024, 'edições do jogo abaixo de 300 KB (' + Math.round(jogo.tam / 1024) + ' KB)');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
