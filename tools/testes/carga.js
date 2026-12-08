// Teste (08/12): 🔋 carregar segurando (FF.Linha.vigiarCarga + Battle.desafio 'carga').
// No "Testar na batalha" do Estúdio: a cena para no quadro marcado, o trecho repete enquanto Espaço está apertado,
// soltar na faixa verde dá a potência máxima e o golpe continua; sem apertar sai com potência normal (×1).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  const prep = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.quem === 'atacante');
    const c = (tr.clipes || []).filter(x => x.tipo === 'anim').sort((a, b) => a.t - b.t)[0];
    if (!c) return null;
    const n = G.palco._b.atk.sprite.anim(G.palco._b.atk.animName(c.anim)).frames.length;
    c.carga = { de: 0, ate: Math.min(n - 1, 1), zona: [0.3, 0.6], vel: 0.5 };
    window._k = { mults: [] };
    const ah = FF.Battle.prototype.applyHit;
    FF.Battle.prototype.applyHit = function (att) { _k.mults.push(att.desafioMult); return ah.apply(this, arguments); };
    FF.Battle.prototype.guardaDaIA = () => null;
    return { anim: c.anim, n };
  });
  ok(!!prep, 'golpe com animação de quem solta (' + JSON.stringify(prep) + ')');
  const rodar = async (segurar) => {
    await p.evaluate(() => { _k.mults = []; FF.Estudio.Golpes.naBatalha(); });
    await p.waitForFunction(() => { const b = FF.Estudio.Golpes.palco._b; return b && b.desafioAtual && b.desafioAtual.tipo === 'carga'; }, null, { timeout: 20000 });
    const parado = await p.evaluate(() => (FF.Estudio.Golpes.palco._b.cenasVivas || []).some(v => v.pausado));
    ok(parado, 'cena parada esperando o botão');
    if (segurar) {
      await p.keyboard.down('Space');
      // 0,5 voltas/s: a barra chega a 30–60% entre ~0,6 s e ~1,2 s
      await p.waitForFunction(() => { const b = FF.Estudio.Golpes.palco._b, d = b.desafioAtual; if (!d || !d.segurando) return false; const v = b.valorSegurar(d); return v > 0.4 && v < 0.55; }, null, { timeout: 5000, polling: 16 });
      const loop = await p.evaluate(() => { const a = FF.Estudio.Golpes.palco._b.atk.anim; return { nome: a.name, loop: a.loop }; });
      ok(loop.loop && /#0-1$/.test(loop.nome), 'trecho do carregamento repetindo (' + loop.nome + ')');
      await p.keyboard.up('Space');
    }
    await p.waitForFunction(() => FF.Estudio.Golpes.palco._fimBatalha, null, { timeout: 40000 });
    return p.evaluate(() => _k.mults.slice());
  };
  const m1 = await rodar(true);
  ok(m1.length && m1.every(m => m === 1.45), 'soltou no verde: potência máxima ×1,45 em todos os acertos (' + m1 + ')');
  const m2 = await rodar(false);
  ok(m2.length && m2.every(m => m === 1), 'sem apertar: potência normal ×1 (' + m2 + ')');
  ok(!erros.length, 'sem erros na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
