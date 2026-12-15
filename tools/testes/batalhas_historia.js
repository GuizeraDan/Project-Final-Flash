// Abas ⚔ Batalhas e 📖 História (refeitas em 11/12) — editar, salvar e o jogo usar as edições (sem enviar ao GitHub).
//  Batalhas: vista com o motor de verdade (lutadores do documento), escolher lutador clicando na vista, arrastar um herói
//  até outro troca a ordem, inspetor (forma, fileira, atributos), fileira escolhida vale no motor, ⚠ Problemas,
//  folha de eventos (condições | ações), desfazer, 🎬 Ensaiar abertura, salvar só o que mudou, nova batalha.
//  História: árvore, mapa, cena com prévia (o mesmo tocador do jogo), inserir/mover/apagar eventos, desfazer,
//  escolha com marcador, problemas, elenco, salvar. Jogo: a cena nova (fundo, entra, escolha) toca no #dialogo.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  // sem as edições do usuário de batalhas/história (o teste não depende do que ele fez)
  await ctx.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v) { delete v.batalhas; delete v.historia; } val = v; } }); });
  const p = await ctx.newPage(); await p.route('https://api.github.com/**', r => r.abort());
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const T0 = Date.now(); const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + '[' + Math.round((Date.now() - T0) / 1000) + 's] ' + t); if (!c) falhas++; };
  await p.goto('file://' + raiz + '/estudio.html?aba=batalhas');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Batalhas && FF.Estudio.Batalhas.b, null, { timeout: 60000 });
  const nomeAba = await p.evaluate(() => document.querySelector('.es-aba-bt[data-aba="batalhas"], .es-aba-bt:nth-child(5)') && [...document.querySelectorAll('.es-aba-bt')].map(x => x.textContent).join('|'));
  ok(/Batalhas/.test(nomeAba) && !/function|return/.test(nomeAba), 'nome da aba certo (' + nomeAba + ')');
  const r1 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    await B.abrir('saiyajin_02');
    await new Promise(r => setTimeout(r, 300));
    return { herois: B.b.heroes.map(f => f.id).join(','), inimigos: B.b.enemies.map(f => f.id).join(','), projeto: document.querySelectorAll('.es-bat2-projeto .es-bat2-item').length, cena: document.querySelectorAll('.es-bat2-cena .es-bat2-no.n2').length, abas: document.querySelectorAll('.es-bat2-aba').length };
  });
  ok(r1.herois === 'goku,piccolo,krillin' && r1.inimigos === 'raditz', 'a vista monta a luta com o motor (' + r1.herois + ' × ' + r1.inimigos + ')');
  ok(r1.projeto >= 6 && r1.cena === 4 && r1.abas === 4, 'Projeto (' + r1.projeto + '), Cena (4 lutadores) e o painel de baixo (4 abas)');
  // clicar num lutador na vista escolhe ele (inspetor de lutador)
  const alvo = await p.evaluate(() => { const B = FF.Estudio.Batalhas, k = B.caixas().find(x => x.f.id === 'raditz'), r = B.cv.getBoundingClientRect(); return { x: r.left + (k.x + k.w / 2) * r.width / B.cv.width, y: r.top + (k.y + k.h * 0.6) * r.height / B.cv.height }; });
  await p.mouse.click(alvo.x, alvo.y);
  const r2 = await p.evaluate(() => ({ sel: FF.Estudio.Batalhas.sel, tit: FF.Estudio.Batalhas.inspNome.textContent, campos: [...document.querySelectorAll('.es-bat2-insp .es-rot')].map(x => x.textContent) }));
  ok(r2.sel.tipo === 'lutador' && r2.sel.lado === 'inimigos' && r2.tit === 'Lutador' && r2.campos.includes('Fileira') && r2.campos.includes('Vida'), 'clicar no Raditz na vista abre o inspetor dele (forma, fileira, atributos) ' + JSON.stringify(r2).slice(0, 300));
  // arrastar Goku até Piccolo troca a ordem
  const xy = await p.evaluate(() => { const B = FF.Estudio.Batalhas, r = B.cv.getBoundingClientRect(); const c = (id) => { const k = B.caixas().find(x => x.f.id === id); return { x: r.left + (k.x + k.w / 2) * r.width / B.cv.width, y: r.top + (k.y + k.h * 0.6) * r.height / B.cv.height }; }; return { a: c('goku'), b: c('piccolo') }; });
  await p.mouse.move(xy.a.x, xy.a.y); await p.mouse.down(); await p.mouse.move(xy.b.x, xy.b.y, { steps: 8 }); await p.mouse.up();
  await p.waitForTimeout(500);
  const r3 = await p.evaluate(() => ({ ordem: FF.Estudio.Batalhas.doc.herois.join(','), motor: FF.Estudio.Batalhas.b.heroes.map(f => f.id).join(',') }));
  ok(r3.ordem === 'piccolo,goku,krillin' && r3.motor === r3.ordem, 'arrastar Goku até o Piccolo troca a ordem no documento e na vista (' + r3.ordem + ')');
  // desfazer
  await p.evaluate(() => FF.Estudio.Batalhas.desfazer());
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => FF.Estudio.Batalhas.doc.herois.join(',')) === 'goku,piccolo,krillin', 'desfazer volta a ordem');
  // fileira escolhida vale no motor; atributos; forma
  const r4 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    B.antes(); B.doc.fileiras = { inimigos: [1] }; B.doc.ajustes.raditz.hp = 5000;
    await B.montarVista();
    const f = B.b.enemies[0];
    return { prof: f.prof, hp: f.hpMax };
  });
  ok(r4.prof === 1 && r4.hp === 5000, 'fileira "Fundo" e vida 5000 valem no motor (prof ' + r4.prof + ', vida ' + r4.hp + ')');
  // problemas
  const r5 = await p.evaluate(() => { const B = FF.Estudio.Batalhas; B.doc.falas = { inicio: [{ quem: 'vegeta', texto: '' }] }; B.mudou({ baixo: true }); return B.problemas().map(x => x.txt); });
  ok(r5.some(t => /Vegeta|vegeta/.test(t)) && r5.some(t => /vazia/.test(t)), '⚠ Problemas acusa fala de quem não está na luta e fala vazia (' + r5.length + ')');
  // folha de eventos: condições | ações
  const r6 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    B.doc.falas = { inicio: [{ quem: 'raditz', texto: 'Fala de teste!' }] };
    B.doc.regras = [{ id: 'rt1', quando: { evento: 'rodada', valor: 2 }, entao: [{ acao: 'mensagem', texto: 'Regra rodou' }, { acao: 'transformar', forma: 'base', em: 'time' }] }];
    B.irAba('eventos');
    const r = document.querySelector('.es-regras.folha .es-regra');
    return { cond: r && r.querySelectorAll('.es-regra-cond .es-regra-linha').length, acoes: r && r.querySelectorAll('.es-regra-acoes .es-regra-linha').length, grade: r && getComputedStyle(r.querySelector('.es-regra-corpo')).gridTemplateColumns.split(' ').length };
  });
  ok(r6.cond === 1 && r6.acoes === 2 && r6.grade === 2, 'folha de eventos: condições à esquerda, ações à direita (' + JSON.stringify(r6) + ')');
  // ensaiar a abertura (com o relógio adiantado)
  const r7 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    const prom = B.ensaiar();
    for (let i = 0; i < 80 && !B.ensaio; i++) await new Promise(r => setTimeout(r, 50));
    const dentro = B.ensaio;
    let fala = null;
    for (let i = 0; i < 300 && B.ensaio; i++) { FF.Clock.tick(0.25); if (B.b && B.b.falaAtual) fala = B.b.falaAtual.texto; await new Promise(r => setTimeout(r, 20)); }
    await prom;
    for (let i = 0; i < 40 && B.ensaio; i++) await new Promise(r => setTimeout(r, 50));
    return { dentro, fala, fim: !B.ensaio };
  });
  ok(r7.dentro && r7.fala === 'Fala de teste!' && r7.fim, '🎬 Ensaiar abertura toca apresentação + falas e volta (' + JSON.stringify(r7) + ')');
  // salvar só o que mudou; o jogo carrega
  const r8 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    B.doc.titulo = 'Teste do Estúdio'; B.salvar();
    const ed = FF.Edicoes.dados().batalhas.saiyajin_02;
    const def = await FF.Assets.loadJSON('data/battles/saiyajin_02.json');
    return { ed: Object.keys(ed || {}), titulo: def.titulo, fil: def.fileiras, sujo: B.sujo() };
  });
  ok(r8.ed.includes('titulo') && r8.ed.includes('fileiras') && !r8.ed.includes('cenario') && r8.titulo === 'Teste do Estúdio' && !r8.sujo, 'salva só o que mudou (' + r8.ed.join(', ') + ') e o jogo carrega');
  // nova batalha
  const r9 = await p.evaluate(async () => {
    const B = FF.Estudio.Batalhas;
    const orig = FF.Estudio.pedirTexto; FF.Estudio.pedirTexto = async () => 'Minha luta nova';
    await B.nova(); FF.Estudio.pedirTexto = orig;
    return { id: B.id, lista: FF.Assets.listaBatalhas().includes(B.id), def: (await FF.Assets.loadJSON('data/battles/' + B.id + '.json')).titulo, noProjeto: !!document.querySelector('.es-bat2-item[data-bat="' + B.id + '"]') };
  });
  ok(r9.lista && r9.def === 'Minha luta nova' && r9.noProjeto, 'nova batalha aparece no Projeto e carrega (' + r9.id + ')');

  // ---------------------------------------------------------------- História
  await p.evaluate(() => FF.Estudio.abrir('historia'));
  await p.waitForFunction(() => FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 20000 });
  const h1 = await p.evaluate(async () => {
    const H = FF.Estudio.Historia;
    H.escolher({ vista: 'mapa' });
    const cartoes = document.querySelectorAll('.es-hist-cartao[data-cap]').length, arvore = document.querySelectorAll('.es-hist-no').length;
    H.escolher({ vista: 'cena', cap: 0, cena: 'antes', ev: 0 });
    await new Promise(r => setTimeout(r, 600));
    const n0 = H.eventos().length;
    // inserir fundo + entra + escolha com marcadores
    H.sel.ev = 0;
    H.inserir('fundo'); H.eventos()[1].cen = 3;
    H.inserir('entra');
    H.inserir('escolha');
    H.inserir('marcador');
    const m = H.eventos()[4].nome;
    H.eventos()[3].opcoes[0].ir = m;
    H.renderEventos();
    const n1 = H.eventos().length;
    // prévia mostra o estado no evento escolhido (fundo e quem entrou)
    H.escolherEv(2);
    await new Promise(r => setTimeout(r, 500));
    const pal = H.palco;
    const prev = { fundo: pal.fundo && pal.fundo.cen, pers: pal.pers.map(x => x.id + ':' + x.lado).join(',') };
    // mover (arrastar) e desfazer
    H.moverEv(1, 0);
    const primeiro = H.eventos()[0].tipo;
    H.desfazer();
    const voltou = H.eventos()[1].tipo;
    // apagar e desfazer
    H.apagarEv(4); const prob = H.problemas(H.cap()).map(x => x.txt);
    H.desfazer();
    return { cartoes, arvore, n0, n1, prev, primeiro, voltou, prob, linhas: document.querySelectorAll('.es-hist-ev').length, prevTela: !!document.querySelector('.es-hist-tela .ff-dlg canvas') };
  });
  ok(h1.cartoes === 4 && h1.arvore >= 18, 'mapa com os 4 capítulos e a árvore da saga (' + h1.arvore + ' nós)');
  ok(h1.n1 === h1.n0 + 4 && h1.linhas === h1.n1 && h1.prevTela, 'cena: inserir eventos (fundo, entra, escolha, marcador) e a prévia com o tocador do jogo');
  ok(h1.prev.fundo === 3 && /:esq/.test(h1.prev.pers), 'prévia mostra a cena no evento escolhido (fundo nº4, personagem entrou à esquerda: ' + h1.prev.pers + ')');
  ok(h1.primeiro === 'fundo' && h1.voltou === 'fundo', 'mover evento e desfazer (Ctrl+Z)');
  ok(h1.prob.some(t => /marcador/.test(t)), 'apagar o marcador acusa a opção sem destino (' + h1.prob.join(' | ') + ')');
  // tocar a cena na prévia: a escolha aparece e escolher pula para o marcador
  const h2 = await p.evaluate(async () => {
    const H = FF.Estudio.Historia;
    const prom = H.tocar(3);
    let opcoes = 0;
    for (let i = 0; i < 60; i++) { opcoes = document.querySelectorAll('.es-hist-tela .ff-dlg-opcao').length; if (opcoes) break; await new Promise(r => setTimeout(r, 50)); }
    if (opcoes) document.querySelector('.es-hist-tela .ff-dlg-opcao').click();
    await new Promise(r => setTimeout(r, 300));
    const depois = document.querySelector('.es-hist-ev.tocando') ? +document.querySelector('.es-hist-ev.tocando').dataset.i : null;
    H.parar(); await prom;
    return { opcoes, depois, parou: !H.tocando };
  });
  ok(h2.opcoes === 2 && h2.depois >= 5 && h2.parou, '▶ Tocar: a escolha mostra 2 opções e a 1ª pula para depois do marcador ' + JSON.stringify(h2));
  // elenco
  const h3 = await p.evaluate(async () => {
    const H = FF.Estudio.Historia;
    H.escolher({ vista: 'elenco' });
    const cards = document.querySelectorAll('.es-hist-pers').length;
    H.sel = { vista: 'elenco', pers: 'goku' }; H.renderInsp();
    await new Promise(r => setTimeout(r, 800));
    return { cards, expr: document.querySelectorAll('.es-hist-insp .es-hist-expr-it').length, tit: H.inspNome.textContent };
  });
  ok(h3.cards >= 7 && h3.expr >= 3 && h3.tit === 'Personagem', '👥 Elenco com cartões e as expressões do sprite ' + JSON.stringify(h3));
  // salvar
  const h4 = await p.evaluate(async () => {
    const H = FF.Estudio.Historia;
    H.doc.cores.goku = '#ff8800';
    H.salvar();
    const h = await FF.Assets.loadJSON('data/historia.json');
    return { ev: (h.capitulos[0].antes || []).length, tipo: h.capitulos[0].antes[1].tipo, cor: h.cores && h.cores.goku, ed: Object.keys(FF.Edicoes.dados().historia || {}).join(',') };
  });
  ok(h4.tipo === 'fundo' && h4.cor === '#ff8800' && /capitulos/.test(h4.ed) && /cores/.test(h4.ed), 'salvar: o jogo lê a cena nova e a cor do nome (' + h4.ed + ')');
  // Personagens → ⚙ Regras (o editor de regras continua em cartões)
  await p.evaluate(() => FF.Estudio.abrir('personagens'));
  await p.waitForFunction(() => FF.Estudio.abas.find(a => a.id === 'personagens')._montada && document.querySelector('[data-sub="regras"]'), null, { timeout: 30000 });
  await p.click('[data-sub="regras"]');
  await p.click('.es-regras-topo button');
  await p.click('.es-regras-modelos button:nth-child(3)');
  const r10 = await p.evaluate(() => { const P = FF.Estudio.abas.find(a => a.id === 'personagens'); return { regras: (P.doc.regras || []).length, cartoes: document.querySelectorAll('.es-regra').length }; });
  ok(r10.regras === 1 && r10.cartoes === 1, 'Personagens → ⚙ Regras: modelo vira uma regra editável');
  ok(!erros.length, 'sem erros no Estúdio' + (erros.length ? ': ' + erros.join(' | ') : ''));

  // ---------------------------------------------------------------- o jogo
  const pend = await p.evaluate(() => localStorage.getItem('ff_edicoes_pendentes'));
  const g = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await g.route('https://api.github.com/**', r => r.abort());
  const errosJogo = []; g.on('pageerror', e => errosJogo.push(e.message));
  await g.goto('file://' + raiz + '/index.html');
  await g.evaluate((v) => localStorage.setItem('ff_edicoes_pendentes', v), pend);
  // 1) a cena da história toca no #dialogo com o tocador novo (fundo, entra, fala)
  await g.goto('file://' + raiz + '/index.html');
  await g.waitForFunction(() => window.FF && FF.Dialogo && FF.Assets, null, { timeout: 30000 });
  const j1 = await g.evaluate(async () => {
    const h = await FF.Assets.loadJSON('data/historia.json');
    const el = document.getElementById('dialogo');
    const prom = FF.Dialogo.show(h.capitulos[0].titulo, h.capitulos[0].antes, h);
    let fundo = null, caixa = false, escolha = 0;
    for (let i = 0; i < 400; i++) {   // (o capítulo 1 ficou mais longo em 15/12: resgate de Gohan)
      await new Promise(r => setTimeout(r, 60));
      caixa = caixa || !!el.querySelector('.ff-dlg-caixa.on');
      const ops = el.querySelectorAll('.ff-dlg-opcao');
      escolha = escolha || ops.length;
      if (caixa) { el.click(); el.click(); }
      if (escolha) break;
    }
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
    await prom;
    // (desde 15/12 o capítulo 1 começa com um fundo e a escolha inserida pode vir antes da 1ª fala: confere a caixa numa fala solta)
    if (!caixa) {
      const p2 = FF.Dialogo.show('', [{ quem: 'goku', texto: 'Teste da caixa' }], h);
      for (let i = 0; i < 40 && !caixa; i++) { await new Promise(r => setTimeout(r, 60)); caixa = !!el.querySelector('.ff-dlg-caixa.on'); }
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
      await p2;
    }
    return { aberto: el.classList.contains('open'), caixa, escolha, canvas: !!el.querySelector('canvas.ff-dlg-cena') };
  });
  ok(j1.canvas && j1.caixa && j1.escolha === 2 && !j1.aberto, 'jogo: a cena toca no #dialogo com o mesmo tocador (caixa de fala, escolha com 2 opções, Esc fecha)');
  // 2) a batalha editada
  await g.goto('file://' + raiz + '/index.html?batalha=saiyajin_02');
  await g.waitForTimeout(1500); await g.keyboard.press('Enter');
  await g.waitForFunction(() => window.FF && FF.battle && FF.battle.all && FF.battle.all.length >= 2, null, { timeout: 60000 }).catch(() => {});
  const j2 = await g.evaluate(async () => {
    const out = { fala: null, prof: FF.battle && FF.battle.enemies[0] && FF.battle.enemies[0].prof, titulo: FF.battle && FF.battle.def.titulo };
    for (let i = 0; i < 160; i++) { const bb = FF.battle; if (bb && bb.falaAtual) { out.fala = bb.falaAtual.texto; break; } await new Promise(r => setTimeout(r, 100)); }
    return out;
  });
  ok(j2.titulo === 'Teste do Estúdio' && j2.prof === 1 && j2.fala === 'Fala de teste!', 'jogo: batalha editada (título, Raditz no fundo, balão de abertura) ' + JSON.stringify(j2));
  ok(!errosJogo.length, 'sem erros no jogo' + (errosJogo.length ? ': ' + errosJogo.join(' | ') : ''));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
