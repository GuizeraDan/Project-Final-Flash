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
  ARQ: 'data/edicoes.js',          // cabeçalho; as seções em data/edicoes/<seção>.js (fase 7)
  PEND: 'ff_edicoes_pendentes',
  TOKEN: 'ff_github_token',

  ULT: 'ff_edicoes_ultimo',
  SECOES: ['estadoGolpes', 'golpes', 'habilidades', 'sprites', 'personagens', 'spritesNovos', 'spritesInfo', 'ko', 'entrada', 'saida', 'sparking', 'artes', 'artesSupremo', 'favoritos', 'favSons', 'sons', 'favoritosPastas', 'favSonsPastas', 'aliasAnim', 'batalhas', 'historia', 'trechos', 'audio', 'interface', 'trilha', 'mapas'],
  // publicado no site, ou a versão que este aparelho acabou de enviar (o site leva ~1 min para publicar):
  // vale a de "rev" mais nova
  // ⚡ 16/12: a base só muda quando o edicoes.js publicado, a organização assada ou a última cópia enviada (ULT) mudam;
  // antes era montada de novo (≈30 ms, 1,3 MB) a cada dados() e a cada mudança salva. Guardada pela chave abaixo;
  // _invalidarBase() quando a página troca uma seção publicada no lugar.
  base() {
    let ultTxt = null; try { ultTxt = localStorage.getItem(this.ULT); } catch (x) { /* sem armazenamento */ }
    const m = this._baseMemo;
    if (m && m.e === window.FF_EDICOES && m.b === window.FF_EDICOES_BASE && m.u === ultTxt && m.g === (this._baseGen || 0)) return m.o;
    const o = this._montarBase();
    let u2 = null; try { u2 = localStorage.getItem(this.ULT); } catch (x) { /* sem armazenamento */ }
    this._baseMemo = { e: window.FF_EDICOES, b: window.FF_EDICOES_BASE, u: u2, g: this._baseGen || 0, o };
    return o;
  },
  _invalidarBase() { this._baseGen = (this._baseGen || 0) + 1; this._cache = null; },
  // cópia das edições para dados(): spritesInfo (≈70% do tamanho, fichas rasas) copiada campo a campo — o resto pelo JSON
  _copiaBase(B) {
    const o = {};
    for (const k of Object.keys(B)) {
      if (k !== 'spritesInfo') { o[k] = JSON.parse(JSON.stringify(B[k])); continue; }
      const r = {};
      for (const [id, v] of Object.entries(B[k] || {})) {
        if (!v || typeof v !== 'object') { r[id] = v; continue; }
        const c = {};
        for (const [q, x] of Object.entries(v)) c[q] = x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : x;
        r[id] = c;
      }
      o[k] = r;
    }
    return o;
  },
  _montarBase() {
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
      const d = this.aplicarLista(this._copiaBase(this.base()), this.conflitos().map(k => ({ c: k.c, v: k.meu })).concat(this.pendentes()));   // em conflito: a tela continua com o deste aparelho até escolher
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
  // fase 7: cada mudança leva "h" = assinatura do valor que este aparelho conhecia naquele lugar (antes de mudar).
  // No envio, se o GitHub tem outra coisa ali (nem o que conhecíamos, nem o nosso), outro aparelho mudou o mesmo item:
  // vira um conflito para o usuário escolher — nada é sobrescrito sem ele ver.
  _registrar(caminho, valor) {
    valor = this.valorSprite(caminho, valor);
    const chave = JSON.stringify(caminho);
    const todas = this.pendentes(), ant = todas.find(m => JSON.stringify(m.c) === chave);
    const l = todas.filter(m => m !== ant);   // mesma coisa salva de novo: fica só a última (com a base da primeira)
    const h = ant && ant.h !== undefined ? ant.h : this.assinatura(this.valorEm(this.base(), caminho));
    l.push({ c: caminho, v: valor === undefined ? null : valor, t: Date.now(), h });
    this.gravarPendentes(l);
    this._cache = null;
    this.avisar();
  },
  set(caminho, valor) { this._registrar(caminho, valor); return this.enviar(); },

  // como set, mas espera um pouco antes de enviar (cliques seguidos, ex.: favoritar vários sprites, viram um commit só)
  setDepois(caminho, valor, ms = 4000) {
    this._registrar(caminho, valor);
    clearTimeout(this._depois);
    this._depois = setTimeout(() => this.enviar(), ms);
  },
  valorEm(obj, c) { let o = obj; for (const k of c) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; },
  // assinatura curta e estável (chaves em ordem) — a mesma coisa gravada por outro aparelho dá a mesma assinatura
  assinatura(v) {
    const est = (x) => x === null || typeof x !== 'object' ? JSON.stringify(x === undefined ? null : x)
      : Array.isArray(x) ? '[' + x.map(est).join(',') + ']'
      : '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + est(x[k])).join(',') + '}';
    const t = est(v); let h = 5381;
    for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + t.length;
  },

  // ---------- conflitos (outro aparelho mudou o mesmo item) ----------
  CONF: 'ff_edicoes_conflitos',
  conflitos() { try { return JSON.parse(localStorage.getItem(this.CONF) || '[]'); } catch (e) { return []; } },
  gravarConflitos(l) { try { localStorage.setItem(this.CONF, JSON.stringify(l)); } catch (e) { this.cheio = true; } this._cache = null; this.avisar(); },
  // escolha: 'meu' (envia o deste aparelho por cima) | 'deles' (fica o do outro aparelho; o deste vai para a cópia de segurança)
  resolver(i, escolha) {
    const l = this.conflitos(), k = l[i];
    if (!k) return;
    l.splice(i, 1);
    this.guardarDescartado(escolha === 'meu' ? { c: k.c, v: k.deles, de: 'outro aparelho' } : { c: k.c, v: k.meu, de: 'este aparelho' });
    if (escolha === 'meu') {
      const p = this.pendentes().filter(m => JSON.stringify(m.c) !== JSON.stringify(k.c));
      p.push({ c: k.c, v: k.meu, t: Date.now(), h: this.assinatura(k.deles) });
      this.gravarPendentes(p);
    } else if (window.FF_EDICOES) this.aplicarLista(window.FF_EDICOES, [{ c: k.c, v: k.deles }]);
    this.gravarConflitos(l);
    if (escolha === 'meu') return this.enviar();
  },
  // o lado que perdeu a escolha fica guardado (últimos 30) — dá para recuperar pelo painel ☁
  DESC: 'ff_edicoes_descartados',
  descartados() { try { return JSON.parse(localStorage.getItem(this.DESC) || '[]'); } catch (e) { return []; } },
  guardarDescartado(d) { try { const l = this.descartados(); l.unshift(Object.assign({ t: Date.now() }, d)); localStorage.setItem(this.DESC, JSON.stringify(l.slice(0, 30))); } catch (e) { /* cheio */ } },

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
  FORMATO: 3,
  MIGRACOES: { 1: (o) => o, 2: (o) => o },   // 2 → 3: seções em arquivos separados (os dados não mudam)   // 1 → 2: sem mudança de dados (só passa a registrar o formato)
  // ⚠ nome próprio: havia outro migrar() (o do localStorage antigo) mais abaixo, que tomava o lugar deste — ler() devolvia
  // undefined e nenhum envio ao GitHub funcionava desde 30/11
  migrarFormato(o) { o = o || {}; let v = o.formato || 1; while (v < this.FORMATO) { o = (this.MIGRACOES[v] || ((x) => x))(o); v++; } o.formato = this.FORMATO; return o; },
  // fase 7 (10/12): data/edicoes.js é só o cabeçalho (revisão) e cada seção mora em data/edicoes/<seção>.js.
  // Um Estúdio antigo (guardado no aparelho) não consegue ler o cabeçalho novo e por isso não grava nada: as mudanças dele
  // ficam na fila do aparelho e saem pelo código novo quando ele atualizar.
  FORMATO_ARQ: 3,
  arqSecao(sec) { return 'data/edicoes/' + sec + '.js'; },
  ler(txt) {
    const div = txt.indexOf('window.FF_EDICOES || {},');
    const i = div >= 0 ? txt.indexOf('{', div + 24) : txt.indexOf('{'), f = txt.lastIndexOf('}');
    const o = JSON.parse(txt.slice(i, f + 1)); this.CAMPOS_API.forEach(k => { if (k in o) delete o[k]; }); return this.migrarFormato(o);
  },
  // seção: o mesmo jeito do cabeçalho (reatribui window.FF_EDICOES — testes que limpam as edições por um setter continuam valendo)
  lerSecao(txt, sec) { const i = txt.indexOf('window.FF_EDICOES || {},'); const o = JSON.parse(txt.slice(txt.indexOf('{', i + 24), txt.lastIndexOf('}') + 1)); return o[sec] || {}; },
  escrever(obj) {   // cabeçalho (sem as seções)
    const cab = {};
    for (const [k, v] of Object.entries(obj || {})) if (this.SECOES.indexOf(k) < 0) cab[k] = v;
    cab.formato = this.FORMATO; cab.divididas = true;
    return '// Edições feitas no Estúdio — cabeçalho (revisão). As seções moram em data/edicoes/<seção>.js (um arquivo cada).\n' +
      '// Gravado pelo próprio Estúdio via GitHub (botão ☁). Não edite à mão sem necessidade.\n' +
      'window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, ' + JSON.stringify(cab) + ');\n';
  },
  escreverSecao(sec, v) {
    return '// Edições do Estúdio — seção "' + sec + '" (gravado pelo Estúdio; um arquivo por seção)\n' +
      'window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, ' + JSON.stringify({ [sec]: v || {} }) + ');\n';
  },
  async gravarTexto(caminho, texto, sha, msg) {
    const corpo = { message: msg, content: this.b64(texto), branch: 'main',
      committer: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' },
      author: { name: 'GuizeraDan', email: 'GuizeraDan@users.noreply.github.com' } };
    if (sha) corpo.sha = sha;
    return this.api('/contents/' + caminho, { method: 'PUT', body: JSON.stringify(corpo), headers: { 'Content-Type': 'application/json' } });
  },

  // envia a fila: uma seção por vez (lê o arquivo dela no GitHub, confere conflitos item a item, junta e grava),
  // depois o cabeçalho com a revisão nova. Cada seção gravada sai da fila na hora — se a rede cair no meio, o que já
  // foi continua lá e o resto fica guardado neste aparelho para a próxima tentativa.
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
    this._enviando = true; clearTimeout(this._retentar);
    this.estado = 'enviando'; this.semRede = false; this.avisar();
    let enviadas = 0, novosConf = 0;
    try {
      if (FF.ImagensUsr) await FF.ImagensUsr.enviarPendentes();   // imagens primeiro (as edições apontam para elas)
      const cabRem = await this.lerRemoto(this.ARQ);
      const cab = cabRem ? this.ler(cabRem.texto) : { versao: 1 };
      if (cabRem && !cab.divididas) throw new Error('O GitHub tem o arquivo de edições no formato antigo (um arquivo só). Nada foi gravado; avise o Claude.');
      const secoes = [];
      l.forEach(m => { const sec = this.SECOES.indexOf(m.c[0]) >= 0 ? m.c[0] : '_cab'; if (secoes.indexOf(sec) < 0) secoes.push(sec); });
      for (const sec of secoes) {
        if (sec === '_cab') continue;
        const grupo = l.filter(m => m.c[0] === sec);
        for (let tent = 0; tent < 3; tent++) {
          const rem = await this.lerRemoto(this.arqSecao(sec));
          const caixa = { [sec]: rem ? this.lerSecao(rem.texto, sec) : {} };
          const vai = [], conf = [];
          for (const m of grupo) {
            const deles = this.valorEm(caixa, m.c), hd = this.assinatura(deles);
            if (m.h !== undefined && hd !== m.h && hd !== this.assinatura(m.v)) conf.push({ c: m.c, meu: m.v, deles, base: m.h, t: m.t, quando: Date.now() });
            else vai.push(m);
          }
          this.aplicarLista(caixa, vai);
          if (vai.length) {
            try { await this.gravarTexto(this.arqSecao(sec), this.escreverSecao(sec, caixa[sec]), rem && rem.sha, 'Estúdio: ' + vai.length + ' alteração(ões) em ' + sec); }
            catch (e) { if (e.status === 409 && tent < 2) continue; throw e; }   // outro aparelho gravou junto: lê de novo
          }
          // gravada (ou só conflitos): o publicado desta seção passa a ser o novo; tira da fila só o que foi tratado
          window.FF_EDICOES = window.FF_EDICOES || {}; window.FF_EDICOES[sec] = caixa[sec]; this._invalidarBase();
          const tratada = (m) => grupo.some(x => x.t === m.t && JSON.stringify(x.c) === JSON.stringify(m.c) && JSON.stringify(x.v) === JSON.stringify(m.v));
          // mudanças feitas DURANTE o envio no mesmo lugar: a base delas passa a ser o que acabamos de gravar (é nosso, não é conflito)
          const mesmo = (m) => vai.some(x => JSON.stringify(x.c) === JSON.stringify(m.c));
          this.gravarPendentes(this.pendentes().filter(m => !tratada(m)).map(m => mesmo(m) ? Object.assign({}, m, { h: this.assinatura(this.valorEm(caixa, m.c)) }) : m));
          if (conf.length) { const lc = this.conflitos().filter(k => !conf.some(n => JSON.stringify(n.c) === JSON.stringify(k.c))); this.gravarConflitos(lc.concat(conf)); novosConf += conf.length; }
          enviadas += vai.length;
          this.guardarUltimo();
          this.avisar();
          break;
        }
      }
      // cabeçalho: revisão nova (os outros aparelhos e o app instalado percebem a mudança por ele) + mudanças fora das seções
      const fora = l.filter(m => this.SECOES.indexOf(m.c[0]) < 0);
      for (let tent = 0; tent < 3; tent++) {
        const atual = tent ? await this.lerRemoto(this.ARQ) : cabRem;
        const c = atual ? this.ler(atual.texto) : { versao: 1 };
        this.aplicarLista(c, fora);
        c.rev = Math.max(Date.now(), (c.rev || 0) + 1);
        try { await this.gravarTexto(this.ARQ, this.escrever(c), atual && atual.sha, 'Estúdio: revisão ' + c.rev); }
        catch (e) { if (e.status === 409 && tent < 2) continue; throw e; }
        window.FF_EDICOES.rev = c.rev; this._invalidarBase();
        if (fora.length) this.gravarPendentes(this.pendentes().filter(m => !fora.includes(m) && !fora.some(x => x.t === m.t && JSON.stringify(x.c) === JSON.stringify(m.c))));
        break;
      }
      this.guardarUltimo();
      this._invalidarBase();
      this.estado = 'ok'; this.erro = null; this.ultimoEnvio = Date.now(); this._espera = 0;
      return { enviado: enviadas, conflitos: novosConf, pendentes: this.pendentes().length };
    } catch (e) {
      this.estado = 'erro'; this.erro = e.message;
      this.semRede = !e.status && /Failed to fetch|NetworkError|Load failed|network/i.test(e.message || '');    // fetch que nem chegou ao GitHub
      if (this.semRede) this.erro = 'sem internet';
      this.tentarDepois();
      return { erro: this.erro, enviado: enviadas, pendentes: this.pendentes().length };
    } finally {
      this._enviando = false; this._invalidarBase();
      this.avisar();
      // 080: algo mudou enquanto enviava (documento ou imagem V2): manda na sequência, sem esperar outro "salvar"
      if (this.estado === 'ok' && (this.pendentes().length || (FF.ImagensUsr && FF.ImagensUsr.reenviar))) {
        if (FF.ImagensUsr) FF.ImagensUsr.reenviar = false;
        setTimeout(() => this.enviar(), 300);
      }
    }
  },
  guardarUltimo() {
    const o = Object.assign({}, window.FF_EDICOES || {}); o.rev = Math.max(Date.now(), (o.rev || 0) + 1);
    try { localStorage.setItem(this.ULT, JSON.stringify(o)); } catch (x) { /* sem armazenamento */ }
  },
  // rede caiu / GitHub fora: tenta de novo sozinho (5 s, 15 s, 1 min, 2 min…) e assim que a internet voltar
  ESPERAS: [5000, 15000, 60000, 120000],
  tentarDepois() {
    if (!this.conectado() || !this.pendentes().length) return;
    const ms = this.ESPERAS[Math.min(this._espera || 0, this.ESPERAS.length - 1)];
    this._espera = (this._espera || 0) + 1;
    clearTimeout(this._retentar);
    this.proximaTentativa = Date.now() + ms;
    this._retentar = setTimeout(() => this.enviar(), ms);
  },

  // estado único para a barra de status: rascunho (só neste aparelho) → enviando → sincronizado; ou conflito/erro
  estadoSalvar() {
    const n = this.pendentes().length, nc = this.conflitos().length, con = this.conectado();
    if (nc) return { tipo: 'conflito', icone: '⚠', texto: nc + ' conflito(s) — escolher', dica: 'Outro aparelho mudou o mesmo item. Clique para comparar e escolher.' };
    if (this.cheio) return { tipo: 'erro', icone: '⚠', texto: 'Aparelho sem espaço', dica: this.resumo() };
    if (this.estado === 'enviando') return { tipo: 'enviando', icone: '⟳', texto: 'Enviando…', dica: n + ' alteração(ões) indo para o GitHub' };
    if (n && this.semRede) return { tipo: 'rascunho', icone: '📱', texto: 'Rascunho neste aparelho · sem internet', dica: n + ' alteração(ões) guardadas aqui; tento de novo sozinho' };
    if (n && this.estado === 'erro') return { tipo: 'erro', icone: '⚠', texto: 'Rascunho neste aparelho · não enviou', dica: this.erro };
    if (n) return { tipo: 'rascunho', icone: '📱', texto: 'Rascunho neste aparelho' + (con ? '' : ' · conectar'), dica: this.resumo() };
    if (!con) return { tipo: 'local', icone: '📱', texto: 'Só neste aparelho', dica: this.resumo() };
    return { tipo: 'ok', icone: '✓', texto: 'Sincronizado', dica: this.resumo() };
  },

  // texto curto para a interface
  // 048: estado de cada camada: memória (aba com mudanças não salvas) → aparelho (pendente) → enviando → publicado (confirmado)
  estadoDetalhado() {
    const n = this.pendentes().length;
    return {
      pendentes: n, conectado: this.conectado(), enviando: this.estado === 'enviando', erro: this.estado === 'erro' ? this.erro : null,
      conflitos: this.conflitos().length, semRede: !!this.semRede,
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
try { window.addEventListener('online', () => { if (FF.Edicoes.pendentes().length) FF.Edicoes.enviar(); }); } catch (e) { /* sem janela */ }
