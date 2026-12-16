// Estúdio Final Flash — núcleo: abas, desfazer/refazer, rascunho automático, avisos, sincronização e
// utilidades de interface usadas por todas as abas (js/estudio/*.js).
//
// Uma aba se registra com FF.Estudio.registrarAba({ id, nome, icone, montar(el), mostrar?(), esconder?(),
//   quadro?(dt) (chamado a cada quadro de tela enquanto a aba está aberta), teclado?(e) → true se tratou,
//   historico? (FF.Estudio.Historico usado pelo Ctrl+Z/Ctrl+Y quando a aba está aberta) }).
window.FF = window.FF || {};

FF.Estudio = {
  abas: [],
  ativa: null,

  registrarAba(a) { this.abas.push(a); },
  // 074: medidas por parte (simulação do palco, desenho do palco, desenho da linha do tempo, decodificação…):
  // média, p95 e pior caso — para decidir o que otimizar antes de trocar tecnologia. Projeto → 📊 Medidas.
  Perf: {
    dados: {}, contagens: {},
    medir(nome, ms) { const l = this.dados[nome] || (this.dados[nome] = []); l.push(ms); if (l.length > 600) l.splice(0, 100); },
    contar(nome) { this.contagens[nome] = (this.contagens[nome] || 0) + 1; },
    zerar() { this.dados = {}; this.contagens = {}; },
    resumo() {
      const r = {};
      Object.entries(this.dados).forEach(([k, l]) => { const o = l.slice().sort((a, b) => a - b); r[k] = { n: l.length, media: +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2), p95: +o[Math.min(o.length - 1, Math.floor(o.length * 0.95))].toFixed(2), pior: +o[o.length - 1].toFixed(2) }; });
      Object.entries(this.contagens).forEach(([k, n]) => { r[k] = Object.assign(r[k] || {}, { vezes: n }); });
      if (performance.memory) r.memoria_mb = +(performance.memory.usedJSHeapSize / 1048576).toFixed(1);
      return r;
    },
  },

  async iniciar() {
    const nav = document.getElementById('es-abas');
    const corpo = document.getElementById('es-corpo');
    FF.Audio.prepararLocais();
    // ⚡ guarda código e imagens no aparelho (o mesmo service worker do jogo): da 2ª visita em diante abre sem baixar tudo de novo
    if (/^https?:/.test(location.protocol) && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
    // sprites básicos (efeitos, cenário) antes de montar as abas
    await Promise.all(['fx', 'fx_extra', 'stage_campo', 'retratos'].map(id => FF.Assets.loadSprite(id).catch(() => null)));
    for (const a of this.abas) {
      const b = document.createElement('button');
      b.className = 'es-aba-bt';
      b.dataset.aba = a.id;
      b.innerHTML = '<span>' + (a.icone ? a.icone + ' ' : '') + a.nome + '</span>';
      b.onclick = () => this.abrir(a.id);
      nav.appendChild(b);
      a.el = document.createElement('section');
      a.el.className = 'es-aba es-aba-' + a.id;
      a.el.hidden = true;
      corpo.appendChild(a.el);
      a._montada = false;
    }
    const q = new URLSearchParams(location.search);
    let ini = q.get('aba');
    if (!ini) ini = this.rascunho.ler('aba') || 'golpes';
    if (ini === 'importar') ini = 'sprites';    // a antiga aba Importar agora fica dentro de Sprites
    if (!this.abas.find(a => a.id === ini)) ini = this.abas[0] && this.abas[0].id;
    if (ini) await this.abrir(ini);
    document.getElementById('es-desfazer').onclick = () => this.desfazer();
    document.getElementById('es-refazer').onclick = () => this.refazer();
    document.getElementById('es-sync').onclick = () => this.abrirSync();
    FF.Edicoes.ouvintes.push(() => this.renderSync());
    this.iniciarStatus();
    if (FF.EstudioGuia) FF.EstudioGuia.ligar();
    this.iniciarRecolher();
    this.renderSync();
    window.addEventListener('keydown', (e) => this.teclado(e));
    window.addEventListener('beforeunload', () => this.abas.forEach(a => a.antesDeSair && a.antesDeSair()));
    let ult = performance.now();
    const loop = (agora) => {
      const dt = Math.min(0.05, (agora - ult) / 1000);
      ult = agora;
      const a = this.ativa;
      // ⚡ com uma janela por cima (🗂 Organizar, seletor de sprites…) ou a aba escondida, o palco de baixo não redesenha
      const coberto = document.hidden || (this._modalCache !== undefined ? this._modalCache : false);
      if (a && a.quadro && !coberto) { try { a.quadro(dt); } catch (e) { if (!this._erroLoop) { this._erroLoop = 1; console.error(e); } } }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const verModal = () => { this._modalCache = !!document.querySelector('.es-modal, .px-raiz'); };
    new MutationObserver(verModal).observe(document.body, { childList: true }); verModal();
    // tenta mandar o que ficou pendente de outra vez
    if (FF.Edicoes.conectado()) FF.Edicoes.enviar();
    this.pronto = true;
    this.dicaEscala();
    // ⚡ com o Estúdio já na tela e parado: baixa os nomes das animações do acervo (1,6 MB, usados pelo seletor de
    // sprites e pela busca) — a primeira vez que o seletor abre não espera mais por eles
    const ocioso = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
    setTimeout(() => ocioso(() => FF.Assets.animsAcervo(), { timeout: 4000 }), 1500);
  },

  async abrir(id) {
    const a = this.abas.find(x => x.id === id);
    if (!a) return;
    const pedido = this._pedidoAba = (this._pedidoAba || 0) + 1;
    if (this.ativa && this.ativa !== a) { this.ativa.el.hidden = true; this.ativa.esconder && this.ativa.esconder(); }
    document.querySelectorAll('.es-aba-bt').forEach(b => {
      b.classList.toggle('sel', b.dataset.aba === id);
      if (b.dataset.aba === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    a.el.hidden = false;
    this.ativa = a;
    if ((id === 'sprites' || id === 'favoritos') && FF.EstudioRepetidas && FF.EstudioRepetidas.preparar) FF.EstudioRepetidas.preparar();
    if (!a._montada) {
      if (!a._montagem) a._montagem = Promise.resolve().then(() => a.montar(a.el))
        .then(() => { a._montada = true; })
        .finally(() => { a._montagem = null; });
      try { await a._montagem; }
      catch (erro) {
        if (pedido === this._pedidoAba) this.aviso('Falha ao abrir ' + a.nome + '. Selecione a aba para tentar novamente.', 'erro');
        console.error(erro);
        return;
      }
    }
    if (pedido !== this._pedidoAba) return;
    a.mostrar && a.mostrar();
    this.rascunho.gravar('aba', id);
    this.renderHist();
  },

  // coluna lateral que estica: arrastar a borda muda a largura; o botão » / « (setas duplas) alterna entre a largura
  // normal e a larga. Lembrado no aparelho (rascunho 'lado_<chave>'). lado = 'esq' (borda à direita) | 'dir'.
  //   o.titulo: onde fica o botão (padrão ':scope > .es-titulo'); o.irmao: a borda vai FORA da coluna, como irmã
  //   (colunas que rolam sozinhas, ex.: seletores de sprites e de sons, cortariam uma borda posicionada dentro delas)
  ladoRedimensionavel(aside, chave, lado, larga, o) {
    o = o || {};
    const ch = 'lado_' + chave;
    aside.classList.add('es-lado-red', lado === 'dir' ? 'red-dir' : 'red-esq');
    const alca = this.el('div', 'es-lado-alca');
    alca.title = 'Arraste para mudar a largura (duplo clique: largura normal)';
    // botão » / « no título da coluna (1º .es-titulo), longe das barras de rolagem
    const bt = this.el('button', 'es-lado-bt');
    // o.esconder: rótulo da aba fina que fica no lugar quando a coluna é escondida (botão ⇥ / ⇤ no título)
    let btEsc = null;
    if (o.esconder) {
      const che = 'esc_' + chave;
      btEsc = this.el('button', 'es-lado-bt es-lado-esc');
      btEsc.textContent = lado === 'dir' ? '⇥' : '⇤';
      btEsc.title = 'Esconder esta coluna (mais espaço para o palco). Para abrir de novo, clique na aba “' + o.esconder + '” na borda';
      const aba = this.el('button', 'es-lado-aba ' + (lado === 'dir' ? 'aba-dir' : 'aba-esq'));
      aba.innerHTML = '<span></span>'; aba.firstChild.textContent = o.esconder;
      aba.title = 'Mostrar “' + o.esconder + '”';
      const esconder = (sim) => {
        aside.classList.toggle('es-lado-escondido', sim);
        if (sim) { if (!aba.isConnected) aside.after(aba); } else aba.remove();
        this.rascunho.gravar(che, sim ? true : null);
        window.dispatchEvent(new Event('resize'));
      };
      aside._esconder = esconder;
      btEsc.onclick = (e) => { e.stopPropagation(); esconder(true); };
      btEsc.addEventListener('pointerdown', (e) => e.stopPropagation());
      aba.onclick = () => esconder(false);
      if (this.rascunho.ler(che)) requestAnimationFrame(() => esconder(true));
    }
    if (o.irmao) { alca.classList.add('irmao'); aside.after(alca); } else aside.appendChild(alca);
    const colocar = () => {
      if (!o.irmao && alca.parentNode !== aside) aside.appendChild(alca);   // quem redesenha a coluna com innerHTML = '' apaga a alça
      const tit = aside.querySelector(o.titulo || ':scope > .es-titulo');
      if (tit && bt.parentNode !== tit) { if (o.antes) tit.prepend(bt); else tit.appendChild(bt); }   // antes: com float à direita, fica na 1ª linha
      if (btEsc && tit && btEsc.parentNode !== tit) bt.after(btEsc);
    };
    colocar();
    new MutationObserver(colocar).observe(aside, { childList: true, subtree: true });   // título reescrito (textContent) também perde o botão
    const normal = () => { aside.style.width = ''; return aside.getBoundingClientRect().width; };
    const max = () => Math.max(260, Math.round(innerWidth * 0.6));
    let base = 0;
    const medirBase = () => { if (!base) { const atual = aside.style.width; base = normal(); aside.style.width = atual; } };
    const aplicar = (w, salvar = true) => {
      medirBase();
      if (w) aside.style.width = Math.max(140, Math.min(max(), Math.round(w))) + 'px'; else aside.style.width = '';
      const largo = aside.getBoundingClientRect().width > base + 20;
      bt.textContent = largo ? (lado === 'dir' ? '»' : '«') : (lado === 'dir' ? '«' : '»');
      bt.title = largo ? 'Voltar à largura normal' : 'Expandir esta coluna (para ler os nomes inteiros)';
      if (salvar) this.rascunho.gravar(ch, w ? Math.round(w) : null);
      window.dispatchEvent(new Event('resize'));   // palco e linha do tempo se reajustam
    };
    bt.onclick = (e) => { e.stopPropagation(); medirBase(); const largo = aside.getBoundingClientRect().width > base + 20; aplicar(largo ? 0 : (larga || 440)); };
    bt.addEventListener('pointerdown', (e) => e.stopPropagation());
    alca.addEventListener('dblclick', () => aplicar(0));
    alca.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const x0 = e.clientX, w0 = aside.getBoundingClientRect().width;
      alca.setPointerCapture(e.pointerId); document.body.classList.add('es-redimensionando');
      let largura = w0;
      const mover = (ev) => { largura = w0 + (lado === 'dir' ? x0 - ev.clientX : ev.clientX - x0); aplicar(largura, false); };
      const soltar = () => { aplicar(largura); alca.removeEventListener('pointermove', mover); alca.removeEventListener('pointerup', soltar); alca.removeEventListener('pointercancel', soltar); document.body.classList.remove('es-redimensionando'); };
      alca.addEventListener('pointermove', mover); alca.addEventListener('pointerup', soltar); alca.addEventListener('pointercancel', soltar);
    });
    // ⚡ 16/12: sem largura guardada não mede nada (antes cada coluna forçava um cálculo da tela inteira e mandava um
    // "resize" para o Estúdio todo ao abrir a aba)
    const salva = this.rascunho.ler(ch);
    if (salva) requestAnimationFrame(() => aplicar(salva, false));
    else { bt.textContent = lado === 'dir' ? '«' : '»'; bt.title = 'Expandir esta coluna (para ler os nomes inteiros)'; }
  },

  // avisa quando as edições mudam (pastas, favoritos, Lixeira, nomes…) — as listas de sprites se redesenham juntas.
  // devolve uma função para parar de ouvir. A espera junta vários cliques seguidos num redesenho só.
  aoMudarEdicoes(fn, ms = 120) {
    let t = null;
    const f = () => { clearTimeout(t); t = setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms); };
    FF.Edicoes.ouvintes.push(f);
    return () => { const i = FF.Edicoes.ouvintes.indexOf(f); if (i >= 0) FF.Edicoes.ouvintes.splice(i, 1); clearTimeout(t); };
  },
  // nomes das animações de todos os sprites (acervo pelo índice; jogo pelo que está carregado) para a busca
  animsDoSprite(id, idx) {
    const s = FF.Assets.sprites[id];
    if (s) return Object.keys(s.def.anims);
    return Object.keys((idx || window.FF_ACERVO_ANIMS || {})[id] || {});
  },

  // ordenar listas (sprites, animações): <select> lembrado no aparelho + função que ordena uma cópia
  //   oQue = 'animações' | 'quadros' (texto das opções de quantidade)
  seletorOrdem(chave, oQue, aoMudar) {
    const sel = document.createElement('select'); sel.className = 'es-ordem'; sel.title = 'Ordenar';
    [['padrao', '↕ Ordem padrão'], ['az', '↕ Nome A→Z'], ['za', '↕ Nome Z→A'], ['mais', '↕ Mais ' + oQue], ['menos', '↕ Menos ' + oQue]]
      .forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; sel.appendChild(op); });
    sel.value = this.rascunho.ler(chave) || 'padrao';
    if (!sel.value) sel.value = 'padrao';
    sel.onchange = () => { this.rascunho.gravar(chave, sel.value === 'padrao' ? null : sel.value); aoMudar(sel.value); };
    sel.addEventListener('click', (e) => e.stopPropagation());
    return sel;
  },
  ordenar(lista, modo, nome, qtd) {
    if (!modo || modo === 'padrao') return lista;
    // ⚡ Collator (bem mais rápido que localeCompare a cada comparação) e cada nome calculado uma vez
    const col = this._colOrdem || (this._colOrdem = new Intl.Collator('pt', { numeric: true, sensitivity: 'base' }));
    const nomes = new Map(), nm = (x) => { let v = nomes.get(x); if (v === undefined) nomes.set(x, v = String(nome(x))); return v; };
    const l = lista.slice(), cmp = (a, b) => col.compare(nm(a), nm(b));
    if (modo === 'az') l.sort(cmp);
    else if (modo === 'za') l.sort((a, b) => cmp(b, a));
    else if (modo === 'mais') l.sort((a, b) => (qtd(b) || 0) - (qtd(a) || 0) || cmp(a, b));
    else if (modo === 'menos') l.sort((a, b) => (qtd(a) || 0) - (qtd(b) || 0) || cmp(a, b));
    return l;
  },
  qtdAnimsSprite(id) { const s = FF.Assets.sprites[id]; return s ? Object.keys(s.def.anims).length : +((FF.Assets.acervo()[id] || [])[2] || 0); },

  // atalho: abre um sprite/animação na aba Sprites (de qualquer lugar, ex.: o seletor de sprites)
  async editarSprite(id, anim) {
    await this.abrir('sprites');
    if (this.Sprites && this.Sprites.abrirSprite) await this.Sprites.abrirSprite(id, anim || null);
  },

  // ---------- teclado ----------
  digitando(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes(t.type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  },
  teclado(e) {
    if (e.defaultPrevented) return;
    const modal = [...document.querySelectorAll('.es-modal:not([hidden])')].pop();
    if (modal) {
      if (e.key === 'Escape') { e.preventDefault(); modal._fechar?.(); }
      return;
    }
    if (document.querySelector('.px-raiz')) return;
    // 16/12: janela do jogo aberta por cima (testar mapa, pesca, mapa-múndi): o editor de trás não recebe teclas
    // (antes Delete apagava o lugar escolhido, Ctrl+Z desfazia e as setas/Esc eram engolidas durante o teste)
    if (document.querySelector('body > dialog[open]')) return;
    if (e.target.closest?.('button, summary, input, select, textarea, [contenteditable=true]') && (e.code === 'Space' || e.key === 'Enter')) return;
    if (e.target.closest?.('.es-menu, input[type=range]')) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && !this.digitando(e) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) this.refazer(); else this.desfazer(); return; }
    if (ctrl && !this.digitando(e) && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); this.refazer(); return; }
    if (this.ativa && this.ativa.teclado && this.ativa.teclado(e)) e.preventDefault();
  },

  // ---------- desfazer / refazer ----------
  desfazer() { const h = this.ativa && this.ativa.historico; if (h && h.desfazer()) this.aviso('↶ ' + (h.rotuloRefazer() || 'Desfeito')); this.renderHist(); },
  refazer() { const h = this.ativa && this.ativa.historico; if (h && h.refazer()) this.aviso('↷ ' + (h.rotuloAtual() || 'Refeito')); this.renderHist(); },
  renderHist() {
    const h = this.ativa && this.ativa.historico;
    document.getElementById('es-desfazer').disabled = !(h && h.podeDesfazer());
    document.getElementById('es-refazer').disabled = !(h && h.podeRefazer());
  },

  // ---------- avisos ----------
  // 🔍 monitor 2K/4K com o Windows em 100%: a interface fica pequena. O tamanho certo vem do zoom do navegador
  // (Ctrl e +), que o Estúdio acompanha sem erro de clique — o layout é conferido em 2048 px (2K a 125%,
  // tools/testes/auditoria_telas.js). Avisa uma vez por aparelho.
  dicaEscala() {
    try {
      const largura = screen.width * (window.devicePixelRatio || 1);
      if (largura < 2400 || (window.devicePixelRatio || 1) >= 1.2 || this.rascunho.ler('dica_escala')) return;
      this.rascunho.gravar('dica_escala', 1);
      setTimeout(() => this.aviso('🔍 Monitor grande: para a interface ficar maior, use Ctrl e + no navegador (125% fica bom em 2K). O Estúdio guarda o tamanho.'), 1500);
    } catch (e) { /* sem tela */ }
  },
  aviso(msg, tipo) {
    const box = document.getElementById('es-avisos');
    const d = document.createElement('div');
    d.className = 'es-aviso ' + (tipo || '');
    d.textContent = msg;
    box.appendChild(d);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => d.classList.add('sai'), tipo === 'erro' ? 6000 : 2600);
    setTimeout(() => d.remove(), tipo === 'erro' ? 6600 : 3200);
  },

  // ---------- rascunho automático (localStorage, por aparelho) ----------
  rascunho: {
    P: 'ff_estudio_',
    ler(k) { try { const v = localStorage.getItem(this.P + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    pendentes: new Map(),
    gravar(k, v) {
      try {
        if (v == null) localStorage.removeItem(this.P + k);
        else localStorage.setItem(this.P + k, JSON.stringify(v));
        if (this.pendentes.delete(k)) this.mostrarFalhas();
        return true;
      } catch (erro) {
        if (k === 'golpe_doc' || k.startsWith('pers_') && v && v.formas) {
          this.pendentes.set(k, v);
          this.mostrarFalhas();
        }
        return false;
      }
    },
    mostrarFalhas() {
      const box = document.getElementById('es-falha-rascunho');
      box.replaceChildren();
      box.hidden = !this.pendentes.size;
      for (const [chave, valor] of this.pendentes) {
        const linha = document.createElement('div');
        const nome = valor?.doc?.golpe?.nome || valor?.nome || chave;
        linha.append('Rascunho não salvo neste aparelho — ' + nome + '. ',
          FF.Estudio.botao('Tentar novamente', () => this.gravar(chave, valor)),
          FF.Estudio.botao('Baixar cópia', () => FF.Codecs.baixar(
            new Blob([JSON.stringify({ chave, valor }, null, 2)], { type: 'application/json' }),
            'final_flash_rascunho_' + chave + '.json')));
        box.appendChild(linha);
      }
    },
  },

  // salva no jogo (todas as telas e todos os aparelhos)
  // nome de exibição / sprite excluído das listas (spritesInfo[id].nome / .oculto), mantendo escala e atlas extras
  mudarInfoSprite(id, patch) {
    const v = Object.assign({}, FF.Assets.infoSprite(id), patch);
    Object.keys(v).forEach(k => { if (v[k] == null || v[k] === '' || v[k] === false) delete v[k]; });
    FF.Edicoes.setDepois(['spritesInfo', id], FF.Edicoes.infoGravar(id, v));
  },
  renomearAnim(id, anim, nome) {
    const m = Object.assign({}, FF.Assets.infoSprite(id).nomesAnims || {});
    nome = (nome || '').trim();
    if (nome && nome !== anim) m[anim] = nome; else delete m[anim];
    this.mudarInfoSprite(id, { nomesAnims: Object.keys(m).length ? m : null });
  },
  // troca um texto por uma caixa de edição (Enter/clicar fora salva, Esc cancela)
  editarNoLugar(el, valor, salvar) {
    const inp = document.createElement('input'); inp.value = valor; inp.className = 'es-som-renomear';
    const pai = el.parentNode; el.replaceWith(inp); inp.focus(); inp.select();
    ['click', 'pointerdown', 'dblclick'].forEach(t => inp.addEventListener(t, (e) => e.stopPropagation()));
    let feito = false;
    const fim = (ok) => { if (feito) return; feito = true; if (ok) { salvar(inp.value); el.textContent = inp.value.trim() || el.textContent; } if (inp.parentNode === pai) inp.replaceWith(el); };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') fim(true); if (e.key === 'Escape') fim(false); };
    inp.onblur = () => fim(true);
  },
  salvarNoJogo(caminho, valor, msg) {
    FF.Edicoes.set(caminho, valor);
    this.aviso((msg || '💾 Salvo no jogo.') + (FF.Edicoes.conectado() ? ' Enviando para todos os aparelhos…' : ' (só neste aparelho até conectar o ☁)'), 'ok');
    this.renderSync();
  },

  // ---------- ☁ sincronização ----------
  renderSync() {
    const bt = document.getElementById('es-sync');
    if (!bt) return;
    const n = FF.Edicoes.pendentes().length;
    const con = FF.Edicoes.conectado();
    bt.classList.toggle('local', !con);
    bt.classList.toggle('erro', FF.Edicoes.estado === 'erro');
    bt.classList.toggle('enviando', FF.Edicoes.estado === 'enviando');
    bt.querySelector('span').textContent = !con ? (n ? n + ' só aqui' : 'Conectar') : FF.Edicoes.estado === 'enviando' ? 'Enviando…' : FF.Edicoes.estado === 'erro' ? 'Erro' : n ? n + ' pendente(s)' : 'Sincronizado';
    bt.title = FF.Edicoes.resumo();
    this.renderStatus();
  },
  // ---------- barra de status (fase 7; como a do Godot/Construct: estado do salvamento + ajuda do que está sob o mouse) ----------
  renderStatus() {
    const b = document.getElementById('es-status-salvar');
    if (!b) return;
    const st = FF.Edicoes.estadoSalvar();
    b.dataset.tipo = st.tipo;
    b.textContent = st.icone + ' ' + st.texto;
    b.title = st.dica || '';
  },
  iniciarStatus() {
    const b = document.getElementById('es-status-salvar'), dica = document.getElementById('es-status-dica');
    if (!b) return;
    b.onclick = () => (FF.Edicoes.conflitos().length ? this.abrirConflitos() : this.abrirSync());
    const ir = document.getElementById('es-status-ir');
    if (ir) ir.onclick = () => FF.EstudioIrPara && FF.EstudioIrPara.abrir();
    // ajuda: o título (dica) do controle sob o mouse aparece na barra, sem esperar o balão do navegador
    let ult = null;
    document.addEventListener('mouseover', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[title], [data-dica]') : null;
      if (el === ult) return; ult = el;
      const t = el ? (el.dataset.dica || el.getAttribute('title') || '') : '';
      dica.textContent = t.replace(/\s+/g, ' ').slice(0, 220);
    }, { passive: true });
    this.renderStatus();
    setInterval(() => { if (FF.Edicoes.semRede || FF.Edicoes.estado === 'erro') this.renderStatus(); }, 5000);
  },
  // ▸ 10/12 (pedido do usuário): todo grupo que abre para baixo (details) começa SEMPRE fechado, em todo o Estúdio.
  // O que o usuário abrir fica aberto até recarregar (mesmo título na mesma aba: trocar de clipe não fecha de novo).
  // Menus de barra (.es-menu) e [data-sempre-aberto] ficam de fora. Nos testes automáticos (navigator.webdriver) fica
  // desligado, salvo com localStorage es_recolher_teste = 1 (os testes antigos preenchem campos dentro dos grupos).
  iniciarRecolher() {
    try { if (navigator.webdriver && localStorage.getItem('es_recolher_teste') !== '1') return; } catch (e) { /* segue */ }
    const abertos = this._gruposAbertos = new Set();
    const chave = (d) => {
      const s = d.querySelector(':scope > summary'), aba = d.closest('.es-aba');
      return (aba ? aba.className : d.closest('.es-modal') ? 'janela' : '') + '|' + (s ? s.textContent.replace(/[\d.,]+/g, '#').replace(/\s+/g, ' ').trim() : '');
    };
    const ignora = (d) => d.classList.contains('es-menu') || !!d.closest('[data-sempre-aberto]');
    const doUsuario = (d) => d._peloUsuario && Date.now() - d._peloUsuario < 1500;
    const conferir = (d) => { if (d.open && !ignora(d) && !doUsuario(d) && !abertos.has(chave(d))) d.open = false; };
    document.addEventListener('click', (e) => {
      const sm = e.target && e.target.closest ? e.target.closest('summary') : null;
      if (sm && sm.parentElement && sm.parentElement.tagName === 'DETAILS') sm.parentElement._peloUsuario = Date.now();
    }, true);
    document.addEventListener('toggle', (e) => {
      const d = e.target;
      if (!d || d.tagName !== 'DETAILS' || ignora(d)) return;
      if (doUsuario(d)) { const k = chave(d); if (d.open) abertos.add(k); else abertos.delete(k); d._peloUsuario = 0; }
      else conferir(d);
    }, true);
    // fecha já ao entrar na página (sem piscar aberto por um quadro)
    new MutationObserver((lista) => {
      for (const m of lista) {
        if (m.type === 'attributes') { conferir(m.target); continue; }
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.tagName === 'DETAILS') conferir(n);
          if (n.firstElementChild) n.querySelectorAll('details[open]').forEach(conferir);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    document.querySelectorAll('details[open]').forEach(conferir);
  },
  rotuloCaminho(c) {
    const nomes = { golpes: '⚔ Golpe', habilidades: '⭐ Habilidade', sprites: '🖼 Animação', personagens: '🧍 Personagem', spritesNovos: '🖼 Sprite', spritesInfo: '🖼 Sprite (info)',
      sons: '🎧 Som', favoritos: '★ Favorito', favSons: '★ Som favorito', favoritosPastas: '📁 Pastas', favSonsPastas: '📁 Pastas de sons', ko: '💀 Cena de KO',
      entrada: '🎬 Entrada da cena', saida: '🎬 Saída da cena', sparking: '⚡ Sparking', artes: '🪪 Arte', artesSupremo: '🪪 Arte do supremo', estadoGolpes: '🗂 Golpes inativos', aliasAnim: '🔁 Nome antigo' };
    return (nomes[c[0]] || c[0]) + (c.length > 1 ? ' · ' + c.slice(1).join(' › ') : '');
  },
  // ⚠ outro aparelho mudou o mesmo item: lado a lado, o usuário escolhe; o que perde fica nas cópias de segurança
  abrirConflitos() {
    const c = this.el('div', 'es-conflitos');
    const m = this.modal('⚠ Mudanças em dois aparelhos', c, { larga: true });
    const curto = (v) => { const t = JSON.stringify(v, null, 1); return t == null ? '(apagado)' : t.length > 1600 ? t.slice(0, 1600) + '\n…' : t; };
    const difs = (a, b) => {
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return [];
      return [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    };
    const desenhar = () => {
      c.innerHTML = '';
      const l = FF.Edicoes.conflitos();
      c.appendChild(this.el('p', 'es-dica', l.length ? 'Outro aparelho mudou estes itens enquanto você também mexia neles. Nada foi sobrescrito: escolha qual fica. O lado que não ficar vai para as <b>cópias de segurança</b> (dá para trazer de volta).' : '✅ Nenhum conflito.'));
      l.forEach((k, i) => {
        const cx = this.el('section', 'es-conf');
        cx.appendChild(this.el('h4', '', this.rotuloCaminho(k.c)));
        const d = difs(k.meu, k.deles);
        if (d.length) cx.appendChild(this.el('p', 'es-dica', 'Diferente em: ' + d.slice(0, 12).map(x => '<code>' + x + '</code>').join(' ')));
        const lado = this.el('div', 'es-conf-lados');
        [['📱 Este aparelho', k.meu, 'meu'], ['☁ Outro aparelho', k.deles, 'deles']].forEach(([t, v, esc]) => {
          const col = this.el('div', 'es-conf-lado ' + esc);
          col.appendChild(this.el('b', '', t));
          const pre = this.el('pre'); pre.textContent = curto(v); col.appendChild(pre);
          col.appendChild(this.botao(esc === 'meu' ? 'Ficar com o deste aparelho' : 'Ficar com o do outro', async () => { await FF.Edicoes.resolver(i, esc); desenhar(); }, '', esc === 'meu' ? 'es-bt-ouro' : ''));
          lado.appendChild(col);
        });
        cx.appendChild(lado);
        c.appendChild(cx);
      });
      const desc = FF.Edicoes.descartados();
      if (desc.length) {
        const g = this.el('details', 'es-grupo');
        g.appendChild(this.el('summary', '', '🛟 Cópias de segurança (' + desc.length + ')'));
        desc.forEach(dd => {
          const li = this.el('div', 'es-campo');
          li.appendChild(this.el('span', 'es-conf-desc', this.rotuloCaminho(dd.c) + ' <small>· de ' + dd.de + ', ' + new Date(dd.t).toLocaleString().slice(0, 17) + '</small>'));
          li.appendChild(this.botao('↺ Trazer de volta', () => { FF.Edicoes.set(dd.c, dd.v); this.aviso('Trazido de volta: ' + this.rotuloCaminho(dd.c), 'ok'); }));
          g.appendChild(li);
        });
        c.appendChild(g);
      }
    };
    desenhar();
    return m;
  },
  abrirSync() {
    const c = document.createElement('div');
    c.className = 'es-sync-caixa';
    c.innerHTML = `<p class="es-sync-estado"></p>
      <div data-s="off">
        <p>O Estúdio grava tudo direto no repositório do jogo no GitHub (golpes, sprites, imagens importadas, personagens). O site se atualiza sozinho e o celular, o PC e o app instalado recebem.</p>
        <p>Cada aparelho precisa de uma <b>chave de acesso</b> do GitHub (só uma vez — a mesma do Editor serve):</p>
        <ol>
          <li>Abra <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a> (logado na sua conta).</li>
          <li>Nome: <i>Final Flash</i>. <b>Repository access</b> → <i>Only select repositories</i> → <b>Project-Final-Flash</b>.</li>
          <li><b>Permissions</b> → <b>Contents</b> → <i>Read and write</i>. Gere e copie (começa com <code>github_pat_</code>).</li>
        </ol>
        <input data-s="token" type="password" placeholder="github_pat_…" autocomplete="off">
        <button data-s="conectar" class="es-bt-ouro">Conectar</button>
        <p class="es-obs">A chave fica guardada só neste navegador e só tem acesso a este repositório.</p>
      </div>
      <div data-s="on">
        <p>✅ Este aparelho está conectado: tudo o que você salvar vai para todos os aparelhos (o site leva ~1 min para publicar).</p>
        <button data-s="enviar" class="es-bt-ouro">Enviar pendentes agora</button>
        <button data-s="sair">Desconectar este aparelho</button>
      </div>
      <p data-s="msg"></p>`;
    const m = this.modal('☁ Salvar para todos os aparelhos', c);
    const q = (k) => c.querySelector('[data-s="' + k + '"]');
    const mostrar = async () => {
      q('off').hidden = FF.Edicoes.conectado(); q('on').hidden = !FF.Edicoes.conectado();
      const imgs = FF.ImagensUsr ? (await FF.ImagensUsr.pendentes()).length : 0;
      c.querySelector('.es-sync-estado').textContent = FF.Edicoes.resumo() + (imgs ? ' · ' + imgs + ' imagem(ns) esperando envio' : '');
      // 048: as quatro camadas, para não confundir "salvo aqui" com "publicado"
      const d = FF.Edicoes.estadoDetalhado(), sujas = (this.abas || []).filter(a => a && (typeof a.sujo === 'function' ? a.sujo() : a.sujo)).length;
      let cam = c.querySelector('.es-sync-camadas'); if (!cam) { cam = this.el('ul', 'es-sync-camadas'); c.querySelector('.es-sync-estado').after(cam); }
      cam.innerHTML = '';
      [['✏ Na tela (não salvo)', sujas ? sujas + ' aba(s) com mudanças sem "Salvar no jogo"' : 'nada'],
        ['📱 Neste aparelho', d.pendentes + imgs ? d.pendentes + ' mudança(s) + ' + imgs + ' imagem(ns) ainda não publicadas' : 'tudo publicado'],
        ['☁ Enviando', d.enviando ? 'sim' : d.erro ? '⚠ falhou: ' + d.erro : 'não'],
        ['⚠ Conflitos', d.conflitos ? d.conflitos + ' item(ns) mudados também em outro aparelho — clique na barra de baixo para escolher' : 'nenhum'],
        ['✅ Publicado', d.publicadoEm ? 'revisão ' + d.revisaoPublicada + ' confirmada às ' + new Date(d.publicadoEm).toLocaleTimeString() : (d.conectado ? 'nada enviado nesta sessão' : 'desconectado')]].forEach(([k, v]) => { const li = this.el('li'); li.innerHTML = '<b></b> '; li.querySelector('b').textContent = k + ':'; li.appendChild(document.createTextNode(v)); cam.appendChild(li); });
    };
    q('conectar').onclick = async () => {
      q('msg').textContent = 'Verificando…';
      try { await FF.Edicoes.conectar(q('token').value); q('token').value = ''; q('msg').textContent = '✅ Conectado!'; mostrar(); }
      catch (e) { q('msg').textContent = '❌ ' + e.message; }
    };
    q('enviar').onclick = async () => { q('msg').textContent = 'Enviando…'; const r = await FF.Edicoes.enviar(); q('msg').textContent = r.erro ? '❌ ' + r.erro : '✅ ' + FF.Edicoes.resumo(); mostrar(); };
    q('sair').onclick = async () => { if (await this.confirmar('Desconectar', 'Desconectar este aparelho? As próximas mudanças ficarão só nele.', 'Desconectar', true)) { FF.Edicoes.desconectar(); mostrar(); } };
    mostrar();
    return m;
  },

  // ---------- interface ----------
  el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  },
  botao(txt, fn, title, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = txt;
    if (title) b.title = title;
    // 050: botão só de ícone (✕, ＋, 🗑…) ganha nome acessível (leitor de tela) pela dica
    if (title && b.textContent.replace(/[\s\p{Extended_Pictographic}\uFE0F\u2190-\u2BFF\uFF0B\u2212+\-×½]/gu, '').length < 2) b.setAttribute('aria-label', title.split(/[(:.]/)[0].trim());
    if (cls) b.className = cls;
    b.onclick = (e) => fn(e, b);
    return b;
  },
  // Nas telas estreitas, cada coluna tem a largura inteira da área de edição.
  colunasCompactas(raiz, colunas, inicial) {
    const nav = this.el('nav', 'es-colunas-nav');
    nav.setAttribute('aria-label', 'Painéis da área de edição');
    const botoes = [];
    const exibir = indice => {
      colunas.forEach(([, coluna], i) => {
        coluna.classList.toggle('es-coluna-atual', i === indice);
        botoes[i].setAttribute('aria-pressed', String(i === indice));
      });
    };
    colunas.forEach(([nome, coluna], i) => {
      coluna.classList.add('es-coluna-compacta');
      const b = this.botao(nome, () => exibir(i));
      botoes.push(b); nav.appendChild(b);
    });
    raiz.prepend(nav); exibir(inicial);
  },
  menu(rotulo) {
    const raiz = this.el('details', 'es-menu');
    const botao = this.el('summary');
    botao.textContent = rotulo;
    const painel = this.el('div', 'es-menu-painel');
    raiz.append(botao, painel);
    const fechar = (foco) => {
      raiz.open = false;
      if (foco) botao.focus();
    };
    const posicionar = () => {
      const r = botao.getBoundingClientRect();
      const abaixo = innerHeight - r.bottom - 8;
      const acima = r.top - 8;
      const subir = abaixo < Math.min(painel.scrollHeight + 12, 300) && acima > abaixo;
      painel.style.maxHeight = Math.max(40, subir ? acima : abaixo) + 'px';
      painel.style.top = (subir ? Math.max(4, r.top - painel.offsetHeight - 3) : r.bottom + 3) + 'px';
      painel.style.left = Math.max(4, Math.min(r.left, innerWidth - painel.offsetWidth - 4)) + 'px';
    };
    botao.addEventListener('click', e => {
      e.preventDefault();
      if (raiz.open) { fechar(false); return; }
      document.querySelectorAll('.es-menu[open]').forEach(m => { m.open = false; });
      raiz.open = true;
      posicionar();
    });
    raiz.addEventListener('keydown', e => {
      if (e.key === 'Escape' && raiz.open) { e.preventDefault(); e.stopPropagation(); fechar(true); }
    });
    raiz.addEventListener('focusout', e => { if (e.relatedTarget && !raiz.contains(e.relatedTarget)) fechar(false); });
    painel.addEventListener('click', e => {
      if (e.target.closest('button')) fechar(document.activeElement === e.target && !document.querySelector('.es-modal'));
    });
    if (!this._menusInstalados) {
      this._menusInstalados = true;
      document.addEventListener('pointerdown', e => {
        document.querySelectorAll('.es-menu[open]').forEach(m => { if (!m.contains(e.target)) m.open = false; });
      }, true);
      window.addEventListener('resize', () => document.querySelectorAll('.es-menu[open]').forEach(m => { m.open = false; }));
    }
    return { raiz, painel };
  },
  atualizarFocoModal() {
    const janelas = [...document.querySelectorAll('body > .es-modal, body > .px-raiz')];
    const atual = janelas[janelas.length - 1];
    for (const area of document.querySelectorAll('.es-topo, #es-corpo, body > .px-raiz, body > .es-modal')) {
      area.inert = !!atual && area !== atual;
    }
  },
  // janela por cima de tudo; devolve { el, fechar }
  modal(titulo, conteudo, opts = {}) {
    const m = document.createElement('div');
    m.className = 'es-modal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', titulo);
    const cx = document.createElement('div');
    cx.className = 'es-modal-caixa' + (opts.larga ? ' larga' : '');
    const topo = document.createElement('div');
    topo.className = 'es-modal-topo';
    topo.innerHTML = '<b></b>';
    topo.querySelector('b').textContent = titulo;
    const antes = document.activeElement;   // 050: o foco volta para onde estava ao fechar
    const fechar = () => { if (!m.isConnected) return; m.remove(); this.atualizarFocoModal(); opts.aoFechar && opts.aoFechar(); if (antes && antes.isConnected && antes.focus) setTimeout(() => { try { if (antes.isConnected && (!document.activeElement || document.activeElement === document.body)) antes.focus({ preventScroll: true }); } catch (e) { /* nada */ } }, 0); };   // depois da tecla que fechou (senão o Enter apertava o botão de trás)
    m._fechar = fechar;
    topo.appendChild(this.botao('✕', fechar, 'Fechar (Esc)'));
    cx.append(topo, conteudo);
    m.appendChild(cx);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) fechar(); });
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const itens = [...cx.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
        .filter(n => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length);
      const primeiro = itens[0], ultimo = itens[itens.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
    document.body.appendChild(m);
    this.atualizarFocoModal();
    // foco dentro da janela (teclado): o primeiro campo, senão o ✕
    setTimeout(() => { if (!m.isConnected || m !== [...document.querySelectorAll('.es-modal')].pop() || m.contains(document.activeElement)) return; const f = [...cx.querySelectorAll('input,select,textarea')].find(n => !n.disabled && n.getClientRects().length) || cx.querySelector('button'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* nada */ } }, 0);
    return { el: m, fechar };
  },
  // pergunta com botões próprios (no lugar do confirm do navegador, que só tem OK/Cancelar).
  // opcoes: [{ txt, valor, cls }]. Fechar (✕/Esc/fora) devolve null.
  escolha(titulo, texto, opcoes) {
    return new Promise(res => {
      const c = this.el('div', 'es-escolha');
      const p = this.el('p'); p.textContent = texto;
      const bts = this.el('div', 'es-escolha-bts');
      let feito = false;
      const m = this.modal(titulo, c, { aoFechar: () => { if (!feito) res(null); } });
      const foco = Math.max(0, opcoes.findIndex(o => o.foco));
      opcoes.forEach((o, i) => {
        const b = this.botao(o.txt, () => { feito = true; m.fechar(); res(o.valor); }, null, o.cls || '');
        bts.appendChild(b);
        if (i === foco) queueMicrotask(() => { if (b.isConnected && !m.el.inert) b.focus(); });
      });
      c.append(p, bts);
    });
  },
  // caixa de texto numa janela (no lugar do prompt() do navegador): devolve o texto ou null (Cancelar/Esc)
  pedirTexto(titulo, rotulo, valor) {
    return new Promise(res => {
      const c = this.el('div', 'es-pedir');
      const inp = document.createElement('input'); inp.type = 'text'; inp.value = valor || ''; inp.placeholder = rotulo || '';
      const lb = this.el('label', 'es-campo'); lb.append(this.el('span', 'es-rot', rotulo || 'Nome'), inp);
      let feito = false;
      const ok = this.botao('OK', () => { feito = true; m.fechar(); res(inp.value.trim() || null); }, null, 'es-bt-ouro');
      const cancelar = this.botao('Cancelar', () => { feito = true; m.fechar(); res(null); });
      const pe = this.el('div', 'es-barra'); pe.append(ok, cancelar);
      c.append(lb, pe);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } });
      const m = this.modal(titulo, c, { aoFechar: () => { if (!feito) res(null); } });
      setTimeout(() => { inp.focus(); inp.select(); }, 0);
    });
  },
  confirmar(titulo, texto, sim, perigo) {
    return this.escolha(titulo, texto, [{ txt: sim || 'Sim', valor: true, cls: perigo ? 'es-bt-perigo' : 'es-bt-ouro' }, { txt: 'Não', valor: false, foco: !!perigo }]).then(v => !!v);
  },
  perguntar(titulo, texto, valor) {
    return new Promise(res => {
      const c = this.el('div', 'es-perg');
      const p = this.el('p'); p.textContent = texto;
      const i = document.createElement('input'); i.value = valor || '';
      const ok = this.botao('OK', () => { res(i.value); m.fechar(); }, null, 'es-bt-ouro');
      i.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); };
      c.append(p, i, ok);
      const m = this.modal(titulo, c, { aoFechar: () => res(null) });
      setTimeout(() => i.focus(), 30);
    });
  },

  // linha de propriedade: rótulo + controle. tipo: texto, numero, check, select, cor, area, json, som, anim
  // opts: { lista (select: [[valor, texto]] ou [valor]), passo, min, max, dica, sprite (anim), vozes }
  campo(tipo, rotulo, valor, aoMudar, opts = {}) {
    const row = document.createElement('label');
    row.className = 'es-campo es-campo-' + tipo;
    const r = document.createElement('span');
    r.className = 'es-rot';
    r.textContent = rotulo;
    if (opts.dica) row.title = opts.dica;
    row.appendChild(r);
    let inp;
    if (tipo === 'volume') {   // volume em %: 100 = normal (grava undefined), opts.ouvir() = som para o ▶
      inp = document.createElement('input'); inp.type = 'range'; inp.min = 0; inp.max = 200; inp.step = 5;
      inp.value = valor == null ? 100 : valor;
      const vv = document.createElement('span'); vv.className = 'es-vol-v';
      const mostra = () => { vv.textContent = inp.value + '%'; };
      mostra();
      inp.oninput = () => { mostra(); aoMudar(+inp.value === 100 ? undefined : +inp.value, true); };
      inp.onchange = () => aoMudar(+inp.value === 100 ? undefined : +inp.value);
      vv.title = 'Clique para voltar a 100%';
      vv.onclick = (e) => { e.preventDefault(); inp.value = 100; mostra(); aoMudar(undefined); };
      row.appendChild(inp); row.appendChild(vv);
      if (opts.ouvir) row.appendChild(this.botao('▶', (e) => { e.preventDefault(); let s = opts.ouvir(); if (Array.isArray(s)) s = s[0]; if (s) FF.Audio.play(String(s).split(',')[0].trim(), opts.voz ? FF.Audio.volVoz : null, +inp.value / 100); }, 'Ouvir neste volume'));
      if (opts.dica) row.title = opts.dica;
      row._inp = inp;
      return row;
    } else if (tipo === 'check') {
      inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!valor;
      inp.onchange = () => aoMudar(inp.checked);
    } else if (tipo === 'select') {
      inp = document.createElement('select');
      (opts.lista || []).forEach(o => {
        const [v, t] = Array.isArray(o) ? o : [o, o];
        const op = document.createElement('option'); op.value = v; op.textContent = t; inp.appendChild(op);
      });
      inp.value = valor == null ? '' : valor;
      inp.onchange = () => aoMudar(inp.value);
    } else if (tipo === 'area' || tipo === 'json') {
      inp = document.createElement('textarea');
      inp.value = tipo === 'json' ? (valor == null ? '' : JSON.stringify(valor, null, 1)) : (valor || '');
      inp.rows = opts.linhas || 3;
      inp.onchange = () => {
        if (tipo !== 'json') return aoMudar(inp.value);
        if (!inp.value.trim()) return aoMudar(undefined);
        try { aoMudar(JSON.parse(inp.value)); inp.classList.remove('ruim'); } catch (e) { inp.classList.add('ruim'); FF.Estudio.aviso('JSON inválido: ' + e.message, 'erro'); }
      };
    } else {
      inp = document.createElement('input');
      inp.type = tipo === 'numero' ? 'number' : tipo === 'cor' ? 'color' : 'text';
      if (tipo === 'numero') { inp.step = opts.passo || 'any'; if (opts.min != null) inp.min = opts.min; if (opts.max != null) inp.max = opts.max; }
      inp.value = valor == null ? '' : (Array.isArray(valor) ? valor.join(', ') : valor);
      if (opts.placeholder) inp.placeholder = opts.placeholder;
      if (tipo === 'anim' || tipo === 'som' || opts.sugestoes) {
        const id = 'dl_' + Math.random().toString(36).slice(2);
        const dl = document.createElement('datalist'); dl.id = id;
        const sug = opts.sugestoes || (tipo === 'som' ? this.sons() : []);
        sug.slice(0, 3000).forEach(s => { const o = document.createElement('option'); o.value = s; dl.appendChild(o); });
        row.appendChild(dl);
        inp.setAttribute('list', id);
      }
      const ler = () => {
        if (tipo === 'numero') return inp.value === '' ? undefined : +inp.value;
        if (tipo === 'som' && inp.value.includes(',')) return inp.value.split(',').map(x => x.trim()).filter(Boolean);
        return inp.value === '' ? undefined : inp.value;
      };
      inp.onchange = () => aoMudar(ler());
      if (tipo === 'numero') inp.oninput = () => { if (inp.value !== '' && !isNaN(+inp.value)) aoMudar(ler(), true); };
    }
    row.appendChild(inp);
    if (tipo === 'som') {
      row.appendChild(this.botao('▶', (e) => { e.preventDefault(); const v = inp.value.split(',')[0].trim(); if (v) FF.Audio.play(v); }, 'Ouvir'));
      row.appendChild(this.botao('🎧', (e) => { e.preventDefault(); this.escolherSom(inp.value, (v) => { inp.value = v; aoMudar(v); }, opts.vozes); }, 'Escolher na lista de sons'));
    }
    row._inp = inp;
    return row;
  },
  // ⚡ listas grandes em levas: mostra `passo` itens e um botão "Mostrar mais" (milhares de nós deixavam o Estúdio inteiro lento)
  emLevas(caixa, itens, criar, passo = 60, rotulo) {
    let n = 0;
    const bt = document.createElement('button'); bt.className = 'es-bt es-levas-mais';
    const mais = () => {
      bt.remove();
      const fim = Math.min(itens.length, n + passo);
      for (; n < fim; n++) criar(itens[n], n);
      if (n < itens.length) { bt.textContent = '⬇ Mostrar mais ' + Math.min(passo, itens.length - n) + ' (faltam ' + (itens.length - n) + ')' + (rotulo ? ' ' + rotulo : ''); caixa.appendChild(bt); }
    };
    bt.onclick = (e) => { e.stopPropagation(); mais(); };
    mais();
  },
  // ⬆ botão que volta ao topo de uma lista com rolagem: fica numa barra (onde), junto dos outros botões —
  // nada por cima da lista nem de outros botões. Aparece depois de rolar um pouco.
  botaoTopo(rolar, onde) {
    const b = this.botao('⬆ Topo', () => { rolar.scrollTop = 0; }, 'Voltar ao começo da lista', 'es-voltar-topo');
    b.hidden = true; (onde || rolar.parentElement).appendChild(b);
    const ver = () => { b.hidden = rolar.scrollTop < 300; };
    rolar.addEventListener('scroll', ver, { passive: true }); ver();
    return b;
  },
  // grupo que só monta o conteúdo quando é aberto pela 1ª vez
  grupoPreguica(titulo, aberto, montar) {
    const d = this.grupo(titulo, aberto); let feito = false;
    const ver = () => { if (d.open && !feito) { feito = true; montar(d); } };
    d.addEventListener('toggle', ver); ver();
    return d;
  },
  grupo(titulo, aberto = true) {
    const d = document.createElement('details');
    d.className = 'es-grupo';
    d.open = aberto;
    const s = document.createElement('summary');
    s.textContent = titulo;
    d.appendChild(s);
    return d;
  },

  sons() { return ((window.FF_BUNDLE && FF_BUNDLE._indice) || {}).audios || []; },
  // acervo de sons dos outros jogos (data/acervo/sons.js): [id, nome original, duração, categoria, fonte]
  sonsAcervo() { return (window.FF_ACERVO_SONS && FF_ACERVO_SONS.sons) || []; },
  CAT_SOM: { explosao: '💥', golpe: '👊', ki: '⚡', aura: '✨', voz: '🗣', movimento: '💨', musica: '🎵', interface: '🖥', outros: '🔊' },
  // seletor de sons: Z Legends 3 (o jogo), ⭐ favoritos por categoria, acervo por jogo; filtro por categoria e busca
  escolherSom(atual, aoEscolher0, vozes, painel) {
    const chaveFonte = painel ? 'biblioteca_sons_fonte' : 'som_fonte';
    // 045: guarda os sons usados por último (🕘 Recentes no seletor de sons e na aba Favoritos)
    const aoEscolher = (v) => { (Array.isArray(v) ? v : [v]).forEach(id => this.Recentes && this.Recentes.add('sons', id)); aoEscolher0(v); };
    const FS = FF.FavSons;
    const SU = FF.SonsUsr;
    const NOMES = Object.assign({ zl3: 'Z Legends 3 (do jogo)', usr: '📥 Meus sons (importados)' }, (window.FF_ACERVO_SONS && FF_ACERVO_SONS.fontes) || {});
    let todosTudo, todos, porId, jogo, ac, meus;
    const carregarListas = () => {
      jogo = this.sons().map(n => ({ id: n, nome: n, dur: null, cat: null, fonte: 'zl3' }));
      ac = this.sonsAcervo().map(([id, nome, dur, cat, fonte]) => ({ id, nome, dur, cat, fonte }));
      meus = SU ? SU.importados().map(v => ({ id: v.id, nome: v.nome, dur: v.dur, cat: null, fonte: 'usr' })) : [];
      todosTudo = meus.concat(jogo, ac);
      porId = {}; todosTudo.forEach(x => (porId[x.id] = x));
      todos = todosTudo.filter(x => !(SU && SU.apagado(x.id)));   // excluídos só aparecem na Lixeira
    };
    carregarListas();
    const nomeDe = (x) => (SU && SU.nome(x.id)) || x.nome;
    const emPasta = (id) => !!(FS && FS.pastasDe(id, null).length);
    // 📂 mover para uma pasta (os marcados, se esta linha estiver marcada); vindo de uma pasta = sai dela
    const moverSons = (ancora, ids) => {
      ids = ids.filter(id => !SU?.apagado(id));
      if (!FS || !ids.length) return;
      const origem = fonte.startsWith('pasta:') ? fonte.slice(6) : '';
      FS.menuEscolherPasta(ancora, '📂 Mover ' + (ids.length > 1 ? ids.length + ' sons' : 'o som') + ' para a pasta:', (dest) => {
        if (dest === origem) return;
        const n = FS.moverSons(ids, dest, origem, false);
        if (n) this.aviso('📂 ' + n + (n === 1 ? ' som movido' : ' sons movidos') + ' para "' + FS.folha(dest) + '"');
        fonte = 'pasta:' + dest; cat = ''; busca.value = '';
        this.rascunho.gravar(chaveFonte, fonte);
        marcados.clear(); remontarLado(); render();
      });
    };
    let fonte = vozes ? 'zl3' : (this.rascunho.ler(chaveFonte) || (atual && porId[atual] ? porId[atual].fonte : painel ? 'tudo' : 'zl3'));
    let cat = '';
    const c = this.el('div', 'es-seletor es-sons');
    const lado = this.el('div', 'es-seletor-fontes');
    const dir = this.el('div', 'es-seletor-dir');
    const topo = this.el('div', 'es-barra');
    const busca = document.createElement('input');
    busca.type = 'search'; busca.placeholder = 'Filtrar (ex.: vgkn, kame, explos, soco, goku)';
    lado.classList.add('es-sons-lado');
    busca.value = vozes || '';
    const info = this.el('span', 'es-dica');
    // 📥 importar som do computador (vai para "Meus sons"; sobe para o GitHub com as edições)
    const novos = new Set();   // recém-importados: no topo de "Meus sons" e piscando (com centenas de sons, o novo caía fora da vista)
    const arq = document.createElement('input'); arq.type = 'file'; arq.accept = 'audio/*,.ogg,.mp3,.wav,.m4a'; arq.multiple = true; arq.style.display = 'none';
    arq.onchange = async () => {
      let ult = null; novos.clear();
      for (const f of arq.files) { try { ult = await SU.importar(f); novos.add(ult); } catch (e) { this.aviso(f.name + ': ' + e.message, 'erro'); } }
      arq.value = '';
      if (ult) { this.aviso('📥 Som importado: ' + ult.replace(/^usr\//, '') + (FF.Edicoes.conectado() ? '' : ' (vale neste aparelho; conecte ☁ para ir para os outros)'), 'ok'); carregarListas(); fonte = 'usr'; cat = ''; busca.value = ''; remontarLado(); render(); if (inspetor) inspecionar(porId[ult]); }
    };
    const btImp = this.botao('📥 Importar som', () => arq.click(), 'Trazer um som do computador (.mp3, .ogg, .wav, .m4a): entra na lista "Meus sons"', 'es-bt-ouro');
    topo.append(busca, info, btImp, arq);
    const chips = this.el('div', 'es-sons-chips');
    const lista = this.el('div', 'es-sons-lista');
    // ☑ vários sons de uma vez: marque (caixinha ou clique na linha) e use todos — o jogo sorteia um a cada vez
    const listaAtual = (Array.isArray(atual) ? atual : String(atual || '').split(',')).map(x => String(x).trim()).filter(Boolean);
    atual = listaAtual[0] || '';
    const marcados = new Set(listaAtual.length > 1 ? listaAtual : []);
    const barraSel = this.el('div', 'es-sons-sel');
    const txtSel = this.el('span');
    const btLimpar = this.botao('Limpar', () => { marcados.clear(); render(); pintarSel(); }, 'Desmarcar todos');
    // ☑ marcar vários: "Marcar todos" (a lista que está na tela, com filtro), Shift+clique = intervalo, arrastar pelas caixinhas = pinta
    let listaVis = [], ultimoIdx = -1, pintando = null;
    const repintarLinhas = () => lista.querySelectorAll('.es-som[data-i]').forEach(rr => { const on = marcados.has(rr.dataset.id); rr.classList.toggle('marcado', on); const ck = rr.querySelector('.es-som-chk'); if (ck) ck.checked = on; });
    const btTodos = this.botao('☑ Marcar todos', () => { listaVis.forEach(x => marcados.add(x.id)); repintarLinhas(); pintarSel(); }, 'Marca todos os sons da lista que está na tela (respeita o filtro e a categoria)');
    document.addEventListener('pointerup', () => { pintando = null; });
    const btUsarSel = this.botao('Usar selecionados', () => { const l = [...marcados]; if (!l.length) return; aoEscolher(l.length === 1 ? l[0] : l); m.fechar(); }, 'Usa todos os marcados: cada vez que tocar, o jogo sorteia um', 'es-bt-ouro');
    const btMoverSel = this.botao('📂 Mover para pasta…', () => moverSons(btMoverSel, [...marcados]),
      'Escolha uma pasta ou crie uma nova para os sons marcados.');
    const btFavSel = this.botao('⭐ Favoritar…', () => {
      if (!FS) return;
      const ativos = [...marcados].filter(id => !SU?.apagado(id));
      if (ativos.length) FS.menuVarios(btFavSel, ativos.map(sprite => ({ sprite, anim: null })), () => { remontarLado(); render(); });
    }, 'Favorita os sons marcados em lote.');
    const pastaAtual = () => fonte.startsWith('pasta:') ? fonte.slice(6) : '';
    const descartar = async (ids) => {
      const pasta = pastaAtual(), n = ids.length;
      if (!n) return;
      if (pasta) {
        const nome = FS.folha(pasta);
        if (!await this.confirmar('Remover da pasta', 'Remover ' + n + ' som(ns) de “' + nome + '”?', 'Remover da pasta', false)) return;
        FS.removerDaPasta(pasta, ids);
        this.aviso('Pasta “' + nome + '” atualizada.');
      } else {
        if (!await this.confirmar('Enviar à Lixeira', n === 1
          ? 'Este som vai para a Lixeira da biblioteca inteira. Você poderá restaurá-lo depois.'
          : n + ' sons vão para a Lixeira da biblioteca inteira. Você poderá restaurá-los depois.', 'Enviar à Lixeira', true)) return;
        ids.forEach(id => SU.apagar(id, true));
        carregarListas();
        this.aviso(n === 1 ? 'Som enviado à Lixeira.' : n + ' sons enviados à Lixeira.');
      }
      ids.forEach(id => marcados.delete(id));
      remontarLado(); render();
    };
    const btApagarSel = this.botao('🗑 Enviar à Lixeira…', () =>
      descartar(listaVis.filter(x => marcados.has(x.id)).map(x => x.id)), null, 'es-bt-perigo');
    barraSel.append(txtSel, btTodos, btLimpar, btMoverSel, btFavSel, btApagarSel);
    if (!painel) barraSel.append(btUsarSel);
    const pintarSel = () => {
      const n = marcados.size;
      txtSel.textContent = painel ? (n ? n + ' sons marcados' : 'Marque sons para organizar em lote (Shift+clique = vários seguidos)') : n ? '☑ ' + n + ' selecionado(s) · o jogo sorteia um a cada vez' : '☐ Marque sons (caixinha ou clique na linha; Shift+clique = vários seguidos; arraste pelas caixinhas) para sortear entre eles';
      btUsarSel.disabled = !n; btLimpar.disabled = !n; btMoverSel.disabled = btFavSel.disabled = !n || !FS; btApagarSel.disabled = !SU || !listaVis.some(x => marcados.has(x.id)); btTodos.disabled = fonte === 'lixeira' || !listaVis.length;
      const naPasta = !!pastaAtual();
      btApagarSel.textContent = naPasta ? 'Remover da pasta…' : '🗑 Enviar à Lixeira…';
      btApagarSel.title = naPasta ? 'Retira os selecionados somente da pasta aberta.' : 'Envia os sons marcados à Lixeira da biblioteca.';
      btUsarSel.textContent = n > 1 ? 'Usar os ' + n + ' (sorteio)' : 'Usar selecionado';
    };
    const recuperacao = this.el('div', 'es-barra es-sons-recuperacao');
    dir.append(topo, chips, recuperacao, lista, barraSel);
    c.append(lado, dir);
    this.ladoRedimensionavel(lado, 'sons_esq', 'esq', 420, { irmao: true, titulo: ':scope > .es-sub' });   // » expande a coluna das fontes
    FF.autoRolarArraste(lado);
    const fontesBt = [];
    const bt = (chave, texto, n, pai) => {
      const b = this.el('div', 'es-item es-seletor-fonte' + (chave === fonte ? ' sel' : ''));
      const t = this.el('span'); t.textContent = texto; b.appendChild(t);
      if (n != null) { const sm = this.el('small'); sm.textContent = n; b.appendChild(sm); }
      b.onclick = () => { if (fonte !== chave) marcados.clear(); fonte = chave; cat = ''; if (painel) busca.value = ''; this.rascunho.gravar(chaveFonte, chave); fontesBt.forEach(([k, el]) => el.classList.toggle('sel', k === fonte)); render(); };
      fontesBt.push([chave, b]);
      (pai || lado).appendChild(b);
      return b;
    };
    const favBox = this.el('div');
    const montarFav = () => {
      favBox.innerHTML = '';
      for (let i = fontesBt.length - 1; i >= 0; i--) if (/^(fav|pasta)/.test(fontesBt[i][0])) fontesBt.splice(i, 1);
      if (!FS) return;
      const l = FS.lista().filter(x => !SU?.apagado(x.sprite));
      if (!l.length) { favBox.appendChild(this.el('div', 'es-sub', '⭐ Meus favoritos (0)')); favBox.appendChild(this.el('p', 'es-dica', 'Clique na ☆ de um som para favoritar e escolher a categoria.')); }
      else {
        bt('fav', '⭐ Meus favoritos (todos)', l.length, favBox);   // clicável: mostra todos; embaixo, um por categoria
        FS.TIPOS.forEach(([t, ic]) => { const n = l.filter(x => x.tipo === t).length; if (n) bt('fav:' + t, '↳ ' + ic + ' ' + FS.plural[t], n, favBox); });
      }
      // 📁 pastas criadas pelo usuário
      FF.listaPastas(FS, favBox, bt, (nova) => { if (nova) { fonte = nova; this.rascunho.gravar(chaveFonte, nova); } remontarLado(); render(); }, () => fonte, () => { fonte = 'tudo'; });
      fontesBt.forEach(([k, el]) => el.classList.toggle('sel', k === fonte));
    };
    const remontarLado = () => {
      lado.innerHTML = ''; fontesBt.length = 0;
      lado.appendChild(this.el('div', 'es-sub', 'Mostrar'));
      bt('tudo', '★ Todos os sons', todos.length);
      { const nr = this.Recentes ? this.Recentes.lista('sons').filter(id => porId[id] && !SU?.apagado(id)).length : 0; if (nr) bt('recentes', '🕘 Usados por último', nr); }
      bt('usr', NOMES.usr, todos.filter(x => x.fonte === 'usr' && !emPasta(x.id)).length);
      lado.appendChild(favBox); montarFav();
      lado.appendChild(this.el('div', 'es-sub', 'Jogos'));
      bt('zl3', NOMES.zl3, todos.filter(x => x.fonte === 'zl3' && !emPasta(x.id)).length);
      Object.keys(NOMES).filter(k => k !== 'zl3' && k !== 'usr').forEach(k => bt(k, NOMES[k], todos.filter(x => x.fonte === k && !emPasta(x.id)).length));
      const nLix = todosTudo.length - todos.length;
      if (nLix) { lado.appendChild(this.el('div', 'es-sub', ' ')); bt('lixeira', '🗑 Lixeira (excluídos)', nLix); }
    };
    remontarLado();
    let observador, tocando = null;
    const parar = () => {
      if (!tocando) return;
      tocando.a.pause();
      tocando.b.textContent = '▶';
      tocando = null;
    };
    const suspender = () => { parar(); if (observador) observador.disconnect(); };
    const inspetor = painel ? this.el('aside', 'es-som-inspector') : null;
    if (painel) { c.append(inspetor); painel.append(c); }
    const m = painel ? null : this.modal('🎧 Sons e vozes (' + todos.length + ')', c, { larga: true, aoFechar: suspender });
    let analisado = null;
    const inspecionar = (x) => {
      analisado = x;
      if (!x) { inspetor.replaceChildren(this.el('p', 'es-dica', 'Selecione um som para analisar e ajustar o volume.')); return; }
      const titulo = this.el('h3', '', nomeDe(x));
      const id = this.el('div', 'es-dica', x.id);
      const meta = this.el('p', 'es-dica', x.dur ? x.dur.toFixed(2) + ' s' : 'Carregando duração…');
      const onda = this.el('canvas');
      onda.width = 280; onda.height = 64; onda.hidden = true;
      onda.setAttribute('aria-label', 'Forma de onda do som');
      const ajuste = this.campo('volume', 'Volume do som', SU.de(x.id).volume, v => {
        SU.mudar(x.id, { volume: v ?? null });
        if (tocando && tocando.id === x.id) tocando.a.volume = FF.Audio.nivel(x.id, FF.Audio.volSfx);
      });
      const play = this.botao('▶', () => ouvir(x.id, play), 'Ouvir o som');
      inspetor.replaceChildren(titulo, id, meta, onda, play, ajuste,
        this.el('p', 'es-dica', 'O volume vale para todos os usos deste som e combina com o volume de cada clipe.'));
      const mostrarDuracao = (d) => { meta.textContent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(d) + ' s'; };
      const lerMetadados = () => {
        if (analisado !== x || x.dur) return;
        const audio = new Audio();
        audio.preload = 'metadata';
        const liberar = () => { audio.removeAttribute('src'); audio.load(); };
        audio.onloadedmetadata = () => { if (Number.isFinite(audio.duration)) mostrarDuracao(audio.duration); liberar(); };
        audio.onerror = () => { meta.textContent = 'Duração indisponível'; liberar(); };
        audio.src = FF.Audio.url(x.id);
      };
      if (!FF.Audio.contexto()) { lerMetadados(); return; }
      FF.Audio.buffer(x.id).p.then(buffer => {
        if (analisado !== x) return;
        if (!buffer) { lerMetadados(); return; }
        mostrarDuracao(buffer.duration);
        onda.hidden = false;
        const ctx = onda.getContext('2d');
        const meio = onda.height / 2;
        const canais = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
        ctx.strokeStyle = '#ffd477';
        ctx.beginPath();
        for (let col = 0; col < onda.width; col++) {
          const inicio = Math.floor(col * buffer.length / onda.width);
          const fim = Math.max(inicio + 1, Math.floor((col + 1) * buffer.length / onda.width));
          let min = 0, max = 0;
          for (const canal of canais) {
            for (let i = inicio; i < fim; i += Math.max(1, Math.floor((fim - inicio) / 128))) {
              min = Math.min(min, canal[i]); max = Math.max(max, canal[i]);
            }
          }
          ctx.moveTo(col + 0.5, meio - max * meio);
          ctx.lineTo(col + 0.5, meio - min * meio + 1);
        }
        ctx.stroke();
      });
    };
    const ouvir = (id, b) => {
      const mesmo = tocando && tocando.id === id;
      parar();
      if (mesmo) return;
      const a = FF.Audio.play(id);
      if (!a) return;
      b.textContent = '■';
      tocando = { a, b, id };
      if (a) a.onended = () => { b.textContent = '▶'; if (tocando && tocando.a === a) tocando = null; };
    };
    const render = () => {
      const f = busca.value.trim().toLowerCase();
      let l;
      const lix = fonte === 'lixeira';
      const pasta = pastaAtual() ? FS?.itensPasta(pastaAtual(), false) : null;
      const excluidos = (pasta || []).map(x => x.sprite).filter(id => SU?.apagado(id));
      recuperacao.replaceChildren();
      recuperacao.hidden = !excluidos.length;
      if (excluidos.length) {
        recuperacao.append(this.el('span', 'es-dica', excluidos.length + (excluidos.length === 1 ? ' som desta pasta está na Lixeira.' : ' sons desta pasta estão na Lixeira.')),
          this.botao('Restaurar sons desta pasta…', async () => {
            if (!await this.confirmar('Restaurar sons', 'Restaurar ' + excluidos.length + ' som(ns) desta pasta?', 'Restaurar', false)) return;
            excluidos.forEach(id => SU.apagar(id, false));
            cat = ''; busca.value = '';
            carregarListas(); remontarLado(); render();
          }));
      }
      if (lix) l = todosTudo.filter(x => SU && SU.apagado(x.id));
      else if ((!painel && f && !pasta) || fonte === 'tudo') l = todos;
      else if (fonte === 'recentes') l = (this.Recentes ? this.Recentes.lista('sons') : []).map(id => porId[id]).filter(x => x && !SU?.apagado(x.id));
      else if (pasta) l = pasta.map(v => porId[v.sprite] || { id: v.sprite, nome: v.sprite, fonte: '?' }).filter(x => !(SU && SU.apagado(x.id)));
      else if (/^fav(:|$)/.test(fonte)) l = FS.lista(fonte.slice(4) || null).map(v => porId[v.sprite] || { id: v.sprite, nome: v.sprite, fonte: '?' }).filter(x => !(SU && SU.apagado(x.id)));
      else l = todos.filter(x => x.fonte === fonte && !emPasta(x.id));   // som posto numa pasta sai da lista de origem (só fica na pasta; ★ Todos ainda mostra)
      if (f) l = l.filter(x => (x.id + ' ' + x.nome + ' ' + nomeDe(x)).toLowerCase().includes(f));
      // chips das categorias (automáticas pelo nome; o favorito vale mais)
      const catDe = (x) => (FS && FS.de(x.id)) || x.cat || null;
      const conta = {}; l.forEach(x => { const k = catDe(x); if (k) conta[k] = (conta[k] || 0) + 1; });
      chips.innerHTML = '';
      if (Object.keys(conta).length > 1) {
        const ch = (k, txt) => { const b = this.botao(txt, () => { cat = cat === k ? '' : k; render(); }); if (cat === k) b.classList.add('on'); chips.appendChild(b); };
        ch('', 'Todas');
        Object.keys(this.CAT_SOM).filter(k => conta[k]).forEach(k => ch(k, this.CAT_SOM[k] + ' ' + (FS ? FS.plural[k] : k) + ' (' + conta[k] + ')'));
      }
      if (cat) l = l.filter(x => catDe(x) === cat);
      if (novos.size && fonte === 'usr') l = l.filter(x => novos.has(x.id)).concat(l.filter(x => !novos.has(x.id)));
      lista.innerHTML = '';
      info.textContent = l.length + ' som(ns)';
      // 073: as linhas entram conforme a lista rola (antes parava em 400 e pedia filtro): 120 de cada vez
      const LOTE = 120;
      let feitos = 0;
      if (observador) observador.disconnect();
      const fimLista = this.el('div', 'es-som-fim');
      const maisUm = () => {
        const ate = Math.min(l.length, feitos + LOTE);
        const frag = document.createDocumentFragment();
        for (; feitos < ate; feitos++) frag.appendChild(linha(l[feitos], feitos));
        fimLista.before(frag);
        if (feitos >= l.length) { observador.disconnect(); fimLista.remove(); }
      };
      lista.appendChild(fimLista);
      observador = new IntersectionObserver((ents) => { if (ents.some(e => e.isIntersecting)) maisUm(); }, { root: lista, rootMargin: '400px' });
      listaVis = l; ultimoIdx = -1;
      const linha = (x, i) => {
        const r = this.el('div', 'es-som' + (x.id === atual ? ' sel' : '') + (marcados.has(x.id) ? ' marcado' : ''));
        r.dataset.i = i; r.dataset.id = x.id;
        if (novos.has(x.id) && fonte === 'usr') r.classList.add('es-som-novo');
        if (!lix) {
          const chk = document.createElement('input'); chk.type = 'checkbox'; chk.className = 'es-som-chk'; chk.checked = marcados.has(x.id);
          chk.title = painel ? 'Marcar para organizar' : 'Marcar para sortear entre vários sons';
          const por = (on) => { if (on) marcados.add(x.id); else marcados.delete(x.id); chk.checked = on; r.classList.toggle('marcado', on); };
          // Shift+clique: marca/desmarca do último clicado até este (mesmo estado deste)
          const clicar = (e, on) => {
            if (e.shiftKey && ultimoIdx >= 0 && ultimoIdx !== i) {
              const [a, b] = ultimoIdx < i ? [ultimoIdx, i] : [i, ultimoIdx];
              for (let k = a; k <= b; k++) { const id = listaVis[k] && listaVis[k].id; if (id) { if (on) marcados.add(id); else marcados.delete(id); } }
              repintarLinhas();
            } else por(on);
            ultimoIdx = i; pintarSel();
          };
          chk.onclick = (e) => { e.stopPropagation(); if (r._pintado) { r._pintado = false; chk.checked = marcados.has(x.id); return; } clicar(e, chk.checked); };
          // arrastar com o botão apertado por cima das caixinhas pinta todas com o mesmo estado (a 1ª já muda ao apertar)
          chk.addEventListener('pointerdown', (e) => { if (e.shiftKey || e.button !== 0) return; pintando = !marcados.has(x.id); por(pintando); r._pintado = true; ultimoIdx = i; pintarSel(); });
          r.addEventListener('pointerenter', () => { if (pintando === null || marcados.has(x.id) === pintando) return; por(pintando); ultimoIdx = i; pintarSel(); });
          r.appendChild(chk);
          // clique na linha (fora dos botões) também marca (Shift = intervalo)
          r.addEventListener('click', (e) => { if (e.target.closest('button, input')) return; clicar(e, !marcados.has(x.id)); });
        }
        const play = this.botao('▶', () => ouvir(x.id, play), 'Ouvir (clique de novo para parar)');
        r.appendChild(play);
        const ren = SU && SU.nome(x.id) && SU.nome(x.id) !== x.nome;
        const n = this.el('span', 'es-som-nome'); n.textContent = nomeDe(x); n.title = x.id + (ren ? ' (nome original: ' + x.nome + ')' : ''); n.dataset.id = x.id; r.appendChild(n);
        if (ren) n.classList.add('renomeado');
        if (!lix) {
          n.draggable = true;
          n.title += ' · Arraste para uma pasta';
          n.addEventListener('dragstart', (e) => {
            const origem = fonte.startsWith('pasta:') ? fonte.slice(6) : '';
            const ids = marcados.has(x.id) ? listaVis.filter(s => marcados.has(s.id)).map(s => s.id) : [x.id];
            e.dataTransfer.setData(FF.TIPO_ARRASTO_SONS, JSON.stringify([ids, origem]));
            e.dataTransfer.effectAllowed = 'copyMove';
          });
        }

        const meta = this.el('small', 'es-som-meta');
        const k = catDe(x);
        meta.textContent = (k ? this.CAT_SOM[k] + ' ' : '') + (fonte === 'tudo' || f || /^(fav|pasta)(:|$)/.test(fonte) ? (NOMES[x.fonte] || x.fonte) + ' · ' : '') + (x.dur ? x.dur.toFixed(1).replace('.', ',') + ' s' : '');
        r.appendChild(meta);
        if (SU && !lix) {
          r.appendChild(this.botao('✏', () => {
            // renomear no lugar (Enter salva, Esc cancela; vazio = volta ao nome original)
            const inp = document.createElement('input'); inp.value = nomeDe(x); inp.className = 'es-som-renomear';
            n.replaceWith(inp); inp.focus(); inp.select();
            const fim = (salvar) => {
              inp.onblur = null;
              if (salvar) SU.renomear(x.id, inp.value === x.nome ? '' : inp.value);
              render();
              if (painel && analisado?.id === x.id) inspecionar(x);
            };
            inp.onkeydown = (e) => { if (e.key === 'Enter') fim(true); if (e.key === 'Escape') fim(false); };
            inp.onblur = () => fim(true);
          }, 'Renomear (só o nome que aparece aqui; o som continua o mesmo)'));
        }
        if (FS && !lix) {
          const bm = this.botao('📂', () => moverSons(bm, marcados.has(x.id) ? [...marcados] : [x.id]), 'Mover para uma pasta (sai da lista de onde veio e fica só na pasta). Também dá para arrastar o nome até a pasta; Ctrl = copiar');
          r.appendChild(bm);
          r.appendChild(FS.botao(x.id, null, () => { remontarLado(); render(); }));
        }
        if (SU) r.appendChild(lix
          ? this.botao('↺ Restaurar', () => { SU.apagar(x.id, false); carregarListas(); remontarLado(); render(); }, 'Voltar para a lista')
          : this.botao(pasta ? 'Remover da pasta' : '🗑', () => descartar([x.id]),
            pasta ? 'Retira este som somente da pasta aberta.' : 'Enviar à Lixeira da biblioteca', 'es-bt-perigo'));
        if (painel) r.appendChild(this.botao('Analisar', () => inspecionar(x), 'Ver duração, forma de onda e volume'));
        else if (!lix) r.appendChild(this.botao('Usar', () => { aoEscolher(x.id); m.fechar(); }, null, 'es-bt-ouro'));
        return r;
      };
      maisUm();
      if (feitos < l.length) observador.observe(fimLista);
      if (!l.length) lista.append(this.el('p', 'es-vazio', pasta && !f ? 'Nenhum som ativo nesta pasta. Use Mover para pasta ou arraste um som até ela.' : 'Nada encontrado.'));
      pintarSel();
    };
    busca.oninput = render;
    render();
    pintarSel();
    if (painel) {
      inspecionar(null);
      return { suspender, atualizar: () => { carregarListas(); remontarLado(); render(); if (analisado) inspecionar(porId[analisado.id]); } };
    }
    setTimeout(() => busca.focus(), 30);
    return m;
  },

  // todas as animações de efeitos (fx + fx_extra + sprites importados marcados como efeito)
  efeitos() {
    const l = [];
    ['fx', 'fx_extra'].forEach(id => { const s = FF.Assets.sprites[id]; if (s) Object.keys(s.def.anims).forEach(a => l.push(a)); });
    return [...new Set(l)];
  },

  // sprite que tem uma animação de efeito (mesma ordem do motor: sprite pedido, fx, fx_extra, qualquer sprite carregado)
  setDoEfeito(nome, sprite) {
    const S = FF.Assets.sprites;
    if (!nome) return null;
    if (sprite && S[sprite] && S[sprite].has(nome)) return S[sprite];
    for (const id of ['fx', 'fx_extra']) if (S[id] && S[id].has(nome)) return S[id];
    for (const s of Object.values(S)) if (s && s.has && s.has(nome)) return s;
    return null;
  },

  // miniatura ANIMADA ao lado de um campo: fonte() → {set, anim} (ou null = "?" vermelho). Um só laço para todas;
  // as que saem da tela são esquecidas sozinhas.
  _minis: [],
  miniAnim(cv, fonte) {
    cv.width = cv.width || 34; cv.height = cv.height || 34;
    this._minis.push({ cv, fonte, chave: '' });
    if (!this._miniLaco) {
      this._miniLaco = true;
      const laco = (agora) => {
        this._minis = this._minis.filter(m => m.cv.isConnected || !m.vista);
        this._minis.forEach(m => { if (m.cv.isConnected) { m.vista = true; this._desenharMini(m, agora / 1000); } });
        requestAnimationFrame(laco);
      };
      requestAnimationFrame(laco);
    }
    return cv;
  },
  _desenharMini(m, t) {
    const cv = m.cv, ctx = cv.getContext('2d');
    let f = null;
    try { f = m.fonte(); } catch (e) { f = null; }
    if (f === null) { m.chave = ''; return; }   // pausada (ex.: cartão sem o mouse em cima)
    const a = f && f.set && f.anim && f.set.anim(f.anim);
    if (!a || !a.frames.length) {
      if (m.chave === '?') return;
      m.chave = '?';
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (f && f.anim) { ctx.fillStyle = '#ff5a5a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', cv.width / 2, cv.height / 2); cv.title = '"' + f.anim + '" não existe'; }
      return;
    }
    // quadro atual pelo fps e pela duração de cada quadro (pausa curta no fim das que não repetem)
    const fps = a.fps > 0 ? a.fps : 10, total = a.frames.reduce((s, q) => s + (q[7] || 1), 0);
    let b = (t * fps) % (total + (a.loop ? 0 : fps * 0.4)), k = 0;
    while (k < a.frames.length - 1 && b >= (a.frames[k][7] || 1)) { b -= (a.frames[k][7] || 1); k++; }
    const chave = f.anim + '#' + k;
    if (m.chave === chave && m.set === f.set) return;
    m.chave = chave; m.set = f.set;
    cv.title = f.anim + ' (' + a.frames.length + ' quadros)';
    this.miniatura(cv, f.set, f.anim, k, { max: 3 });
  },

  // ⚡ prévia leve (seletor de sprites): desenha o quadro do meio de uma animação baixando SÓ a imagem onde ele está
  // (não o sprite inteiro, que no acervo pode ter várias imagens grandes) e guarda a prévia pronta no aparelho
  // (IndexedDB) — da próxima vez aparece na hora, sem baixar nada. def = definição do sprite (sem imagens).
  VER_PREVIA: 3,
  _dbPrevias: null,
  dbPrevias() {
    if (this._dbPrevias) return this._dbPrevias;
    this._dbPrevias = new Promise((ok) => {
      try {
        const r = indexedDB.open('ff_previas', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('p');
        r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
      } catch (e) { ok(null); }
    });
    return this._dbPrevias;
  },
  async lerPrevia(chave) {
    const db = await this.dbPrevias(); if (!db) return null;
    return new Promise((ok) => { try { const q = db.transaction('p').objectStore('p').get(chave); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } });
  },
  async gravarPrevia(chave, blob) {
    const db = await this.dbPrevias(); if (!db || !blob) return;
    try { db.transaction('p', 'readwrite').objectStore('p').put(blob, chave); } catch (e) { /* sem espaço: segue sem guardar */ }
  },
  // ⚡ guardar a prévia (PNG no IndexedDB) fica para depois: uma de cada vez, com o navegador parado — antes eram
  // centenas de toBlob juntos ao abrir uma grade, e a tela travava
  filaPrevia(cv, chave) {
    const f = this._filaPrev || (this._filaPrev = []);
    if (f.length > 600) return;
    // copia o desenho agora (o canvas do cartão pode ser redesenhado ao passar o mouse)
    let c = cv; try { c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); } catch (e) { return; }
    f.push([c, chave]);
    if (this._filaRodando) return;
    this._filaRodando = true;
    const ocioso = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 50));
    const passo = (dl) => {
      while (f.length && dl.timeRemaining() > 6) {
        const [cc, ch] = f.shift();
        try { cc.toBlob(b => this.gravarPrevia(ch, b), 'image/png'); } catch (e) { /* file://: não dá para ler de volta */ }
        if (f.length % 4 === 0) break;   // poucas por vez
      }
      if (f.length) ocioso(passo, { timeout: 3000 }); else this._filaRodando = false;
    };
    ocioso(passo, { timeout: 3000 });
  },
  async previaLeve(cv, id, anim, def) {
    const a = def && def.anims && def.anims[anim];
    if (!a || !a.frames || !a.frames.length) return false;
    const k = Math.floor(a.frames.length / 2), f = a.frames[k], atlas = def.atlases && def.atlases[f[0]];
    if (!atlas) return false;
    const pint = FF.Pintura && FF.Pintura.de(null, a);   // 🎨 cor padrão da animação (efeitos do Beyond Jump)
    const chave = [this.VER_PREVIA, id, anim, cv.width, cv.height, atlas, f.slice(1, 5).join(','), pint ? JSON.stringify(pint) : ''].join('|');
    const ctx = this.ctxMini(cv);
    const guardada = await this.lerPrevia(chave);
    if (guardada) {
      try { const bm = await createImageBitmap(guardada); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(bm, 0, 0); return true; } catch (e) { /* refaz abaixo */ }
    }
    const url = FF.urlAcervo ? FF.urlAcervo(atlas) : atlas;
    // ⚡ no site: o arquivo vem como Blob e o pedaço do quadro é decodificado em segundo plano (createImageBitmap de
    // um Blob não usa a thread principal; de um <img> usa, e um atlas grande travava centenas de ms)
    const recorte = await this.recorteAtlas(url, f);
    const img = recorte ? null : await FF.Assets.loadImage(url);
    let maxW = 1, maxH = 1;
    a.frames.forEach(q => { maxW = Math.max(maxW, q[3]); maxH = Math.max(maxH, q[4]); });
    const sc = Math.min((cv.width - 4) / maxW, (cv.height - 4) / maxH, 4);
    // ⚡ só o pedaço do quadro, decodificado em segundo plano (createImageBitmap): desenhar direto do atlas fazia
    // o Chrome decodificar a imagem inteira na thread principal — centenas de ms por atlas grande (Beyond Jump, KODAIKA)
    let fonte = img, fq = f, idQ = id;
    if (recorte) { fonte = recorte; fq = [f[0], 0, 0].concat(f.slice(3)); idQ = id + '@' + f[1] + ',' + f[2]; }   // id próprio: o cache da cor não confunde quadros
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const [src, sx, sy] = this.fonteQuadro({ def: { id: idQ }, images: { [f[0]]: fonte } }, fq, a);
    ctx.drawImage(src, sx, sy, f[3], f[4], (cv.width - f[3] * sc) / 2, (cv.height - f[4] * sc) / 2, f[3] * sc, f[4] * sc);
    this.filaPrevia(cv, chave);
    return true;
  },

  // pedaço de um atlas como ImageBitmap decodificado fora da thread principal (null por file:// ou se falhar).
  // Os arquivos ficam guardados (comprimidos) para os vários quadros do mesmo atlas.
  _blobs: new Map(),
  async recorteAtlas(url, f) {
    if (location.protocol === 'file:' || !window.createImageBitmap || !window.fetch || !(f[3] > 0 && f[4] > 0)) return null;
    try {
      let p = this._blobs.get(url);
      if (!p) {
        p = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); });
        this._blobs.set(url, p);
        if (this._blobs.size > 60) this._blobs.delete(this._blobs.keys().next().value);
        p.catch(() => this._blobs.delete(url));
      }
      return await createImageBitmap(await p, f[1], f[2], f[3], f[4]);
    } catch (e) { return null; }
  },

  // prévia de um sprite/animação em qualquer lugar (coluna, Organizar): leve quando dá, senão o sprite inteiro
  // anim = null → a primeira animação (que não foi apagada)
  podePreviaLeve(id, anim) {
    if (FF.Assets.sprites[id]) return false;
    const m = (FF.Mods && FF.Mods.ler()[id]) || {};
    if (anim && m[anim]) return false;
    const inf = FF.Assets.infoSprite(id);
    return !(inf.atlas && inf.atlas.length) && !inf.escala && !(FF.Elenco && FF.Elenco.ajustes[id]) && !((FF.Edicoes.dados().spritesNovos || {})[id]);
  },
  defSemImagem(id) {
    const b = window.FF_BUNDLE && FF_BUNDLE['data/sprites/' + id + '.json'];
    if (b) return Promise.resolve(b);
    return FF.Assets.doAcervo(id) ? FF.Assets.defAcervo(id).catch(() => null) : Promise.resolve(null);
  },
  async previa(cv, id, anim) {
    const primeira = (anims) => { const m = (FF.Mods && FF.Mods.ler()[id]) || {}; return Object.keys(anims).find(a => !(m[a] && m[a].apagada) && anims[a].frames && anims[a].frames.length) || Object.keys(anims)[0]; };
    const s0 = FF.Assets.sprites[id];
    if (s0) { const a = anim && s0.has(anim) ? anim : primeira(s0.def.anims); this.miniatura(cv, s0, a, Math.floor(((s0.anim(a) || {}).frames || []).length / 2)); return s0; }
    if (this.podePreviaLeve(id, anim)) {
      const d = await this.defSemImagem(id);
      if (d && d.anims) {
        const a = anim && d.anims[anim] ? anim : primeira(d.anims);
        if (a && (!anim || this.podePreviaLeve(id, a)) && await this.previaLeve(cv, id, a, d).catch(() => false)) return true;
      }
    }
    const s = await FF.Assets.loadSprite(id);
    const a = anim && s.has(anim) ? anim : primeira(s.def.anims);
    this.miniatura(cv, s, a, Math.floor(((s.anim(a) || {}).frames || []).length / 2));
    return s;
  },

  // desenha um quadro centralizado num canvas (miniaturas)
  // ⚡ miniaturas desenhadas sem a placa de vídeo: centenas de canvas acelerados viravam centenas de camadas
  // para o navegador juntar a cada quadro (o seletor e as pastas travavam)
  ctxMini(cv) { return cv._ctx || (cv._ctx = cv.getContext('2d', { willReadFrequently: true })); },
  miniatura(cv, set, anim, quadro, opts = {}) {
    const ctx = this.ctxMini(cv);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const a = set && set.anim(anim);
    if (!a || !a.frames.length) return;
    const f = a.frames[Math.max(0, Math.min(a.frames.length - 1, quadro || 0))];
    let maxW = 1, maxH = 1;
    a.frames.forEach(q => { maxW = Math.max(maxW, q[3]); maxH = Math.max(maxH, q[4]); });
    const s = Math.min((cv.width - 4) / maxW, (cv.height - 4) / maxH, opts.max || 4);
    const [, , , w, h] = f, [src, sx, sy] = this.fonteQuadro(set, f, set.def.anims && set.def.anims[anim]);
    ctx.drawImage(src, sx, sy, w, h, (cv.width - w * s) / 2, (cv.height - h * s) / 2, w * s, h * s);
  },
  // imagem de onde desenhar o quadro: o atlas, ou o quadro pintado com a cor padrão da animação (FF.Pintura)
  fonteQuadro(set, f, animDef) {
    const p = FF.Pintura && FF.Pintura.de(null, animDef);
    if (p && p.pintar) return [FF.CacheQuadros.pintado(set, f, p.pintar), 0, 0];
    if (p && p.filtro) return [FF.CacheQuadros.filtrado(set, f, p.filtro), 0, 0];
    return [set.images[f[0]], f[1], f[2]];
  },

  // copia profunda
  copia(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
  idSeguro(txt) { return (txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'item'; },
};

// Histórico de desfazer/refazer baseado em fotografias (JSON) do documento da aba.
FF.Estudio.Historico = class {
  constructor(obter, aplicar, max = 120) { this.obter = obter; this.aplicar = aplicar; this.max = max; this.pilha = []; this.i = -1; }
  zerar(rotulo) { this.pilha = [{ s: JSON.stringify(this.obter()), r: rotulo || '' }]; this.i = 0; FF.Estudio.renderHist(); }
  // chame DEPOIS de cada mudança; "juntar" agrupa mudanças seguidas iguais (ex.: arrastar)
  marcar(rotulo, juntar) {
    const s = JSON.stringify(this.obter());
    if (this.i >= 0 && this.pilha[this.i].s === s) return;
    this.pilha = this.pilha.slice(0, this.i + 1);
    if (juntar && this.i > 0 && this.pilha[this.i].r === rotulo && this.pilha[this.i].juntar && Date.now() - this.pilha[this.i].t < 1500) this.pilha[this.i] = { s, r: rotulo, juntar, t: Date.now() };
    else this.pilha.push({ s, r: rotulo || '', juntar: !!juntar, t: Date.now() });
    if (this.pilha.length > this.max) this.pilha.shift();
    this.i = this.pilha.length - 1;
    FF.Estudio.renderHist();
  }
  podeDesfazer() { return this.i > 0; }
  podeRefazer() { return this.i < this.pilha.length - 1; }
  rotuloAtual() { return this.pilha[this.i] && this.pilha[this.i].r; }
  rotuloRefazer() { return this.pilha[this.i + 1] && this.pilha[this.i + 1].r; }
  desfazer() { if (!this.podeDesfazer()) return false; this.i--; this.aplicar(JSON.parse(this.pilha[this.i].s)); return true; }
  refazer() { if (!this.podeRefazer()) return false; this.i++; this.aplicar(JSON.parse(this.pilha[this.i].s)); return true; }
};
