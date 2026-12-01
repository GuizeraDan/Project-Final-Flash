// Teste dos itens que estavam parciais nas 112 melhorias (021, 039, 042, 060, 067, 073, 077, 082).
// Uso: node tools/testes/parciais_112.js
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '..', '..');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) process.exitCode = 1; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites&sprite=bills&anim=Parado');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 30000 });
  await p.waitForTimeout(300);

  // 039
  const r39 = await p.evaluate(() => { const t = document.querySelector('.ess-props').innerText; const m = [...document.querySelectorAll('.ess-barra .es-menu')].find(x => /Recorte e atlas/.test(x.querySelector('summary').textContent)); return { loop: /Conferir o loop/.test(t), recorte: !!m && /Recorte no atlas/.test(m.querySelector('.es-menu-painel').textContent) }; });
  ok(r39.loop && r39.recorte, '039: "🔁 Conferir o loop" junto da animação; recorte/atlas no menu "Recorte e atlas" da barra');

  // 021 / 042 / 060 no editor de pixels
  await p.click('.ess-pixel'); await p.waitForSelector('.px-raiz'); await p.waitForTimeout(300);
  const r1 = await p.evaluate(async () => {
    const P = FF.EstudioPixel.aberto, S = P.S;
    S.trajeto = true; S.q[0] = Object.assign({}, S.q[0], { pontos: [[60, -20]] });   // disparo longe do desenho
    const btn = [...document.querySelectorAll('.px-raiz button')].find(x => /Conferir agora/.test(x.textContent)); btn.click();
    const conf = btn.nextElementSibling ? btn.parentElement.querySelector('.es-dica').textContent : '';
    const temOriginal = [...document.querySelectorAll('.px-raiz button')].some(x => /original deste quadro/.test(x.textContent));
    [...document.querySelectorAll('.px-raiz button')].find(x => /original deste quadro/.test(x.textContent)).click();
    const ref = S.ref && S.ref.tipo;
    S.selQ = new Set([0, 1]);
    return { conf, temOriginal, ref };
  });
  ok(/disparo do quadro 1 nasce/.test(r1.conf), '021: Conferir acusa o disparo longe do desenho ("' + r1.conf.slice(0, 70) + '")');
  ok(r1.ref === 'original', '042: referência "original deste quadro" sobreposta');
  // trecho
  await p.evaluate(() => [...document.querySelectorAll('.px-raiz button')].find(x => /Trecho dos marcados/.test(x.textContent)).click());
  await p.waitForSelector('.es-modal input'); await p.fill('.es-modal input', 'preparacao'); await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  await p.evaluate(async () => { const S = FF.EstudioPixel.aberto.S; S.q[0] = Object.assign({}, S.q[0], { pontos: null }); await FF.EstudioPixel.aberto.aplicar(false, true); });
  await p.waitForFunction(() => !document.querySelector('.px-raiz'), null, { timeout: 15000 });
  const r60 = await p.evaluate(() => { const a = FF.Estudio.Sprites.st.anim, salvo = FF.Edicoes.dados().sprites.bills.Parado; return { tags: a.tags, salvo: salvo && salvo.tags, chip: !!document.querySelector('.ess-tag') }; });
  ok(r60.tags && r60.tags[0].nome === 'preparacao' && r60.salvo && r60.salvo.length === 1 && r60.chip, '060: trecho nomeado salvo na animação e visível na tira');
  await p.evaluate(() => FF.Edicoes.set(['sprites', 'bills', 'Parado'], null));

  // 077: renomear uma animação do jogo → apelido + referências atualizadas
  const r77 = await p.evaluate(async () => {
    await FF.Estudio.Sprites.abrirSprite('gokubase', 'Special_Kamehameha_Chao_Frente', true);
    const antes = (await FF.EstudioUsos.buscar('gokubase', 'Special_Kamehameha_Chao_Frente')).length;
    setTimeout(() => { const i = document.querySelector('.es-modal input'); if (i) { i.value = 'Kame_Chao'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); } }, 150);
    const S = FF.Estudio.Sprites;
    await (S.renomearAnim ? S.renomearAnim('Special_Kamehameha_Chao_Frente') : null);
    await new Promise(r => setTimeout(r, 1500));
    const set = FF.Assets.sprites.gokubase;
    const al = (FF.Edicoes.dados().aliasAnim || {}).gokubase || {};
    const depois = (await FF.EstudioUsos.buscar('gokubase', 'Kame_Chao')).length;
    return { antes, depois, alias: al.Special_Kamehameha_Chao_Frente, velhoAcha: !!(set && set.anim('Special_Kamehameha_Chao_Frente')), novo: !!(set && set.anim('Kame_Chao')), temFn: !!S.renomearAnim };
  });
  ok(r77.temFn && r77.alias === 'Kame_Chao' && r77.velhoAcha && r77.novo, '077: renomear deixa o nome antigo como apelido (anim antiga ainda acha a nova)');
  ok(r77.depois >= r77.antes, '077: referências passaram para o nome novo (' + r77.antes + ' → ' + r77.depois + ')');

  // 073: lista de sons carrega mais ao rolar (sem parar em 400)
  const r73 = await p.evaluate(async () => {
    FF.Estudio.escolherSom('', () => {});
    await new Promise(r => setTimeout(r, 600));
    const l = document.querySelector('.es-sons-lista'), n0 = l.querySelectorAll('.es-som').length;
    for (let i = 0; i < 6; i++) { l.scrollTop = l.scrollHeight; await new Promise(r => setTimeout(r, 200)); }
    const n1 = l.querySelectorAll('.es-som').length, info = document.querySelector('.es-sons, .es-modal').innerText.match(/(\d+) som/);
    document.querySelectorAll('.es-modal').forEach(m => m._fechar && m._fechar());
    return { n0, n1, total: info ? +info[1] : 0 };
  });
  ok(r73.n0 <= 120 && (r73.n1 > r73.n0 || r73.total <= 120), '073: sons entram ao rolar (' + r73.n0 + ' → ' + r73.n1 + ' de ' + r73.total + ')');

  // 067 / 082 na aba Golpes
  await p.goto('file://' + RAIZ + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.waitForTimeout(300);
  const r67 = await p.evaluate(() => {
    const orig = Math.random, play = FF.Audio.play; let trocou = false;
    const G = FF.Estudio.Golpes;
    const vigia = setInterval(() => { if (Math.random !== orig || FF.Audio.play !== play) trocou = true; }, 0);
    G.irPara(1.2);
    const x1 = G.palco._b.semente; G.irPara(1.2); const x2 = G.palco._b.semente;
    clearInterval(vigia);
    const serv = G.palco._b.audio !== FF.Audio && G.palco._b.rndVisual !== Math.random;
    G.sel = null; G.renderProps();
    G.props.querySelectorAll('details').forEach(d => { d.open = true; });   // grupos do golpe começam fechados
    const ini = /Iniciativa/.test(G.props.innerText);
    return { trocou: trocou || Math.random !== orig || FF.Audio.play !== play, serv, det: x1 === x2, ini };
  });
  ok(!r67.trocou && r67.serv && r67.det, '067: palco passa áudio e sorteio visual como serviços (sem trocar Math.random/FF.Audio) e continua determinístico');
  ok(r67.ini, '082: campo "Iniciativa" explícito nas propriedades do golpe');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  // limpa o renomear de teste
  await p.evaluate(() => { FF.Edicoes.set(['aliasAnim', 'gokubase'], null); FF.Edicoes.set(['sprites', 'gokubase', 'Kame_Chao'], null); FF.Edicoes.set(['sprites', 'gokubase', 'Special_Kamehameha_Chao_Frente'], null); });
  await b.close();
})();
