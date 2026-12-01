// ⏱ Ritmo, encontro de equipe e paridade clássico × planejado (melhorias 016, 111, 091) → docs/RITMO.md
// Lutas inteiras no motor real, sem clicar: o menu escolhe o golpe ofensivo mais forte que dá para pagar (senão carrega
// Ki), alvo = o primeiro, toques sempre dentro da janela. Mede rodadas, tempo de jogo, espera do comando ao 1º contato e
// quanto de cada luta é espera. Paridade: o mesmo cenário nos dois modos de turno, com a mesma semente.
// Uso: node tools/testes/ritmo.js [--rapido]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..');
const RAPIDO = process.argv.includes('--rapido');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

const CENARIOS = [
  { so: true, nome: '1×1 Goku × Raditz', herois: ['goku'], inimigos: ['raditz'], semente: 11 },
  { so: true, nome: 'Equipe 3×3 (111)', herois: ['goku', 'piccolo', 'krillin'], inimigos: ['raditz', 'nappa', 'saibaman'], semente: 22 },
  { nome: 'Paridade — planejado', herois: ['goku'], inimigos: ['raditz'], semente: 33, paridade: 'planejado' },
  { nome: 'Paridade — clássico', herois: ['goku'], inimigos: ['raditz'], semente: 33, paridade: 'classico', classico: true },
];

async function lutar(b, c) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(([c]) => {
    const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.velocidade = 3; localStorage.setItem(k, JSON.stringify(s));
    const n = c.herois.length, m = c.inimigos.length;
    const posH = { 1: [170], 2: [250, 150], 3: [250, 150, 350] }[n], posI = { 1: [915], 2: [870, 990], 3: [820, 930, 1020] }[m];
    sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'Ritmo', cenario: 'campo', musica: 'tournament_theme', escala: n === 1 && m === 1 ? 2.5 : 2.2,
      posicoes: { herois: posH, inimigos: posI }, herois: c.herois, inimigos: c.inimigos, ajustes: {}, semente: c.semente, turnoClassico: !!c.classico }));
  }, [c]);
  await p.goto('file://' + RAIZ + '/index.html?livre=1');
  await p.waitForFunction(() => window.FF && FF.battle && FF.battle.heroes.length && FF.UI, null, { timeout: 60000 });
  await p.evaluate(() => {
    const B = FF.battle;
    const add = B.addQte.bind(B);
    B.addQte = (mode, alvo, inSec) => { const q = add(mode, alvo, inSec); q._auto = true; q.press = q.at - (FF.janela || 0.3) * 0.5; return q; };
    FF.UI.chooseMove = async (h) => {
      const ids = (h.form.golpes || []).filter(id => !FF.Battle.causaInvalida(h, id, h.def.golpes[id]));
      const of = ids.filter(id => FF.Battle.ofensivo(h.def.golpes[id])).sort((a, b) => ((h.def.golpes[b].poder || 1) - (h.def.golpes[a].poder || 1)));
      return of[0] || ids.find(id => /carregar/i.test(id)) || ids[0];
    };
    FF.UI.chooseTarget = async (foes) => foes[0];
    FF.UI.revisarPlano = async () => 'ok';
  });
  const t0 = Date.now();
  await p.waitForFunction(() => FF.battle.over || (FF.battle.rodada || 0) > 30, null, { timeout: RAPIDO ? 240000 : 420000 }).catch(() => {});
  const r = await p.evaluate(() => {
    const B = FF.battle, ev = B.eventos || [];
    const esperas = [];
    ev.forEach((e, i) => { if (e.tipo !== 'acao' || !e.alvo) return; const c = ev.slice(i + 1).find(x => x.tipo === 'contato' && x.ator === e.ator); const prox = ev.slice(i + 1).find(x => x.tipo === 'acao'); if (c && (!prox || c.t <= prox.t)) esperas.push(c.t - e.t); });
    const contatos = ev.filter(e => e.tipo === 'contato');
    const danoHeroi = contatos.filter(e => B.heroes.some(h => h.nome === e.ator) && e.dano > 0).map(e => e.dano);
    const m = (l) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
    return { venceu: B.heroes.some(h => !h.ko) && B.enemies.every(e => e.ko), acabou: !!B.over, rodadas: B.rodada || 0, tempoJogo: +FF.Clock.t.toFixed(1),
      esperaMedia: +m(esperas).toFixed(2), esperaMax: +Math.max(0, ...esperas).toFixed(2), acoes: ev.filter(e => e.tipo === 'acao').length, contatos: contatos.length,
      danoMedioHeroi: +m(danoHeroi).toFixed(1), primeiroGolpe: (ev.find(e => e.tipo === 'acao' && B.heroes.some(h => h.nome === e.ator)) || {}).golpe || null,
      kiFinal: B.heroes.map(h => Math.round(h.ki)), semente: B.semente,
      porGolpe: (() => { const o = {}; contatos.filter(e => B.heroes.some(h => h.nome === e.ator) && e.dano > 0 && !e.guarda).forEach(e => { (o[e.golpe] = o[e.golpe] || []).push(e.dano); }); Object.keys(o).forEach(k => { const l = o[k]; o[k] = { n: l.length, media: +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) }; }); return o; })() };
  });
  await p.close();
  return Object.assign(r, { erros, segReais: Math.round((Date.now() - t0) / 1000) });
}

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const res = [];
  for (const c of CENARIOS.filter(x => !(process.argv.includes('--paridade') && x.so))) { const r = await lutar(b, c); res.push([c, r]); console.log(c.nome + ': ' + JSON.stringify(r)); ok(!r.erros.length, c.nome + ' sem erros de página' + (r.erros.length ? ': ' + r.erros.join(' | ') : '')); ok(r.acabou, c.nome + ' terminou (' + r.rodadas + ' rodadas)'); }
  await b.close();
  const P = res.find(x => x[0].paridade === 'planejado'), C = res.find(x => x[0].paridade === 'classico');
  // compara golpe a golpe (a mistura de golpes muda com o Ki de cada modo; a regra é por golpe)
  const par = P && C ? (() => { const comuns = Object.keys(P[1].porGolpe).filter(k => C[1].porGolpe[k]); const raz = comuns.map(k => P[1].porGolpe[k].media / C[1].porGolpe[k].media); return { mesmoGolpe: P[1].primeiroGolpe === C[1].primeiroGolpe, comuns, danoRazao: raz.length ? +(raz.reduce((a, b) => a + b, 0) / raz.length).toFixed(2) : null, detalhe: comuns.map(k => k + ': ' + P[1].porGolpe[k].media + ' × ' + C[1].porGolpe[k].media).join(' · ') }; })() : null;
  if (par) ok(par.mesmoGolpe && par.danoRazao > 0.85 && par.danoRazao < 1.15, '091: clássico e planejado usam a mesma regra (mesmo 1º golpe; dano por contato do mesmo golpe ×' + par.danoRazao + ' — ' + par.detalhe + ')');
  const L = ['# Ritmo das lutas (016, 111) e paridade dos modos (091)', '', 'Gerado por `node tools/testes/ritmo.js` em ' + new Date().toISOString().slice(0, 10) + '. Lutas automáticas no motor real (golpe mais forte que dá para pagar, toques sempre dentro da janela, velocidade 3×). Tempo de jogo em segundos de jogo (a 1× é o tempo real).', '',
    '| Cenário | Resultado | Rodadas | Tempo de jogo | Ações | Espera média do comando ao 1º contato | Pior espera |', '|---|---|---|---|---|---|---|'];
  res.forEach(([c, r]) => L.push('| ' + c.nome + ' | ' + (r.acabou ? (r.venceu ? 'vitória' : 'derrota') : 'não terminou') + ' | ' + r.rodadas + ' | ' + String(r.tempoJogo).replace('.', ',') + ' s | ' + r.acoes + ' | ' + String(r.esperaMedia).replace('.', ',') + ' s | ' + String(r.esperaMax).replace('.', ',') + ' s |'));
  L.push('', par ? '**Paridade (091):** mesmo primeiro golpe nos dois modos: ' + (par.mesmoGolpe ? 'sim' : 'NÃO') + '; dano por contato do MESMO golpe (sem guarda), planejado ÷ clássico = ' + String(par.danoRazao).replace('.', ',') + ' (1 = igual) — ' + par.detalhe + '. A mistura de golpes muda entre os modos porque o Ki é gasto em ordens diferentes.' : '', '',
    'O que olhar: espera média acima de ~2,5 s por ação começa a cansar na repetição (cartão + entrada da cena + aproximação); luta 1×1 acima de ~12 rodadas fica longa; no 3×3 confira se as rodadas não se arrastam pela soma das esperas.');
  fs.writeFileSync(path.join(RAIZ, 'docs', 'RITMO.md'), L.join('\n') + '\n');
  console.log('docs/RITMO.md gravado');
})();
