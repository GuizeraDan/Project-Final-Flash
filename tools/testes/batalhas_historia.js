// 11/12: abas ⚔ Batalhas e 📖 História — editar, salvar e o jogo usar as edições (sem enviar ao GitHub).
//  Batalha: muda o título, troca o inimigo, arrasta a posição na planta, põe falas de abertura e uma regra; salva; o jogo
//  carrega a batalha editada, mostra o balão de fala e roda a regra. Nova batalha aparece na lista e no jogo.
//  História: muda uma fala e a ordem dos capítulos; salva; o jogo lê a história editada. Personagem: aba ⚙ Regras.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  // sem as edições do usuário de batalhas/história (o teste não depende do que ele fez)
  await ctx.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v) { delete v.batalhas; delete v.historia; } val = v; } }); });
  const p = await ctx.newPage(); await p.route('https://api.github.com/**', r => r.abort());
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  await p.goto('file://' + raiz + '/estudio.html?aba=batalhas');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Batalhas && FF.Estudio.Batalhas.doc, null, { timeout: 60000 });
  const r1 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    await B.abrir('saiyajin_01');
    const d = B.doc;
    d.titulo = 'Teste do Estúdio'; d.inimigos = ['nappa']; d.posicoes.inimigos = [800];
    d.falas = { inicio: [{ quem: 'goku', texto: 'Fala de teste!' }] };
    d.regras = [{ id: 'rt1', quando: { evento: 'inicio' }, entao: [{ acao: 'mensagem', texto: 'Regra rodou' }] }];
    B.render();
    const lista = document.querySelectorAll('.es-bat .es-lista .es-item').length, planta = !!document.querySelector('.es-bat-planta');
    B.salvar();
    const ed = FF.Edicoes.dados().batalhas.saiyajin_01;
    const def = await FF.Assets.loadJSON('data/battles/saiyajin_01.json');
    return { lista, planta, ed: Object.keys(ed || {}), titulo: def.titulo, inimigos: def.inimigos, pos: def.posicoes.inimigos, sujo: B.sujo() };
  });
  ok(r1.lista >= 6 && r1.planta, 'aba Batalhas com a lista (' + r1.lista + ') e a planta');
  ok(r1.ed.includes('titulo') && r1.ed.includes('inimigos') && !r1.ed.includes('cenario'), 'salva só o que mudou (' + r1.ed.join(', ') + ')');
  ok(r1.titulo === 'Teste do Estúdio' && r1.inimigos[0] === 'nappa' && r1.pos[0] === 800 && !r1.sujo, 'o jogo carrega a batalha editada');
  // planta: arrastar muda a posição
  const box = await p.locator('.es-bat-planta').boundingBox();
  await p.waitForTimeout(600);
  const antes = await p.evaluate(() => FF.Estudio.Batalhas.doc.posicoes.herois[0]);
  const xh = box.x + box.width * antes / 1084;
  await p.mouse.move(xh, box.y + box.height * 0.7); await p.mouse.down(); await p.mouse.move(xh + 60, box.y + box.height * 0.7, { steps: 4 }); await p.mouse.up();
  const depois = await p.evaluate(() => FF.Estudio.Batalhas.doc.posicoes.herois[0]);
  ok(depois > antes + 40, 'arrastar o lutador na planta muda a posição (' + antes + ' → ' + depois + ')');
  // nova batalha
  const r2 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    const orig = FF.Estudio.pedirTexto; FF.Estudio.pedirTexto = async () => 'Minha luta nova';
    await B.nova(); FF.Estudio.pedirTexto = orig;
    return { id: B.id, lista: FF.Assets.listaBatalhas().includes(B.id), def: (await FF.Assets.loadJSON('data/battles/' + B.id + '.json')).titulo };
  });
  ok(r2.lista && r2.def === 'Minha luta nova', 'nova batalha criada aparece na lista e carrega (' + r2.id + ')');
  // História
  await p.evaluate(() => FF.Estudio.abrir('historia'));
  await p.waitForFunction(() => FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 20000 });
  const r3 = await p.evaluate(async () => {
    const H = FF.Estudio.Historia;
    const n = H.doc.capitulos.length, t2 = H.doc.capitulos[1].titulo;
    H.doc.capitulos[0].antes[0].texto = 'Fala nova da história';
    H.sel = 1; H.mover(-1);
    H.salvar();
    const h = await FF.Assets.loadJSON('data/historia.json');
    return { n, primeiro: h.capitulos[0].titulo === t2, fala: h.capitulos[1].antes[0].texto, ids: h.capitulos.map(c => c.id).join(','), falasNaTela: document.querySelectorAll('.es-hist-fala').length };
  });
  ok(r3.primeiro && r3.fala === 'Fala nova da história' && r3.ids.startsWith('1,2'), 'história: reordenar e mudar fala vale no jogo (' + JSON.stringify(r3) + ')');
  // Personagens → ⚙ Regras
  await p.evaluate(() => FF.Estudio.abrir('personagens'));
  await p.waitForFunction(() => FF.Estudio.abas.find(a => a.id === 'personagens')._montada && document.querySelector('[data-sub="regras"]'), null, { timeout: 30000 });
  await p.click('[data-sub="regras"]');
  await p.click('.es-regras-topo button');
  await p.click('.es-regras-modelos button:nth-child(3)');
  const r4 = await p.evaluate(() => { const P = FF.Estudio.abas.find(a => a.id === 'personagens'); return { regras: (P.doc.regras || []).length, cartoes: document.querySelectorAll('.es-regra').length, frase: (document.querySelector('.es-regra-frase') || {}).textContent }; });
  ok(r4.regras === 1 && r4.cartoes === 1, 'Personagens → ⚙ Regras: modelo vira uma regra editável (' + JSON.stringify(r4) + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  // o jogo: abre a batalha editada e confere o balão e a regra
  const g = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await g.route('https://api.github.com/**', r => r.abort());
  const pend = await p.evaluate(() => localStorage.getItem('ff_edicoes_pendentes'));
  await g.goto('file://' + raiz + '/index.html');
  await g.evaluate((v) => localStorage.setItem('ff_edicoes_pendentes', v), pend);
  await g.goto('file://' + raiz + '/index.html?batalha=saiyajin_01');
  await g.waitForTimeout(1500); await g.keyboard.press('Enter');
  await g.waitForFunction(() => window.FF && FF.battle && FF.battle.all && FF.battle.all.length >= 2, null, { timeout: 60000 }).catch(() => {});
  const viu = await g.evaluate(async () => {
    const out = { fala: null, regra: false, inimigo: FF.battle && FF.battle.enemies[0] && FF.battle.enemies[0].id };
    for (let i = 0; i < 120; i++) {
      const bb = FF.battle; if (bb && bb.falaAtual) out.fala = bb.falaAtual.texto;
      if (bb && (bb.eventos || []).some(e => e.tipo === 'regra')) out.regra = true;
      if (out.fala && out.regra) break;
      await new Promise(r => setTimeout(r, 100));
    }
    return out;
  });
  ok(viu.inimigo === 'nappa' && viu.fala === 'Fala de teste!' && viu.regra, 'no jogo: inimigo trocado, balão de abertura e regra "a luta começa" (' + JSON.stringify(viu) + ')');
  await b.close(); process.exit(falhas ? 1 : 0);
})();
