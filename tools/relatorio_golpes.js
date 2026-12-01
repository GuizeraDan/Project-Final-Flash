// 📊 Relatório dos golpes de todos os personagens (melhorias 020, 025 e 098) → docs/RELATORIO_GOLPES.md
// Para cada golpe: afinidade, custo, poder, contatos, força dos acertos, antecipação (do começo ao 1º contato),
// duração, iniciativa. Depois: cobertura Corpo/Energia por personagem × fraquezas dos inimigos, e golpes cujo tempo
// não combina com o peso (forte e rápido demais / fraco e lento demais). Uso: node tools/relatorio_golpes.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..');

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage();
  await p.goto('file://' + RAIZ + '/index.html');
  await p.waitForFunction(() => window.FF && FF.Assets && FF.Linha && FF.Battle, null, { timeout: 30000 });
  const dados = await p.evaluate(async () => {
    const num1 = (v) => v == null || v === '' || isNaN(+v) ? 1 : +v;
    const out = [];
    for (const pid of FF.Assets.listaPersonagens()) {
      let d; try { d = await FF.Assets.loadCharacter(pid); } catch (e) { continue; }
      if (!d || !d.golpes) continue;
      const formas = d.formas || {};
      const esc = d.escudos || null;
      const golpes = [];
      for (const [gid, g] of Object.entries(d.golpes)) {
        const forma = Object.values(formas).find(f => (f.golpes || []).includes(gid)) || Object.values(formas)[0] || {};
        let set = null; try { set = forma.sprite ? await FF.Assets.loadSprite(forma.sprite) : null; } catch (e) { /* nada */ }
        let L = ((g.roteiro || []).find(x => x && x.linha) || {}).linha;
        if (!L) try { L = FF.Linha.converter(g.roteiro || [], { sprite: set, anims: forma.anims || {}, spriteDe: (q) => q === 'atacante' ? set : null, animsDe: (q) => q === 'atacante' ? (forma.anims || {}) : {} }); } catch (e) { L = null; }
        const cl = []; if (L) (L.trilhas || []).forEach(tr => (tr.clipes || []).forEach(c => cl.push(c)));
        const ac = cl.filter(c => c.tipo === 'acerto'), pj = cl.filter(c => c.tipo === 'projetil');
        const primeiro = Math.min(...ac.map(c => c.t || 0).concat(pj.map(c => (c.t || 0) + (c.d || 0.6))), 99);
        const forcas = {}; ac.forEach(c => { const f = c.forca || 'leve'; forcas[f] = (forcas[f] || 0) + 1; });
        golpes.push({ gid, nome: g.nome || gid, tipo: FF.Battle.tipoGolpe(g), ofensivo: FF.Battle.ofensivo(g), custo: g.custoKi || 0, poder: num1(g.poder), supremo: !!g.supremo,
          contatos: ac.length + pj.length, fracao: +(ac.reduce((s, c) => s + num1(c.fracao), 0) + pj.length * 0.3).toFixed(2), forcas,
          antecipacao: primeiro < 99 ? +primeiro.toFixed(2) : null, duracao: L ? +(L.duracao || 0).toFixed(2) : null, iniciativa: FF.Battle.velGolpe(g),
          somAcerto: ac.filter(c => c.som).length, fxAcerto: ac.filter(c => c.fx).length });
      }
      out.push({ pid, nome: d.nome || pid, fraquezas: esc ? esc.fraquezas || [] : [], escudos: esc ? esc.n : 0, golpes });
    }
    return out;
  });
  await b.close();

  const L = [];
  const fmt = (v) => v == null ? '—' : String(v).replace('.', ',');
  L.push('# Relatório dos golpes', '', 'Gerado por `node tools/relatorio_golpes.js` em ' + new Date().toISOString().slice(0, 10) + ' (melhorias 020, 025, 098). Valores autorados (linha do tempo), não estimativas contra um alvo.', '');
  // 098 cobertura
  L.push('## Corpo × Energia (098)', '', '| Personagem | Golpes 👊 Corpo | Golpes 🔥 Energia | Fraquezas (escudos) |', '|---|---|---|---|');
  dados.forEach(d => { const of = d.golpes.filter(g => g.ofensivo); L.push('| ' + d.nome + ' | ' + of.filter(g => g.tipo === 'corpo').length + ' | ' + of.filter(g => g.tipo === 'energia').length + ' | ' + (d.escudos ? d.fraquezas.join(', ') + ' (' + d.escudos + ')' : '—') + ' |'); });
  const fraq = {}; dados.forEach(d => d.fraquezas.forEach(f => { fraq[f] = (fraq[f] || 0) + 1; }));
  L.push('', 'Fraquezas entre quem tem escudos: ' + (Object.entries(fraq).map(([k, v]) => k + ' ×' + v).join(', ') || 'nenhuma') + '. Antes de criar tipos novos, confira se cada time tem pelo menos um golpe de cada tipo que os inimigos exigem.', '');
  // 020 tempo × peso
  L.push('## Tempo × peso (020)', '', 'Antecipação = do começo do golpe ao 1º contato. Golpe forte (poder ≥ 2,5 ou supremo) com antecipação curta perde leitura; golpe leve (poder ≤ 1,2) longo cansa.', '');
  const alertas = [];
  dados.forEach(d => d.golpes.forEach(g => {
    if (!g.ofensivo || g.antecipacao == null) return;
    if ((g.poder >= 2.5 || g.supremo) && g.antecipacao < 0.6) alertas.push('⚠ ' + d.nome + ' · ' + g.nome + ': forte (poder ' + fmt(g.poder) + ') e chega em ' + fmt(g.antecipacao) + ' s');
    if (g.poder <= 1.2 && !g.supremo && g.antecipacao > 1.2) alertas.push('⚠ ' + d.nome + ' · ' + g.nome + ': leve (poder ' + fmt(g.poder) + ') e demora ' + fmt(g.antecipacao) + ' s até o contato');
  }));
  L.push(...(alertas.length ? alertas.map(a => '- ' + a) : ['- ✔ Nenhum golpe com tempo fora do peso.']), '');
  // 025 peso dos acertos
  L.push('## Peso dos acertos (025)', '', 'Força dos acertos (leve/média/forte/energia) e quantos têm som ou efeito próprio — sem eles, o motor usa o padrão da força.', '');
  // tabela completa
  L.push('## Todos os golpes', '');
  dados.forEach(d => {
    L.push('### ' + d.nome, '', '| Golpe | Tipo | Ki | Poder | Contatos (fração) | Forças | Antecipação | Duração | Iniciativa | Som/efeito próprio |', '|---|---|---|---|---|---|---|---|---|---|');
    d.golpes.forEach(g => L.push('| ' + g.nome + (g.supremo ? ' 🔥' : '') + ' | ' + ({ corpo: '👊', energia: '🔥' }[g.tipo] || '—') + ' | ' + g.custo + ' | ' + fmt(g.poder) + ' | ' + g.contatos + ' (' + fmt(g.fracao) + ') | ' + (Object.entries(g.forcas).map(([k, v]) => k + '×' + v).join(' ') || '—') + ' | ' + fmt(g.antecipacao) + ' s | ' + fmt(g.duracao) + ' s | ' + (g.iniciativa > 0 ? '+' : '') + g.iniciativa + ' | ' + g.somAcerto + '/' + g.fxAcerto + ' |'));
    L.push('');
  });
  fs.writeFileSync(path.join(RAIZ, 'docs', 'RELATORIO_GOLPES.md'), L.join('\n') + '\n');
  console.log('docs/RELATORIO_GOLPES.md: ' + dados.length + ' personagem(ns), ' + dados.reduce((s, d) => s + d.golpes.length, 0) + ' golpes, ' + alertas.length + ' alerta(s) de tempo × peso');
})();
