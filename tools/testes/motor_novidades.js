// 11/12: portão das novidades do motor e do Estúdio (pedido "o que falta para igualar Godot/Construct").
//  📈 curvas e pontos-chave (efeito cresce/some/gira com a curva), ➕ somar luz, ✨ partículas (aparecem, deterministas,
//  somem), 🎥 curva da câmera, 🧩 pedaços reutilizáveis (salvar, entrar no motor, mudar o pedaço muda todos, desmontar),
//  🧬 herança (variante segue o original, guarda só a diferença, ciclo não trava), 🕘 versões (GitHub simulado),
//  🐞 depurador (aparece no Testar na batalha, pausa e avança um quadro), 🎚 mixer (abaixa a música quando fala),
//  ⚡ HUD guardado também durante o Sparking, 🎓 guia passo a passo.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  // sem as edições do usuário que mexem no que o teste usa
  await ctx.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v) { if (v.golpes) delete v.golpes.goku; if (v.personagens) { delete v.personagens.goku; delete v.personagens.goku_var_t; } delete v.trechos; delete v.audio; } val = v; } }); });
  const p = await ctx.newPage();
  // GitHub simulado para o 🕘 Versões: 3 commits, dois com o golpe diferente
  const versoes = { c3: { dano: 99 }, c2: { dano: 99 }, c1: { dano: 10 } };
  await p.route('https://api.github.com/**', async (r) => {
    const u = r.request().url();
    const j = (o) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    if (/\/commits\?path=data%2Fedicoes%2Fgolpes\.js/.test(u)) return j(['c3', 'c2', 'c1'].map((s, i) => ({ sha: s, commit: { message: 'Estúdio ' + s, author: { date: new Date(2026, 11, 10 - i).toISOString() } } })));
    if (/\/commits\?/.test(u)) return j([]);
    const m = u.match(/contents\/data\/edicoes\/golpes\.js\?ref=(c\d)/);
    if (m) {
      const txt = 'window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, {"golpes": {"goku": {"kamehameha": ' + JSON.stringify(versoes[m[1]]) + '}}});\n';
      return j({ sha: 'b' + m[1], encoding: 'base64', content: Buffer.from(txt).toString('base64') });
    }
    return r.abort();
  });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) { falhas++; process.exitCode = 1; } };
  await p.goto('file://' + raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 60000 });

  // 📈 curvas
  const cv = await p.evaluate(() => ({ lin: FF.Curvas.aplicar('linear', 0.5), suave: FF.Curvas.aplicar('suave', 0.25), ent: FF.Curvas.aplicar('entrar', 0.5), salto: FF.Curvas.aplicar('salto', 1), elast: FF.Curvas.aplicar('elastico', 1), nomes: Object.keys(FF.Curvas.NOMES).length }));
  ok(cv.lin === 0.5 && cv.suave < 0.25 && cv.ent < 0.5 && Math.abs(cv.salto - 1) < 1e-6 && Math.abs(cv.elast - 1) < 1e-6 && cv.nomes >= 6, 'curvas (linear, suave, entrar, salto, elástico) ' + JSON.stringify(cv));
  const ch = await p.evaluate(() => {
    const K = [{ t: 0, escala: 0.5, alpha: 0 }, { t: 0.5, escala: 2 }, { t: 1, alpha: 0, rot: 90 }];
    return { a: FF.Chaves.valor(K, 'linear', 0), m: FF.Chaves.valor(K, 'linear', 0.25), f: FF.Chaves.valor(K, 'linear', 1), s: FF.Chaves.valor(K, 'entrar', 0.25) };
  });
  ok(ch.a.escala === 0.5 && Math.abs(ch.m.escala - 1.25) < 1e-6 && ch.f.escala === 2 && ch.f.rot === 90 && ch.s.escala < ch.m.escala, 'pontos-chave: interpola, repete o campo que falta, curva muda o meio ' + JSON.stringify(ch));

  // efeito com pontos-chave + somar luz no palco
  const ef = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes;
    const tr = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    tr.clipes = tr.clipes.filter(x => !/^tz/.test(x.id));
    tr.clipes.push({ id: 'tz1', tipo: 'efeito', fx: 'Explosao4', t: 0.1, d: 1, em: 'quem', mistura: 'aditivo', curva: 'linear', chaves: [{ t: 0, escala: 0.2 }, { t: 1, escala: 3 }] });
    tr.clipes.push({ id: 'tzp', tipo: 'particulas', t: 0.1, d: 0.5, qtd: 30, vida: 0.4, em: 'quem' });
    G.irPara(0.15); const B = G.palco._b;
    const e = B.fxList.find(x => x._clipe === 'tz1'), pa = B.fxList.find(x => x._clipe === 'tzp');
    const r = { e: !!e, mist: e && e.mistura, ch: !!(e && e.chaves), pa: !!pa };
    G.irPara(0.6); const B2 = G.palco._b; const e2 = B2.fxList.find(x => x._clipe === 'tz1'), pa2 = B2.fxList.find(x => x._clipe === 'tzp');
    r.k1 = e && FF.Chaves.valor(e.chaves, e.curva, 0.05).escala; r.k2 = e2 && FF.Chaves.agora(e2) && FF.Chaves.agora(e2).escala;
    r.n1 = pa2 && pa2.lista.length;
    G.irPara(0.6); const pa3 = G.palco._b.fxList.find(x => x._clipe === 'tzp'); r.n2 = pa3 && pa3.lista.length;
    G.irPara(1.6); r.fim = !G.palco._b.fxList.find(x => x._clipe === 'tzp');
    // inspetor: tabela de pontos-chave e emissor
    G.sel = 'tz1'; G.renderProps && G.renderProps();
    await new Promise(r2 => setTimeout(r2, 100));
    r.ui = !!document.querySelector('.es-chaves');
    G.sel = 'tzp'; G.renderProps && G.renderProps();
    await new Promise(r2 => setTimeout(r2, 100));
    r.uiP = !!document.querySelector('.es-part-pre, .es-part-presets') || /Partículas/.test(document.body.innerText);
    tr.clipes = tr.clipes.filter(x => !/^tz/.test(x.id));
    return r;
  });
  ok(ef.e && ef.mist === 'aditivo' && ef.ch, 'efeito leva os pontos-chave e o "somar luz" para o motor ' + JSON.stringify(ef));
  ok(ef.k2 > ef.k1, 'a escala cresce ao longo do clipe (' + ef.k1 + ' → ' + ef.k2 + ')');
  ok(ef.pa && ef.n1 > 0 && ef.n1 === ef.n2 && ef.fim, 'partículas aparecem, são iguais a cada vez (' + ef.n1 + '/' + ef.n2 + ') e somem no fim');
  ok(ef.ui && ef.uiP, 'inspetor mostra os pontos-chave e as opções das partículas');

  // 🧩 pedaço reutilizável
  const tc = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes;
    FF.Edicoes.dados().trechos = { pz: { nome: 'Pedaço de teste', duracao: 0.5, trilhas: [{ tipo: 'efeitos', clipes: [{ id: 'k1', tipo: 'efeito', fx: 'Explosao4', t: 0.1, d: 0.3 }] }] } };
    const tr = G.doc.linha.trilhas.find(t => t.tipo === 'tela') || G.doc.linha.trilhas[0];
    tr.clipes.push({ id: 'tt1', tipo: 'trecho', trecho: 'pz', t: 0.2 });
    G.irPara(0.35); const B = G.palco._b;
    const r = { dentro: !!B.fxList.find(x => String(x._clipe).startsWith('tt1__')) };
    r.dur = G.dur(tr.clipes.find(c => c.id === 'tt1'), tr);
    FF.Edicoes.dados().trechos.pz.trilhas[0].clipes[0].fx = 'Explosao1';
    G.irPara(0.36); const e = G.palco._b.fxList.find(x => String(x._clipe).startsWith('tt1__'));
    r.mudou = !!e;
    if (G.desmontarTrecho) { G.sel = 'tt1'; await G.desmontarTrecho(tr.clipes.find(c => c.id === 'tt1'), tr); }
    r.desmontado = !G.doc.linha.trilhas.some(t => t.clipes.some(c => c.tipo === 'trecho')) && G.doc.linha.trilhas.some(t => t.clipes.some(c => c.fx === 'Explosao1'));
    G.doc.linha.trilhas.forEach(t => { t.clipes = t.clipes.filter(c => c.id !== 'tt1' && !(c.fx === 'Explosao1' && /k1|tt1/.test(c.id))); });
    delete FF.Edicoes.dados().trechos;
    return r;
  });
  ok(tc.dentro && Math.abs(tc.dur - 0.5) < 1e-6, 'pedaço reutilizável entra no motor com a duração dele ' + JSON.stringify(tc));
  ok(tc.mudou, 'mudar o pedaço muda onde ele é usado');
  ok(tc.desmontado, '⤵ Desmontar troca o pedaço pelos clipes dele');

  // 🧬 herança
  const hz = await p.evaluate(async () => {
    const D = FF.Edicoes.dados();
    D.personagens = D.personagens || {};
    D.personagens.goku_var_t = { novo: true, def: { id: 'goku_var_t', nome: 'Goku Var', herdaDe: 'goku', golpes: {}, atributos: { forca: 777 } } };
    const v = await FF.Assets.loadCharacter('goku_var_t');
    const base = await FF.Assets.loadCharacter('goku');
    D.personagens.ciclo_a = { novo: true, def: { id: 'ciclo_a', nome: 'A', herdaDe: 'ciclo_b' } };
    D.personagens.ciclo_b = { novo: true, def: { id: 'ciclo_b', nome: 'B', herdaDe: 'ciclo_a' } };
    const t0 = Date.now(); const a = await Promise.race([FF.Assets.loadCharacter('ciclo_a'), new Promise(r => setTimeout(() => r('travou'), 3000))]);
    // dois herdeiros em paralelo não se atrapalham
    D.personagens.goku_var_u = { novo: true, def: { id: 'goku_var_u', nome: 'U', herdaDe: 'goku' } };
    const [x, y] = await Promise.all([FF.Assets.loadCharacter('goku_var_t'), FF.Assets.loadCharacter('goku_var_u')]);
    const r = { formas: Object.keys(v.formas || {}).length === Object.keys(base.formas || {}).length, golpes: Object.keys(v.golpes || {}).length >= Object.keys(base.golpes || {}).length, forca: v.atributos && v.atributos.forca, outro: v.atributos && base.atributos && Object.keys(base.atributos).every(k => k === 'forca' || v.atributos[k] === base.atributos[k]), familia: v.familia, ciclo: a !== 'travou', ms: Date.now() - t0, par: Object.keys(x.formas).length && Object.keys(y.formas).length && Object.keys(y.formas).length === Object.keys(base.formas).length };
    delete D.personagens.goku_var_t; delete D.personagens.goku_var_u; delete D.personagens.ciclo_a; delete D.personagens.ciclo_b;
    return r;
  });
  ok(hz.formas && hz.golpes && hz.forca === 777 && hz.outro, '🧬 variante herda formas/golpes e troca só o atributo dela ' + JSON.stringify(hz));
  ok(hz.ciclo, 'herança em ciclo (A → B → A) não trava');
  ok(hz.par, 'duas variantes carregadas juntas herdam certo');

  // 🕘 versões (GitHub simulado)
  const hs = await p.evaluate(async () => {
    FF.Edicoes.dados().golpes = FF.Edicoes.dados().golpes || {}; FF.Edicoes.dados().golpes.goku = { kamehameha: { dano: 50 } };
    const l = await FF.EstudioHistorico.versoes(['golpes', 'goku', 'kamehameha']);
    const m = FF.EstudioHistorico.abrir(['golpes', 'goku', 'kamehameha'], { titulo: 'teste' });
    await new Promise(r => setTimeout(r, 800));
    const r = { n: l.length, danos: l.map(x => x.valor && x.valor.dano), itens: document.querySelectorAll('.es-versoes-lista .es-item').length, restaurar: [...document.querySelectorAll('.es-versoes-ver button')].some(x => /Restaurar/.test(x.textContent)) };
    m.fechar(); delete FF.Edicoes.dados().golpes.goku;
    return r;
  });
  ok(hs.n === 2 && hs.danos.join() === '99,10' && hs.itens === 2 && hs.restaurar, '🕘 versões: só quando o item mudou (2 de 3 commits) e botão de restaurar ' + JSON.stringify(hs));

  // 🐞 depurador no Testar na batalha
  const dp = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes;
    if (!FF.EstudioDepurador) return { sem: true };
    G.naBatalha();
    for (let i = 0; i < 60 && !(document.querySelector('.es-depurador') && !document.querySelector('.es-depurador').hidden); i++) await new Promise(r => setTimeout(r, 100));
    const painel = document.querySelector('.es-depurador');
    const vis = !!painel && !painel.hidden;
    await new Promise(r => setTimeout(r, 400));
    FF.Clock.pausado = true; await new Promise(r => setTimeout(r, 150));
    const t1 = FF.Clock.t; await new Promise(r => setTimeout(r, 200)); const t2 = FF.Clock.t;
    FF.Clock.passos = 1; await new Promise(r => setTimeout(r, 150)); const t3 = FF.Clock.t;
    const lut = document.querySelectorAll('.es-dep-lut').length;
    FF.Clock.pausado = false;
    return { vis, parado: t1 === t2, passo: t3 > t2 && t3 - t2 < 0.05, lut };
  });
  ok(dp.vis && dp.lut >= 2, '🐞 depurador aparece no Testar na batalha com os lutadores ' + JSON.stringify(dp));
  ok(dp.parado && dp.passo, '⏸ pausa congela o relógio e ⏭ avança um quadro');
  await p.evaluate(async () => { const G = FF.Estudio.Golpes; if (G.palco.modo === 'batalha' && G.palco.pararBatalha) G.palco.pararBatalha(); FF.Clock.pausado = false; FF.Clock.lento = 1; });

  // 🎚 mixer
  const mx = await p.evaluate(async () => {
    const A = FF.Audio;
    FF.Edicoes.dados().audio = { musica: 50, abaixar: 60 };
    const m1 = A.mix('musica'), e1 = A.mix('efeitos');
    const mus = A.music('tournament_theme');
    const v0 = mus.volume;
    A.abaixarMusica(0.5);
    const v1 = mus.volume;
    const am = []; for (let i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, 200)); am.push(+mus.volume.toFixed(3)); }
    const v2 = Math.max(...am);   // (outra voz do palco pode baixar de novo depois: vale ter voltado)
    A.music(null); delete FF.Edicoes.dados().audio;
    // janela do mixer na aba Sons
    await FF.Estudio.abrir('sons');
    const bt = document.querySelector('.es-bt-mixer'); if (bt) bt.click();
    await new Promise(r => setTimeout(r, 200));
    const janela = document.querySelectorAll('.es-mixer input[type=range]').length;
    document.querySelector('.es-mixer') && document.querySelector('.es-mixer').closest('.es-modal, [role=dialog]')?.querySelector('.es-modal-fechar, [data-fechar], button[title*=Fechar]')?.click();
    return { am: am.join(' '), m1, e1, v0: +v0.toFixed(3), v1: +v1.toFixed(3), v2: +v2.toFixed(3), janela };
  });
  ok(mx.m1 === 0.5 && mx.e1 === 1, '🎚 mixer: música a 50%, efeitos intactos ' + JSON.stringify(mx));
  ok(mx.v1 < mx.v0 * 0.6 && Math.abs(mx.v2 - mx.v0) < 0.02, 'a música baixa enquanto fala e volta sozinha');
  ok(mx.janela === 4, 'janela 🎚 Mixer na aba Sons com 4 controles');
  await p.keyboard.press('Escape');

  // ⚡ HUD guardado no Sparking
  const hd = await p.evaluate(async () => {
    await FF.Assets.loadImage('assets/img/hud_moderno.png').catch(() => null);
    if (!(FF.HUD.img() && FF.HUD.img().width)) return { semImagem: true };
    const f = { def: { formas: { base: {} }, formaInicial: 'base', id: 'goku' }, formId: 'base', hp: 500, hpMax: 1000, ki: 3, kiMax: 7, rage: 100, rageCheia: true, nome: 'Goku', impulso: 2, buffs: {} };
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
    const t0 = FF.Clock.t;
    for (let i = 0; i < 20; i++) { FF.Clock.t = t0 + i / 120; FF.HUD.panelModerno(g, f, false, 420, 10); }   // 20 quadros em 1/6 s a 120 fps
    FF.Clock.t = t0;
    return { refeitos: f._hud && f._hud.refeitos };
  });
  ok(hd.semImagem || (hd.refeitos > 0 && hd.refeitos <= 6), '⚡ HUD no Sparking refaz no máximo 30×/s (' + hd.refeitos + ' de 20 quadros)');

  // 🎓 guia
  const gu = await p.evaluate(async () => {
    const bt = document.getElementById('es-guia');
    await FF.EstudioGuia.iniciar('golpe');
    await new Promise(r => setTimeout(r, 400));
    const b1 = !!document.querySelector('.es-tour-balao'), cab = (document.querySelector('.es-tour-cab') || {}).textContent;
    document.querySelector('.es-tour-balao .es-bt-ouro').click(); await new Promise(r => setTimeout(r, 400));
    const bur = document.querySelector('.es-tour-buraco'), vis = bur && bur.style.display !== 'none' && parseFloat(bur.style.width) > 20;
    const cab2 = (document.querySelector('.es-tour-cab') || {}).textContent;
    FF.EstudioGuia.sair();
    return { bt: !!bt, b1, cab, vis, cab2, saiu: !document.querySelector('.es-tour'), aba: FF.Estudio.ativa.id };
  });
  ok(gu.bt && gu.b1 && /1\//.test(gu.cab) && gu.vis && /2\//.test(gu.cab2) && gu.saiu && gu.aba === 'golpes', '🎓 guia: botão no topo, abre a aba, destaca o elemento, avança e sai ' + JSON.stringify(gu));

  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
})();
