// 11/12 (relato do usuário no Testar na batalha): enquanto o jogador SEGURA a carga, o tempo da cena para — a poeira
// embaixo do lutador sumia no meio da carga e a energia da mão só aparecia depois de soltar; e no fim do teste o
// lutador ficava na pose do Sparking (a Fúria começava cheia). Confere: efeitos ficam durante toda a carga, a energia
// da preparação aparece já, cada um continua pelo tempo que tinha ao soltar, e o lutador volta ao Parado normal.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message)); await p.route('https://api.github.com/**', r => r.abort());
  let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) falhas++; };
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
  await p.evaluate(() => {
    const G = FF.Estudio.Golpes, L = G.doc.linha, fx = Object.keys(FF.Assets.sprites.fx.def.anims);
    const atk = L.trilhas.find(t => t.quem === 'atacante'), efs = L.trilhas.find(t => t.tipo === 'efeitos');
    const anims = atk.clipes.filter(x => x.tipo === 'anim').sort((a, z) => a.t - z.t);
    const a0 = anims[0]; a0.t = 0; a0.carga = { de: 0, ate: 1, zona: [0.3, 0.6] };
    L.trilhas.forEach(t => { if (t !== atk) t.clipes = t.clipes.filter(x => x.tipo !== 'efeito' && x.tipo !== 'raio'); });
    efs.clipes.push({ id: 'poeira', tipo: 'efeito', fx: fx[0], sprite: 'fx', em: 'atacante', t: 0.05, d: 3, atras: true },
      { id: 'energia', tipo: 'efeito', fx: fx[1] || fx[0], sprite: 'fx', em: 'peito', t: 0.12, d: 0.5 });
    L.duracao = Math.max(L.duracao, 3.2);
    G.mudou('teste'); window._log = [];
    setInterval(() => { const P = G.palco, bb = P._b; if (!bb || P.modo !== 'batalha') return;
      const ids = L.trilhas.flatMap(t => t.clipes).filter(x => x.tipo === 'efeito');
      _log.push({ t: FF.Clock.t, carga: !!(bb.desafioAtual && bb.desafioAtual.tipo === 'carga'), n: bb.fxList.length, anim: bb.atk.anim.name, rage: bb.atk.rage }); }, 100);
  });
  await p.click('.es-bt-testar');
  await p.waitForFunction(() => { const bb = FF.Estudio.Golpes.palco._b; return bb && bb.desafioAtual && bb.desafioAtual.tipo === 'carga'; }, null, { timeout: 30000 });
  const quem = () => p.evaluate(() => { const bb = FF.Estudio.Golpes.palco._b; return bb.fxList.map(e => e._clipe || '').length; });
  await p.keyboard.down('Space');
  await p.waitForTimeout(300); const n1 = await quem();
  await p.waitForTimeout(2600); const n2 = await quem();   // passa do tempo da energia (0,5 s) e chega perto do da poeira (3 s)
  await p.keyboard.up('Space');
  await p.waitForTimeout(250); const n3 = await quem();
  await p.waitForFunction(() => FF.Estudio.Golpes.palco.modo === 'edicao' || FF.Estudio.Golpes.palco._fimBatalha, null, { timeout: 40000 }).catch(() => {});
  const log = await p.evaluate(() => _log);
  const durante = log.filter(x => x.carga);
  ok(n1 >= 2, 'logo na carga: poeira e energia já na tela (' + n1 + ')');
  ok(n2 >= 2 && durante.every(x => x.n >= 2), 'segurando por 2,9 s: nenhum efeito sumiu (' + n2 + '; mín. ' + Math.min(...durante.map(x => x.n)) + ')');
  ok(n3 >= 1, 'logo depois de soltar: a poeira continua (' + n3 + ')');
  const fim = log[log.length - 1];
  ok(fim && fim.anim !== 'CarregarKi' && fim.rage < 100, 'no fim do teste o lutador não fica na pose da Fúria cheia (' + JSON.stringify(fim) + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
