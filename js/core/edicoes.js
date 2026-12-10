// Edições do usuário que valem no jogo todo e em todos os aparelhos.
// - Fonte: data/edicoes.js (window.FF_EDICOES), publicado com o site.
// - O Estúdio grava nesse arquivo direto no repositório do GitHub (precisa de uma chave de acesso,
//   configurada uma vez por aparelho em "☁ Sincronizar"). O GitHub Pages republica e os outros
//   aparelhos recebem ao recarregar.
// - Sem chave (ou sem internet), a edição fica "pendente" neste aparelho e já vale aqui;
//   é enviada quando conectar.
// Seções: golpes[personagem][golpe] (substitui o golpe original; null = voltar ao original),
//         habilidades[id], sprites[sprite][animação],
//         personagens[id]   (Estúdio: campos que substituem os do JSON — nome, atributos, formas, buffs, ia,
//                            vozes, formaInicial; ou {"novo": true, "def": {...}} para um personagem criado),
//         favoritos["sprite" | "sprite#animação"] = "efeitos"|"personagens"|"cenarios"|"interface"  (Estúdio: ⭐ do usuário),
//         sons[id do som] = {nome?, apagado?, usr?, dur?}  (Estúdio: renomear/excluir qualquer som; usr = importado,
//                            arquivo em assets/audio/usr/, id "usr/<nome>.<ext>"),
//         spritesInfo[id].nome / .oculto (Estúdio: nome de exibição / sprite excluído das listas),
//         favSons[id do som] = categoria (explosao, golpe, ki, aura, voz, movimento, musica, interface, outros),
//         ko[id|"padrao"]   (Estúdio: cena de KO — linha do tempo tocada quando o personagem é derrotado; js/battle/ko.js),
//         spritesNovos[id]  (Estúdio: definição de sprite importado; atlas em assets/img/usr/<id>.png),
//         spritesInfo[id]   (Estúdio: {"escala": N} escala geral de um sprite/efeito;
//                            "atlas": [caminhos] imagens extras somadas aos atlas do sprite do jogo —
//                            quadros trazidos do computador ou redimensionados; os quadros apontam o índice).
// Imagens importadas: enviadas pela API (contents) para assets/img/usr/; enquanto não vão, ficam no
// IndexedDB do aparelho (FF.ImagensUsr) e são usadas de lá.
window.FF = window.FF || {};

FF.Edicoes = {
  REPO: 'GuizeraDan/Project-Final-Flash',
  ARQ: 'data/edicoes.js',
  PEND: 'ff_edicoes_pendentes',
  TOKEN: 'ff_github_token',

  ULT: 'ff_edicoes_ultimo',
  SECOES: ['estadoGolpes', 'golpes', 'habilidades', 'sprites', 'personagens', 'spritesNovos', 'spritesInfo', 'ko', 'entrada', 'saida', 'sparking', 'artes', 'artesSupremo', 'favoritos', 'favSons', 'sons', 'favoritosPastas', 'favSonsPastas', 'aliasAnim'],
  // publicado no site, ou a versão que este aparelho acabou de enviar (o site leva ~1 min para publicar):
  // vale a de "rev" mais nova
  base() {
    let e = window.FF_EDICOES || {};
    try {
      let u = JSON.parse(localStorage.getItem(this.ULT) || 'null');
      if (u && (u._links || u.git_url)) { localStorage.removeItem(this.ULT); u = null; }   // cópia estragada pela leitura errada de 03/12
      if (u && (u.rev || 0) > (e.rev || 0)) e = u;
      else if (u) localStorage.removeItem(this.ULT);     // o site já tem esta (ou uma mais nova)
    } catch (x) { /* sem armazenamento */ }
    const o = {};
    this.SECOES.forEach(k => { o[k] = e[k] || {}; });
    // organização do acervo assada (data/acervo/organizacao.js, só o Estúdio carrega — tools/assar_edicoes.py):
    // fica por baixo; o edicoes.js manda por cima, campo a campo (null = campo tirado)
    const B = window.FF_EDICOES_BASE;
    if (B && B.spritesInfo) o.spritesInfo = this.juntarInfo(B.spritesInfo, o.spritesInfo);
    // animações apagadas de sprites do acervo (Lixeira do Estúdio) também moram na organização assada (10/12);
    // o edicoes.js manda por cima ({"apagada": false} = restaurada, ver valorSprite)
    if (B && B.sprites) for (const [id, m] of Object.entries(B.sprites)) o.sprites[id] = Object.assign({}, m, o.sprites[id] || {});
    return o;
  },
  juntarInfo(b, e) {
    const r = {};
    for (const id of new Set(Object.keys(b).concat(Object.keys(e || {})))) {
      const v = Object.assign({}, b[id] || {}, (e || {})[id] || {});
      for (const k of Object.keys(v)) if (v[k] === null) delete v[k];
      if (Object.keys(v).length) r[id] = v;
    }
    return r;
  },
  // o que gravar em spritesInfo[id] para a informação ficar igual a v (completa, sem os campos tirados):
  // campos da organização assada que saíram viram null (senão voltariam de baixo)
  infoGravar(id, v) {
    const b = ((window.FF_EDICOES_BASE || {}).spritesInfo || {})[id];
    const r = {};
    Object.keys(v || {}).forEach(k => { if (v[k] != null) r[k] = v[k]; });
    if (b) Object.keys(b).forEach(k => { if (!(k in r)) r[k] = null; });
    return Object.keys(r).length ? r : null;
  },
  pendentes() { try { return JSON.parse(localStorage.getItem(this.PEND) || '[]'); } catch (e) { return []; } },
  // armazenamento cheio: a mudança vale na tela, mas não ficou guardada no aparelho — avisa (antes era silencioso)
  gravarPendentes(l) {
    try { localStorage.setItem(this.PEND, JSON.stringify(l)); this.cheio = false; }
    catch (e) {
      try { localStorage.removeItem(this.ULT); localStorage.setItem(this.PEND, JSON.stringify(l)); this.cheio = false; return; } catch (x) { /* continua cheio */ }
      this.cheio = true;
    }
  },

  // aplica uma lista de mudanças [{c: [seção, a, b], v}] sobre um objeto de edições
  aplicarLista(obj, lista) {
    for (const m of lista) {
      let o = obj;
      for (let k = 0; k < m.c.length - 1; k++) o = (o[m.c[k]] = o[m.c[k]] || {});
      const ult = m.c[m.c.length - 1];
      if (m.v === null || m.v === undefined) delete o[ult]; else o[ult] = JSON.parse(JSON.stringify(m.v));
    }
    // limpa grupos vazios
    for (const s of ['golpes', 'sprites']) for (const k of Object.keys(obj[s] || {})) if (obj[s][k] && typeof obj[s][k] === 'object' && !Object.keys(obj[s][k]).length) delete obj[s][k];
    return obj;
  },

  // estado atual = publicado + pendentes deste aparelho
  dados() {
    if (!this._cache) {
      const d = this.aplicarLista(JSON.parse(JSON.stringify(this.base())), this.pendentes());
      // {"apagada": false} só serve para cancelar a marca da organização assada: some daqui
      for (const [id, m] of Object.entries(d.sprites || {})) {
        for (const n of Object.keys(m)) if (m[n] && m[n].apagada === false) delete m[n];
        if (!Object.keys(m).length) delete d.sprites[id];
      }
      this._cache = d;
    }
    return this._cache;
  },
  // tirar uma edição de animação (null) que a organização assada marca como apagada: grava {"apagada": false}
  // (senão a marca de baixo voltaria e a animação restaurada sumiria de novo)
  valorSprite(caminho, valor) {
    if (caminho[0] !== 'sprites' || caminho.length !== 3 || valor != null) return valor;
    const b = (((window.FF_EDICOES_BASE || {}).sprites || {})[caminho[1]] || {})[caminho[2]];
    return b && b.apagada ? { apagada: false } : valor;
  },

  estadoGolpe(caminho) { return this.dados().estadoGolpes[JSON.stringify(caminho)]; },
  mudarEstadoGolpe(caminho, estado) { return this.set(['estadoGolpes', JSON.stringify(caminho)], estado); },

  // registra uma mudança (vale na hora aqui) e tenta enviar ao GitHub
  set(caminho, valor) {
    valor = this.valorSprite(caminho, valor);
    const chave = JSON.stringify(caminho);
    const l = this.pendentes().filter(m => JSON.stringify(m.c) !== chave);   // mesma coisa salva de novo: fica só a última
    l.push({ c: caminho, v: valor === undefined ? null : valor, t: Date.now() });
    this.gravarPendentes(l);
    this._cache = null;
    this.avisar();
    return this.enviar();
  },

  // como set, mas espera um pouco antes de enviar (cliques seguidos, ex.: favoritar vários sprites, viram um commit só)
  setDepois(caminho, valor, ms = 4000) {
    valor = this.valorSprite(caminho, valor);
    const chave = JSON.stringify(caminho);
    const l = this.pendentes().filter(m => JSON.stringify(m.c) !== chave);
    l.push({ c: caminho, v: valor === undefined ? null : valor, t: Date.now() });
    this.gravarPendentes(l);
    this._cache = null;
    this.avisar();
    clearTimeout(this._depois);
    this._depois = setTimeout(() => this.enviar(), ms);
  },

  // ---------- GitHub ----------
  token() { try { return localStorage.getItem(this.TOKEN) || ''; } catch (e) { return ''; } },
  conectado() { return !!this.token(); },
  async api(caminho, opts = {}) {
    const r = await fetch('https://api.github.com/repos/' + this.REPO + caminho, Object.assign({}, opts, {
      headers: Object.assign({ Authorization: 'Bearer ' + this.token(), Accept: 'application/vnd.github+json' }, opts.headers || {}),
      cache: 'no-store',
    }));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.message || ('GitHub respondeu ' + r.status)); e.status = r.status; throw e; }
    return j;
  },
  // lê um arquivo do repositório (texto + sha). Acima de 1 MB a API de contents não manda o conteúdo junto
  // ("content" vazio, encoding "none"): aí lê pelo blob do git (/git/blobs/<sha>, base64, até 100 MB).
  // ⚠ 03/12: antes pedia "Accept: application/vnd.github.raw", que o GitHub não reconhece — ele devolvia de novo a
  // ficha do arquivo (name, sha, _links…) e o Estúdio gravou essa ficha no lugar das edições (pastas sumiram).
  // Por isso o texto lido é conferido: tamanho em bytes igual ao do GitHub e sem cara de ficha da API.
  async lerRemoto(caminho) {
    const atual = await this.api('/contents/' + caminho + '?ref=main', { headers: { Accept: 'application/vnd.github.object' } }).catch(e => { if (e.status === 404) return null; throw e; });
    if (!atual) return null;
    let texto;
    if (atual.content && atual.encoding === 'base64') texto = this.de64(atual.content);
    else {
      const blob = await this.api('/git/blobs/' + atual.sha);
      if (!blob || blob.encoding !== 'base64' || !blob.content) throw new Error('Não consegui ler ' + caminho + ' do GitHub. Nada foi gravado; tento de novo depois.');
      texto = this.de64(blob.content);
    }
    this.conferirLido(texto, atual, caminho);
    return { sha: atual.sha, texto };
  },
  // o texto lido é mesmo o arquivo? (nunca gravar por cima com outra coisa)
  conferirLido(texto, atual, caminho) {
    const erro = (m) => { const e = new Error('Leitura de ' + caminho + ' do GitHub não confere (' + m + '). Nada foi gravado; tento de novo depois.'); e.leitura = true; throw e; };
    if (!texto || texto.indexOf('{') < 0) erro('veio vazio');
    let bytes = texto.length;
    try { bytes = new TextEncoder().encode(texto).length; } catch (e) { /* sem TextEncoder */ }
    if (atual && typeof atual.size === 'number' && bytes !== atual.size) erro(bytes + ' bytes, o GitHub diz ' + atual.size);
    if (/"_links"\s*:\s*\{\s*"self"\s*:\s*"https:\/\/api\.github\.com/.test(texto.slice(0, 2000)) || /^\s*\{\s*"name"\s*:/.test(texto)) erro('veio a ficha da API, não o arquivo');
  },
  // o objeto das edições não pode ter campos da ficha da API (se tiver, alguém gravou errado: limpa ao ler)
  CAMPOS_API: ['name', 'path', 'sha', 'size', 'url', 'html_url', 'git_url', 'download_url', 'type', 'content', 'encoding', '_links'],
  async conectar(token) {
    const ant = this.token();
    try { localStorage.setItem(this.TOKEN, token.trim()); } catch (e) { throw new Error('Este navegador não deixa guardar a chave.'); }
    try {
      const r = await this.api('');
      if (!r.permissions || !r.permissions.push) throw new Error('A chave não tem permissão de escrita (Contents: Read and write) neste repositório.');
    } catch (e) {
      try { if (ant) localStorage.setItem(this.TOKEN, ant); else localStorage.removeItem(this.TOKEN); } catch (x) { /* nada */ }
      throw e.status === 401 ? new Error('Chave inválida ou expirada.') : e.status === 404 ? new Error('A chave não tem acesso ao repositório ' + this.REPO + '.') : e;
    }
    await this.enviar();
  },
  desconectar() { try { localStorage.removeItem(this.TOKEN); } catch (e) { /* nada */ } this.avisar(); },

  b64(txt) { return btoa(unescape(encodeURIComponent(txt))); },
  de64(b) { return decodeURIComponent(escape(atob(b.replace(/\s/g, '')))); },
  // 077: versão do formato dos dados. Arquivo antigo é migrado ao ler (MIGRACOES[n] leva do formato n para n+1);
  // cada edição nova leva a versão. Ids de clipes (c.id) ficam fixos ao renomear; animações renomeadas: 🔎 Onde é usado → Trocar.
  FORMATO: 2,
  MIGRACOES: { 1: (o) => o },   // 1 → 2: sem mudança de dados (só passa a registrar o formato)
  // ⚠ nome próprio: havia outro migrar() (o do localStorage antigo) mais abaixo, que tomava o lugar deste — ler() devolvia
  // undefined e nenhum envio ao GitHub funcionava desde 30/11
  migrarFormato(o) { o = o || {}; let v = o.formato || 1; while (v < this.FORMATO) { o = (this.MIGRACOES[v] || ((x) => x))(o); v++; } o.formato = this.FORMATO; return o; },
  ler(txt) { const i = txt.indexOf('{'), f = txt.lastIndexOf('}'); const o = JSON.parse(txt.slice(i, f + 1)); this.CAMPOS_API.forEach(k => { if (k in o) delete o[k]; }); return this.migrarFormato(o); },
  escrever(obj) {
    return '// Edições feitas no Estúdio (golpes, habilidades, sprites, personagens).\n' +
      '// Arquivo gravado pelo próprio Estúdio via GitHub (botão ☁). Não edite à mão sem necessidade.\n' +
      'window.FF_EDICOES = ' + JSON.stringify(obj) + ';\n';
  },

  // lê a versão mais nova do arquivo no GitHub, junta as pendentes e grava (um commit)
  async enviar() {
    const l = this.pendentes();
    if (!this.conectado() || this._enviando) return { pendentes: l.length };
    if (!l.length) {   // só imagens pendentes
      if (FF.ImagensUsr && (await FF.ImagensUsr.pendentes()).length) {
        try { await FF.ImagensUsr.enviarPendentes(); this.estado = 'ok'; } catch (e) { this.estado = 'erro'; this.erro = e.message; }
        this.avisar();
      }
      return { pendentes: 0 };
    }
    this._enviando = true;
    this.estado = 'enviando'; this.avisar();
    try {
      // imagens importadas primeiro (o arquivo de edições aponta para elas)
      if (FF.ImagensUsr) await FF.ImagensUsr.enviarPendentes();
      for (let tent = 0; tent < 3; tent++) {
        const atual = await this.lerRemoto(this.ARQ);
        const obj = atual ? this.ler(atual.texto) : { versao: 1 };
        this.SECOES.forEach(k => { obj[k] = obj[k] || {}; });
        this.aplicarLista(obj, l);
        obj.rev = Math.max(Date.now(), (obj.rev || 0) + 1);
        const corpo = {
          message: 'Estúdio: ' + l.length + ' alteração(ões) feitas no jogo',
          content: this.b64(this.escrever(obj)), branch: 'main',
          committer: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' },
          author: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' },
        };
        if (atual) corpo.sha = atual.sha;
        try {
          await this.api('/contents/' + this.ARQ, { method: 'PUT', body: JSON.stringify(corpo), headers: { 'Content-Type': 'application/json' } });
        } catch (e) { if (e.status === 409 && tent < 2) continue; throw e; }   // outro aparelho gravou junto: tenta de novo
        // sucesso: o publicado passa a ser o novo; tira só as pendentes enviadas
        window.FF_EDICOES = obj;
        try { localStorage.setItem(this.ULT, JSON.stringify(obj)); } catch (x) { /* sem armazenamento */ }
        // tira só as que foram enviadas. Não dá para cortar pelas primeiras N: uma mudança no mesmo caminho feita
        // durante o envio (ex.: renomear o sprite logo depois de juntar) sai do meio da fila e vai para o fim,
        // e o corte levava junto a mudança seguinte, que nunca chegava ao GitHub.
        const enviada = (m) => l.some(x => x.t === m.t && JSON.stringify(x.c) === JSON.stringify(m.c) && JSON.stringify(x.v) === JSON.stringify(m.v));
        const resto = this.pendentes().filter(m => !enviada(m));
        this.gravarPendentes(resto);
        this._cache = null;
        this.estado = 'ok'; this.erro = null; this.ultimoEnvio = Date.now();
        return { enviado: l.length, pendentes: resto.length };
      }
    } catch (e) {
      this.estado = 'erro'; this.erro = e.message;
      return { erro: e.message, pendentes: l.length };
    } finally {
      this._enviando = false;
      this.avisar();
      // 080: algo mudou enquanto enviava (documento ou imagem V2): manda na sequência, sem esperar outro "salvar"
      if (this.estado === 'ok' && (this.pendentes().length || (FF.ImagensUsr && FF.ImagensUsr.reenviar))) {
        if (FF.ImagensUsr) FF.ImagensUsr.reenviar = false;
        setTimeout(() => this.enviar(), 300);
      }
    }
  },

  // texto curto para a interface
  // 048: estado de cada camada: memória (aba com mudanças não salvas) → aparelho (pendente) → enviando → publicado (confirmado)
  estadoDetalhado() {
    const n = this.pendentes().length;
    return {
      pendentes: n, conectado: this.conectado(), enviando: this.estado === 'enviando', erro: this.estado === 'erro' ? this.erro : null,
      publicadoEm: this.ultimoEnvio || null, revisaoPublicada: (window.FF_EDICOES && window.FF_EDICOES.rev) || null, cheio: !!this.cheio,
    };
  },
  resumo() {
    const n = this.pendentes().length;
    if (this.cheio) return '⚠ O armazenamento deste aparelho encheu: as últimas mudanças podem não ter sido guardadas. Envie as pendentes (☁) antes de continuar.';
    if (!this.conectado()) return n ? '📱 ' + n + ' alteração(ões) só neste aparelho · conecte o GitHub para valer em todos' : '📱 Salvando só neste aparelho · conecte o GitHub para valer em todos';
    if (this.estado === 'enviando') return '☁ Enviando para o GitHub…';
    if (this.estado === 'erro') return '⚠ Não enviou (' + this.erro + ')' + (n ? ' · ' + n + ' pendente(s), tento de novo ao salvar' : '');
    if (n) return '☁ ' + n + ' alteração(ões) esperando envio';
    return this.ultimoEnvio ? '☁ Publicado (revisão confirmada às ' + new Date(this.ultimoEnvio).toLocaleTimeString().slice(0, 5) + ') · em ~1 min vale em todos os aparelhos' : '☁ Conectado ao GitHub · salva para todos os aparelhos';
  },
  ouvintes: [],
  avisar() { this.ouvintes.forEach(f => { try { f(); } catch (e) { /* nada */ } }); },

  // grava um arquivo binário (base64) no repositório pela API de contents
  async gravarArquivo(caminho, base64, mensagem) {
    const atual = await this.api('/contents/' + caminho + '?ref=main', { headers: { Accept: 'application/vnd.github.object' } }).catch(e => { if (e.status === 404) return null; throw e; });
    const corpo = { message: mensagem || ('Estúdio: ' + caminho), content: base64, branch: 'main',
      committer: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' },
      author: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' } };
    if (atual && atual.sha) corpo.sha = atual.sha;
    return this.api('/contents/' + caminho, { method: 'PUT', body: JSON.stringify(corpo), headers: { 'Content-Type': 'application/json' } });
  },

  // ---------- personagens (Estúdio) ----------
  // aplica as mudanças do Estúdio num personagem do JSON (cópia) ou devolve o personagem novo
  aplicarPersonagem(id, def) {
    const ed = (this.dados().personagens || {})[id];
    if (!ed) return def;
    if (ed.novo) return JSON.parse(JSON.stringify(ed.def));
    const d = Object.assign({}, def);
    for (const [k, v] of Object.entries(ed)) if (k !== 'golpes' && k !== 'id') d[k] = JSON.parse(JSON.stringify(v));
    return d;
  },
  personagensNovos() { return Object.entries(this.dados().personagens || {}).filter(([, v]) => v && v.novo).map(([k]) => k); },

  // ---------- golpes alterados ----------
  aplicarGolpes(def) {
    if (!def || !def.golpes || !def.id) return def;
    const ed = this.dados().golpes[def.id] || {};
    def._golpesOrig = def._golpesOrig || {};
    // volta ao original o que deixou de estar alterado
    for (const k of Object.keys(def._golpesOrig)) if (!ed[k]) { def.golpes[k] = def._golpesOrig[k]; delete def._golpesOrig[k]; }
    for (const [k, g] of Object.entries(ed)) {
      if (!(k in def._golpesOrig)) def._golpesOrig[k] = def.golpes[k];
      const novo = JSON.parse(JSON.stringify(g));
      // regras que o Estúdio não mostra (quando o golpe aparece/precisa de algo): vêm do original
      const orig = def._golpesOrig[k] || {};
      for (const meta of ['mostrar', 'esconder', 'requer', 'supremo', 'desafio', 'escudos', 'velocidade']) if (orig[meta] !== undefined && novo[meta] === undefined) novo[meta] = orig[meta];
      def.golpes[k] = novo;
    }
    return def;
  },
  golpeAlterado(personagem, id) { return !!(this.dados().golpes[personagem] || {})[id]; },

  // traz para cá o que ficou salvo só no navegador nas versões anteriores (uma vez)
  migrar() {
    try {
      if (localStorage.getItem('ff_edicoes_migrado')) return;
      const habs = JSON.parse(localStorage.getItem('ff_habilidades') || '{}');
      const mods = JSON.parse(localStorage.getItem('ff_sprite_mods') || '{}');
      const l = this.pendentes();
      Object.entries(habs).forEach(([id, h]) => l.push({ c: ['habilidades', id], v: h, t: Date.now() }));
      Object.entries(mods).forEach(([s, m]) => Object.entries(m).forEach(([a, v]) => l.push({ c: ['sprites', s, a], v, t: Date.now() })));
      this.gravarPendentes(l);
      localStorage.setItem('ff_edicoes_migrado', '1');
      this._cache = null;
    } catch (e) { /* sem armazenamento */ }
  },
};
FF.Edicoes.migrar();
