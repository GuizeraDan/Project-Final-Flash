// Teste: 🗂 Organizar, dentro de um sprite do acervo — marcar 3 animações e arrastar até uma pasta separa cada uma
// num sprite próprio nessa pasta e tira do original (sem perguntar; sprites do jogo perguntam).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=sprites');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Sprites, null, { timeout: 30000 });
  // sprite do acervo com várias animações e sem pasta (para não depender da organização do usuário)
  const alvo = await p.evaluate(async () => {
    const ids = Object.keys(FF.Assets.acervo()).filter(id => /^kaw_/.test(id) && !FF.Assets.infoSprite(id).pasta && !FF.Assets.spriteOculto(id));
    for (const id of ids.slice(0, 40)) { const s = await FF.Assets.loadSprite(id).catch(() => null); if (s && Object.keys(s.def.anims).length >= 6) return id; }
    return null;
  });
  ok(!!alvo, 'sprite de teste: ' + alvo);
  await p.click('button.ess-organizar');
  await p.waitForSelector('.es-org-grade', { timeout: 10000 });
  // pasta nova de teste (sem marcados)
  await p.click('.es-org-novabt'); await p.waitForSelector('.es-perg input');
  await p.fill('.es-perg input', 'ZZ Arrastar'); await p.click('.es-perg button:has-text("OK")'); await p.waitForTimeout(500);
  // entra no sprite: categoria dele, todos os tipos, sem "só sem pasta", busca pelo id, duplo clique no cartão
  const antes = await p.evaluate((id) => Object.keys(FF.Assets.sprites[id].def.anims).length, alvo);
  await p.evaluate((id) => {
    const [selCat, selTipo] = document.querySelectorAll('.es-org-filtros select');
    selCat.value = FF.Assets.categoriaSprite(id); selCat.dispatchEvent(new Event('change'));
    selTipo.value = ''; selTipo.dispatchEvent(new Event('change'));
    const ck = document.querySelector('.es-org-filtros input[type="checkbox"]'); if (ck && ck.checked) ck.click();
  }, alvo);
  await p.waitForTimeout(400);
  await p.fill('.es-org-filtros input[type="search"]', alvo); await p.waitForTimeout(500);
  await p.locator('.es-org-card[data-id="' + alvo + '"]').first().dblclick();
  await p.waitForSelector('.es-org-anim', { timeout: 15000 });
  const cards = p.locator('.es-org-anim');
  const ks = [];
  for (let i = 0; i < 3; i++) { await cards.nth(i).click(); ks.push(await cards.nth(i).getAttribute('data-k')); }
  const anims = ks.map(k => k.split('#')[1]);
  const pasta = p.locator('.es-org-pasta[data-pasta="ZZ Arrastar"]').first();
  ok(await pasta.count() > 0, 'pasta de teste na lista');
  const dt = await p.evaluateHandle(() => new DataTransfer());
  await cards.nth(1).dispatchEvent('dragstart', { dataTransfer: dt });
  await pasta.dispatchEvent('dragover', { dataTransfer: dt });
  await pasta.dispatchEvent('drop', { dataTransfer: dt });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(([id, anims]) => {
    const D = FF.Edicoes.dados(), novos = Object.entries(D.spritesNovos || {}).filter(([k, v]) => v && v.separadoDe && v.separadoDe.startsWith(id + '#')).map(([k, v]) => ({ k, de: v.separadoDe, pasta: (D.spritesInfo[k] || {}).pasta }));
    const apag = (D.sprites || {})[id] || {};
    return { novos, apagadas: anims.filter(a => apag[a] && apag[a].apagada), restantes: document.querySelectorAll('.es-org-anim').length };
  }, [alvo, anims]);
  ok(r.novos.length === 3 && r.novos.every(n => n.pasta === 'ZZ Arrastar'), '3 sprites próprios na pasta: ' + JSON.stringify(r.novos.map(n => n.k)));
  ok(r.apagadas.length === 3, 'as 3 saíram do original (Apagadas): ' + r.apagadas.join(', '));
  ok(r.restantes === antes - 3, 'a grade do sprite mostra ' + r.restantes + ' (antes ' + antes + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
