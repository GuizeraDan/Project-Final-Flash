// Teste do bloco jogo/treino das 112 melhorias (003, 037, 086, 093, 100, 101, 103).
// Uso: node tools/testes/jogo_112.js
const path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push('estúdio: ' + e.message));
  await p.goto('file://' + RAIZ + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.waitForTimeout(300);

  // 086: A/B
  const ab = await p.evaluate(() => {
    const G = FF.Estudio.Golpes;
    G.doc.golpe.nome = 'Kame Rascunho';
    const ac = []; G.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => { if (c.tipo === 'acerto') ac.push(c); }));
    ac[0].t += 0.2; G.mudou('teste');
    const r = G.compararAB();
    const txt = document.querySelector('.es-ab').innerText;
    document.querySelectorAll('.es-modal').forEach(m => m._fechar && m._fechar());
    return { a: r.evA.length, b: r.evB.length, dif: /\+200 ms|\+2\d\d ms/.test(txt), regra: /Mesmas regras/.test(txt) };
  });
  ok(ab.a > 0 && ab.b > 0 && ab.dif && ab.regra, '086: A/B mostra o contato 200 ms depois e "mesmas regras de combate"');

  // 037: treino com o rascunho
  const def = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes; window.open = () => ({});
    const prom = G.testarNoJogo();
    await new Promise(r => setTimeout(r, 50));
    const bt = [...document.querySelectorAll('.es-modal button')].find(x => /rascunho/.test(x.textContent)); bt.click();
    await prom;
    return JSON.parse(sessionStorage.getItem('ff_livre_def'));
  });
  ok(def && def.treino && def.rascunho && def.rascunho.golpe.nome === 'Kame Rascunho', '037: Treinamento recebe o rascunho (sem salvar), forma e alvo');
  const p2 = await ctx.newPage();
  p2.on('pageerror', e => erros.push('treino: ' + e.message));
  await p2.addInitScript((d) => sessionStorage.setItem('ff_livre_def', JSON.stringify(d)), def);
  await p2.goto('file://' + RAIZ + '/index.html?livre=1');
  await p2.waitForFunction(() => window.FF && FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
  const nomeNoJogo = await p2.evaluate(() => FF.battle.heroes[0].def.golpes.kamehameha.nome);
  ok(nomeNoJogo === 'Kame Rascunho', '037: no treino o golpe é o do rascunho ("' + nomeNoJogo + '")');
  await p2.close();

  // jogo 2×1: prévia tática no menu, revisão do plano do time
  const p3 = await ctx.newPage();
  p3.on('pageerror', e => erros.push('jogo: ' + e.message));
  await p3.addInitScript(() => {
    const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.velocidade = 3; localStorage.setItem(k, JSON.stringify(s));
    sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'T', cenario: 'campo', musica: 'tournament_theme', escala: 2.2, posicoes: { herois: [250, 150], inimigos: [870, 990] }, herois: ['goku', 'piccolo'], inimigos: ['raditz', 'nappa'], ajustes: {} }));
  });
  await p3.goto('file://' + RAIZ + '/index.html?livre=1');
  await p3.waitForFunction(() => window.FF && FF.Battle).catch(() => {});
  await p3.evaluate(() => { FF.REVISAR_PLANO = true; });   // a tela "Plano do time" foi desligada a pedido do usuário (06/12); o teste liga só para conferir que ela continua funcionando
  await p3.waitForFunction(() => document.querySelector('#menu').classList.contains('open') && document.querySelector('#menu .mg-cat-corpo'), null, { timeout: 90000 });
  await p3.waitForTimeout(400);
  await p3.keyboard.press('Enter'); await p3.waitForTimeout(400);   // seletor estilo Octopath: Enter abre o arco do lutador da vez
  const bt = await p3.$('#menu .mg-cat-corpo'); const bb = await bt.boundingBox();
  await p3.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p3.waitForTimeout(300);
  await p3.evaluate(() => { const g = document.querySelector('#menu .mg-golpe'); g && g.dispatchEvent(new MouseEvent('mouseenter')); });
  await p3.waitForTimeout(100);
  const prev = await p3.evaluate(() => (document.querySelector('.mg-previa') || {}).textContent || '');
  ok(/dano/.test(prev) && /contato/.test(prev), '003/093: prévia tática ao destacar o golpe ("' + prev.slice(0, 80) + '…")');
  // planeja os dois (golpe 1 e alvo = Enter) e espera a revisão
  for (let i = 0; i < 2; i++) {
    await p3.waitForFunction(() => document.querySelector('#menu').classList.contains('open') && document.querySelector('#menu [data-golpe]'), null, { timeout: 30000 });
    await p3.evaluate(() => document.querySelector('#menu [data-golpe]:not(.bloq)').click());
    await p3.waitForFunction(() => document.querySelector('#menu').classList.contains('alvos'), null, { timeout: 10000 }).catch(() => {});
    const tit = await p3.evaluate(() => (document.querySelector('#menu.alvos .cmd-titulo') || {}).textContent || '');
    if (i === 0) {
      // Passar sobre o alvo mantém apenas a instrução de seleção.
      await p3.evaluate(() => { const c = document.getElementById('tela'), f = FF.battle.enemies[0], r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + f.x / FF.W * r.width, clientY: r.top + (f.y - 40 * f.scale) / FF.H * r.height, bubbles: true })); });
      await p3.waitForTimeout(100);
      const t2 = await p3.evaluate(() => (document.querySelector('#menu.alvos .cmd-titulo') || {}).textContent || '');
      ok(t2 && t2.length < 90 && !/dano|contato/.test(t2), '093: na escolha do alvo, só a instrução curta (a prévia fica na escolha do golpe) ("' + t2.slice(0, 70) + '")');
    }
    await p3.keyboard.press('Enter');
  }
  await p3.waitForFunction(() => document.querySelector('#menu.revisar'), null, { timeout: 15000 }).catch(() => {});
  const rev = await p3.evaluate(() => ({ linhas: document.querySelectorAll('#menu.revisar .rev-linha').length, txt: (document.querySelector('#menu.revisar') || {}).innerText || '' }));
  ok(rev.linhas === 2 && /Confirmar/.test(rev.txt), '100: revisão do plano com uma linha por aliado (' + rev.linhas + ')');
  // ✏ reabre só o 2º e volta para a revisão
  await p3.evaluate(() => document.querySelectorAll('#menu.revisar .rev-editar')[1].click());
  await p3.waitForFunction(() => document.querySelector('#menu').classList.contains('open') && document.querySelector('#menu [data-golpe]'), null, { timeout: 10000 });
  const quem = await p3.evaluate(() => FF.battle.atual && FF.battle.atual.nome);
  await p3.evaluate(() => document.querySelector('#menu [data-golpe]:not(.bloq)').click());
  await p3.waitForTimeout(300); await p3.keyboard.press('Enter');
  await p3.waitForFunction(() => document.querySelector('#menu.revisar'), null, { timeout: 15000 }).catch(() => {});
  const volta = await p3.evaluate(() => !!document.querySelector('#menu.revisar'));
  ok(quem === 'Piccolo' && volta, '100: ✏ reabre só ' + quem + ' e volta para a revisão');
  await p3.evaluate(() => document.querySelector('#menu.revisar .rev-ok').click());
  await p3.waitForTimeout(500);
  ok(!(await p3.evaluate(() => !!document.querySelector('#menu.revisar'))), '100: confirmar segue a rodada');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
