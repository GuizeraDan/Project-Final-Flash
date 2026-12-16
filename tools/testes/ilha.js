// 🏝 Teste do capítulo 1 (15/12; 16/12 mapa-múndi no lugar do mapa da ponte; 16/12 mapa da Kame House): o mapa-múndi abre com a música da tela "Mapa",
// entrar na Kame House e pescar na praia dá o peixe, "🌐 Mapa-múndi" volta ao atlas, a missão leva à luta,
// "Tentar de novo" depois de perder para o Raditz vai direto à luta (sem mapa nem diálogo) e com o bônus do peixe.
// node tools/testes/ilha.js   (fotos /tmp/ilha_mapa.png)
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const url = (process.env.FF_TEST_URL || 'file://' + raiz) + '/index.html';
  const b = await chromium.launch({ executablePath: require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await c.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  try {
    await p.goto(url); await p.evaluate(() => FF.Save.apagar());
    // 1) diálogos → mapa-múndi (16/12: o mapa da ilha com a ponte não aparece mais no jogo; o capítulo vai direto ao atlas)
    await p.goto(url + '?historia=1');
    for (let i = 0; i < 300 && !(await p.$('#atlas-terra iframe')); i++) {
      await p.evaluate(() => { const d = document.querySelector('#dialogo'); if (d && d.classList.contains('open')) d.click(); });
      await p.waitForTimeout(80);
    }
    ok(!!(await p.$('#atlas-terra iframe')) && !(await p.$('#ilha-mestre[open]')), 'depois da abertura abre o mapa-múndi (sem o mapa da ponte)');
    ok(await p.evaluate(() => FF.Musica.telaAtual === 'mapa'), 'o mapa-múndi usa a tela "Mapa" da Trilha sonora');
    const atlas = p.frameLocator('#atlas-terra iframe');
    // 16/12: a Kame House tem mapa próprio — o atlas abre no globo (sem "← História" nem a vista parada com "Entrar na Kame House");
    // escolher a Kame House e "Entrar ▶" (ou clicar de novo no nome) leva direto ao mapa da ilha, onde fica a pesca
    await atlas.locator('#world').waitFor({ state: 'visible', timeout: 15000 });
    ok(await atlas.locator('#sair').isHidden() && await atlas.locator('#missao').isHidden() && await atlas.locator('#pescar').isHidden(), 'o atlas abre no globo, sem "← História" e sem o botão "Entrar na Kame House"');
    await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/ilha_mapa.png' });
    await atlas.locator('select').selectOption({ label: 'Kame House' });
    ok(/entrar/i.test(await atlas.locator('#go').innerText()), 'no globo, a Kame House (onde ele está) mostra "Entrar ▶"');
    await atlas.locator('#go').click();
    await p.waitForSelector('#ilha-mestre[open]', { timeout: 15000 });
    ok(!(await p.$('#atlas-terra')) && /mapa-múndi/i.test(await p.locator('#ilha-mestre .ilha-voltar').innerText()), 'entrou no mapa da Kame House, com o botão "🌐 Mapa-múndi" no canto');
    ok(await p.evaluate(() => !document.querySelector('#ilha-mestre > nav') && document.querySelectorAll('#ilha-mestre .ilha-lugar').length === 4), 'sem barra de botões embaixo: os lugares são etiquetas no mapa');
    const acaoIlha = p.locator('#ilha-mestre .ilha-acao');
    const irPescar = async () => {
      await p.locator('#ilha-mestre .ilha-lugar', { hasText: /Praia$/ }).click();
      await p.waitForFunction(() => { const a = document.querySelector('#ilha-mestre .ilha-acao'); return a && /Pescar/.test(a.textContent) && !a.hidden && a.parentNode.classList.contains('aqui'); }, null, { timeout: 20000 });
      await acaoIlha.click();
    };
    // 2) pesca na praia do mapa da Kame House
    await irPescar();
    const jogo = p.frameLocator('#dialogo-pesca iframe');
    await jogo.locator('#cast').waitFor({timeout: 8000});
    ok(await jogo.locator('#wallet').innerText() === '0 Z', 'sem Zeni simulado');
    // pesca nova (linha tensa) — segura para lançar, fisga no "!" e puxa segurando/soltando pela agulha
    const frame = p.frames().filter(f => f.url().endsWith('pesca.html') && !f.isDetached()).pop();
    await frame.evaluate(async () => {
      const esp = (ms) => new Promise(r => setTimeout(r, ms)), fase = () => document.body.dataset.fase, tecla = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'Space' }));
      for (let tent = 0; tent < 5 && fase() !== 'result'; tent++) {
        while (fase() !== 'idle') await esp(100);
        tecla('keydown'); await esp(450); tecla('keyup');
        for (let i = 0; i < 200 && !['mordida', 'idle'].includes(fase()); i++) await esp(50);
        if (fase() !== 'mordida') continue;
        tecla('keydown'); tecla('keyup'); await esp(150);
        let preso = false;
        while (fase() === 'luta') {
          const quer = parseFloat(document.getElementById('agulha').style.left) < 62;
          if (quer !== preso) { tecla(quer ? 'keydown' : 'keyup'); preso = quer; }
          await esp(40);
        }
        if (preso) tecla('keyup');
        for (let i = 0; i < 60 && fase() === 'fim'; i++) await esp(50);
      }
    });
    ok(await frame.evaluate(() => document.body.dataset.fase === 'result' && window.__pesca().local === 'praia'), 'pesca da praia: lançar, fisgar e puxar até pegar o peixe');
    await jogo.locator('#use').click();
    await jogo.locator('#voltar').click();
    await p.waitForSelector('#dialogo-pesca', { state: 'detached' });
    ok(await p.evaluate(() => {
      const {ilha, pesca} = FF.Save.get();
      return ilha.peixeAtivo >= 15 && pesca.caught[ilha.peixeAtivo] === 1;
    }), 'captura e bônus equipados');
    ok(await p.evaluate(async () => {
      const m = await FF.Mapas.carregar('mundo'), d = FF.Pesca.dados();
      const ficha = (await FF.Assets.loadCharacter('goku')).atributos;
      for (const f of d.fish) {
        const aj = await FF.Mapas.premios(m, {peixeAtivo:f.id}, {id:'ilha_raditz'});
        for (const [k, a] of Object.entries(d.atributos)) {
          if (((aj.goku || {})[a] ?? ficha[a]) !== ficha[a] + (f.buff[k] || 0)) return false;
        }
      }
      return true;
    }), '40 bônus de peixe (cachoeira e praia) valem na luta do capítulo');
    await p.evaluate(() => { const luta = {}; FF.Pesca.premiar(luta); FF.Pesca.premiar(luta); });
    await acaoIlha.click();
    await jogo.locator('#market').click();
    await jogo.locator('.bait .buy').nth(1).click();
    await jogo.locator('#close').click();
    await jogo.locator('#voltar').click();
    await p.waitForSelector('#dialogo-pesca', { state: 'detached' });
    ok(await p.evaluate(() => (FF.Save.get().ilha.locais || {}).kame === 3), 'o mapa da Kame House guarda onde Goku parou (praia)');
    // volta ao mapa-múndi (no globo, sem entrar de novo sozinho)
    await p.locator('#ilha-mestre .ilha-voltar').click();
    await p.waitForSelector('#atlas-terra iframe', { timeout: 15000 });
    await atlas.locator('#world').waitFor({ state: 'visible', timeout: 15000 }); await p.waitForTimeout(1200);
    ok(!(await p.$('#ilha-mestre')) && !!(await p.$('#atlas-terra')), '"🌐 Mapa-múndi" volta ao globo do atlas (não entra de novo na Kame House)');
    // missão: voa até a Chegada de Raditz, pousa e segue para a luta do capítulo com o bônus do peixe
    await atlas.locator('#map').click();
    await atlas.locator('#go').click();
    await atlas.locator('#skip').click();
    await atlas.locator('#missao').waitFor({ state: 'visible', timeout: 8000 });
    ok(/resgatar gohan/i.test(await atlas.locator('#missao').innerText()), 'ao pousar na Chegada de Raditz aparece "Resgatar Gohan"');
    await atlas.locator('#missao').click();
    for (let i = 0; i < 300 && !(await p.evaluate(() => !!(FF.battle && FF.battle.heroes.length))); i++) {
      await p.evaluate(() => { const d = document.querySelector('#dialogo'); if (d && d.classList.contains('open')) d.click(); });
      await p.waitForTimeout(80);
    }
    ok(await p.evaluate(() => {
      const {ilha} = FF.Save.get(), f = FF.Pesca.dados().fish[ilha.peixeAtivo];
      const aj = (FF.battle.def.ajustesHerois || {}).goku || {};
      return FF.battle.def.id === 'ilha_raditz' && !document.querySelector('#atlas-terra') && Object.keys(f.buff).every(k => aj[FF.Pesca.dados().atributos[k]] != null);
    }), 'a missão continua a história e a luta do Raditz recebe o bônus do peixe');
    // 3) "Tentar de novo" depois de perder para o Raditz
    await p.evaluate(() => FF.Save.set({ ilha: { ...FF.Save.get().ilha, lobo: true, retentar: true } }));
    await p.goto(url + '?historia=1');
    await p.waitForFunction(() => FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
    const r = await p.evaluate(() => ({ id: FF.battle.def.id, mapa: !!document.querySelector('#ilha-mestre'), herois: FF.battle.heroes.map(h => h.def.id), ki: FF.battle.heroes[0].ki, kiBase: FF.battle.heroes[0].def.atributos.kiInicial, retentar: FF.Save.get().ilha.retentar }));
    ok(r.id === 'ilha_raditz' && !r.mapa && r.herois.join() === 'goku,piccolo', 'com "Tentar de novo" vai direto à luta contra o Raditz ' + JSON.stringify(r));
    ok(await p.evaluate(() => {
      const {pesca,ilha} = FF.Save.get();
      return pesca.money === 80 && pesca.stock[1] === 1 && pesca.caught[ilha.peixeAtivo] === 1;
    }), 'diário, bônus, compra e Zeni salvos após recarregar');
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
