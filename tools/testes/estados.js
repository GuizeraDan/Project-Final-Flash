// Portão da fase 5 (10/12): 🗂 tabela de estados. Para cada personagem (com as edições do usuário, como estão), cada
// estado (formas, buffs por cima da forma, Sparking) e cada ação, compara três respostas:
//   1) a tabela (FF.Estados.pose)   2) um lutador de verdade da luta (new FF.Fighter + setForm + buff/Fúria como a luta
//   aplica + idle/play)   3) a prévia da aba Personagens (novaPrevia)
// e confere a aba 🗂 Estados (células, clique leva para a prévia, trocar a animação do buff) e as 🎬 Cenas deste golpe.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=personagens');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Personagens && FF.Estudio.Personagens.doc && FF.Estados, null, { timeout: 40000 });
  let falhas = 0; const ok = (c, m) => { if (!c) falhas++; console.log((c ? 'ok: ' : 'FALHOU: ') + m); };
  const comparar = async (pg, so) => pg.evaluate(async (so) => {
    const P = FF.Estudio.Personagens, out = { casos: 0, dif: [], pers: [] };
    for (const pid of P.ids.filter(id => !so || so.includes(id))) {
      await P.selecionar(pid);
      const d = Object.assign({}, P.doc, { id: pid });
      await Promise.all(FF.Estados.spritesDe(d).map(id => FF.Assets.loadSprite(id).catch(() => null)));
      out.pers.push(pid);
      for (const es of FF.Estados.lista(d)) {
        // 2) lutador de verdade, como na luta
        let real;
        try {
          real = new FF.Fighter(d, 'heroi', 300, 500, 2.5);
          if (real.formId !== es.forma) real.setForm(es.forma);
          es.buffs.forEach(id => { const bd = (d.buffs || {})[id]; if (bd) { real.buffs[id] = Object.assign({ id }, bd, { turnos: bd.turnos || 3 }); real.refazerSprite(); } });
          if (es.sparking) real.rage = 100;
        } catch (e) { out.dif.push(pid + ' ' + es.id + ': lutador real não montou (' + e.message + ')'); continue; }
        for (const [acao] of FF.Estados.ACOES) {
          out.casos++;
          const t = FF.Estados.pose(d, es, acao);
          if (acao === 'parado') real.idle(); else real.play(acao);
          const nReal = real.anim.name;
          // 3) prévia de Personagens
          P.formaSel = es.forma; P.buffPrev = es.buffs[0] || ''; P.animSel = es.sparking && acao === 'parado' ? 'sparking' : acao; P._prev = null;
          const pv = P.novaPrevia();
          const nPrev = pv && pv.seq.length ? pv.seq[pv.seq.length - 1] : null;
          const tAnim = t.existe ? t.anim : null, rAnim = real.sprite.has(nReal) ? nReal : null;
          if (tAnim !== rAnim || (!es.sparking || acao === 'parado' ? tAnim !== nPrev : false)) out.dif.push(pid + ' · ' + es.nome + ' · ' + acao + ': tabela=' + tAnim + ' luta=' + rAnim + ' prévia=' + nPrev);
        }
      }
    }
    P.buffPrev = ''; P._prev = null;
    return out;
  }, so);
  const r = await comparar(p, null);
  ok(r.casos > 100 && !r.dif.length, 'tabela = luta = prévia em ' + r.casos + ' casos (' + r.pers.length + ' personagens)' + (r.dif.length ? '\n   ' + r.dif.slice(0, 12).join('\n   ') : ''));

  // aba 🗂 Estados: células, clique na prévia, trocar a animação do buff (camada) e voltar — com o Goku do arquivo
  // (o usuário tirou o Kaioken do Goku dele; aqui as edições dele no Goku ficam de fora)
  const ctx2 = await b.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx2.route('https://api.github.com/**', r => r.abort());
  await ctx2.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v && v.personagens) delete v.personagens.goku; val = v; } }); });
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => erros.push(e.message));
  await p2.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=personagens');
  await p2.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Personagens && FF.Estudio.Personagens.doc && FF.Estados, null, { timeout: 40000 });
  const r2 = await comparar(p2, ['goku']);
  ok(r2.casos >= 27 && !r2.dif.length, 'Goku do arquivo (formas + Kaioken + Sparking): tabela = luta = prévia em ' + r2.casos + ' casos' + (r2.dif.length ? '\n   ' + r2.dif.slice(0, 12).join('\n   ') : ''));
  const ui = await p2.evaluate(async () => {
    const P = FF.Estudio.Personagens;
    let pid = null;
    for (const id of P.ids) { await P.selecionar(id); if (Object.keys(P.doc.buffs || {}).length) { pid = id; break; } }
    if (!pid) return { semBuff: true };
    const bid = Object.keys(P.doc.buffs)[0];
    P.sub = 'estados'; P.renderTudo();
    await new Promise(r => setTimeout(r, 1500));
    const cels = document.querySelectorAll('.ep-estados td.ep-est-cel').length;
    const cols = document.querySelectorAll('.ep-estados tr:first-child th').length - 1;
    const herdadas = document.querySelectorAll('.ep-estados td.herdada').length;
    const td = document.querySelector('.ep-estados td[data-estado="buff:' + bid + '"][data-acao="dano1"]');
    td && td.click();
    const prev = { forma: P.formaSel, buff: P.buffPrev, anim: P.animSel };
    // camada do buff: troca "Dano 1" só no buff
    const b0 = JSON.stringify(P.doc.buffs[bid].animsBiblioteca || null);
    P.doc.buffs[bid].animsBiblioteca = Object.assign({}, P.doc.buffs[bid].animsBiblioteca, { dano1: { sprite: 'raditz', anim: Object.keys(FF.Assets.sprites.raditz ? FF.Assets.sprites.raditz.def.anims : {})[0] || 'parado' } });
    await FF.Assets.loadSprite('raditz').catch(() => null);
    const d = Object.assign({}, P.doc, { id: pid });
    const comBuff = FF.Estados.pose(d, { forma: FF.Fighter.formaInicial(d), buffs: [bid] }, 'dano1'), semBuff = FF.Estados.pose(d, { forma: FF.Fighter.formaInicial(d), buffs: [] }, 'dano1');
    if (b0 === 'null') delete P.doc.buffs[bid].animsBiblioteca; else P.doc.buffs[bid].animsBiblioteca = JSON.parse(b0);
    P.sujo = false;
    return { pid, cels, cols, herdadas, prev, bid, de: comBuff.de, mudou: comBuff.anim !== semBuff.anim, base: semBuff.de };
  });
  ok(!ui.semBuff, 'algum personagem com buff para testar a camada (' + ui.pid + ')');
  ok(ui.cels >= ui.cols * 9 && ui.cols >= 3, '🗂 Estados: ' + ui.cols + ' estados × 9 ações (' + ui.cels + ' células, ' + ui.herdadas + ' herdadas da forma)');
  ok(ui.prev.buff === ui.bid && ui.prev.anim === 'dano1', 'clicar na célula leva a prévia para o estado e a ação ' + JSON.stringify(ui.prev));
  ok(ui.de === 'buff' && ui.mudou && ui.base !== 'buff', 'animação trocada no buff vale só com o buff ligado (camada por cima da forma)');

  // 🎬 cenas deste golpe
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
  const cn = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes; G.sel = null; G.renderProps();
    const linhas = [...G.props.querySelectorAll('.es-cena-ligada')].map(l => l.textContent.replace(/\s+/g, ' ').trim());
    const bt = [...G.props.querySelectorAll('.es-cena-ligada button')].find(x => x.textContent === 'Abrir');
    G.sujo = false; bt.click();
    await new Promise(r => setTimeout(r, 400));
    return { linhas, aberto: G.doc && G.doc.origem.tipo, qual: G.doc && G.doc.origem.qual };
  });
  ok(cn.linhas.length >= 3 && cn.linhas.some(l => /^Entrada/.test(l)) && cn.linhas.some(l => /^Saída/.test(l)) && cn.linhas.some(l => /KO/.test(l)), '🎬 Cenas deste golpe: ' + cn.linhas.join(' | '));
  ok(cn.aberto === 'cena' && cn.qual === 'entrada', '"Abrir" leva direto para a cena de entrada do golpe');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + [...new Set(erros)].join(' | ') : ''));
  console.log(falhas ? falhas + ' falha(s)' : 'estados ok');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
