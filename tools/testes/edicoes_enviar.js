// ☁ Envio ao GitHub (01/12): com a API do GitHub simulada, enviar() lê o arquivo publicado, junta as pendentes e grava
// sem perder nada (um migrar() duplicado em FF.Edicoes fazia ler() devolver undefined e todo envio falhar).
// 03/12: a simulação imita o GitHub de verdade — arquivo acima de 1 MB: a API de contents devolve só a ficha (content
// vazio, encoding "none") e IGNORA "Accept: raw"; o conteúdo vem do blob (/git/blobs/<sha>). O Estúdio gravava a ficha no
// lugar das edições (as pastas sumiram). Confere também: leitura que não confere (tamanho errado) não grava nada.
// Também confere que o cabeçalho do Estúdio continua em cima (o botão ⬆ Topo usava a mesma classe .es-topo).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  // 10/12: o edicoes.js real caiu para ~200 KB (tools/assar_edicoes.py); o teste engorda a cópia com um comentário para
  // continuar no caso que quebrou (acima de 1 MB a API de contents não manda o conteúdo)
  // fase 7 (10/12): cabeçalho + uma seção por arquivo. A seção "favoritos" (a que o teste muda) é engordada com um
  // comentário para passar de 1 MB (o caso que quebrou: a API de contents não manda o conteúdo, vem pelo blob)
  const arqs = { 'data/edicoes.js': fs.readFileSync(raiz + '/data/edicoes.js', 'utf8') };
  for (const f of fs.readdirSync(raiz + '/data/edicoes')) arqs['data/edicoes/' + f] = fs.readFileSync(raiz + '/data/edicoes/' + f, 'utf8');
  const ALVO = 'data/edicoes/favoritos.js';
  arqs[ALVO] += '\n// ' + 'x'.repeat(1100 * 1024) + '\n';
  const txt = arqs[ALVO]; let gravado = null, gravados = {}, blobQuebrado = false;
  const tam = Buffer.byteLength(txt), grande = tam > 1024 * 1024;
  const ficha = (cam) => { const t = arqs[cam], n = Buffer.byteLength(t), g = n > 1024 * 1024;
    return JSON.stringify({ name: cam.split('/').pop(), path: cam, sha: 'sha_' + encodeURIComponent(cam), size: n, type: 'file', content: g ? '' : Buffer.from(t).toString('base64'), encoding: g ? 'none' : 'base64', _links: { self: 'https://api.github.com/repos/x/y/contents/' + cam, git: 'g', html: 'h' } }); };
  await ctx.route('https://api.github.com/**', async r => {
    const u = r.request().url(), m = r.request().method();
    const cam = decodeURIComponent(((u.match(/contents\/([^?]+)/) || [])[1]) || '');
    if (m === 'PUT') { const j = JSON.parse(r.request().postData()); gravados[cam] = j; if (cam === ALVO) gravado = j; return r.fulfill({ status: 200, contentType: 'application/json', body: '{"content":{"sha":"x"}}' }); }
    if (cam && arqs[cam]) return r.fulfill({ status: 200, contentType: 'application/json', body: ficha(cam) });   // qualquer Accept: a ficha
    const bl = (u.match(/git\/blobs\/sha_(.+)$/) || [])[1];
    if (bl) { const c = decodeURIComponent(bl), t = arqs[c]; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sha: 'x', size: Buffer.byteLength(t), encoding: 'base64', content: Buffer.from(blobQuebrado ? t.slice(0, 5000) : t).toString('base64') }) }); }
    if (cam) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"Not Found"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"permissions":{"push":true}}' });
  });
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  await p.goto('file://' + raiz + '/estudio.html?aba=golpes');
  await p.waitForFunction(() => FF.Estudio.pronto, null, { timeout: 60000 });
  const topo = await p.evaluate(() => { const t = document.querySelector('header.es-topo, .es-topo'); const r = t.getBoundingClientRect(); return { y: r.top, pos: getComputedStyle(t).position }; });
  ok(topo.y < 5 && topo.pos !== 'absolute', 'cabeçalho do Estúdio no topo (' + JSON.stringify(topo) + ')');
  const carregou = await p.evaluate(() => ({ golpes: Object.keys(FF_EDICOES.golpes || {}).length, sons: Object.keys(FF_EDICOES.sons || {}).length, div: FF_EDICOES.divididas }));
  ok(carregou.div && carregou.golpes > 0 && carregou.sons > 0, 'as seções carregaram dos arquivos separados (' + JSON.stringify(carregou) + ')');
  const r = await p.evaluate(async () => {
    localStorage.setItem('ff_github_token', 'x');
    const E = FF.Edicoes; E.gravarPendentes([{ c: ['favoritos', 'teste_envio'], v: { a: 1 }, t: 1 }]); E._cache = null;
    const res = await E.enviar(); return { res, erro: E.erro, pend: E.pendentes().length, ler: typeof E.ler('window.X = {"a":1};') };
  });
  ok(r.ler === 'object', 'ler() devolve o objeto do arquivo');
  ok(r.res.enviado === 1 && !r.erro && r.pend === 0, 'enviar() grava e esvazia as pendentes (' + JSON.stringify(r) + ')');
  if (gravado) {
    const novo = Buffer.from(gravado.content, 'base64').toString('utf8');
    const o = JSON.parse(novo.slice(novo.indexOf('{', novo.indexOf('|| {},') + 6), novo.lastIndexOf('}') + 1)).favoritos;
    const velho = JSON.parse(txt.slice(txt.indexOf('{', txt.indexOf('|| {},') + 6), txt.indexOf('});') + 1)).favoritos;
    ok(o && o.teste_envio, 'a mudança pendente foi junto');
    ok(Object.keys(velho).every(k => o[k]), 'nada do que já estava publicado se perdeu (favoritos: ' + Object.keys(o).length + ')');
    ok(!gravados['data/edicoes/golpes.js'] && gravados['data/edicoes.js'], 'só a seção mudada + o cabeçalho foram gravados (' + Object.keys(gravados).join(', ') + ')');
  } else ok(false, 'nada foi gravado');
  ok(grande, 'o arquivo de teste passa de 1 MB (' + tam + ' bytes) — o caso que quebrou');
  // leitura que não confere (blob cortado): não grava
  gravado = null; blobQuebrado = true;
  const r2 = await p.evaluate(async () => { const E = FF.Edicoes; E.gravarPendentes([{ c: ['favoritos', 'teste_envio2'], v: { a: 2 }, t: 2 }]); E._cache = null; await E.enviar(); return { erro: E.erro, pend: E.pendentes().length }; });
  ok(!gravado && r2.pend === 1 && /não confere/.test(r2.erro || ''), 'leitura errada não grava e guarda a pendente (' + JSON.stringify(r2) + ')');
  // fase 7: barra de status + janela de conflito (lado a lado; escolher o do outro aparelho guarda o nosso na cópia de segurança)
  await p.evaluate(() => { localStorage.setItem('ff_edicoes_conflitos', JSON.stringify([{ c: ['golpes', 'goku', 'kame'], meu: { nome: 'Kame do PC', dano: 1 }, deles: { nome: 'Kame do celular', dano: 1 }, t: 1 }])); FF.Edicoes._cache = null; FF.Estudio.renderSync(); });
  const st = await p.evaluate(() => { const b = document.getElementById('es-status-salvar'); return { tipo: b.dataset.tipo, txt: b.textContent }; });
  ok(st.tipo === 'conflito' && /conflito/.test(st.txt), 'barra de status mostra o conflito (' + JSON.stringify(st) + ')');
  await p.click('#es-status-salvar');
  await p.waitForSelector('.es-conf', { timeout: 5000 });
  const jan = await p.evaluate(() => ({ lados: document.querySelectorAll('.es-conf-lado').length, dif: (document.querySelector('.es-conf .es-dica') || {}).textContent || '' }));
  ok(jan.lados === 2 && /nome/.test(jan.dif), 'janela de conflito lado a lado, mostrando o que difere (' + JSON.stringify(jan) + ')');
  await p.screenshot({ path: '/tmp/conflitos.png' });
  await p.click('.es-conf-lado.deles button');
  const fim = await p.evaluate(() => ({ conf: FF.Edicoes.conflitos().length, desc: (FF.Edicoes.descartados()[0] || {}).v, tipo: document.getElementById('es-status-salvar').dataset.tipo }));
  ok(fim.conf === 0 && fim.desc && fim.desc.nome === 'Kame do PC' && fim.tipo !== 'conflito', 'escolhido o do outro: o nosso ficou na cópia de segurança (' + JSON.stringify(fim) + ')');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
