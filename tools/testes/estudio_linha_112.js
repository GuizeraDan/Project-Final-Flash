// Teste da linha do tempo e do palco (melhorias 029, 031–036, 038, 071, 105).
// Uso: node tools/testes/estudio_linha_112.js [--fotos]
const path = require('path');
const { chromium } = require('playwright');
const raiz = 'file://' + path.resolve(__dirname, '..', '..');
const fotos = process.argv.includes('--fotos');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.goto(raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.waitForTimeout(400);

  // 105/033: regras simuladas
  const r1 = await p.evaluate(() => {
    const G = FF.Estudio.Golpes; G.simularRegras();
    const ev = G.regras.evs;
    return { contatos: ev.filter(e => e.tipo === 'contato').length, aneis: ev.filter(e => e.tipo === 'anel').length, faixa: G.tl.lay.yRegras != null, dif: G.regras.diferencas.length, alvoKO: 0 };
  });
  ok(r1.contatos > 0 && r1.aneis > 0 && r1.faixa, '⚖ Regras: ' + r1.contatos + ' contato(s), ' + r1.aneis + ' anel(éis), faixa embaixo das trilhas');
  const causa = await p.evaluate(() => { const G = FF.Estudio.Golpes, ev = G.regras.evs.find(e => e.tipo === 'contato'); G.irCausa(ev); const c = G.clipe(); return c && c.tipo; });
  ok(causa === 'acerto' || causa === 'projetil', 'clicar num contato seleciona o clipe que causou (' + causa + ')');

  // 031: saltar para o próximo contato
  const r2 = await p.evaluate(() => { const G = FF.Estudio.Golpes; G.irPara(0); G.tl.saltar(1); return G.t; });
  ok(r2 > 0, '◆▸ pula para o próximo contato (t = ' + r2 + ')');

  // 032: fase nomeada e repetir só ela
  const r3 = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, L = G.doc.linha;
    L.fases = [{ nome: 'Contato', a: 0.4, b: 0.9 }]; G.tl.render();
    const r = G.tl.cv.getBoundingClientRect();
    return { x: r.left + 0.6 * G.tl.pxs, y: r.top + G.tl.RG - 5 };
  });
  await p.mouse.click(r3.x, r3.y);
  const loop = await p.evaluate(() => FF.Estudio.Golpes.loop);
  ok(loop && loop.a === 0.4 && loop.b === 0.9, '🏷 clicar na fase repete só ela (loop ' + JSON.stringify(loop) + ')');

  // 035: duplicar um grupo mantém os intervalos
  const r4 = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, todos = [];
    G.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => todos.push(c)));
    const dois = todos.filter(c => c.d).slice(0, 2);
    G.multi = new Set(dois.map(c => c.id)); G.sel = dois[0].id;
    const dt0 = dois[1].t - dois[0].t, n0 = todos.length;
    G.duplicar();
    const novos = [...G.multi].map(id => G.achar(id).c);
    const n1 = []; G.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => n1.push(c)));
    const props = document.body.innerText.includes('clipes selecionados');
    return { n0, n1: n1.length, dt0, dt1: novos[1].t - novos[0].t, props };
  });
  ok(r4.n1 === r4.n0 + 2 && Math.abs(r4.dt0 - r4.dt1) < 0.002, 'Ctrl+D com 2 clipes duplica o trecho com o mesmo intervalo');
  ok(r4.props, 'props mostram os clipes que andam juntos');
  await p.keyboard.press('Control+z');

  // 038: vistas isoladas e 029 modo Animar
  const r5 = await p.evaluate(() => {
    const G = FF.Estudio.Golpes;
    Object.assign(G.palco.opts, { semCenario: true, semEfeitos: true, semCamera: true }); G.redesenhar();
    const ok1 = G.palco._b.vista && G.palco._b.vista.semCenario;
    Object.assign(G.palco.opts, { semCenario: false, semEfeitos: false, semCamera: false }); G.redesenhar();
    G.animar(true);
    const lado = getComputedStyle(document.querySelector('.es-animar > .es-lado')).display;   // Foco: laterais escondidas
    G.animar(false);
    const menu = [...document.querySelectorAll('.es-menu')].find(m => /Visualização/.test(m.querySelector('summary').textContent));
    const txt = menu ? menu.querySelector('.es-menu-painel').textContent : '';
    return { ok1, lado, temBotoes: /Cenário/.test(txt) && /Câmera e tremor/.test(txt) && /Efeitos e projéteis/.test(txt) && /Sons e vozes/.test(txt) };
  });
  ok(r5.ok1 && r5.temBotoes, '038: Cenário / Câmera / Efeitos / Sons (menu Visualização) isolam partes da cena');
  ok(r5.lado === 'none', '029: Foco recolhe as laterais (' + r5.lado + ')');

  // 034: etiqueta do ímã
  const r6 = await p.evaluate(() => { const T = FF.Estudio.Golpes.tl; const ac = []; FF.Estudio.Golpes.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => { if (c.tipo === 'acerto') ac.push(c); })); T.encaixar(ac[0].t + 0.004); return T._encaixeRotulo; });
  ok(/contato/.test(r6 || ''), '🧲 ímã diz o que encaixou ("' + r6 + '")');

  // 036: quem manda na chegada do projétil
  const r7 = await p.evaluate(() => { const G = FF.Estudio.Golpes; let pj = null, tr0 = null; G.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => { if (c.tipo === 'projetil' && !pj) { pj = c; tr0 = tr; } })); if (!pj) return 'sem projétil'; G.selecionar(pj.id, tr0.id); return (document.querySelector('.es-quem-manda') || {}).textContent || ''; });
  ok(/Quem manda/.test(r7) || r7 === 'sem projétil', '036: props do projétil dizem quem manda na chegada');
  if (fotos) await p.screenshot({ path: '/tmp/linha_112.png' });

  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
