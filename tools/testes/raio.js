// Teste: ⚡ clipe de raio de energia (FF.Raio): base + corpo (repetir/esticar) + ponta, da mão até a borda / o alvo /
// uma distância; espelha com quem solta à direita; cresce e some; menu da trilha de efeitos; alça da saída no palco.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  const fotos = process.argv.includes('--fotos');
  const medir = (o) => p.evaluate(async (o) => {
    const G = FF.Estudio.Golpes;
    if (G.cfg.lado !== o.lado) { G.aplicarCfg(Object.assign({}, G.cfg, { lado: o.lado }), true); await new Promise(r => setTimeout(r, 1500)); }
    const c = Object.assign(G.novoRaio(), { id: 'rz1', t: 0.1 }, o.c || {});
    await FF.Assets.loadSprite(c.corpo.sprite);
    const ef = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    ef.clipes = ef.clipes.filter(x => x.id !== 'rz1'); ef.clipes.push(c);
    G.irPara(o.t);
    const B = G.palco._b, e = B.fxList.find(x => x._clipe === 'rz1');
    if (!e) return null;
    const P = e.ponto();
    return { dir: B.atk.dir, de: [Math.round(P.de.x), Math.round(P.de.y)], ux: Math.round(P.ux * 100) / 100, L: Math.round(P.L), alvoX: Math.round(B.alvo.peito().x), W: FF.W };
  }, o);
  const E = await medir({ lado: 'heroi', t: 0.8 });
  ok(E && E.dir === 1 && E.ux > 0 && E.de[0] + E.ux * E.L > E.W, 'atravessa até a borda da direita ' + JSON.stringify(E));
  if (fotos) await p.locator('canvas').first().screenshot({ path: '/tmp/raio_esq.png' });
  const A = await medir({ lado: 'heroi', t: 0.8, c: { alcance: 'alvo' } });
  ok(A && Math.abs(A.de[0] + A.ux * A.L - A.alvoX) < 3, '"até o alvo" termina no peito do alvo ' + JSON.stringify(A));
  const Dd = await medir({ lado: 'heroi', t: 0.8, c: { alcance: 'dist', dist: 250 } });
  ok(Dd && Dd.L > 50 && Dd.L < A.L + 400, 'distância fixa ' + JSON.stringify(Dd && Dd.L));
  const D = await medir({ lado: 'inimigo', t: 0.8, c: { corpoModo: 'esticar', pulsar: true } });
  ok(D && D.dir === -1 && D.ux < 0 && D.de[0] + D.ux * D.L < 0, 'quem solta à direita: o raio vai para a esquerda até a borda ' + JSON.stringify(D));
  if (fotos) await p.locator('canvas').first().screenshot({ path: '/tmp/raio_dir.png' });
  const fim = await p.evaluate(() => { const G = FF.Estudio.Golpes; G.irPara(1.45); return !!G.palco._b.fxList.find(x => x._clipe === 'rz1'); });
  ok(!fim, 'o raio some depois da duração');
  const alca = await p.evaluate(() => { const G = FF.Estudio.Golpes; G.sel = 'rz1'; G.irPara(0.6); return G.alcas().some(h => h.k === 'raio'); });
  ok(alca, 'bolinha da saída no palco');
  const usados = await p.evaluate(() => FF.Linha.spritesUsados(FF.Estudio.Golpes.linhaBase ? FF.Estudio.Golpes.linhaBase() : FF.Estudio.Golpes.doc.linha));
  ok(usados.includes('dw_sactx_512x256_etc2_ki_beam_pack_742c5349'), 'as peças entram nos sprites que o golpe carrega');
  await p.evaluate(() => { const G = FF.Estudio.Golpes; G.doc.linha.trilhas.forEach(t => { t.clipes = t.clipes.filter(x => x.id !== 'rz1'); }); G.aplicarCfg(Object.assign({}, G.cfg, { lado: 'heroi' }), true); });
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
