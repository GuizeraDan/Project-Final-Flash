// ⏱ Tempo de resposta dos menus e telas do Estúdio (CPU 4× por padrão, como num celular): abas, menus da barra,
// coluna do acervo (abrir categorias, busca), seletor de sprites (abrir, trocar de pasta, buscar), seletor de sons,
// Organizar, escolher clipe na linha do tempo. --perfil mostra as funções que mais gastaram em cada medida.
// Uso: node tools/testes/estudio_menus_tempo.js [--lento 4] [--perfil] [--json saida.json]
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '../..');
const arg = (n, p) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : p; };
const LENTO = +arg('--lento', 4) || 4, PERFIL = process.argv.includes('--perfil'), JSON_SAIDA = arg('--json', '');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const er = []; p.on('pageerror', e => er.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  // --http <porta>: pelo servidor (como no site; o acervo fica em ../Final-Flash-Acervo) — senão file://
  const HTTP = arg('--http', '');
  await p.goto((HTTP ? 'http://localhost:' + HTTP + '/' + require('path').basename(RAIZ) : 'file://' + RAIZ) + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: LENTO });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const quieto = () => p.evaluate(() => new Promise(r => { let n = 0; const f = () => { n++; n > 2 ? r() : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const res = {};
  const medir = async (nome, fn) => {
    await cdp.send('Profiler.start');
    const t0 = Date.now();
    try { await fn(); await quieto(); } catch (e) { console.log(nome.padEnd(46), 'FALHOU', e.message.split('\n')[0]); await cdp.send('Profiler.stop'); return; }
    const ms = Date.now() - t0;
    const { profile } = await cdp.send('Profiler.stop');
    // tempo de processamento (amostras fora de "idle"): não conta espera de rede/arquivo nem o relógio da máquina
    const ocioso = new Set(profile.nodes.filter(n => /^\((idle|program)\)$/.test(n.callFrame.functionName)).map(n => n.id));
    let cpu = 0; profile.samples.forEach((id, i) => { if (!ocioso.has(id)) cpu += profile.timeDeltas[i] || 0; });
    cpu = Math.round(cpu / 1000); res[nome] = cpu;
    console.log(nome.padEnd(46), String(cpu).padStart(6) + ' ms CPU', ('(' + ms + ' ms relógio)').padStart(20));
    if (PERFIL) {
      const porId = {}; profile.nodes.forEach(n => porId[n.id] = n);
      const cont = {}; profile.samples.forEach((id, i) => { cont[id] = (cont[id] || 0) + (profile.timeDeltas[i] || 0); });
      const self = {};
      for (const [id, us] of Object.entries(cont)) { const cf = porId[id].callFrame; const k = (cf.functionName || '(anon)') + ' ' + cf.url.split('/').pop() + ':' + (cf.lineNumber + 1); self[k] = (self[k] || 0) + us; }
      Object.entries(self).filter(([k]) => !/^\((idle|program|garbage collector)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 6)
        .forEach(([k, us]) => console.log('      ', (us / 1000).toFixed(0).padStart(5), 'ms', k));
    }
  };
  const aba = (id) => p.evaluate((id) => FF.Estudio.abrir(id), id);

  // ---- Golpes: menus da barra e clipes
  await medir('Golpes: abrir menu Visualização', async () => { await p.evaluate(() => { const m = [...document.querySelectorAll('.es-menu > summary, .es-menu-bt, details.es-menu > summary')].find(s => /Visualiza/.test(s.textContent)); m.click(); }); });
  await p.evaluate(() => document.querySelectorAll('details.es-menu[open]').forEach(d => d.open = false));
  await medir('Golpes: abrir menu Simular', async () => { await p.evaluate(() => { const m = [...document.querySelectorAll('details.es-menu > summary, .es-menu > summary')].find(s => /Simular/.test(s.textContent)); m.click(); }); });
  await p.evaluate(() => document.querySelectorAll('details.es-menu[open]').forEach(d => d.open = false));
  await medir('Golpes: escolher um clipe (props)', async () => { await p.evaluate(() => { const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.find(t => t.clipes.length > 1); G.selecionar(tr.clipes[1].id, tr.id); }); });
  await medir('Golpes: escolher outro clipe', async () => { await p.evaluate(() => { const G = FF.Estudio.Golpes, tr = G.doc.linha.trilhas.filter(t => t.clipes.length)[0]; G.selecionar(tr.clipes[0].id, tr.id); }); });
  await medir('Golpes: soltar clipe (props do golpe)', async () => { await p.evaluate(() => FF.Estudio.Golpes.selecionar(null)); });
  await medir('Golpes: trocar de golpe na biblioteca', async () => { await p.evaluate(() => { const l = [...document.querySelectorAll('.es-lista-golpes [data-golpe], .es-golpe-item, .es-bib-item')]; (l[2] || l[1]).click(); }); await p.waitForTimeout(100); });

  // ---- Seletor de sprites
  await medir('Seletor de sprites: abrir', async () => { await p.evaluate(() => { FF.Estudio.escolherSprite({ titulo: 't', inicio: 'efeitos', aoEscolher() {} }); }); await p.waitForSelector('.es-seletor .es-cartao, .es-sel-grade .es-cartao, .es-cartao', { timeout: 30000 }); });
  const fontes = await p.evaluate(() => [...document.querySelectorAll('.es-modal .es-seletor-fonte')].length);
  for (const i of [3, 8, 14]) if (i < fontes) await medir('Seletor: trocar de pasta/categoria #' + i, async () => { await p.evaluate((i) => [...document.querySelectorAll('.es-modal .es-seletor-fonte')][i].click(), i); await p.waitForTimeout(30); });
  await medir('Seletor: buscar "goku"', async () => { await p.evaluate(() => { const i = document.querySelector('.es-modal input[type=search], .es-modal .es-busca, .es-modal input'); i.value = 'goku'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(400); });
  await medir('Seletor: fechar', async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(30); });
  await p.evaluate(() => document.querySelectorAll('.es-modal').forEach(m => m.remove()));

  // ---- Seletor de sons
  await medir('Seletor de sons: abrir', async () => { await p.evaluate(() => FF.Estudio.escolherSom('', () => {})); await p.waitForTimeout(50); });
  await p.evaluate(() => document.querySelectorAll('.es-modal').forEach(m => m.remove()));

  // ---- Abas
  await medir('Aba Sprites (1ª vez)', async () => { await aba('sprites'); await p.waitForFunction(() => FF.Estudio.Sprites && FF.Estudio.Sprites.st, null, { timeout: 30000 }); });
  await medir('Aba Personagens (1ª vez)', async () => { await aba('personagens'); });
  await medir('Aba Favoritos', async () => { await aba('favoritos'); });
  await medir('Aba Projeto', async () => { await aba('projeto'); });
  await medir('Voltar à aba Golpes', async () => { await aba('golpes'); });
  await medir('Aba Sprites (2ª vez)', async () => { await aba('sprites'); });

  // ---- Coluna do acervo (aba Sprites)
  const grupos = await p.evaluate(() => [...document.querySelectorAll('#es-painel-sprites .es-nav-grupo, .ess-coluna .es-nav-grupo, .es-nav-grupo')].filter(g => g.offsetParent).length);
  for (const i of [1, 4, 9]) if (i < grupos) await medir('Coluna: abrir grupo #' + i, async () => { await p.evaluate((i) => [...document.querySelectorAll('.es-nav-grupo')].filter(g => g.offsetParent)[i].click(), i); await p.waitForTimeout(30); });
  await medir('Coluna: buscar "kame"', async () => { await p.evaluate(() => { const i = [...document.querySelectorAll('input[type=search], .es-busca, .ess-busca')].find(x => x.offsetParent); i.value = 'kame'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(400); });
  await medir('Coluna: limpar busca', async () => { await p.evaluate(() => { const i = [...document.querySelectorAll('input[type=search], .es-busca, .ess-busca')].find(x => x.offsetParent); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(400); });
  for (const nome of ['Origem e disparo', 'Recorte e atlas', 'Tamanho e sprite', 'Arquivo']) await medir('Sprites: menu ' + nome, async () => {
    await p.evaluate((n) => { document.querySelectorAll('details.es-menu[open]').forEach(d => d.open = false); const m = [...document.querySelectorAll('details.es-menu > summary, .es-menu > summary')].find(s => s.textContent.includes(n)); m && m.click(); }, nome);
  });
  await p.evaluate(() => document.querySelectorAll('details.es-menu[open]').forEach(d => d.open = false));

  // ---- Organizar
  await medir('Organizar: abrir', async () => { await p.evaluate(() => FF.EstudioOrganizar.abrir()); await p.waitForSelector('.es-org-card', { timeout: 60000 }); });
  const cats = await p.evaluate(() => { const s = document.querySelector('.es-org-filtros select'); return s ? [...s.options].map(o => o.value) : []; });
  for (const c of ['mc', 'bjus', 'kaw']) if (cats.includes(c)) await medir('Organizar: categoria ' + c, async () => { await p.selectOption('.es-org-filtros select >> nth=0', c); await p.waitForTimeout(30); });
  await p.evaluate(() => document.querySelectorAll('.es-modal').forEach(m => m.remove()));

  console.log(er.length ? 'erros: ' + er.slice(0, 3).join(' | ') : 'sem erros');
  if (JSON_SAIDA) require('fs').writeFileSync(JSON_SAIDA, JSON.stringify(res, null, 1));
  await b.close();
})();
