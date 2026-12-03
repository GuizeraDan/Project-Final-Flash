// 🔊 Teste do áudio (03/12): os sons não podem "acabar" depois de alguns minutos.
// Site (http): Web Audio — nenhum <audio> criado para efeitos, sons tocando ≤ MAX_VOZES, decodificados ≤ MAX_BUFFERS,
// som já pronto começa na hora (sem esperar), som pedido e chegando atrasado começa no ponto certo.
// file://: <audio> no máximo MAX_ELEM no total, mesmo tocando centenas de sons diferentes.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { spawn } = require('child_process');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const sons = fs.readdirSync(raiz + '/assets/audio').filter(f => /\.ogg$/.test(f)).map(f => f.replace(/\.ogg$/, ''));
  const porta = 8800 + Math.floor(Math.random() * 300);
  const srv = spawn('python3', ['-m', 'http.server', String(porta), '--bind', '127.0.0.1'], { cwd: raiz, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  try {
    // ---------- site ----------
    const p = await (await b.newContext()).newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto('http://127.0.0.1:' + porta + '/index.html');
    await p.waitForFunction(() => window.FF && FF.Audio, null, { timeout: 30000 });
    const r = await p.evaluate(async (sons) => {
      const A = FF.Audio, criados = [];
      const Orig = window.Audio; window.Audio = function (u) { const a = new Orig(u); criados.push(u); return a; };
      A.contexto(); await A._ctx.resume();
      // som pronto: começa na hora
      const nome = sons[0]; await A.buffer(nome).p;
      const s1 = A.play(nome); const naHora = !!s1._fonte;
      // 600 toques de 60 sons diferentes, bem rápido (como minutos de luta/Estúdio)
      for (let i = 0; i < 600; i++) A.play(sons[i % Math.min(60, sons.length)], 0.01);
      await new Promise(r => setTimeout(r, 2500));
      const est = A.estado();
      // som pedido antes de chegar: começa adiantado do atraso (fica no lugar certo da cena)
      A._buf.delete(sons[1]); const s2 = A.play(sons[1]); const pedido = A._ctx.currentTime;
      await A.buffer(sons[1]).p; await new Promise(r => setTimeout(r, 50));
      const atrasoCerto = !s2._fonte || Math.abs((s2._ini) - pedido) < 0.12;
      // loop para de verdade
      const parar = A.loop(sons[2], 0.01); await A.buffer(sons[2]).p; await new Promise(r => setTimeout(r, 50)); const tocandoLoop = A._ativos.length; parar(); const depois = A._ativos.length;
      window.Audio = Orig;
      return { naHora, est, criadosEfeitos: criados.filter(u => !/menu|selecao/.test(u)).length, atrasoCerto, loop: [tocandoLoop, depois] };
    }, sons);
    ok(r.est.webAudio && r.est.ctx === 'running', 'no site usa Web Audio (' + JSON.stringify(r.est) + ')');
    ok(r.naHora, 'som já baixado começa na hora');
    ok(r.criadosEfeitos === 0, 'nenhum <audio> criado para efeitos (' + r.criadosEfeitos + ')');
    ok(r.est.tocando <= FF_MAX(40) && r.est.buffers <= 260, 'sons tocando e guardados com limite');
    ok(r.atrasoCerto, 'som que chega atrasado começa no ponto certo');
    ok(r.loop[1] === r.loop[0] - 1, 'loop para (' + r.loop + ')');
    // depois do "estresse", um som novo ainda toca
    const aindaToca = await p.evaluate(async (n) => { const s = FF.Audio.play(n); await FF.Audio.buffer(n).p; await new Promise(r => setTimeout(r, 60)); return !!s._fonte; }, sons[3]);
    ok(aindaToca, 'depois de 600 sons, um som novo ainda toca');
    ok(!erros.length, 'sem erros de página (site)' + (erros.length ? ': ' + erros.join(' | ') : ''));
    // ---------- file:// ----------
    const q = await (await b.newContext()).newPage(); const erros2 = []; q.on('pageerror', e => erros2.push(e.message));
    await q.goto('file://' + raiz + '/index.html');
    await q.waitForFunction(() => window.FF && FF.Audio, null, { timeout: 30000 });
    const r2 = await q.evaluate(async (sons) => {
      const A = FF.Audio;
      for (let i = 0; i < 400; i++) A.play(sons[i % sons.length], 0.01);
      await new Promise(r => setTimeout(r, 1500));
      const n = Object.values(A.pool).reduce((s, l) => s + l.length, 0);
      return { webAudio: A.webAudio(), n, cont: A._nElem };
    }, sons);
    ok(!r2.webAudio, 'por file:// usa <audio>');
    ok(r2.n <= 48 && r2.n === r2.cont, 'por file:// no máximo 48 <audio> (' + JSON.stringify(r2) + ')');
    ok(!erros2.length, 'sem erros de página (file)' + (erros2.length ? ': ' + erros2.join(' | ') : ''));
  } finally { await b.close(); srv.kill(); }
  console.log(falhas ? 'FALHAS: ' + falhas : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
function FF_MAX(n) { return n; }
