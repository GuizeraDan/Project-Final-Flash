// Teste (03/12): 🧬 formas, transformações e períodos (aba Personagens + motor).
// Motor: forma desligada some do menu (golpe que transforma nela), forma inicial desligada cai na 1ª ligada,
// custo em Fúria, condição de vida/rodada, forma com duração em turnos, pose de vitória com animação de outro sprite.
// Estúdio: árvore 🧬 com cartões, ＋ Transformação cria a habilidade com cena (transformar no fim), golpe que ativa buff,
// aura e vitória pela biblioteca, ✅ ficha completa, ⧉ Criar variante (mesma família, habilidades junto), lista agrupada.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } });
  // não depende das edições do usuário no Goku (ele tirou a SSJ em 03/12)
  await ctx.addInitScript(() => {
    const limpa = (v) => { if (v) { if (v.personagens) { delete v.personagens.goku; delete v.personagens.goku_inicio; } if (v.golpes) delete v.golpes.goku; if (v.estadoGolpes) Object.keys(v.estadoGolpes).forEach(k => { if (/"goku"/.test(k)) delete v.estadoGolpes[k]; }); } return v; };
    ['FF_EDICOES', 'FF_EDICOES_BASE'].forEach(n => { let val; Object.defineProperty(window, n, { configurable: true, get() { return val; }, set(v) { val = limpa(v); } }); });
  });
  const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=personagens');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Personagens && FF.Estudio.Personagens.doc, null, { timeout: 40000 });
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  // ---------- motor ----------
  const pj = await p.context().newPage(); pj.on('pageerror', e => erros.push(e.message));
  await pj.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/index.html');
  await pj.waitForFunction(() => window.FF && FF.UI && FF.Assets && FF.Fighter, null, { timeout: 30000 });
  const m = await pj.evaluate(async () => {
    const d0 = await FF.Assets.loadCharacter('goku'); for (const f of Object.values(d0.formas)) await FF.Assets.loadSprite(f.sprite);
    const def = JSON.parse(JSON.stringify(d0));
    const r = {};
    const tf = Object.entries(def.golpes).find(([, g]) => FF.Battle.formaDestino(g) === 'ssj');
    r.destino = tf && tf[0];
    const f1 = new FF.Fighter(def, true); r.visivelLigada = FF.UI.visivel(f1, tf[1]);
    def.formas.ssj.desativada = true; const f2 = new FF.Fighter(def, true); r.visivelDesligada = FF.UI.visivel(f2, tf[1]);
    def.formaInicial = 'ssj'; const f3 = new FF.Fighter(def, true); r.inicial = f3.formId;
    const g = { custoFuria: 30, requer: { vidaAbaixo: 50 } };
    f3.rage = 10; r.semFuria = !!FF.UI.motivo(f3, g); f3.rage = 40; f3.hp = f3.hpMax; r.vidaCheia = !FF.UI.meets(f3, g.requer); f3.hp = f3.hpMax * 0.3; r.vidaBaixa = FF.UI.meets(f3, g.requer) && !FF.UI.motivo(f3, g);
    return r;
  });
  ok(m.destino && m.visivelLigada && !m.visivelDesligada, 'forma desligada: o golpe que transforma nela some do menu ' + JSON.stringify(m));
  ok(m.inicial === 'base', 'forma inicial desligada cai na 1ª ligada (' + m.inicial + ')');
  ok(m.semFuria && m.vidaCheia && m.vidaBaixa, 'custo em Fúria e condição de vida');
  // ---------- Estúdio: aba Formas ----------
  await p.evaluate(async () => { const P = FF.Estudio.Personagens; await P.selecionar('goku'); P.sub = 'formas'; P.formaSel = 'base'; P.renderTudo(); });
  const ui = await p.evaluate(() => ({ cards: document.querySelectorAll('.ept-card').length, setas: [...document.querySelectorAll('.ept-seta span')].map(e => e.textContent), forma: !!document.querySelector('.ept-transf, .ep-painel button.es-bt-ouro') }));
  ok(ui.cards >= 2 && ui.setas.some(t => /➜/.test(t)), 'árvore 🧬 com cartões e transformações ' + JSON.stringify(ui.setas));
  // desligar a forma pelo cartão
  await p.evaluate(() => { const ck = [...document.querySelectorAll('.ept-card')].find(c => /Super|ssj/i.test(c.title + c.textContent)).querySelector('input'); ck.checked = false; ck.onchange(); });
  ok(await p.evaluate(() => !!FF.Estudio.Personagens.doc.formas.ssj.desativada && document.querySelector('.ept-card.off') !== null), 'desligar forma pelo cartão');
  await p.evaluate(() => { const P = FF.Estudio.Personagens; delete P.doc.formas.ssj.desativada; P.renderPainel(); });
  // ＋ Transformação (diálogo)
  const antes = await p.evaluate(() => FF.Habilidades.listar('goku').length);
  await p.click('button:has-text("＋ Transformação")');
  await p.click('.es-modal button:has-text("Criar transformação")');
  const hab = await p.evaluate((n0) => { const l = FF.Habilidades.listar('goku'); const nov = l.filter(h => FF.Battle.formaDestino(h.golpe)); return { n: l.length - n0, destinos: nov.map(h => [h.forma, FF.Battle.formaDestino(h.golpe), h.golpe.custoKi || 0, h.golpe.tipo]) }; }, antes);
  ok(hab.n === 2 && hab.destinos.some(d => d[0] === 'base' && d[1] === 'ssj' && d[2] === 50) && hab.destinos.some(d => d[0] === 'ssj' && d[1] === 'base'), 'cria a transformação (50 ki) e a volta ' + JSON.stringify(hab));
  // a cena criada roda no motor e transforma
  const cena = await p.evaluate(async () => {
    const h = FF.Habilidades.listar('goku').find(x => x.forma === 'base' && FF.Battle.formaDestino(x.golpe) === 'ssj');
    const L = h.golpe.roteiro[0].linha; return { dur: L.duracao, acao: L.trilhas.find(t => t.tipo === 'acoes').clipes[0].passo.transformar, tela: L.trilhas.find(t => t.tipo === 'tela').clipes.map(c => c.tipo) };
  });
  ok(cena.acao === 'ssj' && cena.tela.includes('flash'), 'cena padrão: clarão + transformar ' + JSON.stringify(cena));
  // ---------- buffs ----------
  await p.evaluate(() => { const P = FF.Estudio.Personagens; P.sub = 'buffs'; P.buffSel = Object.keys(P.doc.buffs || {})[0]; P.renderTudo(); });
  ok(await p.evaluate(() => !!document.querySelector('[data-ep="aurabib"]') || !document.querySelector('[data-ep="aurafx"]')), 'aura do buff: botão da biblioteca completa');
  const nb = await p.evaluate(() => { const n0 = FF.Habilidades.listar('goku').length; const bt = [...document.querySelectorAll('button')].find(x => /Golpe que ativa/.test(x.textContent)); if (!bt) return -1; bt.click(); return FF.Habilidades.listar('goku').length - n0; });
  ok(nb === 1, 'golpe que ativa o buff criado');
  // ---------- vitória pela biblioteca + prévia ----------
  await p.evaluate(() => { const P = FF.Estudio.Personagens; P.sub = 'formas'; P.formaSel = 'base'; P.renderTudo(); document.querySelector('.ep-painel details:not([open])') ; });
  const vit = await p.evaluate(async () => {
    const P = FF.Estudio.Personagens, f = P.forma();
    f.vitoria = [{ anim: 'Parado', sprite: 'gokussj', duracao: 60 }];
    await FF.Assets.loadSprite('gokussj');
    P.animSel = 'vitoria'; P._prev = null; P.renderPainel(); P.quadro(0.016);
    return { bt: !!document.querySelector('[data-ep="vitsel"]'), set: P._prev && P._prev.set && P._prev.set.def && P._prev.set.def.id, seq: P._prev && P._prev.seq };
  });
  ok(vit.bt && vit.seq && vit.seq.length === 1, 'pose de vitória: 🎞 biblioteca e prévia com animação de outro sprite ' + JSON.stringify(vit));
  // ---------- ficha completa ----------
  await p.evaluate(() => { const P = FF.Estudio.Personagens; P.sub = 'atributos'; P.renderTudo(); });
  ok(await p.evaluate(() => document.querySelectorAll('.ept-check').length > 4), '✅ ficha completa na aba Atributos');
  // ---------- variante ----------
  await p.evaluate(() => FF.Estudio.Personagens.dialogoNovo('goku', { variante: true }));
  await p.waitForSelector('.es-modal [data-ep="criar"]');
  await p.evaluate(() => { const i = [...document.querySelectorAll('.es-modal input')].find(x => x.closest('.es-campo') && /Período/.test(x.closest('.es-campo').textContent)); i.value = 'Início'; i.oninput(); });
  await p.click('.es-modal [data-ep="criar"]');
  await p.waitForFunction(() => FF.Estudio.Personagens.pid !== 'goku', null, { timeout: 15000 });
  const v = await p.evaluate(() => { const P = FF.Estudio.Personagens; return { id: P.pid, nome: P.doc.nome, fam: P.doc.familia, per: P.doc.periodo, famOrig: P.docs.goku && P.docs.goku.familia, habs: FF.Habilidades.listar(P.pid).length, grupo: document.querySelector('.ep-fam') && document.querySelector('.ep-fam').textContent }; });
  ok(v.fam === 'goku' && v.per === 'Início' && /Início/.test(v.nome) && v.habs >= 3, 'variante na mesma família, com as habilidades ' + JSON.stringify(v));
  ok(v.grupo && /períodos/.test(v.grupo), 'lista agrupa os períodos (' + v.grupo + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
