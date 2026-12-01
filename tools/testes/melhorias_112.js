// Teste das 112 melhorias (docs/MELHORIAS_112.md): regras do motor (IA, substituição, escudo, QTE, eventos)
// e o Estúdio (afinidade explícita, ficha, diagnóstico). Uso: node tools/testes/melhorias_112.js
const path = require('path');
const { chromium } = require('playwright');
const raiz = 'file://' + path.resolve(__dirname, '..', '..');
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push('PAGEERROR ' + e.message));

  // ---------- motor (página do jogo) ----------
  await p.goto(raiz + '/index.html');
  await p.waitForFunction(() => window.FF && FF.Battle && FF.AI, null, { timeout: 30000 });
  const r = await p.evaluate(() => {
    const out = {};
    // 092 / tipoGolpe: projétil com movimento continua Energia
    out.tipoProjMov = FF.Battle.tipoGolpe({ roteiro: [{ linha: { trilhas: [{ clipes: [{ tipo: 'mover', t: 0 }, { tipo: 'projetil', t: 0.3 }] }] } }] });
    out.tipoMover = FF.Battle.tipoGolpe({ roteiro: [{ linha: { trilhas: [{ clipes: [{ tipo: 'mover', t: 0 }, { tipo: 'acerto', t: 0.3 }] }] } }] });
    out.tipoFixo = FF.Battle.tipoGolpe({ tipo: 'energia', roteiro: [{ irAte: 1 }] });
    // 014: peso 0 desativa, peso vazio = 1
    const def = { golpes: { a: { nome: 'A', custoKi: 0 }, b: { nome: 'B', custoKi: 0 } }, ia: [{ golpe: 'a', peso: 0 }, { golpe: 'b', peso: '' }] };
    const actor = { def, nome: 'X', hp: 100, maxHp: 100, ki: 100, maxKi: 100, form: { golpes: ['a', 'b'] }, golpesDisponiveis: () => ['a', 'b'] };
    let av = null; try { av = FF.AI.avaliar(actor); } catch (e) { out.avErro = e.message; }
    out.av = av && av.map(x => ({ g: x.golpe, p: x.peso, m: x.motivo }));
    out.temExplicar = typeof FF.AI.explicar === 'function';
    out.temCausa = typeof FF.Battle.causaInvalida === 'function';
    return out;
  });
  ok(r.tipoProjMov === 'energia', 'projétil + movimento continua Energia (' + r.tipoProjMov + ')');
  ok(r.tipoMover === 'corpo', 'avanço + acerto = Corpo');
  ok(r.tipoFixo === 'energia', 'afinidade explícita vence a inferência');
  ok(r.temExplicar && r.temCausa, 'FF.AI.explicar e FF.Battle.causaInvalida existem');
  if (r.av) {
    const a = r.av.find(x => x.g === 'a'), bb = r.av.find(x => x.g === 'b');
    ok(a && a.p === 0, 'IA: peso 0 desativa a regra (' + JSON.stringify(a) + ')');
    ok(bb && bb.p === 1, 'IA: peso vazio vale 1 (' + JSON.stringify(bb) + ')');
  } else ok(false, 'FF.AI.avaliar rodou (' + r.avErro + ')');

  // ---------- Estúdio: afinidade, ficha, diagnóstico ----------
  await p.goto(raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.evaluate(() => { const G = FF.Estudio.Golpes; G.sel = null; G.renderProps(); });
  const txt = await p.evaluate(() => { document.querySelectorAll('#es-painel-inspetor details').forEach(d => { d.open = true; }); return document.body.innerText; });   // grupos do golpe começam fechados
  ok(/Afinidade/.test(txt) && /Automática — agora/.test(txt), 'props: campo "Afinidade" com a inferida');
  ok(/Ficha do golpe/.test(txt) && /Janelas de input/.test(txt) && /Impulso/.test(txt), 'props: 📋 Ficha do golpe calculada');
  ok(/Diagnóstico/.test(txt), 'props: 🩺 Diagnóstico');
  const diag = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.tipo === 'acertos');
    tr.clipes.push({ id: 'zz', tipo: 'acerto', t: G.doc.linha.duracao + 1, fracao: 0 });
    G.sel = null; G.renderProps();
    const s = [...document.querySelectorAll('.es-diag')].map(e => e.textContent);
    tr.clipes.pop(); G.renderProps();
    return s;
  });
  ok(diag.some(s => /depois do fim/.test(s)) && diag.some(s => /fração 0/.test(s)), 'diagnóstico acusa acerto fora do golpe e fração 0 (' + diag.length + ')');

  // ---------- Estúdio: simulador da IA (014) ----------
  await p.evaluate(() => FF.Estudio.abrir('personagens'));
  await p.waitForTimeout(500);
  await p.evaluate(() => { const it = [...document.querySelectorAll('.es-item')].find(e => /Raditz/.test(e.textContent)); if (it) it.click(); });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'IA'); if (bt) bt.click(); });
  await p.waitForTimeout(400);
  const sim = await p.evaluate(() => { const g = document.querySelector('.ep-ia-sim'); return g ? g.innerText : null; });
  ok(sim && /elegível/.test(sim), 'Personagens → IA: 🤖 Simular a escolha mostra regras elegíveis' + (sim ? '' : ' (não achou)'));

  // ---------- jogo: treino (toques em ms, golpe fixo, explicação da IA) e intenção escrita ----------
  await p.goto(raiz + '/index.html');
  await p.waitForFunction(() => window.FF && FF.Battle && FF.Assets, null, { timeout: 30000 });
  const tr = await p.evaluate(async () => {
    const out = {};
    out.intencao = FF.Battle.textoIntencao({ nome: 'Kamehameha', roteiro: [{ linha: { trilhas: [{ clipes: [{ tipo: 'projetil', t: 0.2 }] }] } }] });
    out.temPrev = typeof FF.Battle.prototype.previsaoOrdem === 'function';
    // Input.onAction devolve um remover
    const n0 = FF.Input.listeners.length; const tira = FF.Input.onAction(() => {}); tira();
    out.remover = typeof tira === 'function' && FF.Input.listeners.length === n0;
    // 027: clarão/tremor a 0% não mexem na tela
    const k = 'finalflash_save_v1'; FF.Save.set({ flashPct: 0, tremorPct: 0 });
    const fake = { shakeAmt: 0, flashAmt: 0 }; FF.Battle.prototype.shake.call(fake, 9); FF.Battle.prototype.flash.call(fake, 0.7);
    out.conforto = fake.shakeAmt === 0 && fake.flashAmt === 0 && !!document.querySelector('#flash-pct');
    FF.Save.set({ flashPct: 100, tremorPct: 100 });
    return out;
  });
  ok(tr.intencao === 'Energia', 'intenção escrita do inimigo ("' + tr.intencao + '")');
  ok(tr.temPrev, 'previsão da próxima rodada (Battle.previsaoOrdem)');
  ok(tr.conforto, '027: Clarão e Tremor separados nas Opções (0% = nada)');
  ok(tr.remover, 'FF.Input.onAction devolve uma função que tira o ouvinte');
  const html = await p.evaluate(() => document.body.innerHTML);
  ok(/data-t="cpuGolpe"/.test(html) && /data-t="toques"/.test(html) && /data-t="ia"/.test(html), 'pausa do treino: golpe fixo, toques em ms e "por que a CPU escolheu"');

  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
  await b.close();
})();
