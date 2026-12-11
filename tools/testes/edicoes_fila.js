// Teste da fila de envio do FF.Edicoes: mudanças feitas DURANTE um envio não podem se perder
// (bug: renomear o sprite logo depois do 🎞 Juntar levava junto a animação nova).
const fs = require('fs'), vm = require('vm'), path = require('path');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) process.exitCode = 1; };
const mem = {};
const ctx = { window: {}, localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }, console, setTimeout, clearTimeout, Date, JSON, Promise, atob, btoa, TextEncoder, TextDecoder, Uint8Array, String, escape, unescape, encodeURIComponent, decodeURIComponent };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js/core/edicoes.js'), 'utf8'), ctx);
const E = ctx.FF.Edicoes;
// fase 7: o GitHub simulado guarda vários arquivos (cabeçalho + uma seção por arquivo); "remoto" = tudo junto
const arqs = { 'data/edicoes.js': E.escrever({ versao: 1, rev: 1 }) }; let puts = 0;
const remotoAtual = () => { const o = E.ler(arqs['data/edicoes.js']); for (const [p, t] of Object.entries(arqs)) if (p !== 'data/edicoes.js') { const sec = p.slice(13, -3); o[sec] = E.lerSecao(t, sec); } return o; };
E.conectado = () => true;
let grande = false;   // simula o arquivo acima de 1 MB: a API manda content vazio e o texto vem pelo blob
E.api = async (url, o) => {
  await new Promise(r => setTimeout(r, 30));
  const cam = (url.match(/contents\/([^?]+)/) || [])[1], blob = (url.match(/git\/blobs\/(.+)$/) || [])[1];
  if (o && o.method === 'PUT') { puts++; arqs[cam] = E.de64(JSON.parse(o.body).content); return {}; }
  if (blob) return { encoding: 'base64', content: E.b64(arqs[decodeURIComponent(blob)]) };
  if (!(cam in arqs)) { const e = new Error('Not Found'); e.status = 404; throw e; }
  const t = arqs[cam], size = Buffer.byteLength(t);
  return grande ? { content: '', encoding: 'none', sha: encodeURIComponent(cam), size } : { content: E.b64(t), encoding: 'base64', sha: 'x' + puts, size };
};
(async () => {
  let remoto;
  // 1º envio começa com o atlas; durante ele: animação nova + nome no MESMO caminho do atlas
  const p1 = E.set(['spritesInfo', 'dlz_10_3'], { atlas: ['a.png'] });
  await new Promise(r => setTimeout(r, 5));
  E.set(['sprites', 'dlz_10_3', 'TESTE_4'], { fps: 1, frames: [[0], [1]] });
  E.setDepois(['spritesInfo', 'dlz_10_3'], { atlas: ['a.png'], nome: 'TESTE 4' }, 10);
  await p1;
  ok(E.pendentes().length === 2, 'depois do 1º envio sobram as 2 mudanças feitas durante ele (' + E.pendentes().length + ')');
  await new Promise(r => setTimeout(r, 200));
  await E.enviar(); remoto = remotoAtual();
  ok(remoto.sprites && remoto.sprites.dlz_10_3 && remoto.sprites.dlz_10_3.TESTE_4 && remoto.sprites.dlz_10_3.TESTE_4.frames.length === 2, 'a animação chegou ao GitHub');
  ok(remoto.spritesInfo.dlz_10_3.nome === 'TESTE 4', 'o nome chegou ao GitHub');
  ok(E.pendentes().length === 0, 'fila vazia no fim');
  // arquivo acima de 1 MB: lê pelo raw e envia normalmente (antes: "Unexpected end of JSON input")
  grande = true;
  await E.set(['spritesInfo', 'zz_grande'], { nome: 'Grande' }); remoto = remotoAtual();
  ok(remoto.spritesInfo.zz_grande && remoto.sprites.dlz_10_3.TESTE_4 && E.pendentes().length === 0 && E.estado === 'ok', 'arquivo acima de 1 MB: lido pelo raw e enviado sem perder nada (' + E.estado + (E.erro ? ': ' + E.erro : '') + ')');
})();
