// ☁ Envio ao GitHub (01/12): com a API do GitHub simulada, enviar() lê o arquivo publicado, junta as pendentes e grava
// sem perder nada (um migrar() duplicado em FF.Edicoes fazia ler() devolver undefined e todo envio falhar).
// Também confere que o cabeçalho do Estúdio continua em cima (o botão ⬆ Topo usava a mesma classe .es-topo).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const txt = fs.readFileSync(raiz + '/data/edicoes.js', 'utf8'); let gravado = null;
  await ctx.route('https://api.github.com/**', async r => {
    const u = r.request().url(), m = r.request().method(), h = r.request().headers();
    if (m === 'PUT') { gravado = JSON.parse(r.request().postData()); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"content":{"sha":"x"}}' }); }
    if (/contents\/data\/edicoes\.js/.test(u)) { if ((h.accept || '').includes('raw')) return r.fulfill({ status: 200, body: txt }); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"sha":"abc","content":"","encoding":"none"}' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"permissions":{"push":true}}' });
  });
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  await p.goto('file://' + raiz + '/estudio.html?aba=golpes');
  await p.waitForFunction(() => FF.Estudio.pronto, null, { timeout: 60000 });
  const topo = await p.evaluate(() => { const t = document.querySelector('header.es-topo, .es-topo'); const r = t.getBoundingClientRect(); return { y: r.top, pos: getComputedStyle(t).position }; });
  ok(topo.y < 5 && topo.pos !== 'absolute', 'cabeçalho do Estúdio no topo (' + JSON.stringify(topo) + ')');
  const r = await p.evaluate(async () => {
    localStorage.setItem('ff_github_token', 'x');
    const E = FF.Edicoes; E.gravarPendentes([{ c: ['favoritos', 'teste_envio'], v: { a: 1 }, t: 1 }]); E._cache = null;
    const res = await E.enviar(); return { res, erro: E.erro, pend: E.pendentes().length, ler: typeof E.ler('window.X = {"a":1};') };
  });
  ok(r.ler === 'object', 'ler() devolve o objeto do arquivo');
  ok(r.res.enviado === 1 && !r.erro && r.pend === 0, 'enviar() grava e esvazia as pendentes (' + JSON.stringify(r) + ')');
  if (gravado) {
    const novo = Buffer.from(gravado.content, 'base64').toString('utf8');
    const o = JSON.parse(novo.slice(novo.indexOf('{'), novo.lastIndexOf('}') + 1)), velho = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    ok(o.favoritos && o.favoritos.teste_envio, 'a mudança pendente foi junto');
    ok(Object.keys(velho.golpes || {}).every(k => o.golpes[k]), 'nada do que já estava publicado se perdeu (golpes: ' + Object.keys(o.golpes || {}).length + ')');
  } else ok(false, 'nada foi gravado');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
