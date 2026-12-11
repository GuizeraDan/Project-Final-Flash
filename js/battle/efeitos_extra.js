// Efeitos do motor que vieram da comparação com Godot/Construct (11/12):
//  📈 FF.Curvas      — curvas de suavização (linear, suave, entrar, sair, elástico, salto, "voltar")
//  🔑 FF.Chaves      — pontos-chave ao longo de um clipe (efeito, camada): escala, transparência, giro e deslocamento
//                      c.chaves = [{t: s desde o começo do clipe, escala? (× tamanho do clipe), alpha? (0–1), rot? (graus a mais),
//                      dx?/dy? (px a mais)}], c.curva = curva entre os pontos — o mesmo jeito das chaves das camadas (cena.js)
//  ✨ FF.Particulas  — emissor de partículas (clipe "particulas" na trilha de efeitos): quantidade por segundo, vida,
//                      velocidade, direção/abertura, gravidade, tamanho, cor, forma (ponto/quadrado/faísca/estrela ou
//                      uma animação do acervo), mistura aditiva, seguir o lutador. Sorteio com semente (o palco do
//                      Estúdio é determinístico: voltar no tempo mostra as mesmas partículas).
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

FF.Particulas = {
  FORMAS: [['ponto', 'Ponto redondo'], ['quadrado', 'Quadradinho (pixel)'], ['faisca', 'Faísca (risco na direção)'], ['estrela', 'Estrela de brilho'], ['sprite', 'Animação do acervo']],
  PADRAO: { qtd: 40, vida: 0.6, vel: 260, velVar: 0.4, dir: 90, abertura: 60, gravidade: 500, tam: 5, tamFim: 1, cor: 45, corLuz: 60, corSat: 100, alpha: 1, forma: 'faisca', area: 6, rajada: 0 },
  // sorteio com semente (mulberry32): o mesmo clipe solta as mesmas partículas sempre
  rng(semente) {
    let a = semente >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  },
  semente(txt) { let h = 2166136261; for (const ch of String(txt || 'p')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; },
  num(v, d) { return v == null || v === '' || !isFinite(+v) ? d : +v; },

  // cria o emissor e põe na lista de efeitos da batalha (b.fxList); x/y/dir/kp vêm do posEfeito do clipe
  criar(b, c, P, f) {
    const N = (k) => this.num(c[k], this.PADRAO[k]);
    const kp = (P.kp || 1) * (b.scale || 1) / 2.5;
    const em = {
      c, x: P.x, y: P.y, dir: P.dir || 1, kp, lista: [], t: 0, dur: Math.max(0.05, this.num(c.d, 1)), acum: 0, atras: !!c.atras, ordem: c.ordem,
      rnd: this.rng(this.semente(c.id || JSON.stringify([c.t, c.qtd, c.cor]))), mistura: c.mistura || (c.aditivo === false ? null : 'aditivo'),
      segue: c.seguir && f ? { f, x0: f.x, y0: f.y, ex: P.x, ey: P.y } : null,
      qtd: Math.max(0, N('qtd')), vida: Math.max(0.05, N('vida')), vel: N('vel'), velVar: Math.max(0, Math.min(1, N('velVar'))), ang: N('dir'), abertura: Math.max(0, N('abertura')),
      grav: N('gravidade'), tam: Math.max(0.5, N('tam')), tamFim: Math.max(0, N('tamFim')), alpha: Math.max(0, Math.min(1, N('alpha'))), area: Math.max(0, N('area')), rajada: Math.max(0, N('rajada')),
      forma: c.forma || this.PADRAO.forma, cor: N('cor'), luz: N('corLuz'), sat: N('corSat'),
    };
    // a animação do acervo (forma "sprite")
    if (em.forma === 'sprite' && c.fx) {
      em.set = b.fxSet ? b.fxSet(c.fx, c.sprite) : null;
      em.anim = em.set && em.set.anim(c.fx);
      if (!em.anim) em.forma = 'ponto';
    }
    em.cssCor = (l) => 'hsl(' + em.cor + ',' + em.sat + '%,' + l + '%)';
    // interface que a batalha espera de um efeito: a.update(dt), a.done; desenhar(ctx)
    em.a = { done: false, update: (dt) => this.passo(em, dt), frame: () => null };
    em.desenhar = (ctx) => this.desenhar(em, ctx);
    if (em.rajada > 0) for (let i = 0; i < em.rajada; i++) this.nascer(em);
    b.fxList.push(em);
    return em;
  },
  nascer(em) {
    const r = em.rnd;
    const ang0 = (em.ang + (r() - 0.5) * em.abertura) * Math.PI / 180;
    // a direção vale para quem solta da esquerda; do outro lado espelha (como os efeitos)
    const vx = Math.cos(ang0) * em.dir, vy = -Math.sin(ang0);
    const v = em.vel * (1 - em.velVar * r()) * em.kp;
    const ox = (r() - 0.5) * 2 * em.area * em.kp, oy = (r() - 0.5) * 2 * em.area * em.kp;
    em.lista.push({ x: em.x + ox, y: em.y + oy, vx: vx * v, vy: vy * v, t: 0, vida: em.vida * (0.7 + 0.6 * r()), giro: r() * 360, quadro: Math.floor(r() * 997) });
  },
  passo(em, dt) {
    em.t += dt;
    if (em.segue) { const s = em.segue; const nx = s.ex + (s.f.x - s.x0), ny = s.ey + (s.f.y - s.y0); const ddx = nx - em.x, ddy = ny - em.y; em.x = nx; em.y = ny; if (em.c.levarJunto) em.lista.forEach(p => { p.x += ddx; p.y += ddy; }); }
    if (em.t < em.dur && em.qtd > 0) {
      em.acum += em.qtd * dt;
      let n = Math.floor(em.acum); em.acum -= n;
      n = Math.min(n, 400);
      while (n-- > 0) this.nascer(em);
    }
    const g = em.grav * em.kp;
    for (const p of em.lista) { p.t += dt; p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    em.lista = em.lista.filter(p => p.t < p.vida);
    if (em.lista.length > 1500) em.lista.splice(0, em.lista.length - 1500);
    em.a.done = em.t >= em.dur && !em.lista.length;
  },
  desenhar(em, ctx) {
    if (!em.lista.length) return;
    ctx.save();
    for (const p of em.lista) {
      const k = Math.min(1, p.t / p.vida);
      const tam = (em.tam + (em.tamFim - em.tam) * k) * em.kp;
      const a = em.alpha * (1 - k * k);
      if (a <= 0.01 || tam <= 0.05) continue;
      ctx.globalAlpha = a;
      const luz = em.luz + (100 - em.luz) * Math.max(0, 0.6 - k) * 0.6;   // nasce mais claro
      switch (em.forma) {
        case 'quadrado': ctx.fillStyle = em.cssCor(luz); ctx.fillRect(Math.round(p.x - tam / 2), Math.round(p.y - tam / 2), Math.max(1, Math.round(tam)), Math.max(1, Math.round(tam))); break;
        case 'faisca': {
          const v = Math.hypot(p.vx, p.vy) || 1, comp = Math.max(tam * 2, Math.min(60 * em.kp, v * 0.045));
          ctx.strokeStyle = em.cssCor(luz); ctx.lineWidth = Math.max(1, tam * 0.6); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * comp, p.y - p.vy / v * comp); ctx.stroke(); break;
        }
        case 'estrela': {
          ctx.fillStyle = em.cssCor(luz); ctx.beginPath();
          for (let i = 0; i < 8; i++) { const rr = i % 2 ? tam * 0.35 : tam * 1.4, an = i * Math.PI / 4 + p.giro * Math.PI / 180; ctx.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); }
          ctx.closePath(); ctx.fill(); break;
        }
        case 'sprite': {
          if (em.anim && em.anim.frames.length) {
            const fr = em.anim.frames[(p.quadro + Math.floor(p.t * (em.anim.fps || 12))) % em.anim.frames.length];
            FF.drawFrame(ctx, em.set, fr, p.x, p.y, tam / 5 * (em.set.def.escala || 1), em.dir < 0, { alpha: a });
          }
          break;
        }
        default: ctx.fillStyle = em.cssCor(luz); ctx.beginPath(); ctx.arc(p.x, p.y, tam / 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  },
};
