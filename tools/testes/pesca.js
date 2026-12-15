// 🎣 Pesca nova (15/12, opção A "linha tensa"): Cachoeira e Praia pelo mapa da Ilha do Mestre, no jogo de verdade.
// Em cada lugar: mira, segura para lançar, fisga no "!", puxa segurando/soltando pela agulha até pegar; o diário tem
// abas por lugar e o save guarda o peixe, o recorde (cm) e o bônus. Também: save antigo de 15 peixes vira 40 e o
// Estúdio mostra "Lugar da pesca" no Praia. Fotos: /tmp/pesca_<lugar>_mira.png, _luta.png, _diario.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..'), url = process.env.FF_TEST_URL || 'file://' + raiz;
  const b = await chromium.launch({ executablePath: require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/chromium' });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const semEd = () => { let v; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get: () => v, set: (x) => { if (x) delete x.mapas; v = x; } }); };
  try {
    const c = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await c.addInitScript(semEd);
    const p = await c.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto(url + '/index.html'); await p.waitForFunction(() => window.FF && FF.Pesca && FF.Save);
    // save antigo: diário de 15, sem recordes
    await p.evaluate(() => FF.Save.set({ ilha: { abertura: true }, pesca: { money: 300, stock: [0, 0, 0, 0, 0], bait: 0, caught: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }));
    ok(await p.evaluate(() => { const i = FF.Pesca.inventario(false); return i.caught.length === 40 && i.rec.length === 40 && i.caught[2] === 1; }), 'save antigo de 15 peixes vira diário de 40 com recordes');
    for (const [lugar, alvo] of [['Cachoeira', [1300, 600]], ['Praia', [1500, 570]]]) {
      await p.evaluate(async () => { const m = await FF.Mapas.carregar('ilha_mestre'); FF.explorarMapa(m, FF.Save.get().ilha, {}); });
      await p.waitForSelector('#ilha-mestre[open]');
      await p.locator('#ilha-mestre nav button', { hasText: new RegExp('^' + lugar + '$') }).click();
      await p.waitForFunction(() => /Pescar/.test(document.querySelector('#ilha-mestre nav button:last-child').textContent), null, { timeout: 20000 });
      await p.locator('#ilha-mestre nav button:last-child').click();
      const jogo = p.frameLocator('#dialogo-pesca iframe');
      await jogo.locator('#cast').waitFor({ timeout: 8000 });
      const frame = p.frames().filter(f => f.url().endsWith('pesca.html') && !f.isDetached()).pop();
      await p.waitForTimeout(600);
      ok(await frame.evaluate((l) => window.__pesca().local === l.toLowerCase() && document.querySelector('h1').textContent.includes(l === 'Praia' ? 'praia' : 'cachoeira'), lugar), lugar + ': abre a pesca do lugar certo');
      const box = await p.locator('#dialogo-pesca iframe').boundingBox();
      let pegou = false, tempo = 0;
      for (let tent = 0; tent < 4 && !pegou; tent++) {
        await p.mouse.move(box.x + alvo[0] / 1672 * box.width, box.y + alvo[1] / 941 * box.height); await p.mouse.down();
        for (let i = 0; i < 80; i++) { const w = await frame.evaluate(() => parseFloat(document.getElementById('forcaFill').style.width)); if (w > 60 && w < 70) break; await p.waitForTimeout(30); }
        if (tent === 0) await p.screenshot({ path: `/tmp/pesca_${lugar}_mira.png` });
        await p.mouse.up();
        for (let i = 0; i < 200; i++) { const f = await frame.evaluate(() => document.body.dataset.fase); if (f === 'mordida' || f === 'idle') break; await p.waitForTimeout(50); }
        if (tent === 0) ok(await frame.evaluate(() => window.__pesca().zona === 'Fundo'), lugar + ': arremesso longe cai no Fundo');
        await frame.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); });
        await p.waitForTimeout(150);
        const t0 = Date.now(); let preso = false, foto = false;
        while (Date.now() - t0 < 60000) {
          const v = await frame.evaluate(() => ({ f: document.body.dataset.fase, T: parseFloat(document.getElementById('agulha').style.left) }));
          if (v.f !== 'luta') break;
          const quer = v.T < 64;
          if (quer !== preso) { await frame.evaluate((q) => window.dispatchEvent(new KeyboardEvent(q ? 'keydown' : 'keyup', { code: 'Space' })), quer); preso = quer; }
          if (!foto && Date.now() - t0 > 2500) { foto = true; await p.screenshot({ path: `/tmp/pesca_${lugar}_luta.png` }); }
          await p.waitForTimeout(40);
        }
        tempo = (Date.now() - t0) / 1000;
        if (preso) await frame.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })));
        for (let i = 0; i < 60; i++) { const f = await frame.evaluate(() => document.body.dataset.fase); if (f === 'result' || f === 'idle') break; await p.waitForTimeout(50); }
        pegou = await frame.evaluate(() => document.body.dataset.fase === 'result');
      }
      ok(pegou, lugar + ': pegou o peixe puxando pela agulha (' + tempo.toFixed(1) + ' s de disputa)');
      const peixe = await frame.evaluate(() => window.__pesca().peixe);
      ok(lugar === 'Praia' ? peixe >= 15 : peixe < 15, lugar + ': o peixe é do lugar (nº ' + (peixe + 1) + ')');
      await jogo.locator('#use').click();
      await jogo.locator('#book').click(); await p.waitForTimeout(300);
      ok(await frame.evaluate((l) => document.querySelector('#abas .on').textContent.includes(l) && document.querySelectorAll('#grid .fish').length === (l === 'Praia' ? 25 : 15), lugar), lugar + ': diário abre na aba do lugar com todas as espécies');
      await p.screenshot({ path: `/tmp/pesca_${lugar}_diario.png` });
      await jogo.locator('#back').click(); await jogo.locator('#voltar').click();
      await p.waitForSelector('#dialogo-pesca', { state: 'detached' });
      ok(await p.evaluate((pe) => { const s = FF.Save.get(); return s.pesca.caught[pe] >= 1 && s.pesca.rec[pe] > 0 && s.ilha.peixeAtivo === pe; }, peixe), lugar + ': save guarda o peixe, o recorde e o bônus');
      await p.evaluate(() => document.querySelector('#ilha-mestre').close()); await p.waitForTimeout(600);
    }
    ok(!erros.length, 'sem erros no jogo ' + erros.join(' | '));
    // Estúdio: a Praia tem "Lugar da pesca"
    const e = await c.newPage(); const errE = []; e.on('pageerror', x => errE.push(x.message));
    await e.goto(url + '/estudio.html?aba=historia');
    await e.waitForFunction(() => window.FF && FF.Estudio && FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 60000 });
    await e.evaluate(() => { FF.Edicoes.enviar = async () => ({ ok: true }); FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'ilha_mestre' }); });
    await e.waitForSelector('.es-mp-cv', { timeout: 20000 });
    await e.evaluate(() => { const H = FF.Estudio.Historia, m = H.mp(); m.sel = { tipo: 'destino', i: m.doc.destinos.findIndex(d => d.id === 'praia') }; H.render(); });
    await e.waitForTimeout(500);
    ok(await e.evaluate(() => /Lugar da pesca/.test(document.querySelector('.es-hist-insp').innerText) && [...document.querySelectorAll('.es-mp-chips button')].some(b => /Praia/.test(b.textContent) && /on|sel|ativo/.test(b.className))), 'Estúdio: a Praia mostra "Lugar da pesca" com Praia selecionada');
    ok(!errE.length, 'sem erros no Estúdio ' + errE.join(' | '));
  } catch (err) { console.log('FALHOU (exceção)', err.message); falhas++; }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
