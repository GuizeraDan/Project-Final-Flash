// 🎵 Estúdio → Sons → Trilha sonora (14/12, os 3 modelos aprovados pelo usuário):
//  🖥 Música por tela (como o Construct "ao começar a tela" + a música que continua entre cenas do Godot),
//  🎞 Ajuste das músicas (introdução + trecho que repete, emenda, marcadores, ritmo — "loop com introdução" do Godot),
//  ⚔ Música que reage na luta (estados + transições — AudioStreamInteractive do Godot).
// Edita uma cópia de edicoes.trilha (FF.Musica._edPrevia = a cópia, então ouvir/testar já usa o que está na tela) e
// grava com 💾 Salvar no jogo (FF.Estudio.salvarNoJogo(['trilha'], …)). O motor é js/core/musica.js (FF.Musica).
window.FF = window.FF || {};

FF.EstudioTrilha = {
  CORES: ['#8fb7ff', '#c7a0ff', '#f2c14e', '#7fd88f', '#ff9d7a', '#7fe3e0', '#ffd27f', '#e79bd0'],
  clone(o) { return o == null ? {} : JSON.parse(JSON.stringify(o)); },
  get M() { return FF.Musica; },
  get E() { return FF.Estudio; },

  // ---------------------------------------------------------------- abrir / fechar
  abrir(host, vista) {
    if (this.raiz) { this.mostrar(vista); return; }
    this.host = host;
    this.ed = this.clone(FF.Edicoes.dados().trilha);
    this.salvo = JSON.stringify(this.ed);
    this.M._edPrevia = this.ed;
    this.vista = vista || 'telas';
    this.selTela = this.selTela || 'selecao';
    this.selMusica = this.selMusica || 'tournament_theme';
    this.selLuta = this.selLuta || { tipo: 'trans', de: 'luta', para: 'perigo' };
    this._picos = this._picos || {}; this._dur = this._dur || {};
    const r = this.raiz = document.createElement('div'); r.className = 'es-tri';
    r.innerHTML = `<div class="es-tri-topo"><button class="es-tri-voltar" title="Voltar para a biblioteca de sons">← Biblioteca</button>
      <div class="es-tri-abas"><button data-v="telas">🖥 Música por tela</button><button data-v="musica">🎞 Ajuste das músicas</button><button data-v="luta">⚔ Música que reage na luta</button></div>
      <span class="es-tri-sujo" hidden>● alterações não salvas</span><button class="es-tri-salvar es-bt-ouro">💾 Salvar no jogo</button></div>
      <div class="es-tri-corpo"><div class="es-tri-esq"></div><div class="es-tri-meio"></div><div class="es-tri-dir"></div></div>`;
    host.appendChild(r);
    r.querySelector('.es-tri-voltar').onclick = () => this.fechar();
    r.querySelectorAll('.es-tri-abas button').forEach(b => b.onclick = () => this.mostrar(b.dataset.v));
    r.querySelector('.es-tri-salvar').onclick = () => this.salvar();
    this._tecla = (e) => { if (e.key === ' ' && this.vista === 'musica' && !/input|select|textarea/i.test((e.target.tagName || ''))) { e.preventDefault(); this.tocarSel(); } };
    window.addEventListener('keydown', this._tecla);
    this.mostrar(this.vista);
  },
  fechar() {
    if (this.sujo() && !confirm('Há alterações não salvas na Trilha sonora. Sair sem salvar?')) return;
    this.pararTeste(); cancelAnimationFrame(this._raf);
    window.removeEventListener('keydown', this._tecla);
    this.M._edPrevia = null; this.M.pararJa();
    if (this.raiz) this.raiz.remove();
    this.raiz = null;
  },
  sujo() { return this.raiz && JSON.stringify(this.ed) !== this.salvo; },
  mudou() { if (this.raiz) this.raiz.querySelector('.es-tri-sujo').hidden = !this.sujo(); },
  salvar() {
    const limpo = this.limpar(this.clone(this.ed));
    this.E.salvarNoJogo(['trilha'], Object.keys(limpo).length ? limpo : null, '💾 Trilha sonora salva.');
    this.ed = this.clone(limpo); this.M._edPrevia = this.ed; this.salvo = JSON.stringify(this.ed);
    this.mudou(); this.mostrar(this.vista);
  },
  limpar(o) {
    for (const k of ['telas', 'musicas']) if (o[k]) { for (const id of Object.keys(o[k])) if (!Object.keys(o[k][id] || {}).length) delete o[k][id]; if (!Object.keys(o[k]).length) delete o[k]; }
    if (o.luta) { if (o.luta.estados) { for (const k of Object.keys(o.luta.estados)) if (!Object.keys(o.luta.estados[k]).length) delete o.luta.estados[k]; if (!Object.keys(o.luta.estados).length) delete o.luta.estados; } if (!Object.keys(o.luta).length) delete o.luta; }
    return o;
  },
  mostrar(v) {
    this.vista = v || this.vista;
    this.pararTeste(); cancelAnimationFrame(this._raf);
    this.raiz.querySelectorAll('.es-tri-abas button').forEach(b => b.classList.toggle('on', b.dataset.v === this.vista));
    this.esquerda();
    ({ telas: () => this.vTelas(), musica: () => this.vMusica(), luta: () => this.vLuta() })[this.vista]();
    this.mudou();
  },

  // ---------------------------------------------------------------- pecinhas
  el(t, c, h) { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; },
  txt(t, c, s) { const e = this.el(t, c); e.textContent = s; return e; },
  sec(titulo, pai) { const s = this.el('div', 'es-tri-sec'); s.appendChild(this.txt('div', 'es-tri-sect', titulo)); pai.appendChild(s); return s; },
  linha(rot, ctl, pai, dica) { const l = this.el('div', 'es-tri-campo'); l.appendChild(this.txt('span', 'r', rot)); l.appendChild(ctl); if (dica) l.title = dica; pai.appendChild(l); return l; },
  chips(ops, val, fn) {
    const c = this.el('div', 'es-tri-chips');
    ops.forEach(([v, t, dica]) => { const b = this.txt('button', 'es-tri-chip' + (v === val ? ' on' : ''), t); if (dica) b.title = dica; b.onclick = () => fn(v); c.appendChild(b); });
    return c;
  },
  faixa(v, min, max, passo, fmt, fn) {
    const c = this.el('div', 'es-tri-faixa');
    const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = passo; i.value = v;
    const s = this.txt('span', '', fmt(+v));
    i.oninput = () => { s.textContent = fmt(+i.value); fn(+i.value, true); };
    i.onchange = () => fn(+i.value, false);
    c.append(i, s); return c;
  },
  check(on, t, fn) { const l = this.el('label', 'es-tri-chk'); const i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!on; i.onchange = () => fn(i.checked); l.append(i, this.txt('span', '', t)); return l; },
  num(v, fn, passo) { const i = document.createElement('input'); i.type = 'number'; i.step = passo || 0.1; i.value = v == null ? '' : v; i.className = 'es-tri-num'; i.onchange = () => fn(i.value === '' ? null : +i.value); return i; },
  seg(s) { if (!(s >= 0)) return '—'; const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); },
  mmss(s) { if (!(s >= 0)) return '—'; const m = Math.floor(s / 60), r = Math.floor(s - m * 60); return m + ':' + String(r).padStart(2, '0'); },
  cor(id) { const l = this.listaMusicas(); const i = l.indexOf(id); return this.CORES[(i < 0 ? 0 : i) % this.CORES.length]; },
  nome(id) { if (id === '@batalha') return 'A da batalha'; if (id === '@tela') return 'A da tela'; return id ? this.M.cfgMusica(id, this.ed).nome || this.M.nome(id) : 'Silêncio'; },
  // todas as músicas que a trilha conhece (padrões, editadas, usadas nas telas e nas batalhas)
  // batalhas do jogo (arquivo + edições da aba Batalhas), só o que a trilha precisa: id, título, música
  batalhas() {
    const D = FF.Edicoes.dados().batalhas || {};
    return ((FF.Assets.listaBatalhas && FF.Assets.listaBatalhas()) || []).map(id => {
      const v = D[id], base = (window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {};
      const d = v && v.novo ? (v.def || {}) : Object.assign({}, base, v || {});
      return { id, titulo: d.titulo || id, musica: d.musica || null };
    });
  },
  listaMusicas() {
    const s = new Set(Object.keys(this.M.PADRAO_MUSICAS));
    Object.keys(this.ed.musicas || {}).forEach(k => s.add(k));
    this.M.TELAS.forEach(([t]) => { const m = this.M.cfgTela(t, this.ed).musica; if (m && m[0] !== '@') s.add(m); });
    this.batalhas().forEach(b => { if (b.musica) s.add(b.musica); });
    return [...s];
  },
  duracao(id, fn) {
    if (this._dur[id] != null) { fn(this._dur[id]); return; }
    const a = new Audio(); a.preload = 'metadata';
    a.onloadedmetadata = () => { this._dur[id] = a.duration; fn(a.duration); a.removeAttribute('src'); a.load(); };
    a.onerror = () => { this._dur[id] = 0; fn(0); };
    a.src = FF.Audio.url(id);
  },
  // picos da forma de onda (decodifica pelo Web Audio do motor; por file:// não dá: devolve null)
  picos(id, fn) {
    if (this._picos[id] !== undefined) { fn(this._picos[id]); return; }
    if (!FF.Audio.contexto || !FF.Audio.contexto()) { this._picos[id] = null; fn(null); return; }
    FF.Audio.buffer(id).p.then(buf => {
      if (!buf) { this._picos[id] = null; fn(null); return; }
      const N = 1400, ch = buf.getChannelData(0), passo = Math.max(1, Math.floor(ch.length / N)), p = new Float32Array(N);
      let mx = 0.0001;
      for (let i = 0; i < N; i++) { let m = 0; const a = i * passo, b = Math.min(ch.length, a + passo); for (let j = a; j < b; j += 8) { const v = Math.abs(ch[j]); if (v > m) m = v; } p[i] = m; if (m > mx) mx = m; }
      for (let i = 0; i < N; i++) p[i] /= mx;
      this._picos[id] = p; this._dur[id] = buf.duration;
      this._bufBpm = this._bufBpm || {}; this._bufBpm[id] = this.detectarBpm(buf);
      FF.Audio._buf.delete(id);   // (o buffer de uma música inteira é grande: não fica guardado)
      fn(p);
    });
  },
  // ritmo: envelope de energia (100/s) → variação → autocorrelação entre 70 e 190 batidas por minuto
  detectarBpm(buf) {
    const ch = buf.getChannelData(0), sr = buf.sampleRate, hop = Math.round(sr / 100), n = Math.min(Math.floor(ch.length / hop), 100 * 120);
    const e = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j += 4) s += ch[j] * ch[j]; e[i] = Math.log(Math.sqrt(s / (hop / 4)) + 1e-4); }
    const on = new Float32Array(n); let med = 0;
    for (let i = 1; i < n; i++) { on[i] = Math.max(0, e[i] - e[i - 1]); med += on[i]; }
    med /= n; for (let i = 0; i < n; i++) on[i] -= med;
    const ac = (lag) => { let s = 0; for (let i = lag; i < n; i++) s += on[i] * on[i - lag]; return s; };
    let melhor = 0, bpm = 0;
    for (let b = 70; b <= 190; b += 0.5) { const lag = 100 * 60 / b; const s = ac(Math.round(lag)) + 0.5 * ac(Math.round(lag * 2)); if (s > melhor) { melhor = s; bpm = b; } }
    return bpm;
  },
  desenharOnda(cv, picos, de, ate, cor, opts) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    g.fillStyle = cor;
    if (!picos) { for (let x = 0; x < W; x += 4) { const h = H * (0.25 + 0.35 * Math.abs(Math.sin(x * 0.07) * Math.cos(x * 0.013))); g.fillRect(x, (H - h) / 2, 2, h); } return; }
    const N = picos.length, a = Math.floor((de || 0) * N), b = Math.max(a + 1, Math.floor((ate == null ? 1 : ate) * N));
    const larg = (opts && opts.barra) || 2;
    for (let x = 0; x < W; x += larg + 1) { const i = a + Math.floor(x / W * (b - a)); const h = Math.max(2, picos[Math.min(N - 1, i)] * H * 0.92); g.fillRect(x, (H - h) / 2, larg, h); }
  },
  canvas(w, h, cls) { const c = document.createElement('canvas'); const d = Math.min(2, window.devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; if (cls) c.className = cls; return c; },

  // ---------------------------------------------------------------- coluna da esquerda
  esquerda() {
    const e = this.raiz.querySelector('.es-tri-esq'); e.innerHTML = '';
    e.appendChild(this.txt('h3', '', 'Trilha sonora'));
    [['telas', '🖥', 'Música por tela', this.M.TELAS.length + ' telas'], ['musica', '🎞', 'Ajuste das músicas', String(this.listaMusicas().length)], ['luta', '⚔', 'Música que reage na luta', this.M.cfgLuta(this.ed).ativo ? 'ligada' : 'desligada']].forEach(([v, ic, t, s]) => {
      const it = this.el('div', 'es-tri-item' + (this.vista === v ? ' on' : ''), `<span class="ic">${ic}</span><span class="t"></span><small></small>`);
      it.querySelector('.t').textContent = t; it.querySelector('small').textContent = s; it.onclick = () => this.mostrar(v); e.appendChild(it);
    });
    e.appendChild(this.txt('h3', '', 'Músicas do jogo'));
    this.listaMusicas().forEach(id => {
      const it = this.el('div', 'es-tri-item' + (this.vista === 'musica' && this.selMusica === id ? ' on' : ''), `<span class="ic" style="color:${this.cor(id)}">●</span><span class="t"></span><small></small>`);
      it.querySelector('.t').textContent = this.nome(id); it.title = id;
      this.duracao(id, d => { it.querySelector('small').textContent = d ? this.mmss(d) : '?'; });
      it.onclick = () => { this.selMusica = id; this.mostrar('musica'); };
      e.appendChild(it);
    });
    const add = this.txt('button', 'es-tri-mais', '＋ Escolher outra música no acervo…');
    add.onclick = () => this.E.escolherSom(null, (v) => { const id = Array.isArray(v) ? v[0] : v; if (!id) return; (this.ed.musicas = this.ed.musicas || {})[id] = Object.assign({ nome: String(id).split('/').pop().replace(/_/g, ' ') }, (this.ed.musicas || {})[id]); this.selMusica = id; this.mudou(); this.mostrar('musica'); });
    e.appendChild(add);
  },
  // opções de música para os selects ([valor, rótulo])
  opcoesMusica(extra) {
    const o = (extra || []).slice();
    this.listaMusicas().forEach(id => o.push([id, this.nome(id)]));
    o.push(['', '— Silêncio —']);
    return o;
  },
  select(ops, val, fn) {
    const s = document.createElement('select'); s.className = 'es-tri-sel';
    ops.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val == null ? '' : val)) o.selected = true; s.appendChild(o); });
    s.onchange = () => fn(s.value); return s;
  },

  // ================================================================ 🖥 MÚSICA POR TELA
  telaEd(n) { this.ed.telas = this.ed.telas || {}; return (this.ed.telas[n] = this.ed.telas[n] || {}); },
  vTelas() {
    const M = this.M, meio = this.raiz.querySelector('.es-tri-meio'); meio.innerHTML = '';
    const topo = this.el('div', 'es-tri-cab', '<h2>🖥 Música por tela</h2><p>Cada tela diz qual música toca ao entrar. Faixa contínua = a música <b>continua</b> de uma tela para a outra; ponta apagada = <b>troca com fade</b>. Clique numa tela para mudar.</p>');
    meio.appendChild(topo);
    const grade = this.el('div', 'es-tri-telas');
    M.TELAS.forEach(([n, nome, ic, sub]) => {
      const c = this.el('div', 'es-tri-tela' + (n === this.selTela ? ' on' : ''), `<div class="mini">${ic}</div><div class="nm"><span></span><small></small></div>`);
      c.querySelector('span').textContent = nome; c.querySelector('small').textContent = sub; c.dataset.tela = n;
      c.onclick = () => { this.selTela = n; this.mostrar('telas'); };
      grade.appendChild(c);
    });
    meio.appendChild(grade);
    // faixas: o que toca em cada tela, seguindo a ordem do mapa
    const faixas = this.el('div', 'es-tri-faixas');
    let ant = null; const blocos = [];
    M.TELAS.forEach(([n], i) => {
      const c = M.cfgTela(n, this.ed);
      let id, tipo = 'troca';
      if (c.ao === 'continuar') { id = ant; tipo = 'continua'; }
      else if (c.ao === 'silencio' || !c.musica) { id = null; tipo = 'silencio'; }
      else { id = c.musica === '@batalha' ? '@batalha' : c.musica; tipo = id === ant && !c.recomecar ? 'continua' : 'troca'; }
      const ult = blocos[blocos.length - 1];
      if (ult && tipo === 'continua' && ult.id === id) ult.ate = i + 1;
      else blocos.push({ id, de: i, ate: i + 1, tipo, fade: c.fade });
      ant = id;
    });
    blocos.forEach((b, k) => {
      const d = this.el('div', 'es-tri-trilha' + (b.id ? '' : ' mudo'));
      d.style.left = `calc(${b.de / M.TELAS.length * 100}% + 3px)`; d.style.width = `calc(${(b.ate - b.de) / M.TELAS.length * 100}% - 6px)`;
      const idr = b.id === '@batalha' ? 'tournament_theme' : b.id;
      if (b.id) d.style.background = this.cor(idr);
      if (b.id) { const cv = this.canvas(200, 26, 'onda'); d.appendChild(cv); this.picos(idr, p => this.desenharOnda(cv, p, 0, 1, 'rgba(0,0,0,.3)')); }
      d.appendChild(this.txt('span', 'nome', b.id ? '🎵 ' + (b.id === '@batalha' ? 'a da batalha' : this.nome(b.id)) : '🔇 Silêncio'));
      if (k > 0 && b.tipo === 'troca' && b.fade > 0) d.appendChild(this.el('i', 'fade esq'));
      if (blocos[k + 1] && blocos[k + 1].tipo === 'troca' && blocos[k + 1].fade > 0) d.appendChild(this.el('i', 'fade dir'));
      d.onclick = () => { this.selTela = M.TELAS[b.de][0]; this.mostrar('telas'); };
      faixas.appendChild(d);
    });
    const reage = this.el('div', 'es-tri-trilha extra'); const iB = M.TELAS.findIndex(t => t[0] === 'batalha');
    reage.style.left = `calc(${iB / M.TELAS.length * 100}% + 3px)`; reage.style.width = `calc(${1 / M.TELAS.length * 100}% - 6px)`;
    reage.textContent = M.cfgLuta(this.ed).ativo ? '⚡ reage à luta' : 'fixa na luta'; reage.title = 'Abrir “Música que reage na luta”';
    reage.onclick = () => this.mostrar('luta'); faixas.appendChild(reage);
    meio.appendChild(faixas);
    meio.appendChild(this.el('div', 'es-tri-leg', '<span class="cont">continua entre telas</span><span class="cruz">troca com fade</span><span>🔇 silêncio</span>'));
    // testar o caminho
    const pl = this.el('div', 'es-tri-player');
    const lin = this.el('div', 'lin');
    const btT = this.txt('button', 'es-tri-bt', '▶'), btP = this.txt('button', 'es-tri-bt', '⏹');
    const CAMINHOS = [['Abertura → Menu → Seleção → Batalha → Vitória', ['abertura', 'menu', 'selecao', 'batalha', 'vitoria']], ['Menu → História → Mapa → Batalha → Derrota', ['menu', 'historia', 'mapa', 'batalha', 'derrota']]];
    this._caminho = this._caminho || 0;
    const chs = this.chips(CAMINHOS.map((c, i) => [i, c[0]]), this._caminho, (v) => { this._caminho = v; this.mostrar('telas'); });
    const info = this.txt('span', 'info', 'ouve as trocas como no jogo (cada tela 6 s)');
    lin.append(btT, btP, this.txt('b', '', 'Testar o caminho:'), chs, info);
    const cv = this.canvas(900, 52, 'ondaG'); pl.append(lin, cv);
    meio.appendChild(pl);
    const prim = M.resolver(M.cfgTela(CAMINHOS[this._caminho][1][0], this.ed).musica, { batalha: 'tournament_theme' });
    if (prim) this.picos(prim, p => { if (!this.M.atual()) this.desenharOnda(cv, p, 0, 1, '#4b5470'); });
    btT.onclick = () => this.testarCaminho(CAMINHOS[this._caminho][1], info, cv);
    btP.onclick = () => { this.pararTeste(); this.M.parar(0.6); info.textContent = 'parado'; };
    this.inspTela();
    this.status('Hoje no jogo: ' + M.TELAS.map(([n, nm]) => nm + ' ' + (M.cfgTela(n, this.ed).ao === 'continuar' ? '(continua)' : this.nome(M.cfgTela(n, this.ed).musica))).join(' · '));
  },
  testarCaminho(telas, info, cv) {
    this.pararTeste();
    let i = 0;
    const passo = () => {
      if (i >= telas.length) { info.textContent = 'fim do caminho'; this.M.parar(1); return; }
      const n = telas[i++];
      this.raiz.querySelectorAll('.es-tri-tela').forEach(c => c.classList.toggle('tocando', c.dataset.tela === n));
      this.M.tela(n, { batalha: 'tournament_theme' });
      const cur = this.M.atual();
      info.textContent = '▶ ' + (this.M.TELAS.find(t => t[0] === n) || [])[1] + ' — ' + (cur ? this.nome(cur.id) : 'silêncio');
      this._testeT = setTimeout(passo, 6000);
    };
    passo();
    const anima = () => {
      const f = this.M.atual();
      if (f) this.picos(f.id, p => { this.desenharOnda(cv, p, 0, 1, '#4b5470'); const d = f.el.duration || 1, x = f.el.currentTime / d * cv.width; const g = cv.getContext('2d'); g.save(); g.beginPath(); g.rect(0, 0, x, cv.height); g.clip(); this.desenharOnda(cv, p, 0, 1, this.cor(f.id)); g.restore(); });
      this._raf = requestAnimationFrame(anima);
    };
    cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(anima);
  },
  pararTeste() { clearTimeout(this._testeT); this._testeT = null; if (this.raiz) this.raiz.querySelectorAll('.es-tri-tela.tocando').forEach(c => c.classList.remove('tocando')); if (this.M.luta.b && this.M.luta.b._sim) { this.M.luta.parar(); } },
  inspTela() {
    const M = this.M, n = this.selTela, c = M.cfgTela(n, this.ed), d = this.raiz.querySelector('.es-tri-dir'); d.innerHTML = '';
    const nome = (M.TELAS.find(t => t[0] === n) || [])[1];
    d.appendChild(this.txt('h3', '', 'Inspetor · ' + nome));
    const set = (k, v) => { const e = this.telaEd(n); if (v === undefined || JSON.stringify(v) === JSON.stringify(Object.assign({}, M.TELA_BASE, M.PADRAO_TELAS[n])[k])) delete e[k]; else e[k] = v; this.mudou(); };
    const s1 = this.sec('🎵 Música desta tela', d);
    const ops = this.opcoesMusica(n === 'batalha' ? [['@batalha', 'A da batalha (cada luta escolhe)']] : []);
    this.linha('Música', this.select(ops, c.musica || '', (v) => { set('musica', v || null); if (v && c.ao === 'silencio') set('ao', 'trocar'); this.mostrar('telas'); }), s1);
    this.linha('Ao entrar', this.chips([['trocar', 'Trocar'], ['continuar', 'Continuar a anterior', 'Não mexe: a música da tela de antes continua'], ['silencio', 'Silêncio']], c.ao, (v) => { set('ao', v); this.mostrar('telas'); }), s1);
    this.linha('Fade de troca', this.faixa(c.fade, 0, 4, 0.1, v => v.toFixed(1).replace('.', ',') + ' s', (v, vivo) => { set('fade', v); if (!vivo) this.mostrar('telas'); }), s1);
    this.linha('Começar', this.chips([['inicio', 'Do início'], ['parou', 'Onde parou', 'Volta do ponto em que ela parou da última vez']], c.inicio, (v) => { set('inicio', v); this.inspTela(); }), s1);
    this.linha('Volume', this.faixa(c.volume, 0, 150, 5, v => v + '%', (v) => set('volume', v)), s1);
    const s2 = this.sec('Se já estiver tocando', d);
    s2.appendChild(this.check(c.recomecar, 'Recomeçar mesmo assim (senão ela só continua, sem recomeçar)', v => { set('recomecar', v); this.mostrar('telas'); }));
    const s3 = this.sec('Mostrar', d);
    s3.appendChild(this.check(c.mostrarNome, 'Nome da música no canto ao entrar (“♪ ' + this.nome(M.resolver(c.musica, { batalha: 'tournament_theme' }) || '') + '”)', v => set('mostrarNome', v)));
    const bts = this.el('div', 'es-tri-bts');
    const ouvir = this.txt('button', 'es-tri-bt', '▶ Ouvir esta tela'); ouvir.onclick = () => { this.pararTeste(); M.tela(n, { batalha: 'tournament_theme' }); };
    const pad = this.txt('button', 'es-tri-bt', '↺ Padrão desta tela'); pad.onclick = () => { if (this.ed.telas) delete this.ed.telas[n]; this.mudou(); this.mostrar('telas'); };
    bts.append(ouvir, pad); d.appendChild(bts);
    d.appendChild(this.txt('div', 'es-tri-dica', n === 'batalha' ? 'Cada batalha escolhe a música dela na aba Batalhas (Inspetor → Cenário e música). Eventos “quando… então 🎵 música” continuam valendo por cima.' : 'O motor guarda a música entre as telas: se a próxima tela usa a mesma, ela não recomeça.'));
  },

  // ================================================================ 🎞 AJUSTE DAS MÚSICAS
  musEd(id) { this.ed.musicas = this.ed.musicas || {}; return (this.ed.musicas[id] = this.ed.musicas[id] || {}); },
  setMus(id, k, v) {
    const e = this.musEd(id), p = Object.assign({}, this.M.MUSICA_BASE, this.M.PADRAO_MUSICAS[id] || {});
    if (v === undefined || v === null || JSON.stringify(v) === JSON.stringify(p[k])) delete e[k]; else e[k] = v;
    this.mudou();
  },
  vMusica() {
    const M = this.M, id = this.selMusica, c = M.cfgMusica(id, this.ed), meio = this.raiz.querySelector('.es-tri-meio'); meio.innerHTML = '';
    const usos = this.usos(id);
    const cab = this.el('div', 'es-tri-cab'); cab.appendChild(this.txt('h2', '', '🎞 ' + this.nome(id)));
    const sub = this.txt('p', '', id + ' · …'); cab.appendChild(sub); meio.appendChild(cab);
    const W = Math.max(500, (meio.clientWidth || 980) - 48);
    const regua = this.el('div', 'es-tri-regua'); meio.appendChild(regua);
    const caixa = this.el('div', 'es-tri-grande'); meio.appendChild(caixa);
    const cv = this.canvas(W, 230); caixa.appendChild(cv);
    const cima = this.el('div', 'es-tri-sobre'); caixa.appendChild(cima);
    const ctl = this.el('div', 'es-tri-ctl');
    const bT = this.txt('button', 'es-tri-bt', '▶ Tocar'), bP = this.txt('button', 'es-tri-bt', '⏹'), bE = this.txt('button', 'es-tri-bt', '⤺ Ouvir a emenda'), bA = this.txt('button', 'es-tri-bt', '🎯 Ajustar a emenda no compasso'), bM = this.txt('button', 'es-tri-bt', '＋ Marcador na agulha');
    const tempo = this.txt('span', 'info', 'clique na forma de onda para pular · arraste as linhas coloridas');
    ctl.append(bT, bP, bE, bA, bM, tempo); meio.appendChild(ctl);
    const baixo = this.el('div', 'es-tri-duas'); meio.appendChild(baixo);
    const cxE = this.el('div', 'es-tri-caixa', '<h4>⤺ Emenda do trecho que repete (fim → começo)</h4>'), cxM = this.el('div', 'es-tri-caixa', '<h4>🏷 Marcadores (a música da luta usa)</h4>');
    baixo.append(cxE, cxM);
    const cvE = this.canvas(Math.floor((W - 12) / 2) - 26, 84); cxE.appendChild(cvE); const infE = this.txt('div', 'es-tri-dica', ''); cxE.appendChild(infE);
    const lstM = this.el('div'); cxM.appendChild(lstM);
    let dur = this._dur[id] || 0, picos = this._picos[id];
    const X = (s) => dur ? s / dur * 100 + '%' : '0%';
    const desenhar = () => {
      const k = M.cfgMusica(id, this.ed);
      sub.textContent = id + ' · ' + this.mmss(dur) + ' · usada em ' + usos.length + (usos.length === 1 ? ' lugar' : ' lugares') + (k.bpm ? ' · ' + k.bpm + ' BPM' + (k._bpmAuto ? ' (detectado)' : '') : '');
      this.desenharOnda(cv, picos, 0, 1, '#56607a', { barra: 2 });
      // ritmo: risquinhos dos compassos
      const g = cv.getContext('2d');
      if (k.bpm > 0 && dur) { g.fillStyle = 'rgba(255,255,255,.06)'; const bar = M.compasso(k); for (let s = 0; s < dur; s += bar) g.fillRect(s / dur * cv.width, 0, 1, cv.height); }
      regua.innerHTML = ''; if (dur) for (let s = 0; s <= dur; s += dur > 240 ? 30 : dur > 90 ? 15 : 5) { const t = this.txt('span', '', this.mmss(s)); t.style.left = X(s); regua.appendChild(t); }
      cima.innerHTML = '';
      const reg = (de, ate, cls, rot) => { const r = this.el('div', 'reg ' + cls); r.style.left = X(de); r.style.width = `calc(${X(ate)} - ${X(de)})`; if (rot) r.appendChild(this.txt('span', 'rot', rot)); cima.appendChild(r); };
      const marca = (s, cls, rot, chave) => { const m = this.el('div', 'marc ' + cls); m.style.left = X(s); m.dataset.k = chave; m.title = rot + ' · ' + this.seg(s) + ' (arraste)'; m.appendChild(this.txt('span', 'mrot', rot)); cima.appendChild(m); };
      if (k.loop === 'introLoop' && dur) {
        const de = k.loopDe || 0, ate = k.loopAte > de ? k.loopAte : dur;
        reg(0, de, 'intro', de > dur * 0.06 ? '◀ Introdução · 1 vez' : ''); reg(de, ate, 'laco', '↻ Trecho que repete'); if (ate < dur - 0.2) reg(ate, dur, 'final', dur - ate > dur * 0.06 ? 'Final' : '');
        marca(de, 'm-de', 'Começo do loop', 'loopDe'); marca(ate, 'm-ate', 'Fim do loop', 'loopAte');
      } else if (dur) reg(0, dur, 'laco', k.loop === 'umaVez' ? 'Toca 1 vez' : '↻ Repete inteira');
      Object.entries(k.marcadores || {}).forEach(([nm, s]) => { if (s != null && dur) marca(+s, nm === 'climax' ? 'm-cl' : 'm-x', nm === 'climax' ? '🔥 Clímax' : '🏷 ' + nm, 'mk:' + nm); });
      cima.appendChild(this.el('div', 'cab'));
      // emenda
      const de = k.loopDe || 0, ate = k.loopAte > de ? k.loopAte : dur;
      if (picos && dur) {
        const ge = cvE.getContext('2d'); ge.clearRect(0, 0, cvE.width, cvE.height);
        const a = Math.max(0, (ate - 3) / dur), b = Math.min(1, ate / dur), c2 = de / dur, d2 = Math.min(1, (de + 3) / dur);
        const meia = Math.floor(cvE.width / 2);
        const tmp = document.createElement('canvas'); tmp.width = meia; tmp.height = cvE.height;
        this.desenharOnda(tmp, picos, a, b, '#56607a', { barra: 3 }); ge.drawImage(tmp, 0, 0);
        this.desenharOnda(tmp, picos, c2, d2, '#a8893e', { barra: 3 }); ge.drawImage(tmp, meia, 0);
        ge.fillStyle = '#f2c14e'; ge.fillRect(meia - 1, 0, 2, cvE.height);
      }
      const bar = M.compasso(k), noComp = k.bpm > 0 ? Math.abs(((ate - de) / bar) - Math.round((ate - de) / bar)) < 0.04 : null;
      infE.textContent = k.loop === 'introLoop' ? this.seg(ate) + ' ↪ ' + this.seg(de) + (noComp == null ? ' · sem ritmo: marque o BPM para alinhar' : noComp ? ' · o trecho tem um número inteiro de compassos ✓' : ' · o trecho não fecha no compasso (use 🎯)') : 'Escolha “Introdução + loop” no Inspetor para marcar a emenda.';
      // marcadores
      lstM.innerHTML = '';
      const linhaM = (rot, s, onS, onDel, cor) => { const l = this.el('div', 'es-tri-mk'); l.appendChild(this.txt('span', 'n', rot)); if (cor) l.style.boxShadow = `inset 3px 0 0 ${cor}`; l.appendChild(this.num(s != null ? +(+s).toFixed(2) : null, onS)); if (onDel) { const x = this.txt('button', 'x', '✕'); x.title = 'Tirar'; x.onclick = onDel; l.appendChild(x); } lstM.appendChild(l); };
      if (k.loop === 'introLoop') {
        linhaM('Começo do loop (s)', k.loopDe, v => { this.setMus(id, 'loopDe', v || 0); desenhar(); }, null, '#8fb7ff');
        linhaM('Fim do loop (s)', k.loopAte || dur, v => { this.setMus(id, 'loopAte', v); desenhar(); }, null, '#f2c14e');
      }
      const mks = Object.assign({ climax: null }, k.marcadores || {});
      Object.entries(mks).forEach(([nm, s]) => linhaM(nm === 'climax' ? '🔥 Clímax (Sparking e Supremo pulam para cá)' : '🏷 ' + nm, s, v => { const m = Object.assign({}, M.cfgMusica(id, this.ed).marcadores); if (v == null) delete m[nm]; else m[nm] = v; this.setMus(id, 'marcadores', m); desenhar(); },
        s != null ? () => { const m = Object.assign({}, M.cfgMusica(id, this.ed).marcadores); delete m[nm]; this.setMus(id, 'marcadores', Object.keys(m).length ? m : {}); if (nm === 'climax' && M.PADRAO_MUSICAS[id] && (M.PADRAO_MUSICAS[id].marcadores || {}).climax != null) { this.musEd(id).marcadores = Object.assign({}, m, { climax: null }); } desenhar(); } : null, nm === 'climax' ? '#ff7a5c' : '#7fe3e0'));
    };
    this.duracao(id, d => { dur = d || dur; desenhar(); });
    this.picos(id, p => { picos = p; dur = this._dur[id] || dur; desenhar(); this.inspMusica(); });
    desenhar();
    // tocar / agulha
    const tocando = () => { const f = M.atual(); return f && f.id === id ? f : null; };
    this.tocarSel = () => { const f = tocando(); if (f && !f.el.paused) { M.parar(0.2); return; } M.tocar(id, { reiniciar: true, fade: 0.1 }); };
    bT.onclick = () => this.tocarSel();
    bP.onclick = () => M.parar(0.2);
    bE.onclick = () => { const k = M.cfgMusica(id, this.ed); if (k.loop !== 'introLoop') { this.E.aviso('Escolha “Introdução + loop” no Inspetor para ter uma emenda.', 'erro'); return; } const ate = k.loopAte > (k.loopDe || 0) ? k.loopAte : dur; M.tocar(id, { reiniciar: true, de: Math.max(0, ate - 3), fade: 0.05 }); };
    bA.onclick = () => { const k = M.cfgMusica(id, this.ed); if (!(k.bpm > 0)) { this.E.aviso('Marque o ritmo (BPM) no Inspetor primeiro.', 'erro'); return; } const bar = M.compasso(k), de = k.loopDe || 0, ate = k.loopAte > de ? k.loopAte : dur; const n = Math.max(1, Math.round((ate - de) / bar)); let novo = de + n * bar; if (novo > dur) novo = de + (n - 1) * bar; this.setMus(id, 'loopAte', +novo.toFixed(3)); desenhar(); };
    bM.onclick = () => { const f = tocando(); const t = f ? f.el.currentTime : 0; const k = M.cfgMusica(id, this.ed); const m = Object.assign({}, k.marcadores); let nm = m.climax == null ? 'climax' : prompt('Nome do marcador:', 'marcador ' + (Object.keys(m).length + 1)); if (!nm) return; m[nm.trim()] = +t.toFixed(2); this.setMus(id, 'marcadores', m); desenhar(); };
    // arrastar linhas / clicar para pular
    let arrasto = null;
    cima.addEventListener('pointerdown', (e) => {
      const r = cima.getBoundingClientRect(), s = Math.max(0, Math.min(dur, (e.clientX - r.left) / r.width * dur));
      const m = e.target.closest('.marc');
      if (m) { arrasto = m.dataset.k; cima.setPointerCapture(e.pointerId); e.preventDefault(); return; }
      const f = tocando(); if (f) { try { f.el.currentTime = s; } catch (er) { /* nada */ } } else M.tocar(id, { reiniciar: true, de: s, fade: 0.05 });
    });
    cima.addEventListener('pointermove', (e) => {
      if (!arrasto) return;
      const r = cima.getBoundingClientRect(); let s = Math.max(0, Math.min(dur, (e.clientX - r.left) / r.width * dur));
      const k = M.cfgMusica(id, this.ed);
      if (e.shiftKey && k.bpm > 0) { const bar = M.compasso(k); s = Math.round(s / bar) * bar; }
      s = +s.toFixed(2);
      if (arrasto === 'loopDe') this.setMus(id, 'loopDe', Math.min(s, (k.loopAte || dur) - 0.5));
      else if (arrasto === 'loopAte') this.setMus(id, 'loopAte', Math.max(s, (k.loopDe || 0) + 0.5));
      else if (arrasto.startsWith('mk:')) { const m = Object.assign({}, k.marcadores); m[arrasto.slice(3)] = s; this.setMus(id, 'marcadores', m); }
      desenhar();
    });
    cima.addEventListener('pointerup', () => { arrasto = null; });
    const anima = () => {
      const f = tocando(), cab2 = cima.querySelector('.cab');
      if (cab2) { cab2.style.display = f ? '' : 'none'; if (f && dur) cab2.style.left = X(f.el.currentTime); }
      tempo.textContent = f ? this.seg(f.el.currentTime) + ' / ' + this.seg(dur) + (f.el.paused ? ' (clique em qualquer lugar da página se não tocar)' : '') : 'clique na forma de onda para pular · arraste as linhas coloridas (Shift = no compasso)';
      this._raf = requestAnimationFrame(anima);
    };
    this._raf = requestAnimationFrame(anima);
    this.inspMusica();
    this.status(picos === null ? 'Forma de onda e “detectar o ritmo” só no site (por arquivo local o navegador não deixa ler o som).' : 'Espaço toca/para · Shift ao arrastar = prende no compasso');
  },
  usos(id) {
    const l = [];
    this.M.TELAS.forEach(([n, nm]) => { const m = this.M.cfgTela(n, this.ed).musica; if (m === id || (m === '@batalha' && false)) l.push(['🖥', nm, 'tela']); });
    this.batalhas().forEach(b => { if (b.musica === id) l.push(['⚔', b.titulo || b.id, 'batalha']); });
    return l;
  },
  inspMusica() {
    const M = this.M, id = this.selMusica, k = M.cfgMusica(id, this.ed), d = this.raiz.querySelector('.es-tri-dir'); if (this.vista !== 'musica') return; d.innerHTML = '';
    d.appendChild(this.txt('h3', '', 'Inspetor · ' + this.nome(id)));
    const re = () => { this.vMusica(); };
    const s1 = this.sec('▶ Como toca', d);
    const nm = document.createElement('input'); nm.className = 'es-tri-txt'; nm.value = k.nome || ''; nm.placeholder = id; nm.onchange = () => { this.setMus(id, 'nome', nm.value.trim() || undefined); this.esquerda(); };
    this.linha('Nome', nm, s1);
    this.linha('Repetir', this.chips([['introLoop', 'Introdução + loop', 'A introdução toca 1 vez; depois repete só o trecho marcado'], ['tudo', 'Tudo'], ['umaVez', '1 vez']], k.loop, (v) => { this.setMus(id, 'loop', v); if (v === 'introLoop' && !(k.loopAte > 0)) this.setMus(id, 'loopAte', +(this._dur[id] || 0).toFixed(2) || undefined); re(); }), s1);
    this.linha('Volume', this.faixa(k.volume, 0, 150, 5, v => v + '%', v => this.setMus(id, 'volume', v)), s1);
    this.linha('Entrar (fade)', this.faixa(k.fadeIn, 0, 4, 0.1, v => v.toFixed(1).replace('.', ',') + ' s', v => this.setMus(id, 'fadeIn', v)), s1);
    this.linha('Sair (fade)', this.faixa(k.fadeOut, 0, 4, 0.1, v => v.toFixed(1).replace('.', ',') + ' s', v => this.setMus(id, 'fadeOut', v)), s1);
    const s2 = this.sec('♩ Ritmo', d);
    const bpm = this.num(k.bpm || null, v => { this.setMus(id, 'bpm', v || 0); re(); }, 0.5);
    const det = this.txt('button', 'es-tri-bt', '⟳ Detectar'); det.title = 'Calcula pelo som (pode vir dobrado ou pela metade: confira ouvindo)';
    det.onclick = () => { const b = this._bufBpm && this._bufBpm[id]; if (b) { this.setMus(id, 'bpm', b); re(); this.E.aviso('Ritmo detectado: ' + b + ' BPM (confira ouvindo os risquinhos dos compassos).', 'ok'); } else this.E.aviso('Detectar só funciona no site (por arquivo local o navegador não deixa ler o som).', 'erro'); };
    const caixaB = this.el('div', 'es-tri-linha'); caixaB.append(bpm, det);
    this.linha('BPM', caixaB, s2);
    if (k._bpmAuto) s2.appendChild(this.txt('div', 'es-tri-dica', '♩ ritmo calculado pelo som — confira ouvindo'));
    this.linha('Compasso', this.select([[3, '3 tempos'], [4, '4 tempos'], [6, '6 tempos']], k.tempos || 4, v => { this.setMus(id, 'tempos', +v); re(); }), s2);
    s2.appendChild(this.txt('div', 'es-tri-dica', 'O ritmo serve para as trocas da luta caírem “no próximo compasso” e para a emenda ficar sem estalo.'));
    const s3 = this.sec('📍 Onde é usada', d);
    const us = this.usos(id);
    if (!us.length) s3.appendChild(this.txt('div', 'es-tri-dica', 'Em nenhuma tela ou batalha (ainda).'));
    us.slice(0, 8).forEach(([ic, t, tipo]) => { const l = this.el('div', 'es-tri-item', `<span class="ic">${ic}</span><span class="t"></span><small>${tipo}</small>`); l.querySelector('.t').textContent = t; s3.appendChild(l); });
    if (us.length > 8) s3.appendChild(this.txt('div', 'es-tri-dica', '＋ ' + (us.length - 8) + ' outras'));
    const pad = this.txt('button', 'es-tri-bt', '↺ Padrão desta música'); pad.onclick = () => { if (this.ed.musicas) delete this.ed.musicas[id]; this.mudou(); re(); };
    const b = this.el('div', 'es-tri-bts'); b.appendChild(pad); d.appendChild(b);
  },

  // ================================================================ ⚔ MÚSICA QUE REAGE NA LUTA
  NOS: { comeco: [30, 40], luta: [270, 40], perigo: [270, 250], sparking: [520, 40], supremo: [520, 250], vitoria: [770, 150], derrota: [770, 380] },
  SETAS: [['comeco', 'luta'], ['luta', 'perigo'], ['perigo', 'luta'], ['luta', 'sparking'], ['sparking', 'luta'], ['luta', 'supremo'], ['supremo', 'luta'], ['luta', 'vitoria'], ['perigo', 'derrota']],
  lutaEd() { this.ed.luta = this.ed.luta || {}; return this.ed.luta; },
  estadoEd(k) { const L = this.lutaEd(); L.estados = L.estados || {}; return (L.estados[k] = L.estados[k] || {}); },
  textoTrans(t) {
    const s = { hora: 'na hora', tempo: 'no tempo', compasso: 'no compasso', fim: 'no fim' }[t.sair] || t.sair;
    const p = { cruzada: 'cruzado', saida: 'fade', entrada: 'fade', seca: 'seco' }[t.passagem] || '';
    return s + (p && t.passagem !== 'cruzada' ? ' · ' + p : '');
  },
  descEstado(k, E) {
    const id = k === 'comeco' ? null : null;
    if (k === 'comeco') return 'a introdução da música da batalha';
    const m = E.musica === undefined ? '@batalha' : E.musica;
    let t = m === '@batalha' ? 'música da batalha' : m === '@tela' ? 'a da tela ' + (k === 'vitoria' ? 'Vitória' : 'Derrota') : this.nome(m);
    if (E.taxa && +E.taxa !== 1) t += ' · ' + (E.taxa > 1 ? '+' : '') + Math.round((E.taxa - 1) * 100) + '% de velocidade';
    if (E.marcador) t += ' · pula para ' + (E.marcador === 'climax' ? '🔥 Clímax' : E.marcador);
    if ((k === 'vitoria' || k === 'derrota') && m === '@tela' && !this.M.resolver('@tela', { tela: k })) t = '🔇 silêncio (tela ' + (k === 'vitoria' ? 'Vitória' : 'Derrota') + ')';
    if (E.desligado) t = '(desligado) ' + t;
    return id || t;
  },
  vLuta() {
    const M = this.M, L = M.cfgLuta(this.ed), meio = this.raiz.querySelector('.es-tri-meio'); meio.innerHTML = '';
    const cab = this.el('div', 'es-tri-cab es-tri-cab-luta');
    cab.appendChild(this.check(L.ativo, 'Música que reage na luta ligada', v => { this.lutaEd().ativo = v; this.mudou(); this.esquerda(); }));
    cab.appendChild(this.txt('span', 'es-tri-dica', 'Cada caixa é um estado da luta e a música que toca nele; as setas dizem quando e como passa de um para o outro. Clique para mudar.'));
    meio.appendChild(cab);
    const grafo = this.el('div', 'es-tri-grafo'); meio.appendChild(grafo);
    const W = 168, H = 82;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', 960); svg.setAttribute('height', 470); svg.classList.add('setas');
    svg.innerHTML = '<defs><marker id="es-tri-p" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#5b6480"/></marker><marker id="es-tri-pa" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#f2c14e"/></marker></defs>';
    grafo.appendChild(svg);
    const sel = this.selLuta;
    this.SETAS.forEach(([a, b]) => {
      const A = this.NOS[a], B = this.NOS[b];
      const x1 = A[0] + W / 2, y1 = A[1] + H / 2, x2 = B[0] + W / 2, y2 = B[1] + H / 2, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
      const ox = -dy / d * 10, oy = dx / d * 10;
      const enc = (x, y, px, py) => { const sx = Math.abs(px) > 0.01 ? (W / 2 + 6) / Math.abs(px) : 1e9, sy = Math.abs(py) > 0.01 ? (H / 2 + 6) / Math.abs(py) : 1e9; const s = Math.min(sx, sy); return [x + px * s, y + py * s]; };
      const [sx, sy] = enc(x1, y1, dx / d, dy / d), [ex, ey] = enc(x2, y2, -dx / d, -dy / d);
      const on = sel.tipo === 'trans' && sel.de === a && sel.para === b;
      const tr = a === 'comeco' ? null : M.luta.transicao(a, b);
      const rot = a === 'comeco' ? 'logo' : this.textoTrans(tr);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.classList.add('seta'); if (on) g.classList.add('on');
      const vert = Math.abs(dx) < 5, lx = (sx + ex) / 2 + ox * (vert ? 4.5 : 1.2), ly = (sy + ey) / 2 + oy * (vert ? 0 : 1.4) + 4;
      g.innerHTML = `<path d="M${sx + ox} ${sy + oy} L${ex + ox} ${ey + oy}" stroke="transparent" stroke-width="14"/><path d="M${sx + ox} ${sy + oy} L${ex + ox} ${ey + oy}" stroke="${on ? '#f2c14e' : '#5b6480'}" stroke-width="${on ? 2.5 : 1.6}" marker-end="url(#es-tri-${on ? 'pa' : 'p'})" fill="none"/><text x="${lx}" y="${ly}" fill="${on ? '#f2c14e' : '#8a91a8'}" font-size="10.5" text-anchor="middle" stroke="#15171f" stroke-width="4" paint-order="stroke"></text>`;
      g.querySelector('text').textContent = rot;
      if (a !== 'comeco') g.onclick = () => { this.selLuta = { tipo: 'trans', de: a, para: b }; this.vLuta(); };
      svg.appendChild(g);
    });
    const est = [['comeco', 'Começo', '🎬']].concat(M.ESTADOS);
    const corE = { comeco: '#8fb7ff', luta: '#f2c14e', perigo: '#ff7a5c', sparking: '#ffe27a', supremo: '#ff9d3a', vitoria: '#7fd88f', derrota: '#a9aec2' };
    est.forEach(([k, nome, ic]) => {
      const E = k === 'comeco' ? {} : L.estados[k];
      const [x, y] = this.NOS[k];
      const n = this.el('div', 'es-tri-no' + (sel.tipo === 'estado' && sel.id === k ? ' on' : '') + (this.M.luta.b && this.M.luta.b._sim && this.M.luta.estado === k ? ' tocando' : '') + (E.desligado ? ' desl' : ''));
      n.style.left = x + 'px'; n.style.top = y + 'px';
      n.innerHTML = `<div class="h" style="box-shadow:inset 3px 0 0 ${corE[k]}">${ic} <span></span></div><div class="b"><span class="d"></span></div>`;
      n.querySelector('.h span').textContent = nome; n.querySelector('.d').textContent = this.descEstado(k, E);
      const id = k === 'comeco' ? 'tournament_theme' : M.resolver(E.musica === undefined ? '@batalha' : E.musica, { batalha: 'tournament_theme', tela: k === 'vitoria' || k === 'derrota' ? k : null });
      if (id) { const cv = this.canvas(146, 20); n.querySelector('.b').appendChild(cv); const k2 = M.cfgMusica(id, this.ed); const mk = E.marcador && k2.marcadores ? k2.marcadores[E.marcador] : null; this.picos(id, p => { const d = this._dur[id] || 1; const de = k === 'comeco' ? 0 : mk != null ? mk / d : k === 'luta' || k === 'perigo' ? 0.1 : 0; this.desenharOnda(cv, p, de, Math.min(1, de + (k === 'comeco' ? 0.04 : 0.25)), corE[k]); }); }
      n.onclick = () => { if (k === 'comeco') { this.selMusica = 'tournament_theme'; this.mostrar('musica'); return; } this.selLuta = { tipo: 'estado', id: k }; this.vLuta(); };
      grafo.appendChild(n);
    });
    // simulador
    const sim = this.el('div', 'es-tri-sim');
    const lin = this.el('div', 'lin');
    const bS = this.txt('button', 'es-tri-bt', this.M.luta.b && this.M.luta.b._sim ? '⏹ Parar' : '▶ Simular uma luta');
    const musB = this.select(this.opcoesMusica().filter(o => o[0]), this._simMus || 'tournament_theme', v => { this._simMus = v; });
    musB.title = 'Música da batalha na simulação';
    const ev = this.chips([['luta', 'Luta'], ['perigo', 'Vida baixa'], ['sparking', 'Fúria cheia'], ['supremo', 'Supremo'], ['vitoria', 'Vitória'], ['derrota', 'Derrota']], this.M.luta.b && this.M.luta.b._sim ? this.M.luta.estado : null, (v) => this.simular(v));
    lin.append(bS, musB, ev, this.txt('span', 'info', 'clique para disparar o evento e ouvir a troca'));
    const tl = this.el('div', 'es-tri-lt'); sim.append(lin, tl); meio.appendChild(sim);
    bS.onclick = () => { if (this.M.luta.b && this.M.luta.b._sim) { this.M.luta.parar(); this.M.parar(0.6); this.vLuta(); } else this.simular('luta', true); };
    this.desenharLinhaSim(tl);
    if (sel.tipo === 'estado') this.inspEstado(sel.id); else this.inspTrans(sel.de, sel.para);
    this.status('A luta muda de estado sozinha: Perigo quando um herói fica com pouca vida, Sparking com a Fúria cheia, Supremo durante a cena dele, e Vitória/Derrota no fim.');
  },
  simular(estado, comeco) {
    const M = this.M;
    if (comeco || !(M.luta.b && M.luta.b._sim)) {
      M.pararJa();
      const id = this._simMus || 'tournament_theme';
      M.tocar(id, { fade: 0.3 });
      M.luta.iniciar({ _sim: true, def: { musica: id }, heroes: [] });
      M.luta.ativo = true;
      this._simIni = performance.now() / 1000;
      M.luta.aoMudar = () => { if (this.vista === 'luta') { this.vLuta(); } };
    }
    if (estado && estado !== 'luta' || (estado === 'luta' && M.luta.estado !== 'luta')) { M.luta._fim = false; M.luta.ir(estado, { forcar: true }); }
    if (this.vista === 'luta') this.vLuta();
    clearInterval(this._simI); this._simI = setInterval(() => { if (this.vista !== 'luta' || !(M.luta.b && M.luta.b._sim)) { clearInterval(this._simI); return; } const tl = this.raiz && this.raiz.querySelector('.es-tri-lt'); if (tl) this.desenharLinhaSim(tl); }, 500);
  },
  desenharLinhaSim(tl) {
    const M = this.M, h = M.luta.b && M.luta.b._sim ? M.luta.historico : [];
    tl.innerHTML = '';
    if (!h.length) { tl.appendChild(this.txt('div', 'es-tri-dica', 'Nada tocado ainda. ▶ Simular começa a luta com a música escolhida; os botões disparam os eventos.')); return; }
    const t0 = h[0].t, agora = performance.now() / 1000, tot = Math.max(10, agora - t0);
    const corE = { luta: '#f2c14e', perigo: '#ff7a5c', sparking: '#ffe27a', supremo: '#ff9d3a', vitoria: '#7fd88f', derrota: '#a9aec2' };
    const nomes = Object.fromEntries(M.ESTADOS.map(e => [e[0], e[1]]));
    h.forEach((x, i) => {
      const fim = h[i + 1] ? h[i + 1].t : agora;
      const b = this.txt('div', 'bl', nomes[x.estado] || x.estado);
      b.style.left = ((x.t - t0) / tot * 100) + '%'; b.style.width = Math.max(0.5, (fim - x.t) / tot * 100) + '%'; b.style.background = corE[x.estado] || '#888';
      tl.appendChild(b);
    });
    const pend = M.luta._pendente; if (pend) tl.appendChild(this.txt('div', 'es-tri-dica pend', '⏳ esperando o compasso para ir a ' + (nomes[pend] || pend) + '…'));
  },
  inspEstado(k) {
    const M = this.M, L = M.cfgLuta(this.ed), E = L.estados[k], d = this.raiz.querySelector('.es-tri-dir'); d.innerHTML = '';
    const nome = (M.ESTADOS.find(e => e[0] === k) || [])[1];
    d.appendChild(this.txt('h3', '', 'Inspetor · ' + nome));
    const set = (key, v) => { const e = this.estadoEd(k), p = (M.PADRAO_LUTA.estados[k] || {})[key]; if (v === undefined || v === null || v === '' || JSON.stringify(v) === JSON.stringify(p)) { if (p !== undefined && (v === null || v === '')) e[key] = null; else delete e[key]; } else e[key] = v; this.mudou(); this.vLuta(); };
    const s1 = this.sec('🎵 O que toca', d);
    const ops = [['@batalha', 'A música da batalha']].concat(k === 'vitoria' || k === 'derrota' ? [['@tela', 'A da tela ' + nome + ' (🖥)']] : []).concat(this.opcoesMusica());
    this.linha('Música', this.select(ops, E.musica === undefined ? '@batalha' : (E.musica || ''), v => set('musica', v === '' ? null : v)), s1);
    const id = M.resolver(E.musica === undefined ? '@batalha' : E.musica, { batalha: 'tournament_theme', tela: k === 'vitoria' || k === 'derrota' ? k : null });
    const mks = id ? Object.keys(M.cfgMusica(id, this.ed).marcadores || {}) : [];
    this.linha('Começar em', this.select([['', 'onde a transição mandar']].concat(['climax'].concat(mks.filter(m => m !== 'climax')).map(m => [m, m === 'climax' ? '🔥 Clímax' : '🏷 ' + m])), E.marcador || '', v => set('marcador', v || null)), s1, 'Marcadores da música (🎞 Ajuste das músicas)');
    this.linha('Velocidade', this.faixa(Math.round((+E.taxa || 1) * 100), 85, 125, 1, v => v + '%', (v, vivo) => { if (!vivo) set('taxa', v / 100); }), s1);
    this.linha('Volume', this.faixa(E.volume != null ? +E.volume : 100, 0, 150, 5, v => v + '%', (v, vivo) => { if (!vivo) set('volume', v); }), s1);
    const s2 = this.sec('⚡ Quando entra', d);
    if (k === 'perigo') {
      this.linha('Vida abaixo de', this.faixa(+E.limite || 30, 5, 80, 5, v => v + '%', (v, vivo) => { if (!vivo) set('limite', v); }), s2, 'Quando a vida de um herói fica abaixo disso');
      this.linha('Volta acima de', this.faixa(+E.volta || 40, 10, 95, 5, v => v + '%', (v, vivo) => { if (!vivo) set('volta', v); }), s2, 'Volta para Luta quando todos passam disso');
    } else s2.appendChild(this.txt('div', 'es-tri-dica', { luta: 'É o estado normal: começa com a luta e volta para ele quando os outros acabam.', sparking: 'Quando a Fúria de um herói enche (Sparking). Volta quando ele usa ou a Fúria baixa.', supremo: 'Enquanto alguém está soltando o Supremo (durante a cena dele).', vitoria: 'No fim da luta, quando os heróis vencem.', derrota: 'No fim da luta, quando os heróis perdem.' }[k]));
    if (k !== 'luta') s2.appendChild(this.check(E.desligado, 'Desligar este estado (a música não muda para ele)', v => set('desligado', v || undefined)));
    const b = this.el('div', 'es-tri-bts'); const pad = this.txt('button', 'es-tri-bt', '↺ Padrão deste estado'); pad.onclick = () => { if (this.ed.luta && this.ed.luta.estados) delete this.ed.luta.estados[k]; this.mudou(); this.vLuta(); }; b.appendChild(pad); d.appendChild(b);
  },
  inspTrans(de, para) {
    const M = this.M, d = this.raiz.querySelector('.es-tri-dir'); d.innerHTML = '';
    const nomes = Object.fromEntries(M.ESTADOS.map(e => [e[0], e[1]]));
    d.appendChild(this.txt('h3', '', 'Inspetor · ' + nomes[de] + ' → ' + nomes[para]));
    const t = M.luta.transicao(de, para);
    const set = (k, v) => {
      const L = this.lutaEd();
      if (!L.transicoes) L.transicoes = M.cfgLuta(this.ed).transicoes.map(x => Object.assign({}, x));
      let x = L.transicoes.find(y => y.de === de && y.para === para);
      if (!x) { x = Object.assign({}, t, { de, para }); L.transicoes.unshift(x); }
      x[k] = v; this.mudou(); this.vLuta();
    };
    const s0 = this.sec('⚡ Quando muda', d);
    s0.appendChild(this.txt('div', 'es-tri-dica', para === 'perigo' ? 'Quando a vida de um herói fica abaixo do limite (clique na caixa “Perigo” para mudar o limite).' : para === 'luta' ? 'Quando o motivo do estado ' + nomes[de] + ' acaba.' : 'Clique na caixa “' + nomes[para] + '” para ver quando ele começa.'));
    const s1 = this.sec('🎚 Como muda', d);
    this.linha('Sair da atual', this.chips([['hora', 'Na hora'], ['tempo', 'Próximo tempo'], ['compasso', 'Próximo compasso'], ['fim', 'No fim do trecho']], t.sair, v => set('sair', v)), s1, 'Espera a música chegar nesse ponto antes de trocar (o tempo vem do ritmo da música, em 🎞)');
    this.linha('Entrar na nova', this.chips([['inicio', 'Do começo / marcador'], ['mesma', 'Mesma posição'], ['parou', 'Onde parou']], t.entrar, v => set('entrar', v)), s1);
    this.linha('Passagem', this.chips([['cruzada', 'Cruzada'], ['saida', 'Só fade de saída'], ['entrada', 'Só fade de entrada'], ['seca', 'Seca']], t.passagem, v => set('passagem', v)), s1);
    this.linha('Duração', this.faixa(+t.dur || 0, 0, 4, 0.25, v => (v === 1 ? '1 compasso' : String(v).replace('.', ',') + ' compassos'), (v, vivo) => { if (!vivo) set('dur', v); }), s1);
    const ouvir = this.txt('button', 'es-tri-bt', '▶ Ouvir esta troca'); ouvir.onclick = () => { this.simular(de, true); setTimeout(() => this.simular(para), 2500); };
    const pad = this.txt('button', 'es-tri-bt', '↺ Padrão'); pad.onclick = () => { const L = this.lutaEd(); if (L.transicoes) { L.transicoes = L.transicoes.filter(y => !(y.de === de && y.para === para)); const P = M.PADRAO_LUTA.transicoes; if (JSON.stringify(L.transicoes) === JSON.stringify(P)) delete L.transicoes; } this.mudou(); this.vLuta(); };
    const b = this.el('div', 'es-tri-bts'); b.append(ouvir, pad); d.appendChild(b);
    d.appendChild(this.txt('div', 'es-tri-dica', 'Vale para todas as batalhas. As trocas usam o ritmo (BPM) da música — marque em 🎞 Ajuste das músicas.'));
  },
  status(t) { const s = document.getElementById('es-status'); const m = s && s.querySelector('.es-status-dica'); if (m) m.textContent = t; this._st = t; if (this.raiz) { let e = this.raiz.querySelector('.es-tri-rodape'); if (!e) { e = this.el('div', 'es-tri-rodape'); this.raiz.appendChild(e); } e.textContent = t; } },
};
