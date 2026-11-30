// Teste do 🖌 editor de pixels (js/estudio/pixel.js) — melhorias 052–058, 061, 108:
// pinta 3 pixels, desfaz/refaz, acrescenta um quadro transparente com outra duração, espelha (o ponto de disparo vai junto),
// aplica, confere os quadros no jogo, salva e reabre. Uso: node tools/testes/estudio_pixel.js
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '..', '..');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) process.exitCode = 1; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites&sprite=bills&anim=Parado');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 20000 });
  ok(await p.isVisible('.ess-pixel'), 'botão 🖌 Pixels na barra da aba Sprites');
  await p.click('.ess-pixel');
  await p.waitForSelector('.px-raiz');
  await p.waitForTimeout(300);
  const r1 = await p.evaluate(() => {
    const P = FF.EstudioPixel.aberto, S = P.S;
    const n0 = S.q.length, dur0 = S.q.map(q => q.dur);
    // 3 pixels vermelhos perto da origem
    S.cor = [255, 0, 0, 255];
    const pts = [[S.ax, S.ay - 10], [S.ax + 1, S.ay - 10], [S.ax + 2, S.ay - 10]];
    pts.forEach(([x, y]) => P.pintar(x, y));
    const cor = (k, x, y) => { const im = S.q[k].img, o = (y * im.largura + x) * 4; return [im.rgba[o], im.rgba[o + 1], im.rgba[o + 2], im.rgba[o + 3]].join(','); };
    const pintado = pts.every(([x, y]) => cor(S.i, x, y) === '255,0,0,255');
    const passos = P.hist.length;
    P.desfazer(); P.desfazer(); P.desfazer();
    const desfeito = pts.every(([x, y]) => cor(S.i, x, y) !== '255,0,0,255');
    P.refaz(); P.refaz(); P.refaz();
    const refeito = pts.every(([x, y]) => cor(S.i, x, y) === '255,0,0,255');
    return { n0, dur0, pintado, passos, desfeito, refeito, W: S.W, H: S.H, cursor: !!document.querySelector('.px-status').textContent.match(/célula \d+×\d+/) };
  });
  ok(r1.pintado && r1.passos === 3, '3 pixels pintados, 1 passo de desfazer por traço (' + r1.passos + ')');
  ok(r1.desfeito && r1.refeito, 'desfazer e refazer restauram os pixels');
  ok(r1.cursor, 'barra de estado mostra célula e coordenadas');

  // quadro transparente com duração 3 (pelo botão) e espelhar com ponto de disparo
  await p.evaluate(() => [...document.querySelectorAll('.px-tira-bts button')].find(b => /Vazio/.test(b.textContent)).click());
  const r2 = await p.evaluate(() => {
    const P = FF.EstudioPixel.aberto, S = P.S;
    S.q[S.i] = Object.assign({}, S.q[S.i], { dur: 3 });
    const vazio = S.q[S.i].img.rgba.every((v, i) => i % 4 !== 3 || v === 0);
    // ponto de disparo no quadro 0 e espelhar
    S.i = 0; S.q[0] = Object.assign({}, S.q[0], { pontos: [[10, -20]] });
    P.transformar('h');
    return { vazio, n: S.q.length, ponto: S.q[0].pontos[0] };
  });
  ok(r2.vazio && r2.n === r1.n0 + 1, 'quadro transparente acrescentado (' + r2.n + ' quadros)');
  ok(r2.ponto[0] === -10 && r2.ponto[1] === -20, 'espelhar leva o ponto de disparo junto (' + r2.ponto + ')');
  // desfaz o espelho para conferir os pixels pintados no jogo
  await p.evaluate(() => FF.EstudioPixel.aberto.desfazer());
  // aplica e salva
  await p.evaluate(() => FF.EstudioPixel.aberto.aplicar(false, true));
  await p.waitForFunction(() => !document.querySelector('.px-raiz'), null, { timeout: 15000 });
  const r3 = await p.evaluate(() => {
    const st = FF.Estudio.Sprites.st, a = st.anim;
    const salvo = FF.Edicoes.dados().sprites && FF.Edicoes.dados().sprites.bills && FF.Edicoes.dados().sprites.bills.Parado;
    const ult = a.frames.find(f => f[7] === 3) || [];
    return { n: a.frames.length, durUlt: ult[7], salvo: !!salvo, nSalvo: salvo && salvo.frames.length, pt: a.frames[0][8] };
  });
  ok(r3.n === r1.n0 + 1 && r3.durUlt === 3, 'animação recebeu os quadros, com o transparente de duração 3');
  ok(r3.salvo && r3.nSalvo === r3.n, 'salvo no jogo (FF.Edicoes sprites.bills.Parado)');
  ok(r3.pt && r3.pt[0][0] === 10, 'ponto de disparo preservado ao aplicar (' + JSON.stringify(r3.pt) + ')');
  // reabre: os pixels vermelhos estão lá e a contagem bate
  await p.click('.ess-pixel');
  await p.waitForSelector('.px-raiz');
  await p.waitForTimeout(300);
  const r4 = await p.evaluate(() => {
    const S = FF.EstudioPixel.aberto.S, im = S.q[0].img;
    let vermelhos = 0; for (let o = 0; o < im.rgba.length; o += 4) if (im.rgba[o] === 255 && im.rgba[o + 1] === 0 && im.rgba[o + 2] === 0 && im.rgba[o + 3] === 255) vermelhos++;
    return { n: S.q.length, vermelhos, durUlt: (S.q.find(q => q.dur === 3) || {}).dur };
  });
  ok(r4.n === r3.n && r4.vermelhos >= 3 && r4.durUlt === 3, 'reaberto: ' + r4.vermelhos + ' pixels vermelhos, ' + r4.n + ' quadros, duração mantida');
  await p.screenshot({ path: '/tmp/pixel_editor.png' });
  await p.evaluate(() => FF.EstudioPixel.aberto.fechar(true));
  // devolve o original (não deixa a edição de teste no aparelho)
  await p.evaluate(() => { FF.Edicoes.set(['sprites', 'bills', 'Parado'], null); });
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
