// Portão da fase 7 (10/12): edições divididas em um arquivo por seção, com a rede caindo e conflito entre aparelhos.
// O GitHub é simulado (vários arquivos, sha por arquivo, 409 quando o sha mudou) e nada pode se perder:
//  1. a rede cai no meio do envio → o que já foi fica lá, o resto continua neste aparelho e sai na próxima tentativa
//  2. outro aparelho mudou o mesmo item → vira conflito (não sobrescreve), o resto da seção vai; a tela continua com o nosso;
//     "ficar com o meu" envia o nosso por cima; "ficar com o do outro" guarda o nosso na cópia de segurança
//  3. outro aparelho gravou a seção junto (409) → lê de novo e grava
//  4. GitHub com o arquivo único antigo → não grava nada
//  5. sem internet já na leitura → "Rascunho neste aparelho · sem internet" e nova tentativa marcada
const fs = require('fs'), vm = require('vm'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) falhas++; };
const mem = {};
const ctx = { localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } },
  console, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 20)), clearTimeout, Date, JSON, Promise, btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'), unescape, escape, encodeURIComponent, decodeURIComponent, TextEncoder };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js/core/edicoes.js'), 'utf8'), ctx);
const E = ctx.FF.Edicoes;
E.conectado = () => true;
// ---- GitHub simulado ----
const arqs = {}; const shas = {}; let n = 0;
const gravarRemoto = (p, t) => { arqs[p] = t; shas[p] = 's' + (++n); };
const publicado = { versao: 1, rev: 100, golpes: { goku: { kame: { v: 'original' }, soco: { v: 1 } } }, sons: { a: { nome: 'A' } }, favoritos: {} };
gravarRemoto('data/edicoes.js', E.escrever(publicado));
for (const s of E.SECOES) gravarRemoto(E.arqSecao(s), E.escreverSecao(s, publicado[s] || {}));
let quedaNoPut = null, quedaNaLeitura = false, conflito409 = 0, puts = [];
E.api = async (url, o) => {
  await new Promise(r => setTimeout(r, 2));
  const cam = (url.match(/contents\/([^?]+)/) || [])[1];
  if (quedaNaLeitura) throw new TypeError('Failed to fetch');
  if (o && o.method === 'PUT') {
    if (quedaNoPut && quedaNoPut(cam)) throw new TypeError('Failed to fetch');
    const b = JSON.parse(o.body);
    if (conflito409 > 0) { conflito409--; gravarRemoto(cam, arqs[cam]); }   // outro aparelho gravou antes: sha mudou
    if (arqs[cam] && b.sha !== shas[cam]) { const e = new Error('sha não confere'); e.status = 409; throw e; }
    gravarRemoto(cam, E.de64(b.content)); puts.push(cam); return {};
  }
  if (!(cam in arqs)) { const e = new Error('Not Found'); e.status = 404; throw e; }
  return { content: E.b64(arqs[cam]), encoding: 'base64', sha: shas[cam], size: Buffer.byteLength(arqs[cam]) };
};
const remoto = () => { const o = E.ler(arqs['data/edicoes.js']); for (const s of E.SECOES) o[s] = E.lerSecao(arqs[E.arqSecao(s)], s); return o; };
ctx.FF_EDICOES = JSON.parse(JSON.stringify(publicado));   // o que este aparelho carregou do site

(async () => {
  // ---- 1. rede cai no meio (a 2ª seção não vai) ----
  E._registrar(['golpes', 'goku', 'soco'], { v: 2 });
  E._registrar(['sons', 'b'], { nome: 'B' });
  quedaNoPut = (cam) => /sons\.js$/.test(cam);
  let r = await E.enviar();
  ok(remoto().golpes.goku.soco.v === 2, '1. a seção golpes chegou antes da queda');
  ok(E.pendentes().length === 1 && E.pendentes()[0].c[0] === 'sons', '1. o que não foi (sons) continua guardado neste aparelho (' + JSON.stringify(E.pendentes().map(m => m.c)) + ')');
  ok(E.semRede && E.estadoSalvar().tipo === 'rascunho' && /sem internet/.test(E.estadoSalvar().texto), '1. estado: ' + E.estadoSalvar().texto);
  ok(E.proximaTentativa > 0, '1. nova tentativa marcada sozinha');
  quedaNoPut = null;
  await new Promise(r => setTimeout(r, 120));   // a tentativa automática (acelerada no teste) roda
  if (E.pendentes().length) await E.enviar();
  ok(remoto().sons.b && remoto().sons.b.nome === 'B' && remoto().sons.a.nome === 'A' && !E.pendentes().length, '1. a rede voltou: sons enviados, nada perdido');
  ok(E.estadoSalvar().tipo === 'ok' && E.estadoSalvar().texto === 'Sincronizado', '1. estado: ' + E.estadoSalvar().texto);
  ok(/Estúdio: revisão/.test(JSON.stringify(puts)) || puts.indexOf('data/edicoes.js') >= 0, '1. cabeçalho com revisão nova gravado');

  // ---- 2. conflito: outro aparelho mudou o kame e o favorito X ----
  const outro = remoto(); outro.golpes.goku.kame = { v: 'do celular' }; outro.favoritos.x = 'efeitos';
  gravarRemoto(E.arqSecao('golpes'), E.escreverSecao('golpes', outro.golpes));
  gravarRemoto(E.arqSecao('favoritos'), E.escreverSecao('favoritos', outro.favoritos));
  E._registrar(['golpes', 'goku', 'kame'], { v: 'do pc' });          // este aparelho ainda conhecia o original
  E._registrar(['golpes', 'goku', 'novo'], { v: 'golpe novo' });     // mesma seção, sem conflito
  E._registrar(['favoritos', 'x'], 'efeitos');                      // igual ao do outro: não é conflito
  r = await E.enviar();
  let R = remoto();
  ok(R.golpes.goku.kame.v === 'do celular', '2. o kame do outro aparelho NÃO foi sobrescrito');
  ok(R.golpes.goku.novo && R.golpes.goku.novo.v === 'golpe novo', '2. o resto da seção foi (golpe novo)');
  ok(E.conflitos().length === 1 && E.conflitos()[0].deles.v === 'do celular' && E.conflitos()[0].meu.v === 'do pc', '2. um conflito para escolher (o favorito igual não conta)');
  ok(E.dados().golpes.goku.kame.v === 'do pc', '2. a tela continua com o deste aparelho até escolher');
  ok(E.estadoSalvar().tipo === 'conflito', '2. estado: ' + E.estadoSalvar().texto);
  await E.resolver(0, 'meu');
  ok(remoto().golpes.goku.kame.v === 'do pc' && !E.conflitos().length, '2. "ficar com o meu" envia o nosso por cima');
  ok(E.descartados()[0] && E.descartados()[0].v.v === 'do celular', '2. o do outro aparelho ficou na cópia de segurança');
  // agora escolhendo o do outro
  const outro2 = remoto(); outro2.sons.a = { nome: 'A do celular' };
  gravarRemoto(E.arqSecao('sons'), E.escreverSecao('sons', outro2.sons));
  E._registrar(['sons', 'a'], { nome: 'A do pc' });
  await E.enviar();
  ok(E.conflitos().length === 1, '2. segundo conflito (sons.a)');
  E.resolver(0, 'deles');
  ok(E.dados().sons.a.nome === 'A do celular' && remoto().sons.a.nome === 'A do celular' && !E.pendentes().length, '2. "ficar com o do outro": a tela mostra o dele, nada enviado');
  ok(E.descartados()[0].v.nome === 'A do pc', '2. o nosso ficou na cópia de segurança');

  // ---- 3. 409: outro aparelho gravou a seção junto ----
  conflito409 = 1;
  E._registrar(['golpes', 'goku', 'soco'], { v: 3 });
  r = await E.enviar();
  ok(remoto().golpes.goku.soco.v === 3 && !E.pendentes().length && E.estado === 'ok', '3. 409: leu de novo e gravou (' + JSON.stringify(r) + ')');

  // ---- 4. GitHub com o arquivo único antigo: não grava ----
  const cab = arqs['data/edicoes.js']; const antes = JSON.stringify(arqs);
  const velho = remoto(); delete velho.divididas; velho.formato = 2;
  gravarRemoto('data/edicoes.js', '// antigo\nwindow.FF_EDICOES = ' + JSON.stringify(velho) + ';\n');
  const antes2 = JSON.stringify(arqs);
  E._registrar(['favoritos', 'y'], 'efeitos');
  r = await E.enviar();
  ok(JSON.stringify(arqs) === antes2 && E.pendentes().length === 1 && /formato antigo/.test(E.erro || ''), '4. formato antigo no GitHub: nada gravado, a mudança fica guardada');
  gravarRemoto('data/edicoes.js', cab); void antes;

  // ---- 5. sem internet já na leitura ----
  quedaNaLeitura = true;
  r = await E.enviar();
  ok(E.pendentes().length === 1 && E.semRede && /sem internet/.test(E.estadoSalvar().texto), '5. sem internet: ' + E.estadoSalvar().texto);
  quedaNaLeitura = false;
  await new Promise(r => setTimeout(r, 120));
  if (E.pendentes().length) await E.enviar();
  ok(remoto().favoritos.y === 'efeitos' && !E.pendentes().length, '5. a internet voltou e a mudança chegou');

  // ---- arquivos ----
  ok(E.SECOES.every(s => arqs[E.arqSecao(s)]), 'uma seção por arquivo (' + E.SECOES.length + ')');
  ok(E.ler(arqs['data/edicoes.js']).divididas && !('golpes' in E.ler(arqs['data/edicoes.js'])), 'cabeçalho sem as seções');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('FALHOU ' + e.stack); process.exit(1); });
