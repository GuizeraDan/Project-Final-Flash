// 🎲 Simular uma rodada completa com o resolvedor real da batalha (melhoria 106).
// Cenários salvos aqui mesmo (estado inicial: iniciativa, Ki, Impulso, escudos e planos). O menu e o alvo são respondidos
// pelo cenário (sem clicar), a CPU usa o golpe fixo do treino, e a rodada roda inteira no motor do jogo.
// Uso: node tools/testes/rodada.js [--so <nome>]
const path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..');
const SO = process.argv.includes('--so') ? process.argv[process.argv.indexOf('--so') + 1] : null;
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const CENARIOS = [
  { nome: 'quebra_antes_do_chefe', descricao: 'Goku é mais rápido e quebra o último escudo: Raditz perde a vez nesta rodada',
    herois: ['goku'], inimigos: ['raditz'], estado: { goku: { ki: 100, velocidade: 50 }, raditz: { escudos: 1 } }, planos: { goku: 'kamehameha' }, cpu: 'combo',
    conferir: (r) => [[r.ordemQuebra >= 0 && (r.acaoChefe < 0 || r.acaoChefe > r.ordemQuebra) && !r.chefeAgiu, 'quebra antes da vez do chefe e o chefe não age (quebra em #' + r.ordemQuebra + ', ação do chefe ' + r.acaoChefe + ')']] },
  { nome: 'quebra_depois_do_chefe', descricao: 'Raditz é mais rápido: age antes e só depois é quebrado',
    herois: ['goku'], inimigos: ['raditz'], estado: { goku: { ki: 100 }, raditz: { escudos: 1, velocidade: 60 } }, planos: { goku: 'kamehameha' }, cpu: 'combo',
    conferir: (r) => [[r.acaoChefe >= 0 && r.ordemQuebra > r.acaoChefe, 'o chefe age primeiro e a quebra vem depois (ação #' + r.acaoChefe + ', quebra #' + r.ordemQuebra + ')']] },
  { nome: 'parceiro_cai_com_impulso', descricao: 'Goku reserva Impulso para o Sparking com Piccolo; Piccolo cai antes: o golpe é trocado e o Impulso não é gasto',
    herois: ['goku', 'piccolo'], inimigos: ['raditz'], estado: { goku: { ki: 100, impulso: 2, velocidade: 1 }, piccolo: { hp: 1, ki: 100, velocidade: 1 }, raditz: { velocidade: 90 } },
    planos: { goku: 'sparking_goku_piccolo', piccolo: 'carregar_ki' }, impulso: { goku: 1 }, cpu: 'combo', alvoCpu: 'piccolo',
    conferir: (r) => [[r.substituicao, 'plano trocado (' + (r.substTxt || 'sem evento') + ')'], [r.impulsoGoku >= 2, 'Impulso reservado não foi gasto (tinha 2, ficou ' + r.impulsoGoku + ' — o ganho normal do turno continua)'], [r.substPara !== 'combo_kaioken', 'o golpe trocado aparece no estado atual (' + r.substPara + ')']] },
];

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const c of CENARIOS.filter(x => !SO || x.nome === SO)) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(([c]) => {
      const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.velocidade = 3; localStorage.setItem(k, JSON.stringify(s));
      const n = c.herois.length, posH = { 1: [170], 2: [250, 150], 3: [250, 150, 350] }[n];
      sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'treino', saga: 'treino', titulo: 'Rodada', cenario: 'campo', musica: 'tournament_theme', escala: 2.2, posicoes: { herois: posH, inimigos: [915] },
        herois: c.herois, inimigos: c.inimigos, ajustes: {}, semente: 7, treino: { cpuAcao: 'normal', cpuGuarda: 'nunca', vida: 'nenhum', kiInf: false, furia: false, cpuGolpe: c.cpu } }));
      // respostas do cenário no lugar do menu e da escolha de alvo (o motor é o mesmo)
      window.__cen = c;
    }, [c]);
    await p.goto('file://' + RAIZ + '/index.html?livre=1');
    await p.waitForFunction(() => window.FF && FF.battle && FF.battle.heroes.length && FF.UI, null, { timeout: 60000 });
    await p.evaluate(() => {
      const c = window.__cen, B = FF.battle;
      B.all.forEach(f => { const e = c.estado[f.id]; if (!e) return; if (e.ki != null) f.ki = e.ki; if (e.hp != null) f.hp = e.hp; if (e.impulso != null) f.impulso = e.impulso; if (e.escudos != null) f.escudos = e.escudos; if (e.velocidade != null) { const st = f.stat.bind(f); f.stat = (k) => k === 'velocidade' ? e.velocidade : st(k); } });
      FF.UI.chooseMove = async (h) => { h.impulsoPlan = (c.impulso || {})[h.id] || 0; return c.planos[h.id] || (h.form.golpes || [])[0]; };
      FF.UI.chooseTarget = async (foes) => foes[0];
      FF.UI.revisarPlano = async () => 'ok';
      if (c.alvoCpu) B.alvoInimigo = () => B.all.find(f => f.id === c.alvoCpu && !f.ko) || B.heroes.find(f => !f.ko);
    });
    await p.waitForFunction(() => (FF.battle.rodada || 0) >= 2 || FF.battle.over, null, { timeout: 200000 });
    const r = await p.evaluate(() => {
      const B = FF.battle, ev = (B.eventos || []).filter(e => true);
      const r1 = ev;   // a rodada 1 inteira (paramos na 2ª)
      const idx = (f) => r1.findIndex(f);
      const chefe = B.enemies[0].nome;
      const quebra = idx(e => e.tipo === 'quebra'), acao = idx(e => e.tipo === 'acao' && e.ator === chefe);
      const sub = r1.find(e => e.tipo === 'substituicao');
      return { ordemQuebra: quebra, acaoChefe: acao, chefeAgiu: acao >= 0 && (quebra < 0 || acao < quebra), substituicao: !!sub, substTxt: sub ? JSON.stringify(sub).slice(0, 120) : null, substPara: sub ? sub.para : null,
        impulsoGoku: (B.all.find(f => f.id === 'goku') || {}).impulso, tipos: r1.map(e => e.tipo + (e.ator ? ':' + e.ator : '')).join(' ') };
    });
    console.log('— ' + c.nome + ': ' + c.descricao);
    c.conferir(r).forEach(([v, m]) => ok(v, m));
    if (process.exitCode) console.log('   eventos:', r.tipos);
    ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
    await p.close();
  }
  await b.close();
})();
