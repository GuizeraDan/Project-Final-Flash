// Medidas do Estúdio (melhorias 071, 072, 074): salto no tempo em cenas de 5, 30 e 90 s, redesenho evitado quando
// nada muda, e o resumo de E.Perf (média, p95, pior). Uso: node tools/testes/estudio_medidas.js
const path = require('path');
const { chromium } = require('playwright');
const raiz = 'file://' + path.resolve(__dirname, '..', '..');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto(raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.waitForTimeout(300);
  for (const dur of [5, 30, 90]) {
    const r = await p.evaluate((dur) => {
      const G = FF.Estudio.Golpes;
      G.doc.linha.duracao = dur;
      const t0 = performance.now(); G.irPara(dur - 0.1); const ms = performance.now() - t0;
      return { ms, chegou: Math.abs(G.palco.tempo - (dur - 0.1)) < 0.05, tempo: G.palco.tempo };
    }, dur);
    ok(r.chegou, 'cena de ' + dur + ' s: o salto chega ao instante pedido (' + r.tempo.toFixed(2) + ' s, ' + r.ms.toFixed(0) + ' ms)');
  }
  // 071: arrastar o cursor = uma simulação por quadro (não uma por movimento)
  const sim = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes; G.doc.linha.duracao = 3; G.irPara(0);
    FF.Estudio.Perf.zerar();
    for (let i = 0; i < 40; i++) G.irPara(i * 0.05, true);
    await new Promise(r => setTimeout(r, 120));
    return (FF.Estudio.Perf.dados.palco_simular || []).length;
  });
  ok(sim >= 1 && sim <= 8, '071: 40 movimentos do cursor viraram ' + sim + ' simulação(ões)');
  // 072: parado, o palco não redesenha a cada quadro
  const pul = await p.evaluate(async () => { FF.Estudio.Perf.zerar(); await new Promise(r => setTimeout(r, 1000)); const R = FF.Estudio.Perf.resumo(); return { pulado: (R.palco_pulado || {}).vezes || 0, desenhos: (R.palco_desenho || {}).n || 0 }; });
  ok(pul.pulado > 20 && pul.desenhos <= 4, '072: em 1 s parado, ' + pul.desenhos + ' redesenho(s) e ' + pul.pulado + ' evitados');
  const res = await p.evaluate(() => FF.Estudio.Perf.resumo());
  console.log('E.Perf:', JSON.stringify(res));
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
