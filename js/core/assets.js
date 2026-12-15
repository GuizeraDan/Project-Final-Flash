// Carregamento de dados (JSON), imagens e sprites.
// Se data/bundle.js estiver presente (gerado por tools/build_bundle.py), os JSON
// vêm dele — isso permite abrir o index.html direto do disco (file://).
window.FF = window.FF || {};

// Usa os dados da ficha e reconhece também personagens antigos como "Goku (Meio)".
FF.agruparPersonagens = function (ids, ficha) {
  const normalizar = s => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const base = nome => nome.replace(/\s*\([^()]*\)\s*$/, '').trim();
  const comparar = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true }).compare;
  const fases = [[''], ['inicio', 'early', 'z - early'], ['meio', 'mid', 'z - mid'], ['fim', 'end', 'z - end'], ['super']];
  const ordem = periodo => {
    const i = fases.findIndex(f => f.includes(normalizar(periodo)));
    return i < 0 ? fases.length : i;
  };
  const grupos = new Map();
  for (const id of ids) {
    const d = ficha(id) || {}, nome = d.nome || id;
    const raiz = d.familia && ficha(d.familia);
    const familia = base(raiz && raiz.nome || d.familia || nome);
    const chave = normalizar(familia);
    const periodo = d.periodo || (nome.match(/\(([^()]*)\)\s*$/) || [])[1] || '';
    if (!grupos.has(chave)) grupos.set(chave, { familia, chave, membros: [] });
    grupos.get(chave).membros.push({ id, nome, periodo });
  }
  for (const g of grupos.values()) g.membros.sort((a, b) => ordem(a.periodo) - ordem(b.periodo)
    || comparar(a.periodo, b.periodo) || comparar(a.nome, b.nome) || comparar(a.id, b.id));
  return [...grupos.values()].sort((a, b) => comparar(a.familia, b.familia));
};

FF.Assets = {
  json: {},
  images: {},
  sprites: {},

  // 11/12: batalhas e história editadas no Estúdio (edicoes.batalhas[id] / edicoes.historia) valem no jogo todo.
  // batalhas[id] = campos que substituem os do arquivo, ou {novo: true, def} = batalha criada no Estúdio;
  // historia = campos que substituem os de data/historia.json (capítulos, retratos, nomes, título).
  edicaoJSON(path) {
    const D = FF.Edicoes && FF.Edicoes.dados ? FF.Edicoes.dados() : null;
    if (!D) return null;
    const m = /^data\/battles\/(.+)\.json$/.exec(path);
    if (m && D.batalhas && D.batalhas[m[1]]) return { tipo: 'batalha', id: m[1], ed: D.batalhas[m[1]] };
    if (path === 'data/historia.json' && D.historia && Object.keys(D.historia).length) return { tipo: 'historia', ed: D.historia };
    const mm = /^data\/mapas\/(.+)\.json$/.exec(path);   // (15/12) mapas de exploração editados no Estúdio
    if (mm && D.mapas && D.mapas[mm[1]] && Object.keys(D.mapas[mm[1]]).length) return { tipo: 'mapa', id: mm[1], ed: D.mapas[mm[1]] };
    return null;
  },
  comEdicao(path, data) {
    const x = this.edicaoJSON(path);
    if (!x) return data;
    const copia = (o) => JSON.parse(JSON.stringify(o));
    if ((x.tipo === 'batalha' || x.tipo === 'mapa') && x.ed.novo) return Object.assign(copia(x.ed.def || {}), { id: x.id });
    const out = Object.assign(copia(data || {}), copia(x.ed));
    delete out.novo;
    return out;
  },
  // ids dos mapas de exploração (data/mapas/*.json + os criados no Estúdio)
  listaMapas() {
    const s = new Set();
    Object.keys(window.FF_BUNDLE || {}).forEach(k => { const m = /^data\/mapas\/(.+)\.json$/.exec(k); if (m) s.add(m[1]); });
    const D = FF.Edicoes && FF.Edicoes.dados ? FF.Edicoes.dados() : null;
    Object.entries((D && D.mapas) || {}).forEach(([id, v]) => { if (v && v.novo) s.add(id); else if (v && v.apagado) s.delete(id); });
    return [...s];
  },
  // ids de batalhas: as do jogo (bundle) + as criadas no Estúdio
  listaBatalhas() {
    const s = new Set();
    Object.keys(window.FF_BUNDLE || {}).forEach(k => { const m = /^data\/battles\/(.+)\.json$/.exec(k); if (m) s.add(m[1]); });
    const D = FF.Edicoes && FF.Edicoes.dados ? FF.Edicoes.dados() : null;
    Object.entries((D && D.batalhas) || {}).forEach(([id, v]) => { if (v && v.novo) s.add(id); else if (v && v.apagada) s.delete(id); });
    return [...s];
  },
  async loadJSON(path) {
    const x = this.edicaoJSON(path);
    if (x && (x.tipo === 'batalha' || x.tipo === 'mapa') && x.ed.novo) return this.comEdicao(path, null);
    if (this.json[path]) return this.comEdicao(path, this.json[path]);
    let data;
    if (window.FF_BUNDLE && window.FF_BUNDLE[path]) {
      data = window.FF_BUNDLE[path];
    } else {
      const r = await fetch(path);
      if (!r.ok) throw new Error('Falha ao carregar ' + path);
      data = await r.json();
    }
    this.json[path] = data;
    return this.comEdicao(path, data);
  },

  // falha de rede passageira (muitas imagens grandes ao mesmo tempo, site sendo republicado): tenta de novo
  // 2 vezes (a última sem cache) antes de desistir; pedidos iguais ao mesmo tempo dividem o mesmo carregamento
  _imgs: {},
  loadImage(path) {
    if (this.images[path]) return Promise.resolve(this.images[path]);
    if (this._imgs[path]) return this._imgs[path];
    const umaVez = (src) => new Promise((ok, fail) => {
      const img = new Image();
      // ⚡ decodifica fora da thread principal antes de entregar (senão o 1º desenho de cada atlas grande travava
      // tudo enquanto a imagem inteira era decodificada — miniaturas da coluna, do Organizar e do seletor)
      img.onload = () => { if (img.decode) img.decode().then(() => ok(img), () => ok(img)); else ok(img); };
      img.onerror = () => fail(new Error('Falha ao carregar ' + path));
      img.src = src;
    });
    const espera = (ms) => new Promise(r => setTimeout(r, ms));
    const reserva = FF.reservaAcervo ? FF.reservaAcervo(path) : null;   // acervo por file:// sem a cópia local → site
    const p = (async () => {
      const tentativas = [[path, 0], [path, 700], [path + (path.includes('?') ? '&' : '?') + 'r=' + Date.now(), 2000]];
      if (/^(blob|data):/.test(path)) tentativas.length = 1;
      let erro;
      for (const [src, ms] of tentativas) {
        if (ms) await espera(ms);
        try { return await umaVez(src); } catch (e) { erro = e; }
        if (reserva) { try { return await umaVez(reserva); } catch (e) { /* tenta de novo */ } }
      }
      throw erro;
    })().then(img => { this.images[path] = img; return img; }).finally(() => { delete this._imgs[path]; });
    this._imgs[path] = p;
    return p;
  },

  // listas para as ferramentas e a Batalha Livre (inclui o que foi criado no Estúdio e o acervo do ZL3)
  // ⚡ guardada por versão (edições, índice do acervo, bundle): o Estúdio pedia a lista inteira (~17 mil ids) várias
  // vezes a cada redesenho de coluna/seletor. Devolve uma cópia (quem chama pode ordenar/filtrar à vontade).
  listaSprites(comOcultos) {
    const ind = (window.FF_BUNDLE && FF_BUNDLE._indice) || {}, dad = FF.Edicoes ? FF.Edicoes.dados() : null, ac = this.acervo();
    const c = this._lista;
    if (!c || c.ind !== ind || c.dad !== dad || c.ac !== ac) {
      const l = ind.sprites || [];
      const novos = dad ? Object.keys(dad.spritesNovos || {}) : [];
      const t = [...new Set(l.concat(novos, Object.keys(ac)))];
      this._lista = { ind, dad, ac, todos: t, visiveis: t.filter(id => !this.spriteOculto(id)) };   // excluídos no Estúdio somem das listas (o jogo ainda abre se algum golpe usar)
    }
    return (comOcultos ? this._lista.todos : this._lista.visiveis).slice();
  },

  // ---- acervo do Z Legends 3 (tools/extrair_acervo.py): data/acervo/<id>.js, fora do bundle,
  // carregado só quando alguém usa o sprite. Índice (só no Estúdio): data/acervo/indice.js → window.FF_ACERVO_INDICE.acervo = {id: [categoria, nome, nº anims, tipo, fonte]}
  acervo() { return (window.FF_ACERVO_INDICE || {}).acervo || {}; },
  categoriasAcervo() { return (window.FF_ACERVO_INDICE || {}).categorias || {}; },
  doAcervo(id) { return !!this.acervo()[id]; },
  // 'personagens' | 'efeitos' | 'cenarios' | 'interface' | 'cutscenes' para o acervo; 'jogo' para os do projeto
  categoriaSprite(id) { const a = this.acervo()[id]; return a ? a[0] : 'jogo'; },
  infoSprite(id) { return (FF.Edicoes && (FF.Edicoes.dados().spritesInfo || {})[id]) || {}; },
  nomeSprite(id) { const n = this.infoSprite(id).nome; if (n) return n; const a = this.acervo()[id]; return a ? a[1] : id; },
  // ⚡ conjunto dos ocultos (Lixeira) por versão das edições: as listas perguntavam sprite por sprite (~17 mil por desenho)
  spriteOculto(id) {
    const info = FF.Edicoes && FF.Edicoes.dados().spritesInfo;
    if (!info) return false;
    if (!this._ocu || this._ocu.info !== info) { const set = new Set(); for (const k in info) if (info[k] && info[k].oculto) set.add(k); this._ocu = { info, set }; }
    return this._ocu.set.has(id);
  },
  // nome de exibição de uma animação (renomeada no Estúdio; o nome de verdade continua o mesmo nos golpes)
  nomeAnim(id, anim) { const m = this.infoSprite(id).nomesAnims; return (m && m[anim]) || anim; },
  // tipo do conteúdo (vale para todas as fontes): 'personagens' | 'efeitos' | 'cenarios' | 'interface' | 'cutscenes'; 'jogo' fora do acervo
  tipoSprite(id) {
    const ac = this.acervo(), a = ac[id];
    if (!a) return 'jogo';
    const favs = FF.Favoritos ? FF.Favoritos.todos() : null;   // o usuário disse o que é (⭐ no Estúdio)
    const fav = favs && favs[id];
    if (fav) return fav === 'explosoes' ? 'efeitos' : fav;
    return a[3] || a[0];
  },
  fonteSprite(id) { const a = this.acervo()[id]; return a ? (a[4] || '') : ''; },
  // série do personagem (Beyond Jump: Naruto, One Piece…): subgrupo da categoria na coluna do Estúdio
  serieSprite(id) { const a = this.acervo()[id]; return a ? (a[5] || '') : ''; },
  // nomes das animações de todo o acervo (para buscar sem baixar as imagens) — só o Estúdio usa
  animsAcervo() {
    if (window.FF_ACERVO_ANIMS) return Promise.resolve(window.FF_ACERVO_ANIMS);
    if (!this._pAnims) this._pAnims = this.script('data/acervo/indice_anims.js').then(() => window.FF_ACERVO_ANIMS || {}, () => { this._pAnims = null; return {}; });
    return this._pAnims;
  },
  // <script> em vez de fetch: funciona também abrindo o jogo direto do disco (file://)
  script(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => { s.remove(); ok(); };
      s.onerror = () => { s.remove(); fail(new Error('Falha ao carregar ' + src)); };
      document.head.appendChild(s);
    });
  },
  _acervoDefs: {},
  _acervoEsperando: {},
  defAcervo(id) {
    const path = 'data/sprites/' + id + '.json';
    if (this.json[path]) return Promise.resolve(this.json[path]);
    if (!this._acervoEsperando[id]) {
      this._acervoEsperando[id] = this.script('data/acervo/' + id + '.js').then(() => {
        const d = this._acervoDefs[id];
        if (!d) throw new Error('Sprite do acervo vazio: ' + id);
        delete this._acervoDefs[id];
        return (this.json[path] = d);
      }).catch(e => { delete this._acervoEsperando[id]; throw e; });
    }
    return this._acervoEsperando[id];
  },
  listaPersonagens() {
    const l = ((window.FF_BUNDLE && FF_BUNDLE._indice) || {}).personagens || [];
    const novos = FF.Edicoes ? FF.Edicoes.personagensNovos() : [];
    return [...new Set(l.concat(novos))];
  },

  // pedidos ao mesmo tempo do mesmo sprite recebem o mesmo carregamento (não baixa duas vezes)
  _carregando: {},
  loadSprite(id) {
    if (this.sprites[id]) return Promise.resolve(this.sprites[id]);
    if (!this._carregando[id]) {
      this._carregando[id] = this._loadSprite(id).finally(() => { delete this._carregando[id]; });
    }
    return this._carregando[id];
  },
  // ⇱ Separar por referência (10/12): spritesNovos[id] = {ref: "orig#anim", separadoDe, escala?, espelhar?, tipo?}
  // — sem cópia dos quadros; o sprite é montado do original do acervo (o arquivo cru, antes das edições: a
  // animação separada costuma estar apagada no original). defNovo = a ficha completa, se o original já carregou.
  defDeRef(id, n) {
    const [orig, anim] = String(n.ref).split('#');
    const od = this.defCru(orig), a = od && od.anims && od.anims[anim];
    if (!a || !a.frames || !a.frames.length) return null;
    const usados = [], mapa = new Map();
    a.frames.forEach(f => { if (!mapa.has(f[0])) { mapa.set(f[0], usados.length); usados.push(od.atlases[f[0]]); } });
    const frames = a.frames.map(f => { const q = f.slice(); q[0] = mapa.get(f[0]); if (q[7] == null) q[7] = 1; return q; });
    const def = { id, atlases: usados, anims: { [anim]: { fps: a.fps || 0, loop: !!a.loop, repeatTo: a.repeatTo || 0, pingpong: false, frames } }, separadoDe: n.ref };
    ['cor', 'corModo', 'corForca', 'corLuz', 'corSat', 'corSolido', 'corDetalhe', 'tags'].forEach(k => { if (a[k] != null) def.anims[anim][k] = JSON.parse(JSON.stringify(a[k])); });
    const esc = n.escala != null ? n.escala : od.escala;
    if (esc) def.escala = esc;
    if (n.espelhar || od.espelhar) def.espelhar = true;
    if (n.tipo || od.tipo) def.tipo = n.tipo || od.tipo;
    return def;
  },
  defCru(id) { return this.json['data/sprites/' + id + '.json'] || this._acervoDefs[id] || null; },   // ficha do acervo já baixada, sem edições
  defNovo(id) {
    const n = FF.Edicoes && (FF.Edicoes.dados().spritesNovos || {})[id];
    if (!n || !n.ref || n.anims) return n;
    return this.defDeRef(id, n) || Object.assign({ atlases: [], anims: {} }, n);
  },
  async _loadSprite(id) {
    let novo = FF.Edicoes && (FF.Edicoes.dados().spritesNovos || {})[id];
    if (novo && novo.ref && !novo.anims) {
      await this.defAcervo(String(novo.ref).split('#')[0]).catch(() => null);
      novo = this.defDeRef(id, novo);
      if (!novo) throw new Error('A animação original de "' + id + '" não foi encontrada.');
    }
    // cópia: as edições do usuário são aplicadas por cima e o original do JSON fica intacto
    // fora do bundle = acervo (o jogo não carrega o índice do acervo: tenta direto data/acervo/<id>.js)
    const noBundle = !!(window.FF_BUNDLE && FF_BUNDLE['data/sprites/' + id + '.json']);
    let fonte = novo;
    if (!fonte && !noBundle && (this.doAcervo(id) || !window.FF_ACERVO_INDICE)) fonte = await this.defAcervo(id).catch(() => null);
    if (!fonte) fonte = await this.loadJSON('data/sprites/' + id + '.json');
    const def = JSON.parse(JSON.stringify(fonte));
    const info = FF.Edicoes && (FF.Edicoes.dados().spritesInfo || {})[id];
    // lutador do elenco (acervo): escala para o tamanho dos outros, pé na base do desenho, sprite que olha para a esquerda
    const aj = FF.Elenco && FF.Elenco.ajustes[id];
    if (aj) {
      if (aj.escala && !def.escala) def.escala = aj.escala;
      if (aj.dy) Object.values(def.anims || {}).forEach(a => a.frames.forEach(f => { f[6] += aj.dy; }));
      if (aj.espelhar) def.espelhar = true;
    }
    if (info && info.escala) { def._escalaOrig = def.escala; def.escala = info.escala; }
    // imagens extras (quadros trazidos do computador para um sprite do jogo, no Estúdio)
    if (info && Array.isArray(info.atlas) && info.atlas.length) { def._atlasBase = def.atlases.length; def.atlases = def.atlases.concat(info.atlas); }
    // imagens importadas (assets/img/usr/): usa a cópia do aparelho enquanto existir
    const caminhos = await Promise.all(def.atlases.map(p => (FF.ImagensUsr && /assets\/img\/usr\//.test(p)) ? FF.ImagensUsr.url(p).catch(() => p) : (FF.urlAcervo ? FF.urlAcervo(p) : p)));
    const imgs = await Promise.all(caminhos.map(p => this.loadImage(p)));
    const set = new FF.SpriteSet(def, imgs);
    if (FF.Mods) FF.Mods.aplicar(id, set);          // quadros editados pelo usuário (aba Sprites do Estúdio)
    this.sprites[id] = set;
    return set;
  },
  // esquece o sprite carregado (o Estúdio recarrega depois de mudar algo)
  descarregarSprite(id) { delete this.sprites[id]; },

  async loadCharacter(id, _cadeia) {
    let def = null;
    const ed = FF.Edicoes && (FF.Edicoes.dados().personagens || {})[id];
    if (FF.Elenco && FF.Elenco.eh(id)) { await FF.Elenco.garantir(id); def = FF.Elenco.def(id); }   // elenco da Batalha Livre (acervo)
    else if (!(ed && ed.novo)) def = JSON.parse(JSON.stringify(await this.loadJSON('data/characters/' + id + '.json')));
    if (FF.Edicoes) def = FF.Edicoes.aplicarPersonagem(id, def);     // atributos/formas/buffs/IA do Estúdio
    // 🧬 herança (11/12): variante com "herdaDe" pega tudo do original (já com as edições dele) e só troca o que tem
    // a cadeia inteira leva o mesmo conjunto (A → B → A não entra em laço; cargas em paralelo não se misturam)
    if (def && def.herdaDe && def.herdaDe !== id) def = await this.herdar(def, id, _cadeia || new Set([id]));
    return FF.Edicoes ? FF.Edicoes.aplicarGolpes(def) : def;         // golpes alterados no Estúdio
  },
  // junta o original por baixo da variante: campos de topo da variante mandam; mapas (formas, buffs, golpes) são
  // juntados item a item (uma forma ou golpe da variante troca só aquele). Cadeia (A herda de B que herda de C) funciona.
  MAPAS_HERANCA: ['formas', 'buffs', 'golpes', 'vozes', 'atributos'],
  async herdar(def, id, vistos) {
    const baseId = def.herdaDe;
    if (vistos.has(baseId)) return def;   // ciclo: fica sem herança
    vistos.add(baseId);
    let base;
    try { base = JSON.parse(JSON.stringify(await this.loadCharacter(baseId, vistos))); } catch (e) { console.warn('[FF] herança: original não achado', baseId); return def; }
    const out = Object.assign({}, base);
    for (const [k, v] of Object.entries(def)) {
      if (v === undefined) continue;
      if (this.MAPAS_HERANCA.includes(k) && v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') out[k] = Object.assign({}, base[k], JSON.parse(JSON.stringify(v)));
      else out[k] = JSON.parse(JSON.stringify(v));
    }
    out.id = id; out.herdaDe = baseId;
    if (!def.familia && base.familia) out.familia = base.familia; else if (!def.familia) out.familia = baseId;
    delete out._golpesOrig;
    return out;
  },
};

// chamado por cada data/acervo/<id>.js ao carregar
window.FF_ACERVO_DEF = function (id, def) { FF.Assets._acervoDefs[id] = def; };
