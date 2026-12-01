// ✂ Cortar animações na trilha (01/12): arrastar a borda esquerda de um clipe de animação corta o começo (de, o fim fica
// no lugar) e a direita corta o fim (ate); passar do fim volta a repetir (d), como antes.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=combo');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  // prepara: um clipe de animação comprido e sozinho na trilha de quem solta
  const info = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, L = G.doc.linha, tr = L.trilhas.find(t => t.tipo === 'lutador' && t.quem === 'atacante');
    tr.clipes = [{ id: 'k1', tipo: 'anim', t: 0.5, anim: 'Special_Kamehameha_Chao_Frente' }];
    L.duracao = 6; G.tl.render();
    const c = tr.clipes[0], a = G.animCheia(c, tr), n = a.frames.length, d0 = G.dur(c, tr);
    return { n, d0, pxs: G.tl.pxs };
  });
  // geometria do clipe na tela
  const geo = async () => p.evaluate(() => {
    const G = FF.Estudio.Golpes, tl = G.tl, L = G.doc.linha, tr = L.trilhas.find(t => t.tipo === 'lutador' && t.quem === 'atacante'), c = tr.clipes[0];
    tl.calcularLayout(L); const row = tl.lay.rows.find(r => r.tr === tr), r = tl.cv.getBoundingClientRect();
    return { x: r.left + c.t * tl.pxs, w: G.dur(c, tr) * tl.pxs, y: r.top + row.y + 8, c: Object.assign({}, c), dur: G.dur(c, tr) };
  });
  let g = await geo(); const fim0 = g.c.t + g.dur;
  await p.mouse.move(g.x + 1, g.y); await p.mouse.down(); await p.mouse.move(g.x + 1 + g.w * 0.3, g.y, { steps: 8 }); await p.mouse.up();
  let g2 = await geo();
  ok(g2.c.de > 0 && Math.abs(g2.c.t + g2.dur - fim0) < 0.02, '✂ borda esquerda corta o começo (de=' + g2.c.de + ', começa em ' + g2.c.t + ' s, fim continua em ' + (g2.c.t + g2.dur).toFixed(3) + ' s)');
  g = g2;
  await p.mouse.move(g.x + g.w - 2, g.y); await p.mouse.down(); await p.mouse.move(g.x + g.w * 0.6, g.y, { steps: 8 }); await p.mouse.up();
  g2 = await geo();
  ok(g2.c.ate != null && g2.c.ate < info.n - 1 && g2.c.ate >= g2.c.de && g2.c.d == null && Math.abs(g2.c.t - g.c.t) < 0.001, '✂ borda direita corta o fim (ate=' + g2.c.ate + ' de ' + (info.n - 1) + ')');
  g = g2;
  await p.mouse.move(g.x + g.w - 2, g.y); await p.mouse.down(); await p.mouse.move(g.x + g.w + info.d0 * info.pxs * 1.5, g.y, { steps: 10 }); await p.mouse.up();
  g2 = await geo();
  ok(g2.c.ate == null && g2.c.d > 0, 'passar do fim: volta a repetir com duração (d=' + g2.c.d + ')');
  // o motor toca o trecho: no começo do clipe o lutador está no quadro "de"
  const q = await p.evaluate(() => { const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.tipo === 'lutador' && t.quem === 'atacante'), c = tr.clipes[0]; G.irPara(c.t + 0.001); const a = G.palco._b.atk.anim; return { nome: a.name, de: c.de }; });
  ok(new RegExp('#' + q.de + '-').test(q.nome), 'no palco a animação começa no quadro cortado (' + q.nome + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
