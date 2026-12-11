// Efeitos do motor que vieram da comparação com Godot/Construct (11/12):
//  📈 FF.Curvas      — curvas de suavização (linear, suave, entrar, sair, elástico, salto, "voltar")
//  🔑 FF.Chaves      — pontos-chave ao longo de um clipe (efeito, camada): escala, transparência, giro e deslocamento
//                      c.chaves = [{t: s desde o começo do clipe, escala? (× tamanho do clipe), alpha? (0–1), rot? (graus a mais),
//                      dx?/dy? (px a mais)}], c.curva = curva entre os pontos — o mesmo jeito das chaves das camadas (cena.js)
//  ➕ mistura "aditivo" (c.mistura): o desenho SOMA luz (raios, auras, brilhos) — aplicado em battle.draw (desenharFx).
window.FF = window.FF || {};

FF.Curvas = {
  NOMES: [['linear', 'Linear (constante)'], ['suave', 'Suave (entra e sai devagar)'], ['entrar', 'Começa devagar, acelera'], ['sair', 'Começa rápido, freia'],
    ['elastico', 'Elástico (passa e volta)'], ['salto', 'Quique no fim'], ['voltar', 'Recua antes de ir']],
  aplicar(nome, k) {
    k = Math.max(0, Math.min(1, k));
    switch (nome) {
      case 'linear': return k;
      case 'entrar': return k * k * k;
      case 'sair': return 1 - Math.pow(1 - k, 3);
      case 'elastico': return k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
      case 'salto': {
        const n = 7.5625, d = 2.75; let x = k;
        if (x < 1 / d) return n * x * x;
        if (x < 2 / d) { x -= 1.5 / d; return n * x * x + 0.75; }
        if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + 0.9375; }
        x -= 2.625 / d; return n * x * x + 0.984375;
      }
      case 'voltar': { const s = 1.70158; return (s + 1) * k * k * k - s * k * k; }
      default: return k * k * (3 - 2 * k);   // suave
    }
  },
};

FF.Chaves = {
  CAMPOS: { escala: 1, alpha: 1, rot: 0, dx: 0, dy: 0 },
  // valores no instante p (s desde o começo do clipe); pontos fora de ordem são ordenados; campo ausente = repete o anterior
  valor(chaves, curva, p) {
    const l = (chaves || []).filter(k => k && isFinite(k.t)).slice().sort((a, b) => a.t - b.t);
    const out = Object.assign({}, this.CAMPOS);
    if (!l.length) return out;
    // completa cada ponto com o valor do anterior (ou o padrão)
    const cheio = []; let ant = Object.assign({}, this.CAMPOS);
    for (const k of l) { const v = Object.assign({}, ant); for (const n in this.CAMPOS) if (k[n] != null && k[n] !== '' && isFinite(+k[n])) v[n] = +k[n]; v.p = Math.max(0, +k.t); cheio.push(v); ant = v; }
    if (p <= cheio[0].p) return Object.assign(out, cheio[0]);
    const u = cheio[cheio.length - 1];
    if (p >= u.p) return Object.assign(out, u);
    for (let i = 0; i < cheio.length - 1; i++) {
      const a = cheio[i], b = cheio[i + 1];
      if (p >= a.p && p <= b.p) {
        const e = FF.Curvas.aplicar(curva || 'suave', b.p > a.p ? (p - a.p) / (b.p - a.p) : 1);
        for (const n in this.CAMPOS) out[n] = a[n] + (b[n] - a[n]) * e;
        return out;
      }
    }
    return out;
  },
  // valores agora para um efeito vivo (e.chaves, e.curva, e.t0 = instante em que nasceu)
  agora(e) {
    if (!e || !e.chaves || !e.chaves.length) return null;
    return this.valor(e.chaves, e.curva, (FF.Clock && FF.Clock.t) - (e.t0 || 0));
  },
};
