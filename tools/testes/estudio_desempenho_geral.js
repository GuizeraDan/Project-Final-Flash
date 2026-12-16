// ⏱ Medidor geral do Estúdio (16/12): abrir, carregamentos tardios, cada aba (abrir + 3 s parado), arrastar no editor
// de mapas e escolher eventos na cena — tempo de CPU e "travadas" (tarefas longas > 50 ms) com a CPU N× mais lenta.
// Uso: node tools/testes/estudio_desempenho_geral.js [lentidão, padrão 4]   (sobe um servidor local sozinho)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.jpg': 'image/jpeg' };
const LENTO = +(process.argv[2] || 4);
(async () => {
  const srv = http.createServer((q, r) => { const a = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!a.startsWith(RAIZ) || !fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); fs.createReadStream(a).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const URL = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await p.route('https://api.github.com/**', r => r.abort());
  await p.addInitScript(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => __lt.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true }); } catch (e) {} });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: LENTO });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  const perfil = async (fn) => { await cdp.send('Profiler.start'); const t0 = Date.now(); await fn(); const ms = Date.now() - t0; const { profile } = await cdp.send('Profiler.stop');
    const oc = new Set(profile.nodes.filter(n => /^\((idle|program)\)$/.test(n.callFrame.functionName)).map(n => n.id));
    let cpu = 0; const self = {}, porId = {}; profile.nodes.forEach(n => porId[n.id] = n);
    profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] || 0; if (oc.has(id)) return; cpu += d; const cf = porId[id].callFrame; const k = (cf.functionName || '(anon)') + ' ' + cf.url.split('/').pop() + ':' + (cf.lineNumber + 1); self[k] = (self[k] || 0) + d; });
    const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => '      ' + Math.round(v / 1000) + ' ms ' + k).join('\n');
    return { cpu: Math.round(cpu / 1000), ms, top }; };
  const lt = () => p.evaluate(() => { const r = __lt.splice(0); return { n: r.length, soma: Math.round(r.reduce((a, x) => a + x[1], 0)), max: Math.round(Math.max(0, ...r.map(x => x[1]))) }; });
  const log = (nome, r, l) => console.log(nome.padEnd(36), String(r.cpu).padStart(6), 'ms CPU', ('(' + r.ms + ' ms)').padStart(10), l ? `travadas ${l.n} (soma ${l.soma}, maior ${l.max})` : '', '\n' + r.top);
  // 1. abertura
  let r = await perfil(async () => { await p.goto(URL + '/estudio.html?aba=historia'); await p.waitForFunction(() => window.FF && FF.Estudio && FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 120000 }); });
  log('abrir o Estúdio (História)', r, await lt());
  r = await perfil(() => p.waitForTimeout(6000)); log('6 s depois de abrir (carregamentos tardios)', r, await lt());
  const parado = async (nome) => { await p.waitForTimeout(800); await lt(); const r = await perfil(() => p.waitForTimeout(3000)); log('  parado 3 s: ' + nome, r, await lt()); };
  // 2. abas
  for (const aba of ['golpes', 'sprites', 'sons', 'personagens', 'batalhas', 'historia', 'favoritos', 'projeto']) {
    await lt();
    const r = await perfil(async () => { await p.evaluate((a) => { const t = [...document.querySelectorAll('.es-abas button, .es-topo [data-aba]')].find(x => x.dataset.aba === a); t.click(); }, aba); await p.waitForTimeout(1500); });
    log('aba ' + aba, r, await lt());
    await parado(aba);
  }
  // 3. editor de mapas
  await p.evaluate(() => FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'mundo' })); await p.waitForTimeout(2000); await lt();
  await parado('editor de mapas');
  const cv = await p.evaluate(() => { const c = document.querySelector('.es-mp-cv').getBoundingClientRect(); return { x: c.x, y: c.y, k: c.width / 1672 }; });
  const em = (x, y) => [cv.x + x * cv.k, cv.y + y * cv.k];
  r = await perfil(async () => { await p.mouse.move(...em(730, 768)); await p.mouse.down(); for (let i = 0; i < 40; i++) await p.mouse.move(...em(730 + i * 3, 768 + i)); await p.mouse.up(); await p.waitForTimeout(300); });
  log('arrastar ponto (40 passos)', r, await lt());
  // 4. cena
  await p.evaluate(() => FF.Estudio.Historia.escolher({ vista: 'cena', cap: 0, parte: 'antes' })); await p.waitForTimeout(2500); await lt();
  await parado('cena');
  r = await perfil(async () => { const ev = await p.$$('.es-hist-ev, .es-ev'); for (const e of ev.slice(0, 8)) { await e.click(); await p.waitForTimeout(60); } await p.waitForTimeout(400); });
  log('escolher 8 eventos na cena', r, await lt());
  await b.close(); srv.close();
})();
