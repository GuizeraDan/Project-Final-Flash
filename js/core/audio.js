// Áudio do jogo.
// No site (http/https): Web Audio — cada som é baixado e decodificado uma vez (AudioBuffer, guardado com limite) e cada
// toque é um AudioBufferSourceNode novo, sem elementos <audio>. Começa na hora (sem a demora de "voltar ao início" de um
// <audio>), não tem limite de elementos do navegador e o número de sons ao mesmo tempo é controlado.
// ⚠ 03/12: antes cada som novo criava um <audio> que ficava guardado para sempre (pool sem limite, preload "auto") e cada
// loop criava outro; depois de alguns minutos de luta/Estúdio o navegador chegava no limite de players de mídia e os sons
// atrasavam ou paravam de tocar.
// Por file:// (o navegador não deixa ler o arquivo de som por fetch): <audio> com no máximo MAX_ELEM elementos no total;
// o que fica sem uso há mais tempo é liberado (src vazio) para dar lugar ao novo.
// Música: um <audio> só (streaming), como sempre.
window.FF = window.FF || {};

FF.Audio = {
  base: 'assets/audio/',
  ext: '.ogg',
  volSfx: 0.8,
  volVoz: 1.0,
  volMusica: 0.35,
  musica: null,
  pool: {},              // file://: nome → [<audio>] (no máximo MAX_ELEM somando todos)
  MAX_ELEM: 48,
  MAX_BUFFERS: 260,      // sons decodificados guardados (os mais antigos saem)
  MAX_VOZES: 40,         // sons tocando ao mesmo tempo (passou: o mais antigo para)
  ATRASO_OK: 0.06,       // som que chegou até 60 ms atrasado começa do início; mais que isso, pula o pedaço que já passou
  ATRASO_MAX: 1.2,       // chegou mais de 1,2 s depois de pedido: não toca (já não combina com a cena)

  // ---------- Web Audio ----------
  webAudio() {
    if (this._wa !== undefined) return this._wa;
    const AC = window.AudioContext || window.webkitAudioContext;
    this._wa = !!(AC && location.protocol !== 'file:' && window.fetch);
    return this._wa;
  },
  contexto() {
    if (this._ctx || !this.webAudio()) return this._ctx || null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this._ctx = new AC({ latencyHint: 'interactive' });
      this._mestre = this._ctx.createGain();
      this._mestre.connect(this._ctx.destination);
      // o navegador só libera o som depois de um toque/tecla; e pode suspender quando a aba some
      const acordar = () => { if (this._ctx && this._ctx.state !== 'running' && this._ctx.state !== 'closed') this._ctx.resume().catch(() => {}); };
      ['pointerdown', 'keydown', 'touchend', 'click'].forEach(t => window.addEventListener(t, acordar, true));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) acordar(); });
      this._acordar = acordar;
    } catch (e) { this._wa = false; this._ctx = null; }
    return this._ctx;
  },
  _buf: new Map(),       // nome → {p: Promise<AudioBuffer|null>, buf, falhou}
  _ativos: [],           // sons Web Audio tocando
  buffer(name) {
    let e = this._buf.get(name);
    if (e) { this._buf.delete(name); this._buf.set(name, e); return e; }   // reordena (mais recente no fim)
    const ctx = this.contexto();
    e = { buf: null, falhou: false };
    const url = this.url(name);
    e.p = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, erro) => { const p = ctx.decodeAudioData(ab, ok, erro); if (p && p.then) p.then(ok, erro); }))
      .then(b => { e.buf = b; return b; })
      .catch(() => { e.falhou = true; return null; });
    this._buf.set(name, e);
    while (this._buf.size > this.MAX_BUFFERS) { const k = this._buf.keys().next().value; this._buf.delete(k); }
    return e;
  },
  // toca um som pelo Web Audio. Devolve um objeto parecido com <audio> (pause, volume, onended, paused, ended)
  _tocarWA(name, volume, laco) {
    const ctx = this.contexto();
    if (!ctx) return null;
    if (ctx.state === 'suspended') this._acordar && this._acordar();
    const self = this, pedido = ctx.currentTime, e = this.buffer(name);
    const som = {
      nome: name, paused: false, ended: false, onended: null, _fonte: null, _ganho: null, _vol: volume,
      get volume() { return this._vol; },
      set volume(v) { this._vol = v; if (this._ganho) this._ganho.gain.value = v; },
      get currentTime() { return this._fonte ? Math.max(0, ctx.currentTime - this._ini) : 0; },
      set currentTime(v) { /* sempre começa do início */ },
      get duration() { return e.buf ? e.buf.duration : NaN; },
      play() { return Promise.resolve(); },
      pause() {
        if (this.paused) return; this.paused = true;
        if (this._fonte) { try { this._fonte.onended = null; this._fonte.stop(); } catch (x) { /* já parou */ } }
        self._tirar(this);
      },
      addEventListener(t, fn) { if (t === 'ended') { const ant = this.onended; this.onended = function () { ant && ant.call(this); fn.call(this); }; } },
      removeEventListener() {},
    };
    const t0 = performance.now();
    const comecar = (buf) => {
      if (som.paused) return;
      if (!buf) { som.ended = true; som.paused = true; return; }
      // som ainda travado pelo navegador (antes do 1º toque, aba escondida): espera um pouco o "acordar"; se não
      // acordar logo, não toca (senão todos os sons pedidos sairiam juntos depois, fora de hora)
      if (ctx.state !== 'running') {
        if (performance.now() - t0 < 400) ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - t0 < 400) comecar(buf); else { som.ended = true; som.paused = true; } }, () => { som.ended = true; som.paused = true; });
        else { som.ended = true; som.paused = true; }
        return;
      }
      let atraso = Math.max(ctx.currentTime - pedido, 0);
      if (laco) atraso = 0;
      if (atraso > this.ATRASO_MAX || (!laco && atraso >= buf.duration)) { som.ended = true; som.paused = true; return; }
      const fonte = ctx.createBufferSource(), ganho = ctx.createGain();
      fonte.buffer = buf; fonte.loop = !!laco;
      ganho.gain.value = som._vol;
      fonte.connect(ganho); ganho.connect(this._mestre);
      const off = atraso > this.ATRASO_OK ? atraso : 0;
      som._fonte = fonte; som._ganho = ganho; som._ini = ctx.currentTime - off;
      fonte.onended = () => { som.ended = true; som.paused = true; self._tirar(som); if (som.onended) try { som.onended(); } catch (x) { /* nada */ } };
      fonte.start(0, off);
      this._ativos.push(som);
      while (this._ativos.length > this.MAX_VOZES) this._ativos[0].pause();
    };
    if (e.buf) comecar(e.buf);
    else if (e.falhou) return this._tocarElem(name, volume, laco);   // não deu para baixar/decodificar: <audio>
    else e.p.then(b => (b ? comecar(b) : (som.paused || this._tocarElem(name, som._vol, laco))));
    return som;
  },
  _tirar(som) { const i = this._ativos.indexOf(som); if (i >= 0) this._ativos.splice(i, 1); },

  // ---------- <audio> (file://, ou som que o Web Audio não conseguiu ler) ----------
  novo(name) {   // Audio com a reserva do acervo (file:// sem a cópia local → site)
    const u = this.url(name), a = new Audio(u);
    return FF.comReservaAcervo ? FF.comReservaAcervo(a, u) : a;
  },
  _nElem: 0,
  _uso: 0,
  _liberar(a) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { /* nada */ } },
  _get(name) {
    let list = this.pool[name];
    if (!list) list = this.pool[name] = [];
    let a = list.find(x => x.paused || x.ended);
    if (!a) {
      if (this._nElem >= this.MAX_ELEM) {   // cheio: libera o parado há mais tempo (de qualquer som)
        // (todos tocando: para o mais antigo — som cortado é melhor que som que nunca mais toca)
        let velho = null, nv = null, velhoT = null, nvT = null;
        for (const k in this.pool) for (const x of this.pool[k]) {
          if ((x.paused || x.ended) && (!velho || x._uso < velho._uso)) { velho = x; nv = k; }
          if (!velhoT || x._uso < velhoT._uso) { velhoT = x; nvT = k; }
        }
        if (!velho) { velho = velhoT; nv = nvT; }
        if (velho) {
          this._liberar(velho);
          const l = this.pool[nv]; l.splice(l.indexOf(velho), 1); if (!l.length) delete this.pool[nv];
          this._nElem--;
        }
      }
      a = this.novo(name);
      a.preload = 'auto';
      list.push(a);
      this._nElem++;
    }
    a._uso = ++this._uso;
    return a;
  },
  _tocarElem(name, volume, laco) {
    if (laco) {
      const a = this.novo(name);
      a.loop = true; a.volume = volume;
      a.play().catch(() => {});
      return a;
    }
    const a = this._get(name);
    a.volume = volume;
    try { a.currentTime = 0; } catch (e) { /* ainda sem dados */ }
    a.play().catch(() => {});
    return a;
  },

  // caminho do som: ids com extensão (sons importados, ex.: "usr/meu_som.mp3") e cópia local enquanto não sobe
  locais: {},
  url(name) {
    if (this.locais[name]) return this.locais[name];
    const p = this.base + name + (/\.(ogg|mp3|wav|m4a|aac|webm)$/i.test(name) ? '' : this.ext);
    return FF.urlAcervo ? FF.urlAcervo(p) : p;   // sons do acervo podem morar no repositório separado
  },
  async prepararLocais() {
    if (!FF.ImagensUsr) return;
    try {
      for (const x of await FF.ImagensUsr.todas()) {
        if (x.enviada || !/^assets\/audio\//.test(x.caminho) || !x.blob) continue;
        const nome = x.caminho.slice(this.base.length);
        this.locais[nome] = URL.createObjectURL(x.blob);
        this._buf.delete(nome);
      }
    } catch (e) { /* sem IndexedDB */ }
  },

  // deixa prontos (baixados e decodificados) para tocarem na hora certa
  preload(names) {
    // ⚡ 16/12: no Estúdio os sons entram numa fila e baixam aos poucos com o navegador parado (o palco monta a luta
    // ao abrir a aba Golpes; antes eram ~120 pedidos de uma vez no meio da montagem). No jogo continua na hora.
    if (window.FF && FF.Estudio && !this._naFila) {
      const f = this._fila || (this._fila = new Set());
      (names || []).forEach(n => { if (n && typeof n === 'string' && !this._buf.has(n) && !(this.pool && this.pool[n])) f.add(n); });
      if (f.size && !this._filaAgendada) {
        this._filaAgendada = true;
        const ocioso = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 50));
        const passo = (dl) => {
          this._naFila = true;
          try { let n = 0; for (const x of f) { if (n++ >= 8 || (dl && dl.timeRemaining && dl.timeRemaining() < 2 && n > 1)) break; f.delete(x); this.preload([x]); } }
          finally { this._naFila = false; }
          if (f.size) ocioso(passo, { timeout: 2000 }); else this._filaAgendada = false;
        };
        ocioso(passo, { timeout: 2000 });
      }
      return;
    }
    (names || []).forEach(n => {
      if (!n || typeof n !== 'string') return;
      if (this.webAudio()) { if (this.contexto()) this.buffer(n); }
      else if (!this.pool[n] && this._nElem < this.MAX_ELEM / 2) this._get(n);
    });
  },
  // junta os sons citados num personagem/golpe/linha (campos som, voz, somCartao, sons…) e deixa prontos
  CAMPOS_SOM: { som: 1, voz: 1, somCartao: 1, sons: 1, vozes: 1, somAcerto: 1, somFim: 1 },
  // ⚡ 16/12: o palco do Estúdio monta a luta de novo a cada salto na linha do tempo; a mesma ficha não é varrida de
  // novo por 20 s (só reaproveita a lista — mudança feita nesse meio-tempo toca do mesmo jeito, só não é baixada antes)
  _varridos: new WeakMap(),
  preloadDe(obj, max = 120) {
    if (!obj || typeof obj !== 'object') return;
    const memo = this._varridos.get(obj), agora = Date.now();
    if (memo && agora - memo.t < 20000) { this.preload(memo.l); return; }
    const achados = new Set(), vistos = new Set();
    const pegar = (v) => { if (typeof v === 'string') { if (v) achados.add(v); } else if (Array.isArray(v)) v.forEach(pegar); else if (v && typeof v === 'object') { if (v.som) pegar(v.som); if (v.voz) pegar(v.voz); } };
    const andar = (o, prof) => {
      if (!o || typeof o !== 'object' || prof > 12 || vistos.has(o) || achados.size >= max) return;
      vistos.add(o);
      if (Array.isArray(o)) { o.forEach(x => andar(x, prof + 1)); return; }
      for (const k in o) { if (this.CAMPOS_SOM[k]) pegar(o[k]); else if (o[k] && typeof o[k] === 'object') andar(o[k], prof + 1); }
    };
    andar(obj, 0);
    const l = [...achados].slice(0, max);
    this._varridos.set(obj, { t: agora, l });
    this.preload(l);
  },
  // sons da luta que tocam sempre (acerto, guarda, menus)
  BASICOS: ['hit_small-a', 'hit_small-b', 'hit_midle-a', 'hit_large-a', 'hit_kidan', 'guard_small-a', 'guard_small-b', 'guard_large',
    'tap_sound', 'decide_charasel', 'menuopen', 'battlecall_fight01', 'battlefinish', 'carregamentodeki_start', 'sprkngbrst_expl', 'movimento_basa'],

  nivel(nome, canal, mult = 1) {
    const pct = FF.Edicoes?.dados().sons?.[nome]?.volume;
    const ganho = Number.isFinite(pct) ? pct / 100 : 1;
    return Math.max(0, Math.min(1, canal * mult * ganho));
  },

  // mult: volume do clipe (1 = normal; vem do campo "Volume" em % do Estúdio), multiplica o volume do jogo
  // 🎚 mixer do jogo (11/12, Estúdio → Sons → Mixer; edicoes.audio = {musica, efeitos, vozes: %, abaixar: % que a
  // música baixa enquanto alguém fala}). Multiplica o volume escolhido pelo jogador nas Opções.
  mixer() { return (FF.Edicoes && FF.Edicoes.dados && FF.Edicoes.dados().audio) || {}; },
  mix(tipo) { const v = this.mixer()[tipo]; return Number.isFinite(+v) && v !== '' && v != null ? Math.max(0, +v) / 100 : 1; },
  volumeMusica() { return this.musicaNome ? this.nivel(this.musicaNome, this.volMusica, this.mix('musica')) : 0; },
  // abaixa a música enquanto alguém fala ("ducking"); volta sozinha suave
  abaixarMusica(seg) {
    const pct = +this.mixer().abaixar;
    if (FF.Musica) return FF.Musica.abaixar(seg, pct);
    const a = this.musica;
    if (!a || !(pct > 0)) return;
    const base = this.volumeMusica(), baixo = base * Math.max(0, 1 - pct / 100);
    clearTimeout(this._duckT); clearInterval(this._duckI);
    try { a.volume = baixo; } catch (e) { /* nada */ }
    this._duckT = setTimeout(() => {
      let k = 0;
      this._duckI = setInterval(() => { k += 0.2; try { if (this.musica === a) a.volume = baixo + (this.volumeMusica() - baixo) * Math.min(1, k); } catch (e) { /* nada */ } if (k >= 1) clearInterval(this._duckI); }, 50);
    }, Math.max(0.4, seg || 1.6) * 1000);
  },
  play(name, vol, mult, tipo) {
    if (!name) return null;
    if (Array.isArray(name)) name = name[Math.floor(Math.random() * name.length)];
    if (!name) return null;
    const v = this.nivel(name, vol ?? this.volSfx, (mult ?? 1) * this.mix(tipo || 'efeitos'));
    return this.webAudio() && this.contexto() ? this._tocarWA(name, v, false) : this._tocarElem(name, v, false);
  },

  voice(name, mult) {
    const s = this.play(name, this.volVoz, mult, 'vozes');
    const d = s && isFinite(s.duration) && s.duration > 0 ? s.duration : 1.6;
    this.abaixarMusica(d);
    return s;
  },
  // volume em % (campo dos clipes) → multiplicador
  pct(v) { return v == null || v === '' || isNaN(+v) ? 1 : Math.max(0, +v) / 100; },

  // Loop contínuo (ex.: carregar ki). Retorna função para parar.
  loop(name, vol) {
    const v = this.nivel(name, vol ?? this.volSfx);
    const s = this.webAudio() && this.contexto() ? this._tocarWA(name, v, true) : this._tocarElem(name, v, true);
    return () => { if (s) { s.pause(); if (s instanceof HTMLMediaElement) this._liberar(s); } };
  },

  // para todos os efeitos/vozes (não a música) — ex.: ao sair da luta
  pararTudo() {
    this._ativos.slice().forEach(s => s.pause());
    for (const k in this.pool) this.pool[k].forEach(a => { try { a.pause(); } catch (e) { /* nada */ } });
  },
  // situação (para conferir/testes): quantos elementos, buffers e sons tocando
  estado() { return { webAudio: !!this.webAudio(), ctx: this._ctx ? this._ctx.state : null, elementos: this._nElem, buffers: this._buf.size, tocando: this._ativos.length }; },

  // 🎵 a música passa pelo FF.Musica (js/core/musica.js): troca com fade, introdução + loop, música por tela e da luta
  music(name, o) {
    if (FF.Musica) return FF.Musica.tocar(name || null, Object.assign({ fade: 0.6 }, o || {}));
    if (this.musica && this.musicaNome === name) {   // já é esta: não reinicia (se o navegador bloqueou, tenta tocar)
      if (this.musica.paused) this.musica.play().catch(() => {});
      return this.musica;
    }
    if (this.musica) { this._liberar(this.musica); this.musica = null; }
    this.musicaNome = name || null;
    if (!name) return null;
    const a = this.novo(name);
    a.loop = true;
    a.volume = this.nivel(name, this.volMusica, this.mix('musica'));
    // o navegador só deixa tocar som depois de um toque/tecla: se bloquear, tenta de novo no 1º gesto
    a.play().catch(() => {
      const evs = ['pointerdown', 'keydown', 'touchend', 'click'];
      const tentar = () => { evs.forEach(t => window.removeEventListener(t, tentar, true)); if (this.musica === a && a.paused) a.play().catch(() => {}); };
      evs.forEach(t => window.addEventListener(t, tentar, true));
    });
    this.musica = a;
    return a;
  },

  // música dos menus (tela de título, submenus) e da seleção da Batalha Livre (arquivos enviados pelo usuário)
  MENU: 'menu_chala',
  SELECAO: 'selecao_chala',
  musicaMenu(tela) { return FF.Musica ? FF.Musica.tela(tela || 'menu') : this.music(this.MENU); },
  musicaSelecao() { return FF.Musica ? FF.Musica.tela('selecao') : this.music(this.SELECAO); },
};
