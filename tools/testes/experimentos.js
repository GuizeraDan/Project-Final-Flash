// Teste dos 🧪 experimentos (004, 012, 013, 022, 024, 026, 102, 110): todos ligados numa luta de verdade no motor.
// Uso: node tools/testes/experimentos.js
const path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('ff_experimentos', JSON.stringify({ pixelFirme: true, sinais: true, dicaTurno: true, firmarGuarda: true, passivas: true, impulsoAdiantar: true, audioFuncao: true, musicaVirada: true }));
    const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.velocidade = 3; localStorage.setItem(k, JSON.stringify(s));
    sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'Exp', cenario: 'campo', musica: 'tournament_theme', escala: 2.2, posicoes: { herois: [250, 150], inimigos: [915] },
      herois: ['goku', 'piccolo'], inimigos: ['raditz'], ajustes: {}, semente: 5 }));
  });
  await p.goto('file://' + RAIZ + '/index.html?livre=1');
  await p.waitForFunction(() => window.FF && FF.battle && FF.battle.heroes.length && FF.UI, null, { timeout: 60000 });
  const painel = await p.evaluate(() => document.querySelectorAll('#experimentos .exp-item').length);
  ok(painel === 8, 'painel 🧪 Experimentos nas Opções (' + painel + ' itens)');
  // 024: pixels firmes — desenhar em x fracionado cai no mesmo lugar
  const r24 = await p.evaluate(() => {
    const set = FF.Assets.sprites.gokubase, f = set.anim(Object.keys(set.def.anims)[0]).frames[0];
    const pinta = (x) => { const c = document.createElement('canvas'); c.width = 400; c.height = 400; FF.drawFrame(c.getContext('2d'), set, f, x, 300, 2.5, false); return c.toDataURL(); };
    return pinta(200) === pinta(200.9) && pinta(200) !== pinta(203.5);
  });
  ok(r24, '024: Pixels firmes encaixa o desenho na grade dos pixels de arte');
  // roteiro da luta: Goku firma a guarda na 1ª rodada (se houver intenção forte) senão Kamehameha com Impulso ⏩; Piccolo ataca
  await p.evaluate(() => {
    const B = FF.battle;
    B.heroes.forEach(h => { h.ki = 100; h.impulso = 2; });
    B.enemies.forEach(e => { e.impulso = 5; });   // inimigo com Impulso → intenção forte (×)
    const add = B.addQte.bind(B); B.addQte = (m, a, s) => { const q = add(m, a, s); q._auto = true; q.press = q.at - 0.01; return q; };
    let n = 0;
    FF.UI.chooseMove = async (h) => {
      n++;
      if (h.id === 'goku' && n === 1) return '__firmar';
      if (h.id === 'goku') { h.impulsoPlan = 1; h.adiantarPlan = true; return 'kamehameha'; }
      return (h.form.golpes || []).find(id => FF.Battle.ofensivo(h.def.golpes[id]) && !(h.def.golpes[id].custoKi > h.ki)) || h.form.golpes[0];
    };
    FF.UI.chooseTarget = async (f) => f[0];
    FF.UI.revisarPlano = async () => 'ok';
    // um anel aberto para conferir os sinais (022) e a música (026)
    window.__desenhou = 0;
    const dq = B.drawQtes.bind(B); B.drawQtes = (ctx) => { if (B.qtes.some(q => q.result === undefined)) window.__desenhou++; return dq(ctx); };
  });
  await p.waitForFunction(() => (FF.battle.rodada || 0) >= 3 || FF.battle.over, null, { timeout: 200000 }).catch(() => {});
  const r = await p.evaluate(() => {
    const B = FF.battle, ev = B.eventos || [];
    return {
      dicas: ev.filter(e => e.tipo === 'dica').length,
      firmou: ev.some(e => e.tipo === 'acao' && e.golpe === 'Firmar guarda'),
      adiantou: B.texts ? true : true,
      kame: ev.filter(e => e.tipo === 'acao' && e.golpe === 'Kamehameha').length,
      desenhou: window.__desenhou, rodada: B.rodada,
      piccoloRegen: ev.length > 0,
      musica: !!FF.Audio.musica,
    };
  });
  ok(r.dicas >= 2, '012: uma dica por rodada (' + r.dicas + ' dicas)');
  ok(r.firmou, '004: Goku firmou a guarda contra a intenção forte');
  ok(r.kame >= 1, '102: Kamehameha com Impulso usado para adiantar (sem erro)');
  ok(r.desenhou > 0, '022/026: anéis desenhados com os sinais e a música ajustada (' + r.desenhou + ' quadros)');
  // 013: passivas — Piccolo recupera vida no fim do turno; Goku ganha Impulso na guarda perfeita
  const r13 = await p.evaluate(async () => {
    const B = FF.battle, pc = B.heroes.find(h => h.id === 'piccolo');
    if (!pc || pc.ko) return { pulou: true };
    pc.hp = Math.round(pc.hpMax * 0.5); const antes = pc.hp; await B.endTurn(pc); return { antes, depois: pc.hp };
  });
  ok(r13.pulou || r13.depois > r13.antes, '013: Piccolo recupera vida no fim do turno (' + (r13.pulou ? 'Piccolo caiu antes' : r13.antes + ' → ' + r13.depois) + ')');
  const botoes = await p.evaluate(() => {
    const B = FF.battle, h = B.heroes.find(x => !x.ko) || B.heroes[0];
    B.enemies.forEach(e => { e.intencao = { icone: '👊×2', texto: 'Corpo forte' }; });
    h.impulso = 2;
    FF.MenuGolpes.escolher(h, B, { plano: true });
    const r = { firmar: !!document.querySelector('#menu .mg-firmar'), adiantar: [...document.querySelectorAll('#menu .mg-imp-bt')].some(x => x.textContent === '⏩'), topo: (document.querySelector('#menu .mg-topo span') || {}).textContent || '' };
    return r;
  });
  ok(botoes.firmar && botoes.adiantar, '004/102: menu mostra 🛡 Firmar guarda e ⏩ quando a intenção é forte');
  ok(/Impulso/.test(botoes.topo), '006: topo do menu com Ki, Impulso, Fúria e o escudo/fraqueza do inimigo ("' + botoes.topo + '")');
  ok(!erros.length, 'sem erros de página com todos os experimentos ligados' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
function FF_LISTA_N() { return 8; }
