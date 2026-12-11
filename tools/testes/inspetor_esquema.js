// Teste (fase 4, 10/12): 🧩 inspetor montado pelo esquema (js/estudio/esquema.js).
// · todo tipo de clipe tem família; o esquema cobre todos os campos que o inspetor cria
// · grupos fixos (Tempo, Onde, Aparência, Regras), modo simples esconde avançados e conta os personalizados
// · "jeito" troca o tipo dentro da família, só com os tipos que a trilha aceita, e o golpe continua tocando
// · Marcos (acerto, ação, carga) mostram a frase; a prévia de dano lista cada contato
// · o inspetor não muda nada no golpe só por abrir (antes = depois)
// Fotos: /tmp/inspetor_*.png
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  await ctx.addInitScript(() => { let val; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get() { return val; }, set(v) { if (v) { if (v.golpes) delete v.golpes.goku; if (v.personagens) delete v.personagens.goku; } val = v; } }); });
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 40000 });
  let falhas = 0; const ok = (c, m) => { if (!c) falhas++; console.log((c ? 'ok: ' : 'FALHOU: ') + m); };
  const S = await p.evaluate(() => {
    const T = ['anim', 'visivel', 'vaporizar', 'mover', 'teleporte', 'caminho', 'efeito', 'camada', 'cutscene', 'raio', 'projetil', 'camera', 'tremer', 'corte', 'flash', 'escurecer', 'linhas', 'anuncio', 'cartao', 'faixa', 'retrato', 'mensagem', 'som', 'voz', 'acerto', 'acao'];
    return { sem: T.filter(t => !FF.EsquemaClipes.familiaDe[t]), familias: FF.EsquemaClipes.FAMILIAS.length };
  });
  ok(S.familias === 12 && !S.sem.length, '12 famílias cobrem os tipos do motor (11/12: + Partículas e Pedaço)' + (S.sem.length ? ' (faltam ' + S.sem + ')' : ''));
  // cada tipo de clipe do golpe: abrir o inspetor nos dois modos, sem mudar o golpe; campos sem grupo conhecido
  const r = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes, E = FF.Estudio, out = { tipos: {}, mudou: [], semEsquema: new Set(), erros: [] };
    const efT = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    efT.clipes.push({ id: 'tz_e0', tipo: 'efeito', t: 0.2, fx: 'Explosao4', em: 'alvo', d: 0.5 }); G.mudou('x');
    const antes = JSON.stringify(G.linhaBase());
    for (const modo of ['simples', 'completo']) {
      E.rascunho.gravar('inspetor_modo', modo);
      for (const tr of G.doc.linha.trilhas) for (const c of tr.clipes) {
        try { G.selecionar(c.id, tr); } catch (e) { out.erros.push(c.tipo + ': ' + e.message); continue; }
        const box = G.props;
        const vis = [...box.querySelectorAll('[data-k]')].filter(el => !el.hidden).length, esc = box.querySelectorAll('[data-k][hidden]').length;
        out.tipos[c.tipo + ':' + modo] = { vis, esc, topo: !!box.querySelector('.es-insp-topo'), grupos: [...box.querySelectorAll('details > summary')].map(s => s.textContent.trim()).filter(t => /^(⏱|📍|👁|⚖)/.test(t)) };
        box.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; if (!FF.EsquemaClipes.PADRAO[k] && !(FF.EsquemaClipes.POR_TIPO[c.tipo] || {})[k]) out.semEsquema.add(c.tipo + '.' + k); });
      }
    }
    if (JSON.stringify(G.linhaBase()) !== antes) out.mudou.push('linha');
    efT.clipes.splice(efT.clipes.findIndex(x => x.id === 'tz_e0'), 1); G.mudou('x');
    out.semEsquema = [...out.semEsquema];
    return out;
  });
  ok(!r.erros.length, 'inspetor abre em todos os clipes do Kamehameha' + (r.erros.length ? ': ' + r.erros.join(' | ') : ''));
  ok(!r.mudou.length, 'abrir o inspetor (simples e completo) não muda o golpe');
  const efS = r.tipos['efeito:simples'], efC = r.tipos['efeito:completo'];
  ok(efS && efC && efS.esc > 0 && efC.esc === 0 && efC.vis > efS.vis, 'efeito: modo simples esconde ' + (efS && efS.esc) + ' campos, completo mostra todos (' + (efC && efC.vis) + ')');
  ok(efC && efC.grupos.length >= 3, 'efeito: grupos fixos ' + JSON.stringify(efC && efC.grupos));
  console.log('   campos ainda sem linha própria no esquema (caem no conteúdo, modo simples): ' + (r.semEsquema.join(', ') || 'nenhum'));

  // ajustes personalizados: um efeito com giro (avançado) mostra "1 ajuste personalizado"
  const aj = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, E = FF.Estudio; E.rascunho.gravar('inspetor_modo', 'simples');
    const tr = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos');
    const c = { id: 'tz_ef', tipo: 'efeito', t: 0.1, fx: 'Explosao4', em: 'alvo', rot: 30, d: 0.5 };
    tr.clipes.push(c); G.mudou('x'); G.selecionar('tz_ef', tr);
    const txt = (G.props.querySelector('.es-insp-ajustes') || {}).textContent || '';
    tr.clipes.splice(tr.clipes.indexOf(c), 1); G.mudou('x');
    return txt;
  });
  ok(/1 ajuste personalizado/.test(aj), 'modo simples avisa "' + aj + '"');

  // jeito: mover → caminho → teleporte → mover, na trilha de quem solta; o golpe continua tocando
  const jt = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes, S = FF.EsquemaClipes;
    const tr = G.doc.linha.trilhas.find(t => t.quem === 'atacante');
    const c = { id: 'tz_mv', tipo: 'mover', t: 0.05, d: 0.3, para: 'x', x: 600 };
    tr.clipes.push(c); G.mudou('x'); G.selecionar('tz_mv', tr);
    const opcoes = [...G.props.querySelectorAll('.es-insp-jeito option')].map(o => o.value);
    const passos = [];
    for (const t of ['caminho', 'teleporte', 'mover']) {
      const sel = G.props.querySelector('.es-insp-jeito'); sel.value = t; sel.onchange();
      G.irPara(0.2);
      passos.push([c.tipo, c.tipo === 'caminho' ? (c.pontos || []).length : c.para, !!G.palco._b]);
    }
    const efe = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos'), ce = { id: 'tz_e1', tipo: 'efeito', t: 0.2, fx: 'Explosao4', em: 'alvo' };
    efe.clipes.push(ce); G.mudou('x'); G.selecionar(ce.id, efe);
    const opEf = [...G.props.querySelectorAll('.es-insp-jeito option')].map(o => o.value);
    tr.clipes.splice(tr.clipes.indexOf(c), 1); efe.clipes.splice(efe.clipes.indexOf(ce), 1); G.mudou('x');
    return { opcoes, passos, opEf };
  });
  ok(jt.opcoes.join() === 'mover,teleporte,caminho', 'jeito do Movimento: ' + jt.opcoes.join(', '));
  ok(jt.passos.every(x => x[2]) && jt.passos[0][0] === 'caminho' && jt.passos[0][1] === 1 && jt.passos[1][1] === 'x' && jt.passos[2][0] === 'mover' && jt.passos[2][1] === 'x', 'trocar jeito guarda o destino e o golpe continua tocando ' + JSON.stringify(jt.passos));
  ok(!jt.opEf.includes('camada') && !jt.opEf.includes('cutscene'), 'efeito só troca por tipos da trilha de efeitos (' + jt.opEf.join(', ') + ')');

  // Marcos: frase no acerto e na ação; dano por contato
  const mk = await p.evaluate(() => {
    const G = FF.Estudio.Golpes;
    const ta = G.doc.linha.trilhas.find(t => t.tipo === 'acertos'), h = ta && ta.clipes[0];
    if (!h) return null;
    G.selecionar(h.id, ta);
    return { frase: (G.props.querySelector('.es-frase-marco') || {}).textContent || '', contatos: G.props.querySelectorAll('.es-dano-contatos li').length, este: !!G.props.querySelector('.es-dano-contatos li.este') };
  });
  ok(mk && /^Acerta/.test(mk.frase), 'acerto com frase: "' + (mk && mk.frase.slice(0, 90)) + '…"');
  ok(mk && mk.contatos >= 2 && mk.este, 'prévia de dano por contato (' + (mk && mk.contatos) + ' contatos, o deste clipe marcado)');
  const fr = await p.evaluate(() => [
    FF.EsquemaClipes.frase({ tipo: 'acao', passo: { transformar: 'ssj' } }),
    FF.EsquemaClipes.frase({ tipo: 'anim', anim: 'x', carga: { de: 3, ate: 5 } }),
    FF.EsquemaClipes.frase({ tipo: 'acerto', fracao: 0.5, hits: 3, lanca: true, forca: 'energia' })]);
  ok(/transforma/.test(fr[0]) && /segura/.test(fr[1]) && /3 vezes/.test(fr[2]), 'frases: ' + fr.map(x => '"' + x.slice(0, 50) + '…"').join(' · '));

  // fotos
  await p.evaluate(() => { const G = FF.Estudio.Golpes, E = FF.Estudio; E.rascunho.gravar('inspetor_modo', 'simples'); const tr = G.doc.linha.trilhas.find(t => t.tipo === 'efeitos'); tr.clipes.push({ id: 'tz_e2', tipo: 'efeito', t: 0.2, fx: 'Explosao4', em: 'disparo', rot: 15 }); G.mudou('x'); G.selecionar('tz_e2', tr); });
  await p.evaluate(() => { const el = FF.Estudio.Golpes.props; el.id = 'insp-foto'; }).then(() => p.locator('#insp-foto').screenshot({ path: '/tmp/inspetor_efeito_simples.png' })).catch(() => {});
  await p.evaluate(() => { const G = FF.Estudio.Golpes; const ta = G.doc.linha.trilhas.find(t => t.tipo === 'acertos'); G.selecionar(ta.clipes[0].id, ta); });
  await p.evaluate(() => { const el = FF.Estudio.Golpes.props; el.id = 'insp-foto'; }).then(() => p.locator('#insp-foto').screenshot({ path: '/tmp/inspetor_acerto.png' })).catch(() => {});
  await p.evaluate(() => FF.Estudio.rascunho.gravar('inspetor_modo', 'simples'));
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(falhas ? falhas + ' falha(s)' : 'inspetor do esquema ok');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
