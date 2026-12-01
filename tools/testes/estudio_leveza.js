// ⚡ Estúdio leve (01/12): abas pesadas não deixam milhares de nós na página, o palco do Golpes desenha no laço
// (vários saltos = um desenho), e o 🖌 Pixels mostra o traço enquanto desenha (cache com retângulo sujo).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const raiz = 'file://' + path.resolve(__dirname, '..', '..');
  await p.goto(raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const nos = () => p.evaluate(() => document.getElementsByTagName('*').length);
  for (const a of ['favoritos', 'projeto']) {
    await p.evaluate((a) => FF.Estudio.abrir(a), a); await p.waitForTimeout(400);
    ok(await nos() < 30000, 'aba ' + a + ' aberta sem montar milhares de itens (' + await nos() + ' nós)');
  }
  await p.evaluate(() => FF.Estudio.abrir('golpes')); await p.waitForTimeout(300);
  ok(await nos() < 20000, 'ao sair, Favoritos e Projeto tiram os itens da página (' + await nos() + ' nós)');
  const des = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes; let n = 0; const orig = G.redesenhar.bind(G); G.redesenhar = () => { n++; orig(); };
    for (let i = 0; i < 6; i++) G.irPara(0.1 + i * 0.05);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    G.redesenhar = orig; return n;
  });
  ok(des >= 1 && des <= 2, '6 saltos seguidos no tempo = ' + des + ' desenho(s) do palco');
  // 🖌 Pixels: o traço aparece na tela durante o gesto
  await p.goto(raiz + '/estudio.html?aba=sprites&sprite=gokubase&anim=Parado');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  await p.click('.ess-pixel'); await p.waitForSelector('.px-raiz'); await p.waitForTimeout(600);
  await p.evaluate(() => { const S = FF.EstudioPixel.aberto.S; S.cor = [255, 0, 0, 255]; S.zoom = 6; S.panX = S.panY = 0; S.grade = false; });
  const box = await (await p.$('.px-cv')).boundingBox();
  const cx = Math.round(box.x + box.width / 2), cy = Math.round(box.y + box.height / 2);
  await p.mouse.move(cx, cy); await p.mouse.down();
  for (let i = 1; i <= 10; i++) await p.mouse.move(cx + i * 6, cy);
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const cor = await p.evaluate(([x, y]) => { const cv = document.querySelector('.px-cv'), r = cv.getBoundingClientRect(); return [...cv.getContext('2d').getImageData(Math.round(x - r.left), Math.round(y - r.top), 1, 1).data]; }, [cx + 33, cy + 2]);
  await p.mouse.up();
  ok(cor[0] > 200 && cor[1] < 60 && cor[2] < 60, 'traço visível no meio do gesto (' + cor.join(',') + ')');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
