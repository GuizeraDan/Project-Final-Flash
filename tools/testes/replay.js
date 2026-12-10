// 🎞 Replays pequenos para pegar regressões nas regras (melhoria 069).
// Cada cenário roda uma Batalha Livre com semente fixa (b.rnd), entradas fixas (toques e golpes) e grava os eventos de
// regra: escolha da IA, ação, contato (dano, guarda, crítico, escudos), escudo, quebra e o estado final.
// Uso:
//   node tools/testes/replay.js            confere todos os cenários contra tools/replays/<nome>.json
//   node tools/testes/replay.js --gravar   grava (ou regrava) os replays — faça isso só quando a mudança de regra é de propósito
//   node tools/testes/replay.js --so ko    só um cenário
// Um replay que diverge mostra o PRIMEIRO evento diferente.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..'), DIR = path.join(RAIZ, 'tools', 'replays');
const args = process.argv.slice(2), GRAVAR = args.includes('--gravar'), SO = args.includes('--so') ? args[args.indexOf('--so') + 1] : null;
const VERSAO_REGRAS = 2;   // 2 = 10/12: carga, buffs, rajadas e cartão desde 30/11; jogo sem as edições do usuário   // suba quando mudar as regras de propósito (e regrave)

// toques: para cada anel, 'p' = perfeito, 'b' = dentro da janela, '-' = não aperta (repete o padrão)
const CENARIOS = [
  { nome: 'contato_unico', herois: ['goku'], inimigos: ['raditz'], semente: 101, plano: [1], toques: 'p', turnos: 2 },
  { nome: 'dois_contatos_guarda', herois: ['goku'], inimigos: ['raditz'], semente: 202, plano: [1, 1], toques: 'b-p', turnos: 3 },
  { nome: 'projetil', herois: ['goku'], inimigos: ['raditz'], semente: 303, plano: [4, 3], toques: 'p', turnos: 3, ki: 100 },
  { nome: 'ko', herois: ['goku'], inimigos: ['raditz'], semente: 404, plano: [1], toques: 'p', turnos: 4, hpInimigos: 120 },
  { nome: 'velocidade_2x', herois: ['goku'], inimigos: ['raditz'], semente: 505, plano: [1, 4], toques: 'pb', turnos: 3, velocidade: 2 },
];

async function rodar(b, c) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(([c]) => {
    const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}');
    s.velocidade = c.velocidade || 3; s.cenas = 'ligadas'; localStorage.setItem(k, JSON.stringify(s));
    sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'Replay', cenario: 'campo', musica: 'tournament_theme', escala: 2.5,
      posicoes: { herois: [170], inimigos: [915] }, herois: c.herois, inimigos: c.inimigos, ajustes: {}, semente: c.semente }));
  }, [c]);
  // as regras não dependem das edições do usuário no Estúdio (nome, atributos, golpes salvos): o jogo sem elas
  await p.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { val = { versao: v && v.versao, formato: v && v.formato }; } }); });
  await p.goto('file://' + RAIZ + '/index.html?livre=1');
  await p.waitForFunction(() => window.FF && FF.battle && FF.battle.heroes.length, null, { timeout: 60000 });
  await p.evaluate(([c]) => {
    const b = FF.battle;
    if (c.hpInimigos) b.enemies.forEach(e => (e.hp = c.hpInimigos));
    if (c.ki) b.heroes.forEach(h => (h.ki = c.ki));
    // toques determinísticos: cada anel novo já nasce com o toque marcado (sem depender do tempo do navegador)
    let n = 0;
    const add = b.addQte.bind(b);
    b.addQte = (mode, alvo, inSec) => {
      const q = add(mode, alvo, inSec), t = c.toques[n++ % c.toques.length];
      q._auto = true;
      if (t === 'p') q.press = q.at - 0.01; else if (t === 'b') q.press = q.at - (FF.janela || 0.3) * 0.9;
      return q;
    };
  }, [c]);
  let k = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    const st = await p.evaluate(() => ({ fim: document.querySelector('#fim').classList.contains('open'), menu: document.querySelector('#menu').classList.contains('open'), alvos: document.querySelector('#menu').classList.contains('alvos'), rod: FF.battle.rodada || 0 }));
    if (st.fim || st.rod > c.turnos) break;
    if (st.alvos) await p.keyboard.press('Enter');
    else if (st.menu) {
      const mv = c.plano[Math.min(k, c.plano.length - 1)]; k++;
      await p.evaluate((mv) => { const gs = [...document.querySelectorAll('#menu [data-golpe]')]; const bt = gs[mv - 1]; if (bt && !bt.classList.contains('bloq')) bt.click(); else { const x = document.querySelector('#menu [data-golpe]:not(.bloq)'); x && x.click(); } }, mv);
    }
    await p.waitForTimeout(120);
  }
  const res = await p.evaluate(() => {
    const b = FF.battle, r2 = (v) => v == null ? v : Math.round(v * 10) / 10;
    const ev = (b.eventos || []).filter(e => ['ia', 'acao', 'contato', 'escudo', 'quebra'].includes(e.tipo)).map(e => {
      const o = { tipo: e.tipo, ator: e.ator, alvo: e.alvo };
      if (e.tipo === 'ia') o.golpe = e.golpe;
      if (e.tipo === 'acao') { o.golpe = e.golpe; o.impulso = e.impulso; }
      if (e.tipo === 'contato') { o.dano = r2(e.dano); o.guarda = e.guarda; o.qte = e.qte; o.escudos = e.escudos; }
      if (e.tipo === 'escudo') { o.tira = e.tira; o.resta = e.resta; }
      return o;
    });
    return { semente: b.semente, eventos: ev, final: b.all.map(f => ({ id: f.id, hp: Math.round(f.hp), ki: Math.round(f.ki), escudos: f.escudos, ko: !!f.ko })) };
  });
  await p.close();
  return Object.assign(res, { erros });
}

(async () => {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0;
  for (const c of CENARIOS.filter(x => !SO || x.nome === SO)) {
    const r = await rodar(b, c);
    const arq = path.join(DIR, c.nome + '.json');
    if (r.erros.length) { console.log('FALHOU', c.nome, '(erros na página: ' + r.erros.join(' | ') + ')'); falhas++; continue; }
    if (GRAVAR || !fs.existsSync(arq)) {
      fs.writeFileSync(arq, JSON.stringify({ versaoRegras: VERSAO_REGRAS, cenario: c, eventos: r.eventos, final: r.final }, null, 1));
      console.log('gravado:', c.nome, '(' + r.eventos.length + ' eventos)');
      continue;
    }
    const ref = JSON.parse(fs.readFileSync(arq, 'utf8'));
    if (ref.versaoRegras !== VERSAO_REGRAS) { console.log('AVISO', c.nome, 'replay de outra versão das regras: regrave com --gravar'); continue; }
    const n = Math.max(ref.eventos.length, r.eventos.length);
    let dif = -1;
    for (let i = 0; i < n; i++) if (JSON.stringify(ref.eventos[i]) !== JSON.stringify(r.eventos[i])) { dif = i; break; }
    const finalIgual = JSON.stringify(ref.final) === JSON.stringify(r.final);
    if (dif < 0 && finalIgual) console.log('ok:', c.nome, '(' + r.eventos.length + ' eventos iguais)');
    else {
      falhas++;
      console.log('FALHOU:', c.nome, dif >= 0 ? 'primeiro evento diferente: #' + dif : 'estado final diferente');
      if (dif >= 0) { console.log('   esperado:', JSON.stringify(ref.eventos[dif])); console.log('   veio:    ', JSON.stringify(r.eventos[dif])); }
      else { console.log('   esperado:', JSON.stringify(ref.final)); console.log('   veio:    ', JSON.stringify(r.final)); }
    }
  }
  await b.close();
  process.exitCode = falhas ? 1 : 0;
})();
