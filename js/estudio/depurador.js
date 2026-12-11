// Estúdio — 🐞 depurador da batalha (11/12, como o depurador do Godot) no "Testar na batalha" e no "Testar controles":
// ⏸ pausar, ⏭ avançar um quadro, câmera lenta (¼×, ½×, 1×) e um painel com o estado de cada lutador (vida, ki, Fúria,
// escudos, buffs, forma, animação e quadro), os últimos eventos da luta (contatos, regras, anéis…) e o porquê da última
// escolha da IA (FF.AI.explicar). Aparece sozinho quando o palco entra em modo batalha; some e solta o tempo no fim.
window.FF = window.FF || {};

FF.EstudioDepurador = {
  ligar(G) {
    if (this.G) return;
    this.G = G;
    const wrap = G.cv && G.cv.parentElement;
    if (!wrap) return;
    const E = FF.Estudio;
    const p = this.painel = E.el('div', 'es-depurador');
    p.hidden = true;
    const barra = E.el('div', 'es-dep-barra');
    this.btPausa = E.botao('⏸', () => this.pausar(!FF.Clock.pausado), 'Pausar / continuar a luta (P)');
    const btQuadro = E.botao('⏭', () => { if (!FF.Clock.pausado) this.pausar(true); FF.Clock.passos = 1; setTimeout(() => this.atualizar(), 60); }, 'Avançar um quadro (com a luta pausada) (.)');
    this.selLento = document.createElement('select');
    [['1', '1×'], ['0.5', '½×'], ['0.25', '¼×'], ['0.1', '⅒×']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; this.selLento.appendChild(o); });
    this.selLento.title = 'Câmera lenta';
    this.selLento.onchange = () => { FF.Clock.lento = +this.selLento.value; };
    const btMin = E.botao('–', () => { this.mini = !this.mini; p.classList.toggle('mini', this.mini); btMin.textContent = this.mini ? '＋' : '–'; }, 'Encolher / mostrar o painel');
    barra.append(E.el('b', '', '🐞 Depurador'), this.btPausa, btQuadro, this.selLento, btMin);
    this.corpo = E.el('div', 'es-dep-corpo');
    this.secT = E.el('div', 'es-dep-t'); this.secLut = E.el('div');
    const d1 = E.el('details', 'es-dep-sec'); d1.dataset.sempreAberto = '1'; d1.open = true; d1.appendChild(E.el('summary', '', '📜 Eventos da luta')); this.secEv = E.el('ul'); d1.appendChild(this.secEv);
    const d2 = E.el('details', 'es-dep-sec'); d2.dataset.sempreAberto = '1'; d2.appendChild(E.el('summary', '', '🤖 Por que a IA escolheu')); this.secIA = E.el('p'); d2.appendChild(this.secIA);
    this.corpo.append(this.secT, this.secLut, d1, d2);
    p.append(barra, this.corpo);
    wrap.appendChild(p);
    window.addEventListener('keydown', (e) => {
      if (p.hidden || E.digitando && E.digitando(e)) return;
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); this.pausar(!FF.Clock.pausado); }
      else if (e.key === '.') { e.preventDefault(); if (!FF.Clock.pausado) this.pausar(true); FF.Clock.passos = 1; }
    });
    setInterval(() => this.vigiar(), 200);
  },
  pausar(v) {
    FF.Clock.pausado = !!v;
    this.btPausa.textContent = v ? '▶' : '⏸';
    this.btPausa.classList.toggle('es-bt-ouro', !!v);
    this.atualizar();
  },
  vigiar() {
    const P = this.G && this.G.palco;
    const ativo = !!(P && P.modo === 'batalha' && P._b);
    if (!ativo) {
      if (!this.painel.hidden) {   // a luta de teste acabou: solta o tempo
        this.painel.hidden = true;
        FF.Clock.pausado = false; FF.Clock.passos = 0; FF.Clock.lento = 1; this.selLento.value = '1';
        this.btPausa.textContent = '⏸'; this.btPausa.classList.remove('es-bt-ouro');
      }
      return;
    }
    this.painel.hidden = false;
    if (!FF.Clock.pausado || this._ultimoT !== FF.Clock.t) this.atualizar();
  },
  linhaLutador(f) {
    const pct = (a, b) => Math.round(100 * a / Math.max(1, b));
    const buffs = Object.values(f.buffs || {}).map(b => (b.nome || b.id) + (b.turnos != null ? ' (' + b.turnos + ')' : '')).join(', ');
    const anim = f.anim ? (f.anim.name || '?') + ' #' + (f.anim.i != null ? f.anim.i : '?') : '—';
    return '<div class="es-dep-lut' + (f.ko ? ' ko' : '') + '"><b>' + (f.isHero ? '🟦 ' : '🟥 ') + this.esc(f.nome || f.id) + '</b> <small>' + this.esc(f.formId || (f.form && f.form.nome) || '') + '</small>' +
      '<div class="es-dep-barras"><span>❤ ' + Math.round(f.hp) + '/' + f.hpMax + ' (' + pct(f.hp, f.hpMax) + '%)</span><span>⚡ ' + Math.round(f.ki) + '/' + (f.kiMax || 100) + '</span><span>🔥 ' + Math.round(f.rage || 0) + '%</span>' +
      (f.escudosMax ? '<span>🛡 ' + f.escudos + '/' + f.escudosMax + '</span>' : '') + (f.atordoado ? '<span>💫 ' + f.atordoado + '</span>' : '') + (f.ko ? '<span>💀 KO</span>' : '') + '</div>' +
      '<div class="es-dep-sub">🎬 ' + this.esc(anim) + (buffs ? ' · ✨ ' + this.esc(buffs) : '') + ' · x ' + Math.round(f.x) + '</div></div>';
  },
  esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]); },
  atualizar() {
    const b = this.G && this.G.palco && this.G.palco._b;
    if (!b || this.mini) return;
    this._ultimoT = FF.Clock.t;
    const ev = (b.eventos || []).slice(-12).reverse().map(e => {
      const resto = Object.entries(e).filter(([k]) => !['t', 'tipo', 'log'].includes(k)).map(([k, v]) => k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join(' · ');
      return '<li><code>' + e.t.toFixed(2) + '</code> <b>' + this.esc(e.tipo) + '</b> ' + this.esc(resto).slice(0, 140) + '</li>';
    }).join('');
    const ia = FF.AI && FF.AI.ultimo ? this.esc(FF.AI.explicar(FF.AI.ultimo)).replace(/\n/g, '<br>') : 'Nenhuma escolha da IA nesta luta.';
    this.secT.innerHTML = '⏱ ' + FF.Clock.t.toFixed(2) + ' s' + (FF.Clock.pausado ? ' · <b>PAUSADO</b>' : '') + (FF.Clock.lento !== 1 ? ' · lento ' + FF.Clock.lento + '×' : '');
    this.secLut.innerHTML = (b.all || []).map(f => this.linhaLutador(f)).join('');
    this.secEv.innerHTML = ev || '<li>—</li>';
    this.secIA.innerHTML = ia;
  },
};
