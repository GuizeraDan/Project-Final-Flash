// 10/12 (pedido do usuário): (1) todo grupo que abre para baixo começa fechado, em todo o Estúdio — o que o usuário abrir
// fica aberto até recarregar; (2) duplo clique num clipe da linha do tempo abre a animação/efeito no arquivo dele (aba Sprites).
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('es_recolher_teste', '1'); } catch (e) { /* nada */ } });
  const p = await ctx.newPage(); await p.route('https://api.github.com/**', r => r.abort());
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const abertos = () => p.evaluate(() => [...document.querySelectorAll('details[open]')].filter(d => !d.classList.contains('es-menu') && d.offsetParent).map(d => (d.querySelector('summary') || {}).textContent));
  for (const aba of ['golpes', 'sprites', 'personagens', 'sons', 'favoritos', 'projeto']) {
    await p.goto('file://' + raiz + '/estudio.html?aba=' + aba);
    await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto, null, { timeout: 60000 });
    await p.waitForTimeout(1200);
    const a = await abertos();
    ok(!a.length, 'aba ' + aba + ': nenhum grupo aberto ao entrar' + (a.length ? ' (' + a.join(' | ') + ')' : ''));
  }
  // Golpes: escolhe um clipe de efeito → inspetor todo fechado; abrir "Tempo" e trocar de clipe mantém aberto
  await p.goto('file://' + raiz + '/estudio.html?aba=golpes');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 60000 });
  const clipes = await p.evaluate(() => { const G = FF.Estudio.Golpes, l = []; G.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => { if (c.tipo === 'efeito' || c.tipo === 'anim') l.push([c.id, tr.id, c.tipo]); })); return l; });
  const ef = clipes.find(x => x[2] === 'efeito') || clipes[0];
  await p.evaluate(([id, tr]) => FF.Estudio.Golpes.selecionar(id, tr), ef);
  await p.waitForTimeout(500);
  let a = await abertos();
  ok(!a.length, 'inspetor do clipe: todos os grupos fechados' + (a.length ? ' (' + a.join(' | ') + ')' : ''));
  const tit = await p.evaluate(() => { const s = [...document.querySelectorAll('.es-aba-golpes .es-lado.dir details > summary')].find(x => /Tempo/.test(x.textContent)); if (s) s.click(); return s && s.textContent; });
  await p.waitForTimeout(300);
  ok(tit && (await abertos()).some(t => /Tempo/.test(t)), 'clicar em "' + tit + '" abre');
  const outro = clipes.find(x => x[0] !== ef[0] && x[2] === ef[2]) || clipes.find(x => x[0] !== ef[0]);
  if (outro) { await p.evaluate(([id, tr]) => FF.Estudio.Golpes.selecionar(id, tr), outro); await p.waitForTimeout(500); }
  a = await abertos();
  ok(a.some(t => /Tempo/.test(t)) && a.length === 1, 'trocar de clipe: o que você abriu continua aberto, o resto fechado (' + a.join(' | ') + ')');
  // duplo clique → aba Sprites no arquivo do efeito
  const alvo = await p.evaluate(([id]) => { const G = FF.Estudio.Golpes, x = G.achar(id); return G.alvoNoAcervo(x.c, x.tr); }, ef);
  ok(alvo && alvo.sprite && alvo.anim, 'o clipe sabe de que arquivo é (' + JSON.stringify(alvo) + ')');
  const an = await p.evaluate((l) => { const G = FF.Estudio.Golpes; return l.filter(x => x[2] === 'anim').map(([id]) => { const x = G.achar(id), a = G.alvoNoAcervo(x.c, x.tr); const s = a && FF.Assets.sprites[a.sprite]; return [x.c.anim, a && a.sprite, !!(s && s.anim(a.anim))]; }); }, clipes);
  ok(an.length && an.every(x => x[2]), 'clipes de animação do lutador acham o arquivo de verdade (' + JSON.stringify(an.slice(0, 4)) + ')');
  // duplo clique de verdade no canvas, em cima do clipe
  const ponto = await p.evaluate(([id, trId]) => {
    const G = FF.Estudio.Golpes, tl = G.tl, cv = tl.cv, r = cv.getBoundingClientRect();
    for (let y = 2; y < r.height; y += 3) for (let x = 2; x < r.width; x += 3) {
      const h = tl.achar({ x: x + tl.area.scrollLeft, y: y + tl.area.scrollTop });
      if (h && h.c && h.c.id === id) return { x: r.left + x + 4, y: r.top + y + 2 };
    }
    return null;
  }, ef);
  if (ponto) {
    await p.mouse.dblclick(ponto.x, ponto.y);
    await p.waitForSelector('.es-seletor .es-cartao.sel', { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const m = [...document.querySelectorAll('.es-modal')].pop(), k = m && m.querySelector('.es-cartao.sel'), g = m && m.querySelector('.es-grade');
      const rk = k && k.getBoundingClientRect(), rg = g && g.getBoundingClientRect();
      return { titulo: m && m.querySelector('.es-modal-topo b').textContent, sel: k && k.dataset.k, visivel: !!(rk && rg && rk.top >= rg.top - 2 && rk.bottom <= rg.bottom + 2),
        fonte: ((m && m.querySelector('.es-seletor-fontes .sel, .es-seletor-fontes [aria-current=true]')) || {}).textContent || '', abaGolpes: !document.querySelector('.es-aba-golpes').hidden };
    });
    const esperado = await p.evaluate((a) => FF.Estudio.Golpes.lugarNaBiblioteca(a), alvo);
    ok(r.abaGolpes && r.sel === alvo.sprite + '|' + alvo.anim && r.visivel, 'duplo clique abre a biblioteca com o cartão do efeito marcado e à vista (' + JSON.stringify(r) + ')');
    ok(r.fonte.indexOf(esperado.replace(/^pasta:/, '').split('/').pop()) >= 0, 'abre na pasta/sprite onde ele mora (' + esperado + ')');
    // escolher outro cartão troca o clipe (como antes)
    const antes = await p.evaluate(([id]) => FF.Estudio.Golpes.achar(id).c.fx, ef);
    const outroK = await p.evaluate(() => { const m = [...document.querySelectorAll('.es-modal')].pop(); const k = [...m.querySelectorAll('.es-cartao:not(.sel)')][0]; return k && k.dataset.k; });
    if (outroK) {
      await p.dblclick('.es-modal:last-of-type .es-cartao[data-k="' + outroK + '"]');
      await p.waitForTimeout(500);
      const depois = await p.evaluate(([id]) => FF.Estudio.Golpes.achar(id).c.fx, ef);
      ok(depois === outroK.split('|')[1] && depois !== antes, 'escolher outro na biblioteca troca o efeito do clipe (' + antes + ' → ' + depois + ')');
    }
  } else ok(false, 'achei o clipe no canvas');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
