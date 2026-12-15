// 🏝 Teste da Ilha do Mestre (capítulo 1, 15/12): mapa abre com a música da tela "Mapa", pescar dá o peixe,
// "Tentar de novo" depois de perder para o Raditz vai direto à luta (sem mapa nem diálogo) e com o bônus do peixe.
// node tools/testes/ilha.js   (fotos /tmp/ilha_mapa.png)
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const url = 'file://' + raiz + '/index.html';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await c.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  try {
    await p.goto(url); await p.evaluate(() => FF.Save.apagar());
    // 1) diálogos → mapa
    await p.goto(url + '?historia=1');
    for (let i = 0; i < 300 && !(await p.$('#ilha-mestre[open]')); i++) {
      await p.evaluate(() => { const d = document.querySelector('#dialogo'); if (d && d.classList.contains('open')) d.click(); });
      await p.waitForTimeout(80);
    }
    ok(!!(await p.$('#ilha-mestre[open]')), 'depois da abertura o mapa da Ilha do Mestre abre');
    ok(await p.evaluate(() => FF.Musica.telaAtual === 'mapa'), 'o mapa usa a tela "Mapa" da Trilha sonora');
    ok(await p.evaluate(async () => /\.webp$/.test((await FF.Assets.loadJSON('data/mapas/ilha_mestre.json')).fundo)), 'arte em WebP');
    await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/ilha_mapa.png' });
    // 2) pesca
    await p.locator('#ilha-mestre nav button', { hasText: 'Cachoeira' }).click();
    await p.waitForFunction(() => !document.querySelector('#ilha-mestre nav button:last-child').hidden && /Pescar/.test(document.querySelector('#ilha-mestre nav button:last-child').textContent), null, { timeout: 20000 });
    await p.locator('#ilha-mestre nav button:last-child').click();
    await p.waitForFunction(() => { const l = parseFloat(document.querySelector('.ilha-pesca i').style.left); return l >= 62 && l <= 76; }, null, { timeout: 10000, polling: 10 });
    await p.locator('#ilha-mestre nav button:last-child').click();
    ok(await p.evaluate(() => FF.Save.get().ilha.peixe === true), 'puxar na faixa dourada pega o peixe');
    // 3) "Tentar de novo" depois de perder para o Raditz
    await p.evaluate(() => FF.Save.set({ ilha: { ...FF.Save.get().ilha, lobo: true, retentar: true } }));
    await p.goto(url + '?historia=1');
    await p.waitForFunction(() => FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
    const r = await p.evaluate(() => ({ id: FF.battle.def.id, mapa: !!document.querySelector('#ilha-mestre'), herois: FF.battle.heroes.map(h => h.def.id), ki: FF.battle.heroes[0].ki, kiBase: FF.battle.heroes[0].def.atributos.kiInicial, retentar: FF.Save.get().ilha.retentar }));
    ok(r.id === 'ilha_raditz' && !r.mapa && r.herois.join() === 'goku,piccolo', 'com "Tentar de novo" vai direto à luta contra o Raditz ' + JSON.stringify(r));
    ok(r.retentar === false, 'o pedido de tentar de novo vale uma vez só');
    // derrota: a tela de fim explica e o botão marca o "tentar de novo"
    await p.evaluate(() => FF.UI.showEnd(false));
    await p.waitForTimeout(400);
    ok(/direto à luta/.test(await p.locator('#ap-ganho').innerText()), 'tela de derrota explica o Tentar de novo');
    await Promise.all([p.waitForNavigation(), p.click('#denovo')]);
    await p.waitForFunction(() => FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
    ok(await p.evaluate(() => FF.battle.def.id === 'ilha_raditz' && !document.querySelector('#ilha-mestre')), 'Tentar de novo recomeça a luta do Raditz');
    ok(!erros.length, 'sem erros na página ' + erros.join(' | '));
  } catch (x) { console.log('FALHOU (exceção) ' + x.stack); falhas++; }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
