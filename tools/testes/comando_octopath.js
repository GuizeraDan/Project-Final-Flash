// 🎯 Seletor de ações estilo Octopath Traveler II (js/ui/comando.js, 11/12):
//  esperando o clique (setinhas sobre quem pode agir) · clicar no lutador → passo à frente + arco de medalhões ·
//  teclado no arco e na lista · Esc volta · clicar em outro lutador troca quem planeja · escolher golpe → próximo ·
//  clicar em quem já planejou refaz o plano dele · Supremo trancado sem Sparking · Impulso Q/E · sem erros.
//  Fotos: /tmp/comando_espera.png, /tmp/comando_arco.png, /tmp/comando_lista.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) { falhas++; process.exitCode = 1; } };
  await p.addInitScript(() => { sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'T', cenario: 'campo', musica: 'tournament_theme', escala: 2.2, posicoes: { herois: [250, 150, 350], inimigos: [870] }, herois: ['goku', 'piccolo', 'krillin'], inimigos: ['raditz'], ajustes: { raditz: { hp: 99999 } } })); });
  await p.goto('file://' + raiz + '/index.html?livre=1');
  await p.waitForFunction(() => document.querySelector('#menu.oct.open [data-golpe]'), null, { timeout: 90000 });
  await p.waitForTimeout(700);
  const ponto = (nome) => p.evaluate((nome) => { const h = FF.battle.heroes.find(f => f.id === nome), r = document.getElementById('tela').getBoundingClientRect(); return { x: r.left + (h.x + (FF.Comando.deslocamento(h) || 0)) / FF.W * r.width, y: r.top + (h.y - 50) / FF.H * r.height }; }, nome);
  const est = () => p.evaluate(() => ({ cls: document.querySelector('#menu').className, atual: FF.battle.atual && FF.battle.atual.id, noMenu: FF.battle.heroiNoMenu && FF.battle.heroiNoMenu.id, marcas: document.querySelectorAll('.oct-marca').length, feitos: document.querySelectorAll('.oct-marca.feito').length, meds: [...document.querySelectorAll('.oct-med')].map(m => m.dataset.cat), sel: (document.querySelector('.oct-med.sel') || {}).dataset?.cat, planos: FF.battle.heroes.map(h => h.id + ':' + (h.planoIcone ? 1 : 0)).join(',') }));
  // 1) esperando o clique
  let e = await est();
  await p.screenshot({ path: '/tmp/comando_espera.png' });
  ok(/oct/.test(e.cls) && !/aberto/.test(e.cls) && !e.noMenu && e.marcas === 3, 'espera o clique: setinhas sobre os 3 heróis, nada aberto ' + JSON.stringify(e));
  const vez = e.atual;
  // 2) clicar no lutador da vez: passo à frente + arco
  let pt = await ponto(vez); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(500);
  e = await est();
  const passo = await p.evaluate(() => FF.battle.heroiNoMenu && FF.battle.heroiNoMenu.passoMenu);
  await p.screenshot({ path: '/tmp/comando_arco.png' });
  ok(/aberto/.test(e.cls) && e.noMenu === vez && passo > 0.9 && e.meds.length >= 3 && e.marcas === 0, 'clique no lutador: ele dá um passo à frente e o arco abre (' + e.meds.join(' ') + ')');
  ok(await p.evaluate(() => { const m = document.querySelector('.oct-med.mg-cat-supremo'); return !m || m.classList.contains('trancado'); }), 'Supremo trancado (cadeado) sem Sparking');
  // 3) teclado no arco
  const s0 = e.sel; await p.keyboard.press('ArrowDown'); await p.waitForTimeout(120);
  e = await est(); ok(e.sel !== s0, '↓ anda no arco (' + s0 + ' → ' + e.sel + ')');
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(120);
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  e = await est();
  const lista = await p.evaluate(() => ({ golpes: document.querySelectorAll('.oct-golpe').length, tit: (document.querySelector('.oct-lista-tit span') || {}).textContent, desc: (document.querySelector('.oct-desc') || {}).textContent, dentro: (() => { const r = document.querySelector('.oct-lista').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })() }));
  await p.screenshot({ path: '/tmp/comando_lista.png' });
  ok(/lista/.test(e.cls) && lista.golpes >= 1 && lista.tit && lista.desc && lista.dentro, 'Enter abre a lista de golpes do medalhão, dentro da tela ' + JSON.stringify(lista).slice(0, 160));
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  e = await est(); ok(/aberto/.test(e.cls) && !/lista/.test(e.cls), 'Esc fecha a lista e volta ao arco');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  e = await est(); ok(!/aberto/.test(e.cls) && !e.noMenu && e.marcas === 3, 'Esc de novo: o lutador volta para o lugar e as setinhas voltam');
  // 4) clicar em outro lutador troca quem planeja e abre direto
  const outro = (await p.evaluate((v) => FF.battle.heroes.map(h => h.id).find(id => id !== v), vez));
  pt = await ponto(outro); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(600);
  e = await est(); ok(e.atual === outro && e.noMenu === outro && /aberto/.test(e.cls), 'clicar em ' + outro + ' troca quem planeja e abre o arco dele');
  // 5) Impulso com Q/E
  const imp = await p.evaluate(() => { const h = FF.battle.heroiNoMenu; h.impulso = 3; return true; });
  await p.keyboard.press('KeyE'); await p.keyboard.press('KeyE'); await p.waitForTimeout(150);
  const orbs = await p.evaluate(() => document.querySelectorAll('.oct-imp .mg-imp-orbs i.usar').length);
  ok(imp && orbs === 2, 'E sobe o Impulso (' + orbs + ' orbes acesos)');
  // 6) escolher um golpe pela lista (clique) → plano feito, próximo herói esperando o clique
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => { const g = document.querySelector('.oct-golpe:not(.bloq)'); g.click(); });
  await p.waitForFunction((o) => FF.battle.heroes.find(h => h.id === o).planoIcone && document.querySelector('#menu.oct.open'), outro, { timeout: 15000 });
  await p.waitForTimeout(500);
  e = await est();
  ok(e.feitos === 1 && e.marcas === 3 && !e.noMenu, 'golpe escolhido: ' + outro + ' volta com o plano e o próximo espera o clique ' + JSON.stringify(e.planos));
  // 7) clicar em quem já planejou refaz o plano dele
  pt = await ponto(outro); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(600);
  e = await est();
  ok(e.atual === outro && e.noMenu === outro && e.planos.includes(outro + ':0'), 'clicar em quem já planejou desfaz o plano e abre o arco dele de novo');
  // 8) clique no vazio volta um passo
  await p.mouse.click(640, 120); await p.waitForTimeout(400);
  e = await est(); ok(!/aberto/.test(e.cls) && !e.noMenu, 'clique no vazio fecha o arco');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
})();
