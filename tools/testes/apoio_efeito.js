// Teste (10/12, fase 2): ⚓ efeito preso no alvo mas desenhado na mão de quem solta → o palco escreve onde está preso,
// o inspetor avisa e o botão prende na mão sem mover o efeito.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 950 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  const r = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    const c = { id: 'teste_apoio', tipo: 'efeito', t: 0.05, d: 2, fx: 'explosao1', em: 'disparo' };
    tr.clipes.push(c); G.mudou('teste');
    G.selecionar(c.id, tr); G.irPara(0.3); G.palco.desenhar && 0;
    await new Promise(r => setTimeout(r, 400));
    const antes = G.apoioEfeito(G.clipe());
    G.trocarAncora(G.clipe(), 'alvo');
    G.irPara(0.31); await new Promise(r => setTimeout(r, 400));
    const ap = G.apoioEfeito(G.clipe());
    const botao = [...document.querySelectorAll('.es-aviso-apoio button')].find(x => /Prender/.test(x.textContent));
    return { antes: antes && { em: antes.em, sugere: antes.sugere, q: antes.q }, ap: ap && { em: ap.em, sugere: ap.sugere, q: ap.q }, temBotao: !!botao };
  });
  ok(r.antes && r.antes.em === 'disparo' && !r.antes.sugere, 'preso na mão: sem aviso (' + JSON.stringify(r.antes) + ')');
  ok(r.ap && r.ap.em === 'alvo' && r.ap.sugere === 'disparo', 'preso no alvo em cima da mão: avisa (' + JSON.stringify(r.ap && { em: r.ap.em, sugere: r.ap.sugere }) + ')');
  ok(r.ap && Math.hypot(r.ap.q.x - r.antes.q.x, r.ap.q.y - r.antes.q.y) < 3, 'trocar o apoio não move o efeito (' + JSON.stringify([r.antes.q, r.ap.q]) + ')');
  ok(r.temBotao, 'inspetor mostra "⚓ Prender na mão de quem solta"');
  await p.click('.es-aviso-apoio button');
  await p.waitForTimeout(300);
  const r2 = await p.evaluate(() => { const c = FF.Estudio.Golpes.clipe(); return { em: c.em, aviso: !!document.querySelector('.es-aviso-apoio') }; });
  ok(r2.em === 'disparo' && !r2.aviso, 'um clique prende na mão e o aviso some (' + JSON.stringify(r2) + ')');
  await p.screenshot({ path: '/tmp/apoio.png' });
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
