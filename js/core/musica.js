// 🎵 Trilha sonora (14/12, pedido do usuário depois dos modelos "Música por tela", "Ajuste da música" e "Música que
// reage na luta" — inspirados no Construct (tocar ao começar a tela, etiquetas) e no Godot (música que continua entre
// cenas, loop com introdução, AudioStreamInteractive: trechos + tabela de transições)).
//
// Tudo editado no Estúdio → Sons → 🎵 Trilha sonora, gravado em edicoes.trilha:
//   telas:    { abertura|menu|selecao|historia|batalha|vitoria|derrota: { musica, ao: 'trocar'|'continuar'|'silencio',
//               fade (s), inicio: 'inicio'|'parou', volume (%), mostrarNome, recomecar } }
//   musicas:  { <id>: { nome, loop: 'tudo'|'introLoop'|'umaVez', loopDe, loopAte (s), volume (%), fadeIn, fadeOut (s),
//               bpm, tempos, marcadores: { climax: s, <nome>: s } } }
//   luta:     { ativo, estados: { luta|perigo|sparking|supremo|vitoria|derrota: { musica ('@batalha' | '@tela' | id | null),
//               marcador, taxa, volume, limite, volta, desligado } }, transicoes: [{ de, para ('*' = qualquer),
//               sair: 'hora'|'tempo'|'compasso'|'fim', entrar: 'inicio'|'mesma'|'parou', passagem: 'cruzada'|'saida'|'entrada'|'seca', dur (compassos) }] }
// O tocador usa <audio> (streaming, funciona por file://); o volume de cada faixa = volume do jogo × mixer × música ×
// fade × abaixar na fala × abafar (pausa) × anel (experimento).
window.FF = window.FF || {};

FF.Musica = {
  // ---------------------------------------------------------------- padrões
  TELAS: [
    ['abertura', 'Abertura', '🎬', 'tela de título'], ['menu', 'Menu', '📜', 'principal e opções'], ['selecao', 'Seleção', '🧑‍🤝‍🧑', 'batalha livre e treino'],
    ['historia', 'História', '📖', 'capítulos e cenas'], ['mapa', 'Mapa', '🗺', 'Ilha do Mestre e outros mapas'], ['mundo', 'Mapa-múndi', '🌐', 'viagens e cidades'], ['ceu', 'Acima das nuvens', '☁', 'Torre de Karin e templo'], ['batalha', 'Batalha', '⚔', 'cada luta pode trocar'], ['vitoria', 'Vitória', '🏆', 'resultado'], ['derrota', 'Derrota', '💀', 'tentar de novo'],
  ],
  PADRAO_TELAS: {
    abertura: { musica: 'menu_chala', ao: 'trocar' },
    menu: { musica: 'menu_chala', ao: 'trocar' },
    selecao: { musica: 'selecao_chala', ao: 'trocar' },
    historia: { musica: null, ao: 'continuar' },
    mundo: { musica: 'selecao_chala', ao: 'trocar' },
    ceu: { musica: null, ao: 'silencio' },
    mapa: { musica: null, ao: 'continuar' },   // (15/12) Ilha do Mestre: sem escolha, continua a da história
    batalha: { musica: '@batalha', ao: 'trocar' },
    vitoria: { musica: 'results_victory_theme', ao: 'trocar' },
    derrota: { musica: null, ao: 'silencio' },
  },
  TELA_BASE: { fade: 0.8, inicio: 'inicio', volume: 100, mostrarNome: false, recomecar: false },
  // valores sugeridos pela análise das músicas (ritmo e trecho mais forte; o Estúdio mostra "detectado — confira")
  PADRAO_MUSICAS: {
    tournament_theme: { nome: 'Tema do Torneio', bpm: 96.5, marcadores: { climax: 143.4 } },
    menu_chala: { nome: 'Tema do menu', bpm: 100 },
    selecao_chala: { nome: 'Escolha de lutadores', bpm: 119.5 },
    results_victory_theme: { nome: 'Vitória', bpm: 138 },
  },
  MUSICA_BASE: { loop: 'tudo', loopDe: 0, loopAte: 0, volume: 100, fadeIn: 0.6, fadeOut: 0.8, bpm: 0, tempos: 4, marcadores: {} },
  ESTADOS: [
    ['luta', 'Luta', '⚔'], ['perigo', 'Perigo', '❤'], ['sparking', 'Sparking', '⚡'], ['supremo', 'Supremo', '🔥'], ['vitoria', 'Vitória', '🏆'], ['derrota', 'Derrota', '💀'],
  ],
  PADRAO_LUTA: {
    ativo: true,
    estados: {
      luta: { musica: '@batalha' },
      perigo: { musica: '@batalha', taxa: 1.06, limite: 30, volta: 40 },
      sparking: { musica: '@batalha', marcador: 'climax' },
      supremo: { musica: '@batalha', marcador: 'climax' },
      vitoria: { musica: '@tela' },
      derrota: { musica: '@tela' },
    },
    transicoes: [
      { de: 'luta', para: 'perigo', sair: 'compasso', entrar: 'mesma', passagem: 'cruzada', dur: 1 },
      { de: 'perigo', para: 'luta', sair: 'compasso', entrar: 'mesma', passagem: 'cruzada', dur: 1 },
      { de: '*', para: 'sparking', sair: 'hora', entrar: 'inicio', passagem: 'cruzada', dur: 0.5 },
      { de: 'sparking', para: '*', sair: 'compasso', entrar: 'mesma', passagem: 'cruzada', dur: 1 },
      { de: '*', para: 'supremo', sair: 'hora', entrar: 'inicio', passagem: 'cruzada', dur: 0.25 },
      { de: 'supremo', para: '*', sair: 'hora', entrar: 'mesma', passagem: 'cruzada', dur: 1 },
      { de: '*', para: 'vitoria', sair: 'hora', entrar: 'inicio', passagem: 'saida', dur: 1 },
      { de: '*', para: 'derrota', sair: 'hora', entrar: 'inicio', passagem: 'saida', dur: 1 },
    ],
  },
  TRANS_BASE: { sair: 'compasso', entrar: 'mesma', passagem: 'cruzada', dur: 1 },

  // ---------------------------------------------------------------- configuração (padrão + edições)
  ed() { return this._edPrevia || (FF.Edicoes && FF.Edicoes.dados && FF.Edicoes.dados().trilha) || {}; },   // (_edPrevia: o rascunho aberto no Estúdio)
  cfgTela(nome, ed) {
    const e = (ed || this.ed()).telas || {};
    return Object.assign({}, this.TELA_BASE, this.PADRAO_TELAS[nome] || {}, e[nome] || {});
  },
  cfgMusica(id, ed) {
    if (!id) return Object.assign({}, this.MUSICA_BASE);
    const e = ((ed || this.ed()).musicas || {})[id] || {}, p = this.PADRAO_MUSICAS[id] || {};
    const o = Object.assign({}, this.MUSICA_BASE, p, e);
    o.marcadores = Object.assign({}, p.marcadores || {}, e.marcadores || {});
    o._bpmAuto = e.bpm == null && p.bpm != null;
    return o;
  },
  cfgLuta(ed) {
    const e = (ed || this.ed()).luta || {}, P = this.PADRAO_LUTA;
    const estados = {};
    for (const [k] of this.ESTADOS) estados[k] = Object.assign({}, P.estados[k] || {}, (e.estados || {})[k] || {});
    return { ativo: e.ativo != null ? !!e.ativo : P.ativo, estados, transicoes: e.transicoes ? e.transicoes.map(t => Object.assign({}, this.TRANS_BASE, t)) : P.transicoes.map(t => Object.assign({}, t)) };
  },
  nome(id) { if (!id) return 'Silêncio'; const c = this.cfgMusica(id); return c.nome || String(id).split('/').pop().replace(/_/g, ' '); },
  // duração de um compasso / de um tempo da música (sem ritmo conhecido: 2 s / 0,5 s)
  compasso(c) { return c && c.bpm > 0 ? 60 / c.bpm * (c.tempos || 4) : 2; },
  tempo(c) { return c && c.bpm > 0 ? 60 / c.bpm : 0.5; },

  // ---------------------------------------------------------------- tocador
  faixas: [],          // { el, id, cfg, fator, alvoFator, de0, t0, dur, aoFim, taxa, morrer }
  duck: 1, abafar: 1, anel: 1,
  posicoes: {},        // id → último tempo (para "onde parou")
  atual() { return this.faixas.find(f => !f.morrer) || null; },
  ligar() {
    if (this._tick) return;
    this._tick = setInterval(() => this.passo(), 30);
  },
  volumeBase(f) {
    const A = FF.Audio;
    return A.nivel(f.id, A.volMusica, A.mix('musica')) * (Math.max(0, +f.cfg.volume) / 100) * (f.volExtra != null ? f.volExtra : 1);
  },
  passo() {
    const agora = performance.now() / 1000;
    for (const f of this.faixas.slice()) {
      // fade
      if (f.dur > 0) {
        const k = Math.min(1, (agora - f.t0) / f.dur);
        f.fator = f.de0 + (f.alvoFator - f.de0) * k;
        if (k >= 1) { f.dur = 0; f.fator = f.alvoFator; if (f.aoFim) { const fn = f.aoFim; f.aoFim = null; fn(); } }
      }
      if (f.morrer && f.fator <= 0.001) { this.soltar(f); continue; }
      const el = f.el;
      try {
        el.volume = Math.max(0, Math.min(1, this.volumeBase(f) * f.fator * this.duck * this.abafar * this.anel));
        // taxa (Perigo um pouco mais rápido) sobe/desce suave
        if (f.taxa != null && Math.abs(el.playbackRate - f.taxa) > 0.001) el.playbackRate += (f.taxa - el.playbackRate) * 0.15;
        // introdução + trecho que repete
        const c = f.cfg;
        if (c.loop === 'introLoop' && c.loopAte > c.loopDe + 0.5 && !el.paused && el.currentTime >= c.loopAte - 0.02) el.currentTime = c.loopDe + Math.max(0, el.currentTime - c.loopAte);
      } catch (e) { /* elemento já solto */ }
    }
  },
  soltar(f) {
    const i = this.faixas.indexOf(f); if (i >= 0) this.faixas.splice(i, 1);
    try { this.posicoes[f.id] = f.el.currentTime; } catch (e) { /* nada */ }
    FF.Audio._liberar(f.el);
    this.sincAudio();
  },
  // FF.Audio.musica / musicaNome apontam para a faixa principal (código antigo e Opções)
  sincAudio() { const f = this.atual(); FF.Audio.musica = f ? f.el : null; FF.Audio.musicaNome = f ? f.id : null; },
  fadePara(f, alvo, dur, aoFim) { f.de0 = f.fator; f.alvoFator = alvo; f.t0 = performance.now() / 1000; f.dur = Math.max(0, dur || 0); f.aoFim = aoFim || null; if (!f.dur) { f.fator = alvo; if (aoFim) aoFim(); } },
  nova(id, o) {
    const cfg = this.cfgMusica(id);
    const el = FF.Audio.novo(id);
    el.loop = cfg.loop === 'tudo' || cfg.loop === 'introLoop';   // introLoop: o laço volta ao começo do trecho (passo); o loop do <audio> é a reserva se a emenda estiver depois do fim
    el.preload = 'auto';
    try { el.preservesPitch = false; } catch (e) { /* nada */ }
    const f = { el, id, cfg, fator: 0, alvoFator: 1, de0: 0, t0: 0, dur: 0, taxa: o.taxa || 1, volExtra: o.volume != null ? o.volume / 100 : null, morrer: false };
    const de = Math.max(0, +o.de || 0);
    const comecar = () => { try { if (de) el.currentTime = de; } catch (e) { /* nada */ } };
    if (de) { if (el.readyState >= 1) comecar(); else el.addEventListener('loadedmetadata', comecar, { once: true }); }
    el.playbackRate = f.taxa;
    if (cfg.loop === 'umaVez') el.addEventListener('ended', () => { if (o.aoAcabar) o.aoAcabar(); }, { once: true });
    el.addEventListener('ended', () => { if (cfg.loop === 'introLoop') { try { el.currentTime = cfg.loopDe || 0; el.play().catch(() => {}); } catch (e) { /* nada */ } } });
    this.tocarEl(el);
    return f;
  },
  // o navegador só deixa tocar depois de um toque/tecla: se bloquear, tenta de novo no 1º gesto
  tocarEl(el) {
    el.play().catch(() => {
      const evs = ['pointerdown', 'keydown', 'touchend', 'click'];
      const tentar = () => { evs.forEach(t => window.removeEventListener(t, tentar, true)); if (this.faixas.some(f => f.el === el) && el.paused) el.play().catch(() => {}); };
      evs.forEach(t => window.addEventListener(t, tentar, true));
    });
  },
  // toca uma música. o = { fade (s), de (s), passagem, taxa, volume (%), reiniciar, aoAcabar }
  tocar(id, o) {
    o = o || {};
    this.ligar();
    const cur = this.atual();
    if (!id) { this.parar(o.fade); return null; }
    if (cur && cur.id === id && !o.reiniciar && o.de == null) {   // a mesma: não recomeça (como o Godot com a música entre cenas)
      if (cur.el.paused) this.tocarEl(cur.el);
      if (o.taxa) cur.taxa = o.taxa;
      cur.volExtra = o.volume != null ? o.volume / 100 : cur.volExtra;
      if (cur.alvoFator < 1) this.fadePara(cur, 1, o.fade != null ? o.fade : 0.4);
      return cur.el;
    }
    const cfg = this.cfgMusica(id), fade = o.fade != null ? o.fade : cfg.fadeIn;
    const pass = o.passagem || 'cruzada';
    const f = this.nova(id, o);
    const saindo = this.faixas.slice();
    this.faixas.unshift(f);
    const sair = (g, d) => { g.morrer = true; this.fadePara(g, 0, d); };
    if (pass === 'seca') { saindo.forEach(g => sair(g, 0)); f.fator = 1; f.alvoFator = 1; }
    else if (pass === 'saida') { saindo.forEach(g => sair(g, fade)); f.fator = 1; f.alvoFator = 1; }
    else if (pass === 'entrada') { saindo.forEach(g => sair(g, 0)); this.fadePara(f, 1, fade); }
    else { saindo.forEach(g => sair(g, fade)); this.fadePara(f, 1, fade); }
    this.sincAudio();
    this.passo();
    return f.el;
  },
  parar(fade) {
    const fs = this.faixas.slice();
    fs.forEach(g => { g.morrer = true; this.fadePara(g, 0, fade != null ? fade : (g.cfg.fadeOut || 0)); });
    if (!fade) fs.forEach(g => this.soltar(g));
    this.sincAudio();
    FF.Audio.musica = null; FF.Audio.musicaNome = null;
  },
  pararJa() { this.faixas.slice().forEach(g => this.soltar(g)); this.sincAudio(); },
  abaixar(seg, pct) {
    if (!(pct > 0)) return;
    const baixo = Math.max(0, 1 - pct / 100);
    clearTimeout(this._duckT); clearInterval(this._duckI);
    this.duck = baixo;
    this._duckT = setTimeout(() => {
      this._duckI = setInterval(() => { this.duck = Math.min(1, this.duck + 0.2 * (1 - baixo)); if (this.duck >= 1) clearInterval(this._duckI); }, 50);
    }, Math.max(0.4, seg || 1.6) * 1000);
  },

  // ---------------------------------------------------------------- telas (Música por tela)
  // batalha: a música da luta (def.musica) quando a tela usa '@batalha'
  resolver(m, ctx) {
    if (m === '@batalha') return (ctx && ctx.batalha) || this.cfgTela('batalha').musicaPadrao || 'tournament_theme';
    if (m === '@tela') return ctx && ctx.tela ? this.resolver(this.cfgTela(ctx.tela).musica, ctx) : null;
    return m || null;
  },
  tela(nome, ctx) {
    const c = this.cfgTela(nome);
    this.telaAtual = nome;
    if (c.ao === 'continuar') return this.atual() && this.atual().el;
    if (c.ao === 'silencio' || !c.musica) { this.parar(c.fade); return null; }
    const id = this.resolver(c.musica, ctx);
    if (!id) { this.parar(c.fade); return null; }
    const cur = this.atual();
    const o = { fade: c.fade, volume: c.volume !== 100 ? c.volume : null };
    if (cur && cur.id === id && c.recomecar) o.reiniciar = true;
    if (c.inicio === 'parou' && this.posicoes[id] && !(cur && cur.id === id)) o.de = this.posicoes[id];
    const el = this.tocar(id, o);
    if (c.mostrarNome && !(cur && cur.id === id && !o.reiniciar)) this.mostrarNome(id);
    return el;
  },
  mostrarNome(id) {
    const jogo = document.getElementById('jogo'); if (!jogo) return;
    let t = document.getElementById('ff-mus-nome');
    if (!t) { t = document.createElement('div'); t.id = 'ff-mus-nome'; jogo.appendChild(t); }
    t.textContent = '♪ ' + this.nome(id);
    t.classList.remove('vis'); void t.offsetWidth; t.classList.add('vis');
    clearTimeout(this._nomeT); this._nomeT = setTimeout(() => t.classList.remove('vis'), 3200);
  },

  // ---------------------------------------------------------------- luta (Música que reage)
  luta: {
    estado: null, batalha: null, _pendente: null, _t: 0, historico: [],
    get M() { return FF.Musica; },
    iniciar(b) {
      const tocando = this.M.atual();
      this.b = b; this.batalha = (tocando && tocando.id) || (b && b.def ? b.def.musica : null); this.estado = null; this.historico = []; this._pendente = null; this._fim = false;
      const L = this.M.cfgLuta();
      this.ativo = L.ativo;
      this.ir('luta', { inicial: true });
    },
    musicaDe(est) {
      const L = this.M.cfgLuta(), e = L.estados[est] || {};
      return this.M.resolver(e.musica === undefined ? '@batalha' : e.musica, { batalha: this.batalha, tela: est === 'vitoria' || est === 'derrota' ? est : null });
    },
    transicao(de, para) {
      const ts = this.M.cfgLuta().transicoes;
      // exata → (subindo para Sparking/Supremo/fim: "qualquer → para" antes de "de → qualquer") → a outra
      const exata = ts.find(t => t.de === de && t.para === para);
      const entrando = ts.find(t => t.de === '*' && t.para === para);
      const saindo = para !== 'vitoria' && para !== 'derrota' ? ts.find(t => t.de === de && t.para === '*') : null;
      const sobe = ['sparking', 'supremo', 'vitoria', 'derrota'].includes(para);
      return Object.assign({}, this.M.TRANS_BASE, exata || (sobe ? entrando || saindo : saindo || entrando) || {});
    },
    // decide o estado pela luta (chamado pelo Battle.update)
    avaliar(b, dt) {
      if (!this.ativo || this._fim || b !== this.b) return;
      this._t += dt || 0; if (this._t < 0.25) return; this._t = 0;
      const L = this.M.cfgLuta(), E = L.estados, on = (k) => E[k] && !E[k].desligado;
      let quer = 'luta';
      const vivos = b.heroes.filter(h => !h.ko);
      if (on('perigo')) {
        const lim = (+E.perigo.limite || 30) / 100, volta = (+E.perigo.volta || 40) / 100;
        const baixo = vivos.some(h => h.hp < h.hpMax * lim), todosBem = vivos.every(h => h.hp >= h.hpMax * volta);
        if (baixo || (this.estado === 'perigo' && !todosBem)) quer = 'perigo';
      }
      if (on('sparking') && vivos.some(h => h.rageCheia)) quer = 'sparking';
      if (on('supremo') && b._musSupremo && b._musSupremo.busy) quer = 'supremo';
      if (quer !== this.estado && quer !== this._pendente) this.ir(quer);
    },
    fim(win) { this._fim = true; this.ir(win ? 'vitoria' : 'derrota', { forcar: true }); },
    parar() { clearTimeout(this._timer); this._pendente = null; this.b = null; this._fim = true; },
    // vai para um estado seguindo a transição (sair: quando; entrar: de onde; passagem: como; dur em compassos)
    ir(para, o) {
      o = o || {};
      const M = this.M, de = this.estado;
      const id = this.musicaDe(para);
      const E = M.cfgLuta().estados[para] || {};
      const tr = o.inicial ? { sair: 'hora', entrar: 'inicio', passagem: 'cruzada', dur: 0 } : this.transicao(de || 'luta', para);
      const cur = M.atual();
      const ccur = cur ? cur.cfg : null;
      // quando sair
      let espera = 0;
      if (cur && !o.inicial) {
        const t = cur.el.currentTime || 0, bar = M.compasso(ccur), bt = M.tempo(ccur);
        if (tr.sair === 'compasso') espera = bar - (t % bar);
        else if (tr.sair === 'tempo') espera = bt - (t % bt);
        else if (tr.sair === 'fim') { const fimT = ccur.loop === 'introLoop' && ccur.loopAte > 0 ? ccur.loopAte : (cur.el.duration || t); espera = Math.max(0, fimT - t); }
        if (espera > bar + 0.05) espera = Math.min(espera, 12);
      }
      const durS = Math.max(0, +tr.dur || 0) * M.compasso(id ? M.cfgMusica(id) : ccur);
      this._pendente = para;
      clearTimeout(this._timer);
      if (o.inicial) { this._pendente = null; this.estado = para; this.historico.push({ estado: para, t: performance.now() / 1000, de: null }); if (id) M.tocar(id, {}); return; }
      const fazer = () => {
        this._pendente = null;
        if (de && cur) M.posicoes['@' + de] = cur.el.currentTime;
        this.estado = para;
        this.historico.push({ estado: para, t: performance.now() / 1000, de });
        if (this.aoMudar) this.aoMudar(para, de);
        if (!id) { M.parar(durS || 0.6); return; }
        const cfgN = M.cfgMusica(id);
        let pos = null;
        if (tr.entrar === 'mesma' && cur && cur.id === id) pos = undefined;   // continua a mesma faixa
        else if (tr.entrar === 'mesma' && cur) pos = cur.el.currentTime || 0;
        else if (tr.entrar === 'parou' && M.posicoes['@' + para] != null) pos = M.posicoes['@' + para];
        else if (E.marcador) {
          const mt = cfgN.marcadores ? cfgN.marcadores[E.marcador] : null;
          pos = mt != null ? +mt : (cur && cur.id === id ? undefined : 0);   // a música não tem esse marcador: continua de onde está
        } else pos = 0;
        const opt = { fade: durS, passagem: tr.passagem, taxa: +E.taxa || 1, volume: E.volume != null && +E.volume !== 100 ? +E.volume : null };
        if (pos === undefined) {   // mesma música, mesma posição: só muda velocidade/volume
          const f = M.atual(); if (f) { f.taxa = opt.taxa; f.volExtra = opt.volume != null ? opt.volume / 100 : null; }
          return;
        }
        if (cur && cur.id === id && pos === 0 && !E.marcador && tr.entrar !== 'inicio') { const f = M.atual(); if (f) { f.taxa = opt.taxa; } return; }
        opt.de = pos; opt.reiniciar = true;
        M.tocar(id, opt);
      };
      if (espera > 0.02) this._timer = setTimeout(fazer, espera * 1000 / Math.max(0.5, cur && cur.el.playbackRate || 1)); else fazer();
    },
  },
};
