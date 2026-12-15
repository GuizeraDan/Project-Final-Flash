// Service worker do Final Flash: faz o jogo abrir sem internet e atualizar sozinho.
// - Código e dados (html, js, css, json): rede primeiro → sempre a versão mais nova quando há internet;
//   sem internet, usa a cópia guardada.
// - Imagens e sons: cache primeiro (rápido) e atualiza a cópia em segundo plano.
const CACHE = 'finalflash-v71';
const CACHE_ACERVO = 'finalflash-acervo';   // imagens/sons do acervo (outro repositório): guardadas ao usar, com limite
const MAX_ACERVO = 900;
const LIMPAR_ACERVO = /\/assets\/img\/acervo\/(mc|uh|spw)_/;   // troque quando regravar imagens do acervo sem mudar o nome
const ESSENCIAIS = [
  './', 'index.html', 'estudio.html', 'manifest.webmanifest', 'versao.json',
  'css/style.css', 'css/estudio.css', 'css/estudio_sprites.css', 'css/estudio_personagens.css', 'data/bundle.js', 'data/acervo/indice.js',
  'js/core/acervo_url.js', 'js/core/clock.js', 'data/edicoes.js', 'data/edicoes/estadoGolpes.js', 'data/edicoes/golpes.js', 'data/edicoes/habilidades.js', 'data/edicoes/sprites.js', 'data/edicoes/personagens.js', 'data/edicoes/spritesNovos.js', 'data/edicoes/spritesInfo.js', 'data/edicoes/ko.js', 'data/edicoes/entrada.js', 'data/edicoes/saida.js', 'data/edicoes/sparking.js', 'data/edicoes/artes.js', 'data/edicoes/artesSupremo.js', 'data/edicoes/favoritos.js', 'data/edicoes/favSons.js', 'data/edicoes/sons.js', 'data/edicoes/favoritosPastas.js', 'data/edicoes/favSonsPastas.js', 'data/edicoes/aliasAnim.js', 'data/edicoes/batalhas.js', 'data/edicoes/historia.js', 'data/edicoes/trechos.js', 'data/edicoes/audio.js', 'data/edicoes/interface.js', 'data/edicoes/trilha.js', 'data/edicoes/mapas.js', 'data/acervo/organizacao.js', 'js/core/edicoes.js', 'js/core/modificacoes.js', 'js/core/assets.js', 'js/core/experimentos.js', 'js/core/sprite.js', 'js/core/audio.js', 'js/core/musica.js', 'js/core/input.js', 'js/core/retrato.js',
  'js/core/habilidades.js', 'js/ui/selecao.js', 'js/ui/menu_golpes.js', 'js/ui/cartas.js', 'css/cartas.css', 'assets/fonts/Anton-Regular.ttf', 'js/ui/comando.js', 'css/comando.css', 'js/ui/tutorial.js', 'js/ui/treinar.js', 'js/ui/pausa.js',
  'js/battle/fighter.js', 'js/battle/estados.js', 'js/battle/script.js', 'js/battle/ai.js', 'js/battle/hud.js', 'js/battle/battle.js', 'js/battle/cena.js', 'js/battle/linha.js', 'js/battle/efeitos_extra.js', 'js/battle/regras.js', 'js/battle/ko.js', 'js/core/imagens_usr.js',
  'js/pwa.js', 'js/ui/dialogo.js', 'js/ui/ilha_mestre.js',
  'pesca.html', 'css/pesca.css', 'js/ui/pesca.js', 'js/ui/pescaria.js', 'js/ui/peixes_mar.js', 'atlas.html', 'js/ui/atlas.js', 'js/ui/viagem.js', 'js/ui/praia.js', 'assets/img/atlas/kame.png', 'assets/img/atlas/terra.png', 'assets/img/atlas/base.png', 'assets/img/atlas/karin.png', 'assets/img/atlas/templo.png', 'assets/img/pesca/cachoeira.png', 'assets/img/pesca/goku.png', 'css/dialogo.css', 'css/mapa.css', 'js/main.js',
  'js/estudio/codecs.js', 'js/estudio/nucleo.js', 'js/estudio/palco.js', 'js/estudio/linha_ui.js', 'js/estudio/navegador.js', 'js/estudio/seletor.js', 'js/estudio/esquema.js', 'js/estudio/props.js', 'js/estudio/ficha.js', 'js/estudio/arte.js', 'js/estudio/golpes.js', 'js/estudio/ir_para.js', 'js/estudio/sprites_arq.js', 'js/estudio/montador.js', 'js/estudio/sprites.js', 'js/estudio/sons.js', 'js/estudio/pixel.js', 'js/estudio/usos.js', 'js/estudio/sprites_io.js', 'js/estudio/personagens.js', 'js/estudio/projeto.js',
  'data/acervo/sons.js', 'js/core/elenco.js', 'js/core/favoritos.js', 'js/core/sons_usr.js', 'js/estudio/favoritos.js', 'js/estudio/juntar.js', 'js/estudio/montagem.js', 'js/estudio/organizar.js', 'js/estudio/repetidas.js', 'js/estudio/separar.js',
  'js/estudio/transformacoes.js', 'js/estudio/regras_ui.js', 'js/estudio/batalhas.js', 'js/estudio/historia.js', 'js/estudio/mapas_ui.js', 'js/estudio/historico.js', 'js/estudio/depurador.js', 'js/estudio/guia.js',
  'assets/img/titulo_fundo.jpg', 'assets/icones/icone-192.png', 'assets/icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // um arquivo que falhar não impede a instalação
    await Promise.all(ESSENCIAIS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    // imagens dos sprites (lidas do índice do bundle) para jogar offline
    try {
      const txt = await (await fetch('data/bundle.js', { cache: 'reload' })).text();
      const imgs = [...new Set(txt.match(/assets\/img\/[\w\-]+\.png/g) || [])];
      await Promise.all(imgs.map(u => c.add(u).catch(() => {})));
    } catch (err) { /* segue sem as imagens; serão guardadas ao usar */ }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== CACHE_ACERVO) await caches.delete(k);
    // imagens do acervo regravadas no lugar (02/12: quadros girados do Mini Champion, Ultimate Heroes e Super Pixel Warriors desvirados) — tira as cópias velhas
    try { const c = await caches.open(CACHE_ACERVO); for (const r of await c.keys()) if (LIMPAR_ACERVO.test(new URL(r.url).pathname)) await c.delete(r); } catch (err) { /* segue */ }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const midia = /\.(png|ogg|mp3|jpg|webp)$/i.test(url.pathname);
  e.respondWith(midia ? cacheParaRede(req, e) : redeParaCache(req));
});

async function redeParaCache(req) {
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    return (await c.match(req, { ignoreSearch: true })) || (await c.match('index.html')) || Response.error();
  }
}

// acervo cheio: tira os mais antigos (a ordem das chaves é a de entrada)
let aparando = false;
async function aparar(c) {
  if (aparando) return; aparando = true;
  try { const ks = await c.keys(); for (let i = 0; i < ks.length - MAX_ACERVO; i++) await c.delete(ks[i]); } catch (err) { /* segue */ }
  aparando = false;
}
async function cacheParaRede(req, e) {
  const acervo = /\/(assets\/img\/acervo|assets\/audio\/acervo)\//.test(new URL(req.url).pathname);
  const c = await caches.open(acervo ? CACHE_ACERVO : CACHE);
  if (acervo) e.waitUntil(aparar(c));
  const guardado = await c.match(req);
  const rede = fetch(req).then(r => { if (r.ok && r.status === 200) c.put(req, r.clone()); return r; }).catch(() => null);
  if (guardado) { e.waitUntil(rede); return guardado; }
  return (await rede) || Response.error();
}
