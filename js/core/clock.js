// Relógio do jogo: tempo escalável (hitstop, câmera lenta) e esperas por tempo de jogo.
window.FF = window.FF || {};

FF.Clock = {
  t: 0,          // tempo de jogo (s)
  scale: 1,
  freeze: 0,     // hitstop restante (tempo real)
  waits: [],

  pausado: false,      // menu de pausa aberto: o tempo de jogo para
  passos: 0,           // 🐞 depurador do Estúdio: com o tempo parado, avança só N quadros
  lento: 1,            // 🐞 depurador do Estúdio: câmera lenta (¼×, ½×)
  velocidade: 1,       // velocidade da batalha escolhida nas opções (1×, 1,5×, 2×)

  // 065/066 — contrato de tempo (docs/TEMPO.md):
  //  · tempo real = performance.now(); tempo de jogo = FF.Clock.t (escala com a velocidade 1×/1,5×/2× e com "scale";
  //    para no hitstop/freeze e na pausa). A guarda e o crítico são julgados no TEMPO DE JOGO: acelerar a batalha encurta
  //    a janela real na mesma proporção (decisão consciente: a janela acompanha a animação que o jogador vê).
  //  · o toque é medido quando o evento CHEGA (event.timeStamp), não no próximo quadro desenhado: agora(instante)
  //    interpola o tempo de jogo entre o último tick e o instante do evento (queda de FPS não atrasa o toque).
  _real: 0, _congelado: false,
  agora(instanteReal) {
    if (this.pausado || this._congelado || !this._real) return this.t;
    const r = instanteReal != null ? instanteReal : (typeof performance !== 'undefined' ? performance.now() : 0);
    const dt = Math.max(0, Math.min(0.25, (r - this._real) / 1000)) * this.velocidade * this.scale;
    return this.t + dt;
  },
  tick(realDt) {
    this._real = typeof performance !== 'undefined' ? performance.now() : 0;
    if (this.pausado) { if (this.passos > 0) { this.passos--; realDt = Math.min(realDt, 1 / 60); } else return 0; }
    realDt *= this.velocidade * (this.lento || 1);
    this._congelado = this.freeze > 0;
    if (this.freeze > 0) {
      this.freeze -= realDt;
      return 0;
    }
    const dt = realDt * this.scale;
    this.t += dt;
    if (this.waits.length) {
      const now = this.t;
      const due = this.waits.filter(w => w.at <= now);
      if (due.length) {
        this.waits = this.waits.filter(w => w.at > now);
        due.forEach(w => w.res());
      }
    }
    return dt;
  },

  wait(sec) {
    return new Promise(res => this.waits.push({ at: this.t + Math.max(0, sec), res }));
  },

  hitstop(sec) { this.freeze = Math.max(this.freeze, sec); },
};
