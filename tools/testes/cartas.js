// 🃏 Cartas dos golpes e estilo do seletor (js/ui/cartas.js, js/ui/comando.js, js/estudio/cartas_ui.js — 11/12):
//  jogo: medalhões com os ícones do estilo, faixa com o nome e a contagem, leque de cartas com a pose automática,
//        carta bloqueada com o motivo, ←/→ nas cartas, clique escolhe o golpe; estilo editado (nome, cor, escala) vale na luta;
//        golpe.carta (pose escolhida) vale na carta.
//  Estúdio: "🃏 Carta do golpe" no inspetor (prévia, zoom grava golpe.carta, ↺ padrão tira) e a janela de estilo
//        (Salvar grava edicoes.interface.cartas e FF.Cartas.config passa a usar).
//  Não depende das edições do usuário: a seção "interface" é trocada pela do teste. Fotos: /tmp/cartas_jogo.png, /tmp/cartas_estilo.png
const { chromium } = require('playwright'); const path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) { falhas++; process.exitCode = 1; } };
  const estilo = (interf) => (cx) => cx.addInitScript((I) => {
    let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v) v.interface = JSON.parse(I); val = v; } });
    sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'T', cenario: 'campo', musica: 'tournament_theme', escala: 2.2, posicoes: { herois: [250, 150, 350], inimigos: [870] }, herois: ['goku', 'piccolo', 'krillin'], inimigos: ['raditz'], ajustes: { raditz: { hp: 99999 } } }));
  }, JSON.stringify(interf));
  const abrir = async (p, quem) => {
    await p.goto('file://' + RAIZ + '/index.html?livre=1');
    await p.waitForFunction(() => document.querySelector('#menu.oct.open [data-golpe]'), null, { timeout: 90000 });
    await p.waitForTimeout(600);
    const pt = await p.evaluate((q) => { const h = FF.battle.heroes.find(f => f.id === q), r = document.getElementById('tela').getBoundingClientRect(); return { x: r.left + h.x / FF.W * r.width, y: r.top + (h.y - 50) / FF.H * r.height }; }, quem);
    await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(700);
  };

  // ---------------------------------------------------------------- jogo, estilo padrão
  {
    const cx = await b.newContext({ viewport: { width: 1280, height: 720 } }); await estilo({})(cx);
    const p = await cx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await abrir(p, 'goku');
    const med = await p.evaluate(() => ({ icones: [...document.querySelectorAll('.oct-med canvas.ffc-icone')].length, meds: document.querySelectorAll('.oct-med').length, tam: document.querySelector('.oct-med:not(.sel)').getBoundingClientRect().width }));
    ok(med.meds >= 3 && med.icones === med.meds, 'medalhões desenhados com os ícones do estilo (' + med.icones + '/' + med.meds + ')');
    await p.evaluate(() => document.querySelector('.oct-med.mg-cat-energia').dispatchEvent(new PointerEvent('pointerenter')));
    await p.waitForTimeout(250);
    const faixa = await p.evaluate(() => ({ nome: document.querySelector('.oct-placa span').textContent, sub: document.querySelector('.oct-placa small').textContent }));
    ok(faixa.nome === 'Golpes de Ki' && /cartas?/.test(faixa.sub), 'faixa com o nome e a contagem (' + faixa.nome + ' · ' + faixa.sub + ')');
    await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
    const cartas = await p.evaluate(() => [...document.querySelectorAll('.oct-carta')].map(c => ({ sel: c.classList.contains('sel'), off: c.classList.contains('off'), veu: !!c.querySelector('.ffc-veu'), pose: c._arte && c._arte._pose, nome: c.querySelector('.ffc-nome').textContent, custo: c.querySelector('.ffc-custo b').textContent, dentro: (() => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })() })));
    await p.screenshot({ path: '/tmp/cartas_jogo.png' });
    ok(cartas.length >= 2 && cartas.filter(c => c.sel).length === 1, 'leque com ' + cartas.length + ' cartas e uma escolhida');
    ok(cartas.every(c => c.pose && c.pose.sprite && c.pose.anim), 'toda carta tem pose desenhada (' + cartas.map(c => c.pose && c.pose.anim).join(', ') + ')');
    const kame = cartas.find(c => /KAMEHAMEHA/i.test(c.nome) && !/SPARKING/i.test(c.nome));
    ok(kame && /Kamehameha/.test(kame.pose.anim) && kame.custo === '30', 'Kamehameha: pose automática do golpe e custo 30 (' + (kame && kame.pose.anim) + ')');
    ok(cartas.every(c => c.dentro), 'cartas dentro da tela');
    ok(cartas.filter(c => c.off).every(c => c.veu), 'carta bloqueada com véu e motivo');
    const s0 = cartas.findIndex(c => c.sel);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
    const s1 = await p.evaluate(() => [...document.querySelectorAll('.oct-carta')].findIndex(c => c.classList.contains('sel')));
    ok(s1 === (s0 + 1) % cartas.length, '→ passa para a próxima carta (' + s0 + ' → ' + s1 + ')');
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150);
    // golpe.carta: pose escolhida (troca na ficha e reabre)
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.evaluate(() => { const h = FF.battle.heroiNoMenu; h.def.golpes.kamehameha.carta = { sprite: 'gokubase', anim: 'Special_SpiritBomb', quadro: 2, zoom: 1.2 }; });
    await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
    const poseK = await p.evaluate(() => { const c = [...document.querySelectorAll('.oct-carta')].find(x => /^KAMEHAMEHA$/i.test(x.querySelector('.ffc-nome').firstChild.textContent.trim())); return c && c._arte._pose; });
    ok(poseK && poseK.anim === 'Special_SpiritBomb' && poseK.manual, 'golpe.carta escolhe a pose da carta (' + (poseK && poseK.anim) + ')');
    // clicar numa carta disponível escolhe o golpe (1 inimigo: o alvo vem sozinho)
    await p.evaluate(() => document.querySelector('.oct-carta:not(.bloq)').click());
    await p.waitForFunction(() => FF.battle.heroes.find(h => h.id === 'goku').planoIcone, null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !!FF.battle.heroes.find(h => h.id === 'goku').planoIcone), 'clique na carta escolhe o golpe (plano feito)');
    ok(!erros.length, 'sem erros (padrão)' + (erros.length ? ': ' + erros.join(' | ') : ''));
    await cx.close();
    // ---------------------------------------------------------------- jogo, estilo editado
    const cx2 = await b.newContext({ viewport: { width: 1280, height: 720 } }); await estilo({ cartas: { escala: 0.6, cats: { energia: { nome: 'Rajadas', a1: '#ff0000' } } } })(cx2);
    const p2 = await cx2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
    await abrir(p2, 'goku');
    await p2.evaluate(() => document.querySelector('.oct-med.mg-cat-energia').dispatchEvent(new PointerEvent('pointerenter')));
    await p2.waitForTimeout(250);
    const m2 = await p2.evaluate(() => ({ nome: document.querySelector('.oct-placa span').textContent, tam: document.querySelector('.oct-med:not(.sel)').getBoundingClientRect().width }));
    ok(m2.nome === 'Rajadas', 'nome da categoria editado aparece na faixa (' + m2.nome + ')');
    ok(Math.abs(m2.tam / med.tam - 0.75) < 0.06, 'escala 60% deixa os medalhões menores (' + Math.round(m2.tam) + ' px contra ' + Math.round(med.tam) + ')');
    await p2.keyboard.press('Enter'); await p2.waitForTimeout(800);
    const cor = await p2.evaluate(() => document.querySelector('.oct-carta').style.getPropertyValue('--ffc-a1'));
    ok(cor === '#ff0000', 'cor da categoria editada vale na carta (' + cor + ')');
    ok(!e2.length, 'sem erros (editado)' + (e2.length ? ': ' + e2.join(' | ') : ''));
    await cx2.close();
  }

  // ---------------------------------------------------------------- Estúdio
  {
    const cx = await b.newContext({ viewport: { width: 1600, height: 950 } }); await estilo({})(cx);
    const p = await cx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto('file://' + RAIZ + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
    await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
    await p.waitForTimeout(800);
    const g0 = await p.evaluate(() => { const g = document.querySelector('.es-carta-grupo'); if (g) g.open = true; return { tem: !!g, previa: !!(g && g.querySelector('.es-carta-previa .ffc-carta')) }; });
    ok(g0.tem && g0.previa, '🃏 Carta do golpe no inspetor, com a prévia');
    await p.waitForTimeout(800);
    const pose = await p.evaluate(() => { const c = document.querySelector('.es-carta-previa .ffc-carta'); return c && c._arte._pose; });
    ok(pose && /Kamehameha/.test(pose.anim), 'prévia usa a pose automática da cena (' + (pose && pose.anim) + ')');
    await p.evaluate(() => { const r = [...document.querySelectorAll('.es-carta-grupo .es-campo-faixa')].find(x => /Zoom/.test(x.textContent)); const i = r.querySelector('input'); i.value = 150; i.onchange(); });
    ok(await p.evaluate(() => FF.Estudio.Golpes.doc.golpe.carta && FF.Estudio.Golpes.doc.golpe.carta.zoom === 1.5), 'Zoom grava golpe.carta.zoom');
    await p.evaluate(() => [...document.querySelectorAll('.es-carta-grupo button')].find(x => /Carta padrão/.test(x.textContent)).click());
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => !FF.Estudio.Golpes.doc.golpe.carta), '↺ Carta padrão tira a carta própria');
    // janela de estilo
    await p.evaluate(() => FF.EstudioCartas.abrirEstilo());
    await p.waitForTimeout(1500);
    const j = await p.evaluate(() => ({ meds: document.querySelectorAll('.es-ce-med').length, cartas: document.querySelectorAll('.es-ce-cartas .ffc-carta').length, cats: document.querySelectorAll('.es-ce-campos details[data-cat]').length }));
    ok(j.meds === 7 && j.cartas === 2 && j.cats === 7, 'janela de estilo: 7 medalhões, cartas de exemplo e 7 categorias');
    await p.screenshot({ path: '/tmp/cartas_estilo.png' });
    await p.evaluate(() => { const r = [...document.querySelectorAll('.es-cartas-estilo .es-campo-faixa')].find(x => /Tamanho do menu/.test(x.textContent)); const i = r.querySelector('input'); i.value = 90; i.onchange(); });
    await p.evaluate(() => { const d = document.querySelector('.es-ce-campos details[data-cat="corpo"]'); d.open = true; const inp = d.querySelector('input[type=text]'); inp.value = 'Corpo a corpo!'; inp.onchange(); });
    await p.evaluate(() => [...document.querySelectorAll('.es-modal button')].find(x => /Salvar no jogo/.test(x.textContent)).click());
    await p.waitForTimeout(400);
    const salvo = await p.evaluate(() => ({ ed: (FF.Edicoes.dados().interface || {}).cartas, cfg: FF.Cartas.config() }));
    ok(salvo.ed && salvo.ed.escala === 0.9 && salvo.cfg.escala === 0.9 && salvo.cfg.cats.corpo.nome === 'Corpo a corpo!', 'Salvar grava interface.cartas e o estilo passa a valer (' + JSON.stringify(salvo.ed) + ')');
    ok(!erros.length, 'sem erros no Estúdio' + (erros.length ? ': ' + erros.join(' | ') : ''));
    await p.evaluate(() => { localStorage.removeItem('ff_edicoes_pendentes'); });
    await cx.close();
  }
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
})();
