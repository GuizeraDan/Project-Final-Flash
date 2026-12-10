// Teste (10/12, fase 2): 🎮 Testar controles toca só o golpe no palco (sem entrada, cartão nem saída), a carga espera
// o botão, soltar no verde dá a potência máxima e o palco volta ao instante e ao clipe em que você estava.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  const prep = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.quem === 'atacante');
    const c = tr.clipes.filter(x => x.tipo === 'anim').sort((a, b) => a.t - b.t)[0];
    c.carga = { de: 0, ate: 1, zona: [0.3, 0.6], vel: 0.5 };
    G.selecionar(c.id, tr); G.irPara(0.42);
    window._k = { mults: [], entrada: 0, saida: 0 };
    const t0 = FF.CenaGolpe.tocar; FF.CenaGolpe.tocar = function (bb, qual) { _k[qual] = (_k[qual] || 0) + 1; return t0.apply(this, arguments); };
    const ah = FF.Battle.prototype.applyHit; FF.Battle.prototype.applyHit = function (att) { _k.mults.push(att.desafioMult); return ah.apply(this, arguments); };
    FF.Battle.prototype.guardaDaIA = () => null;
    return { sel: c.id, t: G.t };
  });
  await p.click('.es-bt-testar');
  await p.waitForFunction(() => { const b = FF.Estudio.Golpes.palco._b; return b && b.desafioAtual && b.desafioAtual.tipo === 'carga'; }, null, { timeout: 20000 });
  await p.keyboard.down('Space');
  await p.waitForFunction(() => { const b = FF.Estudio.Golpes.palco._b, d = b.desafioAtual; if (!d || !d.segurando) return false; const v = b.valorSegurar(d); return v > 0.4 && v < 0.55; }, null, { timeout: 5000, polling: 16 });
  await p.keyboard.up('Space');
  await p.waitForFunction(() => FF.Estudio.Golpes.palco.modo === 'edicao' && FF.Estudio.Golpes.palco._fimBatalha !== false, null, { timeout: 40000 });
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ k: _k, t: FF.Estudio.Golpes.t, sel: FF.Estudio.Golpes.sel, aviso: [...document.querySelectorAll('.es-aviso')].map(a => a.textContent).join(' | ') }));
  ok(!r.k.entrada && !r.k.saida, 'sem entrada nem saída da cena (' + JSON.stringify([r.k.entrada, r.k.saida]) + ')');
  ok(r.k.mults.length && r.k.mults.every(m => m === 1.45), 'soltou no verde: ×1,45 em todos os acertos (' + r.k.mults + ')');
  ok(Math.abs(r.t - prep.t) < 0.01 && r.sel === prep.sel, 'volta ao mesmo instante e clipe (' + r.t + ', ' + r.sel + ')');
  ok(/dano/.test(r.aviso) && /×1,45/.test(r.aviso), 'diz o dano e a carga (' + r.aviso + ')');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
