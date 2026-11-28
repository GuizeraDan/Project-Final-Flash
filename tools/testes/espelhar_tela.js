// Teste: ↔ posições fixas na tela espelham quando quem solta ataca da direita (FF.Linha.ladoTela):
// Mover para x, pontos do Caminho, efeito "na tela", camada presa na tela; "↔ Não espelhar" fica igual.
// Também: arrastar a alça no palco com quem solta à direita guarda o x como se fosse da esquerda.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=combo');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  const perto = (a, c, tol = 3) => a != null && c != null && Math.abs(a - c) <= tol;

  // unidade: as contas
  const u = await p.evaluate(() => {
    const L = FF.Linha, esq = { dir: 1 }, dir = { dir: -1 }, f = { scale: 2.5, homeX: 300, x: 300, groundY: 600 };
    const c = { para: 'x', x: 200 }, cn = { para: 'x', x: 200, naoEspelhar: true };
    const cam = FF.Cena.ancora({}, dir, null, { ancora: 'tela' }), cam2 = FF.Cena.ancora({}, dir, null, { ancora: 'tela', naoEspelhar: true });
    return { e: L.destino(null, f, null, c, esq), d: L.destino(null, f, null, c, dir), n: L.destino(null, f, null, cn, dir), W: FF.W,
      pe: L.pontosCaminho(null, esq, null, f, { pontos: [{ x: 100 }] })[0].x, pd: L.pontosCaminho(null, dir, null, f, { pontos: [{ x: 100 }] })[0].x,
      cam: [cam.x, cam.dir], cam2: [cam2.x, cam2.dir], leg: FF.legado().x };
  });
  ok(perto(u.e + u.d, u.W, 0.01) && u.n === u.e, 'Mover para x: espelha no meio da tela; "Não espelhar" fica igual ' + JSON.stringify([u.e, u.d, u.n]));
  ok(perto(u.pe + u.pd, u.W, 0.01), 'pontos do Caminho espelham ' + JSON.stringify([u.pe, u.pd]));
  ok(u.cam[1] === -1 && perto(u.cam[0], u.leg + 1084, 0.01) && u.cam2[1] === 1, 'camada presa na tela: espelha (e não, com a marca) ' + JSON.stringify([u.cam, u.cam2]));

  // palco: efeito na tela com quem solta à esquerda e à direita
  const medir = (lado) => p.evaluate(async (lado) => {
    const G = FF.Estudio.Golpes;
    if (G.cfg.lado !== lado) { G.aplicarCfg(Object.assign({}, G.cfg, { lado }), true); await new Promise(r => setTimeout(r, 1500)); }
    const ef = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    ef.clipes = ef.clipes.filter(c => !/^es\d/.test(c.id));
    ef.clipes.push({ id: 'es1', tipo: 'efeito', t: 0.05, fx: 'hit_forte', em: 'tela', dx: 300, dy: 200, d: 2, rot: 30 });
    ef.clipes.push({ id: 'es2', tipo: 'efeito', t: 0.05, fx: 'hit_forte', em: 'tela', dx: 300, dy: 200, d: 2, naoEspelhar: true });
    G.irPara(0.3);
    const B = G.palco._b, a = B.fxList.find(e => e._clipe === 'es1'), n = B.fxList.find(e => e._clipe === 'es2');
    return { atkDir: B.atk.dir, a: a && { x: Math.round(a.x), flip: !!a.flip, rot: a.rot }, n: n && { x: Math.round(n.x), flip: !!n.flip } };
  }, lado);
  const E1 = await medir('heroi'), D1 = await medir('inimigo');
  ok(E1.atkDir === 1 && D1.atkDir === -1, 'palco: lado "inimigo" põe quem solta à direita');
  ok(E1.a && D1.a && perto(E1.a.x + D1.a.x, 1280, 4) && E1.a.flip !== D1.a.flip && E1.a.rot === -D1.a.rot, 'efeito na tela: posição, espelho e giro espelhados ' + JSON.stringify([E1.a, D1.a]));
  ok(E1.n && D1.n && perto(E1.n.x, D1.n.x, 2) && E1.n.flip === D1.n.flip, '"↔ Não espelhar": igual dos dois lados ' + JSON.stringify([E1.n, D1.n]));

  // palco com quem solta à direita: alça do Mover para x aparece espelhada e arrastar grava como se fosse da esquerda
  const arr = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes;
    const tr = G.doc.linha.trilhas.find(t => t.quem === 'atacante');
    tr.clipes = tr.clipes.filter(c => c.id !== 'es3');
    tr.clipes.push({ id: 'es3', tipo: 'teleporte', t: 0.02, para: 'x', x: 200 });
    G.sel = 'es3'; G.irPara(0.1);
    const h = G.alcas().find(x => x.k === 'destino');
    return { hx: h && Math.round(h.x), esperado: Math.round(FF.W - (200 + FF.legado().x)) };
  });
  ok(perto(arr.hx, arr.esperado, 2), 'alça do Teleporte para x fica do lado espelhado ' + JSON.stringify(arr));
  await p.evaluate(async () => { const G = FF.Estudio.Golpes; G.aplicarCfg(Object.assign({}, G.cfg, { lado: 'heroi' }), true); });
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
