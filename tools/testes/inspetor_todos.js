// Portão da fase 4 (10/12): abre TODOS os golpes salvos (arquivos + edições do usuário, como estão) no Estúdio,
// seleciona cada clipe nos modos simples e completo e confere que o golpe continua idêntico (o inspetor gerado pelo
// esquema não grava nada só por abrir) e que nenhum clipe dá erro.
// Uso: node tools/testes/inspetor_todos.js [--so goku,raditz]
const { chromium } = require('playwright');
const path = require('path');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.palco && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
  const so = arg('--so') ? arg('--so').split(',') : null;
  const pids = await p.evaluate((so) => FF.Assets.listaPersonagens().filter(id => !so || so.includes(id)), so);
  let golpes = 0, clipes = 0; const problemas = [];
  for (const pid of pids) {
    const r = await p.evaluate(async (pid) => {
      const G = FF.Estudio.Golpes, E = FF.Estudio, out = { golpes: 0, clipes: 0, mudou: [], erros: [] };
      try { await G.aplicarCfg(Object.assign({}, G.cfg, { atacante: pid, forma: null, alvo: pid === 'raditz' ? 'goku' : 'raditz' })); } catch (e) { out.erros.push(pid + ': ' + e.message); return out; }
      const def = G.defs[pid];
      if (!def) return out;
      for (const gid of Object.keys(def.golpes || {})) {
        try { await G.abrirGolpe(pid, gid); } catch (e) { out.erros.push(gid + ': ' + e.message); continue; }
        if (!G.doc) continue;
        out.golpes++;
        const antes = JSON.stringify(G.montarGolpe());
        for (const modo of ['simples', 'completo']) {
          E.rascunho.gravar('inspetor_modo', modo);
          for (const tr of G.doc.linha.trilhas) for (const c of tr.clipes.slice()) {
            try { G.selecionar(c.id, tr); out.clipes++; } catch (e) { out.erros.push(gid + '/' + c.tipo + ': ' + e.message); }
          }
        }
        if (JSON.stringify(G.montarGolpe()) !== antes) out.mudou.push(gid);
        G.sujo = false; if (G.doc) G.doc._sujo = false;
      }
      E.rascunho.gravar('inspetor_modo', 'simples');
      return out;
    }, pid);
    golpes += r.golpes; clipes += r.clipes;
    r.mudou.forEach(g => problemas.push(pid + '/' + g + ': mudou só por abrir o inspetor'));
    r.erros.forEach(e => problemas.push(pid + ' ' + e));
    console.log(pid + ': ' + r.golpes + ' golpes, ' + r.clipes + ' seleções' + (r.mudou.length || r.erros.length ? '  ⚠ ' + r.mudou.concat(r.erros).join(' | ').slice(0, 200) : ''));
  }
  // ⭐ habilidades criadas no Estúdio
  const h = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes, E = FF.Estudio, out = { golpes: 0, clipes: 0, mudou: [], erros: [] };
    for (const id of Object.keys(FF.Habilidades.ler() || {})) {
      try { await G.abrirHabilidade(id); } catch (e) { out.erros.push(id + ': ' + e.message); continue; }
      if (!G.doc || !G.doc.linha) continue;
      out.golpes++;
      const antes = JSON.stringify(G.montarGolpe());
      for (const modo of ['simples', 'completo']) {
        E.rascunho.gravar('inspetor_modo', modo);
        for (const tr of G.doc.linha.trilhas) for (const c of tr.clipes.slice()) { try { G.selecionar(c.id, tr); out.clipes++; } catch (e) { out.erros.push(id + '/' + c.tipo + ': ' + e.message); } }
      }
      if (JSON.stringify(G.montarGolpe()) !== antes) out.mudou.push(id);
    }
    E.rascunho.gravar('inspetor_modo', 'simples');
    return out;
  });
  golpes += h.golpes; clipes += h.clipes;
  h.mudou.forEach(g => problemas.push('⭐ ' + g + ': mudou só por abrir o inspetor'));
  h.erros.forEach(e => problemas.push('⭐ ' + e));
  console.log('⭐ habilidades: ' + h.golpes + ' golpes, ' + h.clipes + ' seleções' + (h.mudou.length || h.erros.length ? '  ⚠ ' + h.mudou.concat(h.erros).join(' | ').slice(0, 200) : ''));
  if (erros.length) problemas.push('erros de página: ' + [...new Set(erros)].join(' | ').slice(0, 300));
  console.log(problemas.length ? 'FALHOU: ' + problemas.length + ' problema(s)\n  ' + problemas.join('\n  ') : 'ok: ' + golpes + ' golpes, ' + clipes + ' seleções de clipe, nenhum mudou');
  await b.close();
  process.exit(problemas.length ? 1 : 0);
})();
