// 🏝 Teste do editor de mapas (História → 🏝 Mapas, 15/12) e dos personagens livres nas cenas (modelo 1).
// Estúdio: abre a Ilha do Mestre, escolhe a Cachoeira clicando na elipse, arrasta a área, muda a faixa da pesca e o prêmio,
// arrasta uma bolinha do caminho, põe um destino novo, desfaz, salva → edicoes.mapas só com o que mudou.
// Jogo: o mapa salvo vale (prêmio novo no Ki do Goku). Cena: arrastar o Goku na prévia grava pos.x; canto muda o tamanho;
// arrastar outro personagem cria um 🧍 Mover/Ajustar; o tocador usa o sprite escolhido na cena.
// Fotos: /tmp/mapas_editor.png, /tmp/mapas_cena.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const semEd = () => { let v; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get: () => v, set: (x) => { if (x) { delete x.historia; delete x.mapas; } v = x; } }); };
  try {
    const c = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await c.addInitScript(semEd);
    const p = await c.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/estudio.html?aba=historia');
    await p.waitForFunction(() => window.FF && FF.Estudio && FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 60000 });
    await p.evaluate(() => { FF.Edicoes.enviar = async () => ({ ok: true }); FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'ilha_mestre' }); });
    await p.waitForSelector('.es-mp-cv', { timeout: 20000 }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const c = document.querySelector('.es-mp-cv').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width }; });
    const k = r.w / 1672, em = (x, y) => [r.x + x * k, r.y + y * k];
    await p.mouse.click(...em(697, 200)); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const m = FF.Estudio.Historia.mp(); return m.sel.tipo === 'destino' && m.doc.destinos[m.sel.i].id === 'cachoeira'; }), 'clicar na elipse escolhe o destino (Cachoeira)');
    await p.mouse.move(...em(697, 200)); await p.mouse.down(); await p.mouse.move(...em(737, 220), { steps: 5 }); await p.mouse.up();
    ok(await p.evaluate(() => { const a = FF.Estudio.Historia.mp().doc.destinos[2].area; return a[0] === 737 && a[1] === 242; }), 'arrastar a elipse move a área de clique');
    // faixa dourada pelo inspetor
    await p.locator('.es-mp-chips button', {hasText:'Faixa dourada'}).click();
    await p.evaluate(() => { const f = [...document.querySelectorAll('.es-mp-faixa')].find(x => /Faixa dourada/.test(x.textContent)).querySelector('input'); f.value = 40; f.dispatchEvent(new Event('input')); f.dispatchEvent(new Event('change')); });
    ok(await p.evaluate(() => { const f = FF.Estudio.Historia.mp().doc.destinos[2].atividade.faixa; return f[1] - f[0] === 40; }), 'faixa dourada da pesca ajustada no inspetor');
    await p.evaluate(() => { const H = FF.Estudio.Historia, m = H.mp(); H.mapaAntes(); m.doc.destinos[2].atividade.premio.valor = 40; H.mapaMudou({ insp: true }); });
    // arrastar uma bolinha do caminho
    const pt = await p.evaluate(() => FF.Estudio.Historia.mp().doc.pontos[3]);
    await p.mouse.move(...em(pt[0], pt[1])); await p.mouse.down(); await p.mouse.move(...em(pt[0] + 30, pt[1] + 20), { steps: 5 }); await p.mouse.up();
    ok(await p.evaluate((pt) => { const q = FF.Estudio.Historia.mp().doc.pontos[3]; return q[0] === pt[0] + 30 && q[1] === pt[1] + 20; }, pt), 'arrastar a bolinha muda o caminho');
    // novo destino + desfazer
    const n0 = await p.evaluate(() => FF.Estudio.Historia.mp().doc.destinos.length);
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.mp().sel = { tipo: 'mapa' }; H.renderInsp(); });
    await p.locator('.es-hist-insp button', { hasText: '＋ Destino' }).click();
    ok(await p.evaluate((n) => FF.Estudio.Historia.mp().doc.destinos.length === n + 1, n0), '＋ Destino cria um destino novo');
    await p.keyboard.press('Control+z');
    ok(await p.evaluate((n) => FF.Estudio.Historia.mp().doc.destinos.length === n, n0), 'Ctrl+Z desfaz');
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.mp().sel = { tipo: 'destino', i: 2 }; H.render(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: '/tmp/mapas_editor.png' });
    await p.locator('.es-hist-rodape button', { hasText: 'Salvar mapa' }).click();
    const ed = await p.evaluate(() => FF.Edicoes.dados().mapas.ilha_mestre);
    ok(ed && ed.destinos && ed.pontos && !ed.nome && !ed.jogador, 'salvou em edicoes.mapas só o que mudou (' + Object.keys(ed || {}).join(', ') + ')');
    // jogo: o mapa editado vale (prêmio de 40 de Ki)
    const pend = await p.evaluate(() => localStorage.getItem('ff_edicoes_pendentes'));
    const g = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); g.on('pageerror', e => erros.push('jogo: ' + e.message));
    await g.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/index.html'); await g.evaluate((v) => { localStorage.setItem('ff_edicoes_pendentes', v); }, pend);
    await g.evaluate(() => FF.Save.set({ ilha: { abertura: true, lobo: true, peixe: true, retentar: true } }));
    await g.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/index.html?historia=1');
    await g.waitForFunction(() => FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
    const jg = await g.evaluate(async () => ({ ki: FF.battle.heroes[0].ki, area: (await FF.Mapas.carregar('ilha_mestre')).destinos[2].area }));
    ok(jg.ki === 70 && jg.area[0] === 737, 'o jogo usa o mapa editado (Ki inicial 30 + 40 = ' + jg.ki + ')');
    // ---------- cena: personagens livres
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.sel = { vista: 'cena', cap: 0, cena: 'antes', ev: 2 }; H.render(); });
    await p.waitForTimeout(2500);
    const bx = await p.evaluate(() => { const H = FF.Estudio.Historia, pp = H.persNoPalco('goku'), r = H.sobre.el.getBoundingClientRect(); return { r: { x: r.x, y: r.y, w: r.width }, b: pp._box }; });
    const kk = bx.r.w / 1280, cx = bx.r.x + (bx.b.x + bx.b.w / 2) * kk, cy = bx.r.y + (bx.b.y + bx.b.h * 0.6) * kk;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 160 * kk, cy, { steps: 6 }); await p.mouse.up();
    const ev1 = await p.evaluate(() => { const H = FF.Estudio.Historia; return H.eventos()[2]; });
    ok(ev1.quem === 'goku' && ev1.pos && ev1.pos.x > 0.3, 'arrastar o Goku na prévia grava o lugar na fala dele (x ' + (ev1.pos && ev1.pos.x) + ')');
    const h = await p.evaluate(() => { const r = document.querySelector('.es-hist-alca-esc.ne').getBoundingClientRect(); return [r.x + 5, r.y + 5]; });
    await p.mouse.move(...h); await p.mouse.down(); await p.mouse.move(h[0] + 30, h[1] - 50, { steps: 5 }); await p.mouse.up();
    ok(await p.evaluate(() => (FF.Estudio.Historia.eventos()[2].pos || {}).esc > 1.05), 'puxar o canto aumenta o tamanho');
    // arrastar outro personagem (com a fala do Goku escolhida) cria um 🧍 Mover/Ajustar
    const n1 = await p.evaluate(() => FF.Estudio.Historia.eventos().length);
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.sel.ev = 4; H.render(); });   // fala do Kuririn: Goku e Gohan na cena
    await p.waitForTimeout(1500);
    const outro = await p.evaluate(() => { const H = FF.Estudio.Historia, pp = H.palco.pers.find(x => x.id !== 'krillin' && x._box), r = H.sobre.el.getBoundingClientRect(); return { id: pp.id, r: { x: r.x, y: r.y, w: r.width }, b: pp._box }; });
    const k3 = outro.r.w / 1280, ox = outro.r.x + (outro.b.x + outro.b.w / 2) * k3, oy = outro.r.y + (outro.b.y + outro.b.h * 0.75) * k3;
    await p.mouse.move(ox, oy); await p.mouse.down(); await p.mouse.move(ox - 80 * k3, oy, { steps: 5 }); await p.mouse.up();
    const cr = await p.evaluate(() => { const H = FF.Estudio.Historia; return { n: H.eventos().length, ev: H.eventos()[H.sel.ev] }; });
    ok(cr.n === n1 + 1 && cr.ev.tipo === 'ajustar' && cr.ev.quem === outro.id && cr.ev.pos.x != null, 'arrastar ' + outro.id + ' criou um Mover/Ajustar');
    // sprite escolhido na cena: o tocador usa
    const usa = await p.evaluate(async () => {
      const H = FF.Estudio.Historia, ev = H.eventos()[H.sel.ev];
      H.antes(); ev.sprite = 'gokussj'; ev.expr = 'Parado'; H.mudou({ insp: true });
      await FF.Dialogo.preparar(H.eventos(), H.doc); H.mostrarNoPalcoJa();
      const pp = H.persNoPalco(ev.quem); return pp && pp._sid;
    });
    ok(usa === 'gokussj', 'o tocador usa o sprite escolhido na cena (' + usa + ')');
    await p.waitForTimeout(400);
    await p.screenshot({ path: '/tmp/mapas_cena.png' });
    ok(!erros.length, 'sem erros ' + erros.join(' | '));
  } catch (x) { console.log('FALHOU (exceção) ' + x.stack); falhas++; }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
