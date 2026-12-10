// Fase 3 (10/12): compara cada golpe antigo (roteiro em passos, FF.Script) com a versão em linha do tempo
// (tools/converter_golpes.js) tocando os dois NA LUTA REAL. Mede duração, dano, contatos, ki, forma e buffs no fim e
// grava uma folha por golpe com fotos em 25/50/75% (em cima = antes, embaixo = depois).
// Uso: node tools/testes/comparar_conversao.js [--conv /tmp/convertidos.json] [--so goku,raditz] [--fotos /tmp/conv]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const conv = JSON.parse(fs.readFileSync(arg('--conv', '/tmp/convertidos.json'), 'utf8'));
const so = arg('--so') ? arg('--so').split(',') : null, FOTOS = arg('--fotos', '/tmp/conv');
fs.mkdirSync(FOTOS, { recursive: true });

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const linhas = []; let problemas = 0;
  for (const pid of Object.keys(conv).filter(p => !so || so.includes(p))) {
    for (const gid of Object.keys(conv[pid])) {
      const novo = conv[pid][gid];
      const parc = novo.requer && novo.requer.parceiro && novo.requer.parceiro.id;
      const alvo = pid === 'raditz' ? 'goku' : 'raditz';
      const herois = parc ? [pid, parc] : [pid];
      const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
      const erros = []; p.on('pageerror', e => erros.push(e.message));
      await p.addInitScript(([herois, alvo]) => {
        let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { val = { versao: v && v.versao, formato: v && v.formato }; } });
        const k = 'finalflash_save_v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.velocidade = 3; s.cenas = 'ligadas'; localStorage.setItem(k, JSON.stringify(s));
        sessionStorage.setItem('ff_livre_def', JSON.stringify({ id: 'livre', saga: 'livre', titulo: 'Conversão', cenario: 'campo', musica: 'tournament_theme', escala: 2.5,
          posicoes: { herois: herois.length > 1 ? [250, 150] : [170], inimigos: [915] }, herois, inimigos: [alvo], ajustes: {}, semente: 7, treino: { kiInf: true, cpuGuarda: 'nunca' } }));
      }, [herois, alvo]);
      const fotos = {};   // fotos da tela de verdade (o canvas do jogo não guarda o desenho entre quadros)
      await p.exposeFunction('ffFoto', async (k) => { try { fotos[k] = 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 60 })).toString('base64'); } catch (e) { /* nada */ } });
      await p.goto('file://' + RAIZ + '/index.html?livre=1');
      try { await p.waitForFunction(() => FF.battle && FF.battle.all && FF.battle.all.length && FF.battle.atual, null, { timeout: 30000 }); }
      catch (e) { console.log(pid + '/' + gid + ': a luta não abriu'); problemas++; await p.close(); continue; }
      const r = await p.evaluate(async ([pid, gid, novo]) => {
        const B = FF.battle, actor = B.all.find(f => f.isHero && f.id === pid) || B.all.find(f => f.isHero), target = B.all.find(f => !f.isHero);
        B.ui.chooseMove = () => new Promise(() => {}); B.ui.chooseTarget = () => new Promise(() => {});   // o turno fica parado; quem dispara é o teste
        const espera = (s) => new Promise(r => setTimeout(r, s * 1000));
        const forma = Object.keys(actor.def.formas).find(id => (actor.def.formas[id].golpes || []).includes(gid)) || actor.formId;
        const roda = async (move, marcas, tag) => {
          for (const f of B.all) { f.hp = f.hpMax; f.ki = f.kiMax; f.ko = false; f.koPendente = false; f.rage = 100; f.buffs = {}; if (f.escudosMax) f.escudos = f.escudosMax; f.quebrado = 0; f.atordoado = 0; f.boost = 0; if (f.refazerSprite) f.refazerSprite(); }
          if (actor.formId !== forma) actor.setForm(forma);
          if (move.mostrar && move.mostrar.buff) { const d = actor.def.buffs[move.mostrar.buff]; if (d) actor.buffs[move.mostrar.buff] = Object.assign({ id: move.mostrar.buff }, d); if (actor.refazerSprite) actor.refazerSprite(); }
          actor.idle(); target.idle(); await espera(0.4);
          const n0 = B.eventos.length, t0 = FF.Clock.t, hp0 = target.hp, ki0 = actor.ki, fotos = [];
          let vivo = true;
          (function olhar() { if (!vivo) return; const dt = FF.Clock.t - t0; while (marcas.length && dt >= marcas[0]) { marcas.shift(); const k = tag + fotos.length; fotos.push(k); window.ffFoto(k); } requestAnimationFrame(olhar); })();
          await B.execute(actor, target, JSON.parse(JSON.stringify(move)));
          vivo = false;
          const dur = FF.Clock.t - t0, ev = B.eventos.slice(n0).filter(e => e.tipo === 'contato');
          return { det: ev.map(e => [Math.round(e.dano), e.guarda || '-', e.qte || '-', 'esc' + e.escudos]), dur, contatos: ev.length, dano: hp0 - target.hp, ki: actor.ki - ki0, forma: actor.formId, buffs: Object.keys(actor.buffs).sort().join(','), fotos };
        };
        const velho = JSON.parse(JSON.stringify(actor.def.golpes[gid]));
        const a = await roda(velho, [], 'x'); const a2 = await roda(velho, [], 'y');   // 1ª volta só mede a duração
        const marcas = [0.25, 0.5, 0.75].map(k => k * a.dur);
        const antes = await roda(velho, marcas.slice(), 'a');
        const depois = await roda(novo, marcas.slice(), 'd');
        return { antes, depois, a, a2 };
      }, [pid, gid, novo]).catch(e => ({ erro: e.message }));
      if (r.erro) { console.log(pid + '/' + gid + ': ERRO ' + r.erro.slice(0, 160)); problemas++; await p.close(); continue; }
      // folha: 3 fotos de antes em cima, 3 de depois embaixo
      const png = await p.evaluate(async (f) => {
        const W = 384, H = 216, cv = document.createElement('canvas'); cv.width = W * 3; cv.height = H * 2 + 24; const g = cv.getContext('2d');
        g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
        const carrega = (u) => new Promise(r => { if (!u) return r(null); const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
        for (const [lin, lista] of [[0, f.antes], [1, f.depois]]) for (let i = 0; i < 3; i++) { const im = await carrega(lista[i]); if (im) g.drawImage(im, i * W, 24 + lin * H, W, H); }
        g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(f.titulo + '   (em cima: antes · embaixo: depois · 25% 50% 75%)', 8, 17);
        return cv.toDataURL('image/png');
      }, { antes: r.antes.fotos.map(k => fotos[k]), depois: r.depois.fotos.map(k => fotos[k]), titulo: pid + ' / ' + gid });
      fs.writeFileSync(path.join(FOTOS, pid + '_' + gid + '.png'), Buffer.from(png.split(',')[1], 'base64'));
      const A = r.antes, D = r.depois;
      const difDur = Math.abs(D.dur - A.dur), difDano = Math.abs(D.dano - A.dano) / Math.max(1, A.dano);
      const nota = [];
      if (difDur > 0.35) nota.push('duração ' + A.dur.toFixed(2) + ' → ' + D.dur.toFixed(2) + ' s');
      if (A.contatos !== D.contatos) nota.push('contatos ' + A.contatos + ' → ' + D.contatos);
      if (difDano > 0.2) nota.push('dano ' + Math.round(A.dano) + ' → ' + Math.round(D.dano));
      if (A.forma !== D.forma) nota.push('forma ' + A.forma + ' → ' + D.forma);
      if (A.buffs !== D.buffs) nota.push('buffs [' + A.buffs + '] → [' + D.buffs + ']');
      if (Math.abs(A.ki - D.ki) > 1) nota.push('ki ' + A.ki + ' → ' + D.ki);
      if (erros.length) nota.push('erros: ' + erros.join(' | ').slice(0, 120));
      if (nota.length) problemas++;
      const l = `${nota.length ? '⚠' : 'ok'} ${pid}/${gid}: ${A.dur.toFixed(2)}→${D.dur.toFixed(2)} s, ${A.contatos}→${D.contatos} contatos, dano ${Math.round(A.dano)}→${Math.round(D.dano)}${nota.length ? '  · ' + nota.join('; ') : ''}`;
      console.log(l); linhas.push(l); if (process.argv.includes('-v')) console.log('   velho1', JSON.stringify(r.a.det), '\n   velho2', JSON.stringify(r.a2.det), '\n   velho3', JSON.stringify(A.det), '\n   novo  ', JSON.stringify(D.det));
      await p.close();
    }
  }
  fs.writeFileSync(path.join(FOTOS, 'resumo.txt'), linhas.join('\n') + '\n');
  console.log(problemas ? problemas + ' golpe(s) com diferença' : 'todos iguais');
  await b.close();
})();
