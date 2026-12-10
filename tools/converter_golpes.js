// Fase 3 (10/12): converte os golpes antigos (roteiro em passos) dos arquivos data/characters/*.json para linha do
// tempo, do mesmo jeito que o Estúdio faz ao abrir e salvar (Golpes.abrirGolpe + montarGolpe): o que se vê no Estúdio
// passa a ser exatamente o que o jogo toca.
// Uso: node tools/converter_golpes.js [--so goku,raditz] [--saida /tmp/convertidos.json]
//      node tools/converter_golpes.js --aplicar /tmp/convertidos.json   (grava nos JSON; guarda os antigos em tools/backup/)
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };

function antigos(so) {
  const r = {};
  for (const f of fs.readdirSync(path.join(RAIZ, 'data/characters')).filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/characters', f), 'utf8')), pid = f.slice(0, -5);
    if (so && !so.includes(pid)) continue;
    for (const [gid, g] of Object.entries(d.golpes || {})) {
      const ro = g.roteiro;
      if (ro && !(ro.length === 1 && ro[0] && ro[0].linha)) (r[pid] = r[pid] || []).push(gid);
    }
  }
  return r;
}

if (process.argv.includes('--aplicar')) {
  const conv = JSON.parse(fs.readFileSync(arg('--aplicar'), 'utf8'));
  const marca = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  fs.mkdirSync(path.join(RAIZ, 'tools/backup'), { recursive: true });
  let n = 0;
  for (const [pid, golpes] of Object.entries(conv)) {
    const f = path.join(RAIZ, 'data/characters', pid + '.json'), txt = fs.readFileSync(f, 'utf8'), d = JSON.parse(txt);
    fs.writeFileSync(path.join(RAIZ, 'tools/backup', pid + '_antes_conversao_' + marca + '.json'), txt);
    for (const [gid, g] of Object.entries(golpes)) { d.golpes[gid] = g; n++; }
    fs.writeFileSync(f, JSON.stringify(d, null, 1) + '\n');
  }
  console.log('aplicado: ' + n + ' golpes');
  process.exit(0);
}

(async () => {
  const { chromium } = require('playwright');
  const so = arg('--so') ? arg('--so').split(',') : null, lista = antigos(so);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  // os golpes do arquivo, não as edições do usuário (golpes salvos, personagens e Inativos desses personagens)
  await ctx.addInitScript((pids) => {
    const limpa = (v) => { if (v) { pids.forEach(pid => { if (v.golpes) delete v.golpes[pid]; if (v.personagens) delete v.personagens[pid]; }); if (v.estadoGolpes) Object.keys(v.estadoGolpes).forEach(k => { if (pids.some(p => k.includes('"' + p + '"'))) delete v.estadoGolpes[k]; }); } return v; };
    let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { val = limpa(v); } });
  }, Object.keys(lista));
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + RAIZ + '/estudio.html?aba=golpes');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.palco && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
  const saida = {};
  for (const [pid, gids] of Object.entries(lista)) {
    for (const gid of gids) {
      const r = await p.evaluate(async ([pid, gid]) => {
        const G = FF.Estudio.Golpes;
        G.cfg.alvo = pid === 'raditz' ? 'goku' : 'raditz';
        await G.abrirGolpe(pid, gid);
        await new Promise(r => setTimeout(r, 150));
        const g = G.montarGolpe();
        return { g, forma: G.cfg.forma, dur: G.doc.linha.duracao };
      }, [pid, gid]);
      (saida[pid] = saida[pid] || {})[gid] = r.g;
      console.log(pid + '/' + gid + ' (forma ' + r.forma + ', ' + r.dur.toFixed(2) + ' s)');
    }
  }
  fs.writeFileSync(arg('--saida', '/tmp/convertidos.json'), JSON.stringify(saida));
  if (erros.length) console.log('ERROS: ' + erros.join(' | '));
  await b.close();
})();
