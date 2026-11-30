// ⏱ tempo das telas do 🗂 Organizar (CPU 4×): abrir, trocar de categoria, abrir um sprite, voltar, entrar numa pasta, mover
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '../..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const er = []; p.on('pageerror', e => er.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const quieto = () => p.evaluate(() => new Promise(r => { let n = 0; const f = () => { n++; n > 3 ? r() : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const PERFIL = process.argv.includes('--perfil');
  if (PERFIL) await cdp.send('Profiler.enable');
  const medir = async (nome, fn) => {
    if (PERFIL) await cdp.send('Profiler.start');
    const t0 = Date.now(); await fn(); await quieto(); console.log(nome.padEnd(42), (Date.now() - t0) + ' ms');
    if (PERFIL) {
      const { profile } = await cdp.send('Profiler.stop');
      const self = {}, porId = {}; profile.nodes.forEach(n => porId[n.id] = n);
      const dt = profile.timeDeltas; const cont = {};
      profile.samples.forEach((id, i) => { cont[id] = (cont[id] || 0) + (dt[i] || 0); });
      for (const [id, us] of Object.entries(cont)) { const n = porId[id], cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + cf.url.split('/').pop() + ':' + (cf.lineNumber + 1); self[k] = (self[k] || 0) + us; }
      Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, us]) => console.log('     ', (us / 1000).toFixed(0).padStart(6), 'ms', k));
    }
  };
  await p.evaluate(() => { FF.Estudio.rascunho.gravar('org_cat', 'pw'); FF.Estudio.rascunho.gravar('org_tipo', ''); FF.Estudio.rascunho.gravar('org_sem_pasta', false); });
  await medir('abrir o Organizar (Power Warrior, 6 mil sprites)', async () => { await p.evaluate(() => FF.EstudioOrganizar.abrir()); await p.waitForSelector('.es-org-card', { timeout: 60000 }); });
  const cats = await p.evaluate(() => [...document.querySelectorAll('.es-org-filtros select')][0] ? [...[...document.querySelectorAll('.es-org-filtros select')][0].options].map(o => o.value) : []);
  for (const c of ['dlz', 'mc', 'bjus', 'pw']) if (cats.includes(c)) await medir('categoria ' + c, async () => { await p.selectOption('.es-org-filtros select >> nth=0', c); await p.waitForTimeout(50); });
  await medir('abrir um sprite (duplo clique)', async () => { await p.dblclick('.es-org-card >> nth=0'); await p.waitForSelector('.es-org-anim', { timeout: 60000 }); });
  await medir('voltar', async () => { await p.click('text=← Voltar'); await p.waitForSelector('.es-org-card:not(.es-org-anim)', { timeout: 60000 }); });
  const pasta = await p.$('.es-org-pasta, .es-org-linha-pasta, [data-pasta]');
  if (pasta) await medir('entrar numa pasta', async () => { await pasta.click(); await p.waitForTimeout(50); });
  await medir('marcar um cartão', async () => { await p.click('.es-org-card >> nth=1'); });
  // de novo, com as prévias já guardadas no aparelho
  await p.waitForTimeout(6000);
  await p.evaluate(() => document.querySelectorAll('.es-modal').forEach(m => m.remove()));
  await medir('2ª vez: abrir o Organizar', async () => { await p.evaluate(() => FF.EstudioOrganizar.abrir()); await p.waitForSelector('.es-org-card', { timeout: 60000 }); });
  for (const c of ['mc', 'bjus', 'pw']) if (cats.includes(c)) await medir('2ª vez: categoria ' + c, async () => { await p.selectOption('.es-org-filtros select >> nth=0', c); await p.waitForTimeout(50); });
  console.log(er.length ? 'erros: ' + er.slice(0, 3).join(' | ') : 'sem erros');
  await b.close();
})();
