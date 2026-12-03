// Teste: 🔁 animações repetidas — pôr numa pasta uma animação que já está lá (cópia em outro sprite) pergunta;
// "Pular as repetidas" não põe, "Pôr mesmo assim" põe; a janela 🔁 Repetidas mostra o grupo e tira as cópias.
const { chromium } = require('playwright');
const RAIZ = require('path').resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.EstudioRepetidas, null, { timeout: 30000 });
  let falhas = 0;
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) { falhas++; process.exitCode = 1; } };
  ok(await p.evaluate(() => FF.EstudioRepetidas.carregar()), 'índice de repetidas carrega');
  // um grupo com duas animações de sprites diferentes do acervo
  const par = await p.evaluate(() => {
    const R = window.FF_REPETIDAS;
    for (const g of R.grupos) {
      const l = g.map(k => { const i = k.indexOf('#'); return { sprite: R.sprites[+k.slice(0, i)], anim: k.slice(i + 1) }; }).filter(o => !/^sep_/.test(o.sprite));
      const a = l[0], c = l.find(o => o.sprite !== a.sprite);
      if (a && c) return [a, c];
    }
  });
  ok(!!par, 'achou um grupo de exemplo ' + JSON.stringify(par));
  const outra = await p.evaluate(() => { const R = window.FF_REPETIDAS, set = new Set(R.sprites); return Object.keys(FF.Assets.sprites).find(id => !set.has(id)) || 'fx'; });
  const P = 'Teste Repetidas ' + Date.now();
  await p.evaluate(([P, a]) => { FF.Favoritos.criarPasta(P); FF.Favoritos.alternarPasta(P, a.sprite, a.anim); }, [P, par[0]]);
  // sem repetida: passa direto (sem janela)
  const direto = await p.evaluate(([P, s]) => FF.Favoritos.filtrarRepetidas([{ sprite: s, anim: 'qualquer' }], P), [P, outra]);
  ok(direto && direto.length === 1 && !(await p.locator('.es-modal:has-text("Animação repetida")').count()), 'animação sem cópia entra sem perguntar');
  // repetida: pergunta → Pular
  let pr = p.evaluate(([P, c]) => FF.Favoritos.filtrarRepetidas([{ sprite: c.sprite, anim: c.anim }], P).then(r => r && r.length), [P, par[1]]);
  await p.waitForSelector('.es-modal:has-text("Animação repetida")', { timeout: 10000 });
  ok(/já está em/.test(await p.textContent('.es-modal:has-text("Animação repetida")')), 'janela diz que já está na pasta');
  await p.click('.es-modal button:has-text("Pular as repetidas")');
  ok(await pr === 0, 'Pular as repetidas: não põe');
  // → Pôr mesmo assim
  pr = p.evaluate(([P, c]) => FF.Favoritos.filtrarRepetidas([{ sprite: c.sprite, anim: c.anim }], P).then(r => r && r.length), [P, par[1]]);
  await p.waitForSelector('.es-modal:has-text("Animação repetida")', { timeout: 10000 });
  await p.click('.es-modal button:has-text("Pôr mesmo assim")');
  ok(await pr === 1, 'Pôr mesmo assim: põe');
  await p.evaluate(([P, c]) => FF.Favoritos.alternarPasta(P, c.sprite, c.anim), [P, par[1]]);
  const g = await p.evaluate((P) => FF.EstudioRepetidas.daPasta(P).map(x => x.membros.length), P);
  ok(g.length === 1 && g[0] === 2, 'daPasta acha o grupo repetido ' + JSON.stringify(g));
  // janela 🔁 Repetidas da pasta → 🗑 Tirar as cópias
  await p.evaluate((P) => FF.EstudioRepetidas.abrir(P), P);
  await p.waitForSelector('.es-rep-grupo', { timeout: 10000 });
  ok(await p.locator('.es-rep-grupo .es-rep-item').count() === 2, 'janela mostra as duas');
  await p.click('.es-rep-grupo button:has-text("Tirar as cópias")');
  await p.waitForTimeout(200);
  const fica = await p.evaluate(([P, a, c]) => [FF.Favoritos.naPasta(P, a.sprite, a.anim), FF.Favoritos.naPasta(P, c.sprite, c.anim)], [P, par[0], par[1]]);
  ok(fica[0] && !fica[1], 'tirou a cópia e manteve a primeira ' + JSON.stringify(fica));
  ok(/Nenhuma animação repetida/.test(await p.textContent('.es-rep')), 'janela atualiza: nada repetido');
  await p.keyboard.press('Escape');
  await p.evaluate((P) => FF.Favoritos.apagarPasta(P, true), P);
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(falhas ? 'FALHAS: ' + falhas : 'tudo certo');
  await b.close();
})();
