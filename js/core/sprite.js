// Conjuntos de sprites (atlas + animações) e o animador por quadros.
// Quadro: [atlas, x, y, w, h, ox, oy, dur, pontos?]
window.FF = window.FF || {};

FF.SpriteSet = class {
  constructor(def, images) {
    this.def = def;
    this.images = images;
  }
  // Cada forma monta seu conjunto sem alterar os sprites compartilhados com outros lutadores.
  static daForma(forma) {
    const base = FF.Assets.sprites[forma.sprite];
    if (!base) return null;
    const derivadas = Object.entries(forma.animsDerivadas || {});
    const biblioteca = Object.entries(forma.animsBiblioteca || {});
    if (!derivadas.length && !biblioteca.length) return base;

    const anims = { ...base.def.anims };
    const set = new FF.SpriteSet({ ...base.def, anims }, base.images.slice());
    for (const [nome, dados] of derivadas) {
      const origem = dados && set.anim(dados.de);
      if (set.has(nome) || !origem?.frames.length) continue;
      anims[nome] = { fps: dados.fps || 0, loop: !!dados.loop, repeatTo: 0, pingpong: false,
        frames: (dados.quadros || [0]).map(i => origem.frames[Math.min(i, origem.frames.length - 1)]) };
    }
    const indices = new Map();
    set.atlasBiblioteca = {};
    for (const [acao, escolha] of biblioteca) {
      const origem = escolha && FF.Assets.sprites[escolha.sprite];
      const anim = origem?.anim(escolha.anim);
      if (!anim?.frames.length) continue;
      const quadros = anim.frames.map(quadro => {
        const chave = escolha.sprite + '|' + quadro[0];
        if (!indices.has(chave)) {
          indices.set(chave, set.images.length);
          set.atlasBiblioteca[set.images.length] = { chave, espelhar: origem.espelhar(quadro) };
          set.images.push(origem.images[quadro[0]]);
        }
        return [indices.get(chave), ...quadro.slice(1)];
      });
      anims['@biblioteca:' + acao] = { ...anim, frames: quadros };
    }
    return set;
  }

  static spritesDaForma(forma) {
    return [forma.sprite, ...Object.values(forma.animsBiblioteca || {}).map(a => a?.sprite)].filter(Boolean);
  }
  // sprites das animações próprias dos buffs (buff.animsBiblioteca), para carregar antes da luta
  static spritesDosBuffs(def) {
    return Object.values((def && def.buffs) || {}).flatMap(b => Object.values(b.animsBiblioteca || {}).map(a => a?.sprite)).filter(Boolean);
  }

  espelhar(quadro) {
    return this.atlasBiblioteca?.[quadro?.[0]]?.espelhar ?? !!this.def.espelhar;
  }

  chaveQuadro(quadro) {
    const atlas = this.atlasBiblioteca?.[quadro[0]];
    return atlas ? '@biblioteca:' + atlas.chave + '|' + quadro.slice(1, 5).join(',') :
      this.def.id + '|' + quadro.slice(0, 5).join(',');
  }
  // 077: nome antigo de uma animação renomeada no Estúdio continua achando a animação (edicoes.aliasAnim[sprite])
  anim(name) { return this.def.anims[name] || (this.def.alias && this.def.alias[name] && this.def.anims[this.def.alias[name]]); }
  has(name) { return !!this.anim(name); }
};

FF.Animator = class {
  constructor(set) {
    this.set = set;
    this.a = null;
    this.name = null;
  }

  // opts: fps, loop, hold (segura o 1º quadro N segundos), onFrame(i)
  play(name, opts = {}) {
    const a = this.set.anim(name);
    if (!a) {
      console.warn('[FF] animação inexistente:', name);
      return Promise.resolve();
    }
    this.a = a;
    this.name = name;
    this.i = 0;
    this.t = 0;
    this.fps = opts.fps != null ? opts.fps : a.fps;
    if (!this.fps && a.frames.length > 1) this.fps = 10; // anims "manuais" do Construct
    this.loop = opts.loop != null ? opts.loop : a.loop;
    this.hold = opts.hold || 0;
    this.onFrame = opts.onFrame || null;
    this.done = false;
    this.ended = new Promise(r => (this._end = r));
    // com "hold", o 1º quadro só "acontece" (eventos do quadro 0) quando a espera acabar
    if (this.onFrame && !(this.hold > 0)) this.onFrame(0);
    if (!this.loop && a.frames.length === 1 && !this.fps) { if (this.onFrame && this.hold > 0) this.onFrame(0); this.done = true; this._end(); }
    return this.ended;
  }

  frameDur(i) {
    const f = this.a.frames[i];
    return this.fps > 0 ? (f[7] || 1) / this.fps : Infinity;
  }

  // Tempo (s) desde o início até o quadro k começar (inclui "hold").
  timeToFrame(k) {
    let t = this.hold;
    for (let i = 0; i < k; i++) t += this.frameDur(i);
    return t;
  }

  totalTime() { return this.timeToFrame(this.a.frames.length); }

  update(dt) {
    if (!this.a || this.done) return;
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold > 0) return;
      dt = -this.hold;
      this.hold = 0;
      if (this.onFrame && this.i === 0) this.onFrame(0);
    }
    this.t += dt;
    let guard = 0;
    while (this.t >= this.frameDur(this.i) && guard++ < 100) {
      this.t -= this.frameDur(this.i);
      if (this.i + 1 < this.a.frames.length) {
        this.i++;
        if (this.onFrame) this.onFrame(this.i);
      } else if (this.loop) {
        this.i = this.a.repeatTo || 0;
        if (this.onFrame) this.onFrame(this.i);
      } else {
        this.done = true;
        this._end();
        break;
      }
    }
  }

  frame() { return this.a ? this.a.frames[this.i] : null; }
};

// Desenho de um quadro com origem (hotspot), espelhamento e tinta opcional.
// RECOLORIR (buff com "recolorir": {"anims": [...], "cor": "vermelho"}): troca a cor da aura desenhada nos quadros
// (pixels claros e pouco coloridos: branco/lilás) — ex.: carregar ki do Goku com Kaioken fica vermelho. Cache por quadro.
FF.Recolor = {
  cache: new Map(),
  CORES: {
    // claro → (r,g,b) da parte mais clara e da mais forte da aura
    vermelho: [[255, 214, 220], [255, 36, 60]],
    dourado: [[255, 250, 200], [255, 190, 20]],
    azul: [[220, 245, 255], [40, 150, 255]],
    roxo: [[240, 215, 255], [160, 60, 255]],
    verde: [[220, 255, 220], [40, 220, 80]],
  },
  quadro(set, f, cor) {
    const chave = set.chaveQuadro(f) + '|' + cor;
    let c = this.cache.get(chave);
    if (c) return c;
    const [ai, sx, sy, w, h] = f;
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(set.images[ai], sx, sy, w, h, 0, 0, w, h);
    const pal = this.CORES[cor] || this.CORES.vermelho;
    try {
      const d = x.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
        if (v < 0.68 || sat > 0.38 || b < r - 12) continue;   // só a aura (branca/lilás); pele, roupa e cabelo ficam
        const k = Math.max(0, Math.min(1, (1 - v) / 0.32 + sat * 1.4));   // 0 = parte mais clara, 1 = mais forte
        p[i] = Math.round(pal[0][0] + (pal[1][0] - pal[0][0]) * k);
        p[i + 1] = Math.round(pal[0][1] + (pal[1][1] - pal[0][1]) * k);
        p[i + 2] = Math.round(pal[0][2] + (pal[1][2] - pal[0][2]) * k);
      }
      x.putImageData(d, 0, 0);
    } catch (e) { /* imagem sem permissão de leitura (file://): fica a original */ }
    this.cache.set(chave, c);
    return c;
  },
};

// quadros prontos guardados (filtro de cor, silhueta borrada da aura...): ctx.filter direto na tela é muito caro
// (o navegador processa uma camada do tamanho da tela inteira); aqui o filtro roda uma vez num canvas pequeno
FF.CacheQuadros = {
  mapa: new Map(), max: 1500,
  obter(chave, criar) {
    let c = this.mapa.get(chave);
    if (c) return c;
    if (this.mapa.size > this.max) this.mapa.delete(this.mapa.keys().next().value);
    c = criar();
    this.mapa.set(chave, c);
    return c;
  },
  // quadro com filtro CSS (hue-rotate etc.)
  filtrado(set, f, filtro) {
    return this.obter('F|' + set.chaveQuadro(f) + '|' + filtro, () => {
      const [ai, sx, sy, w, h] = f;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d');
      if ('filter' in x) x.filter = filtro;
      x.drawImage(set.images[ai], sx, sy, w, h, 0, 0, w, h);
      return c;
    });
  },
  // silhueta da cor pedida, borrada e engordada (aura do Impulso); devolve {c, pad}
  aura(set, f, cor, raio, borrao) {
    return this.obter('A|' + set.chaveQuadro(f) + '|' + cor + '|' + raio + '|' + borrao, () => {
      const [ai, sx, sy, w, h] = f, pad = Math.ceil(raio + borrao * 2 + 2);
      const sil = document.createElement('canvas'); sil.width = w; sil.height = h;
      const sx2 = sil.getContext('2d');
      sx2.drawImage(set.images[ai], sx, sy, w, h, 0, 0, w, h);
      sx2.globalCompositeOperation = 'source-in'; sx2.fillStyle = cor; sx2.fillRect(0, 0, w, h);
      const c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
      const x = c.getContext('2d');
      if (borrao && 'filter' in x) x.filter = 'blur(' + borrao + 'px)';
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.drawImage(sil, pad + Math.cos(a) * raio, pad + Math.sin(a) * raio); }
      if (!borrao) x.drawImage(sil, pad, pad);
      return { c, pad };
    });
  },
  // 🎨 quadro pintado (FF.Pintura): só operações de composição — funciona com imagens de outro site/arquivo
  // (sem getImageData). modo "brilho": silhueta na cor + o próprio desenho clareando o miolo (energia: centro
  // branco, borda colorida); "tingir": multiplica pela cor (cinza → tons da cor).
  pintado(set, f, p) {
    return this.obter('P|' + set.chaveQuadro(f) + '|' + p.h + '|' + p.modo + '|' + p.forca + '|' + p.luz + '|' + p.sat + '|' + p.solido + '|' + (p.det || 0), () => {
      const [ai, sx, sy, w, h] = f, img = set.images[ai];
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), cor = 'hsl(' + p.h + ',' + (p.sat != null ? p.sat : 100) + '%,' + (p.luz != null ? p.luz : (p.modo === 'tingir' ? 55 : 50)) + '%)';
      x.drawImage(img, sx, sy, w, h, 0, 0, w, h);
      if (p.modo === 'tingir') {
        x.globalCompositeOperation = 'multiply'; x.globalAlpha = Math.min(1, p.forca);
        x.fillStyle = cor; x.fillRect(0, 0, w, h);
        x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in';   // devolve o recorte (o multiply pinta o fundo vazio)
        x.drawImage(img, sx, sy, w, h, 0, 0, w, h);
      } else {
        x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, w, h);
        // miolo branco = o desenho com a transparência elevada ao cubo (só o que é quase opaco clareia; a borda fica na cor)
        const branco = Math.max(0, Math.min(1, 1 - 0.45 * p.forca));   // intensidade 1 → até 55% de branco no miolo
        if (branco > 0) {
          const m = document.createElement('canvas'); m.width = w; m.height = h;
          const mx = m.getContext('2d');
          mx.drawImage(img, sx, sy, w, h, 0, 0, w, h);
          mx.globalCompositeOperation = 'destination-in'; mx.drawImage(img, sx, sy, w, h, 0, 0, w, h); mx.drawImage(img, sx, sy, w, h, 0, 0, w, h);
          mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#fff'; mx.fillRect(0, 0, w, h);
          x.globalCompositeOperation = 'source-atop'; x.globalAlpha = branco; x.drawImage(m, 0, 0);
        }
      }
      // ◐ detalhes internos: o claro/escuro do desenho original por cima da cor nova (mistura "luminosity": fica o
      // matiz/saturação da cor e a luz de cada pixel do original — os traços de dentro do efeito voltam)
      if (p.det > 0) {
        x.globalCompositeOperation = 'luminosity'; x.globalAlpha = Math.min(1, p.det);
        x.drawImage(img, sx, sy, w, h, 0, 0, w, h);
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      }
      // ◼ mais sólido: o efeito desenhado sobre ele mesmo (a parte meio transparente fica mais opaca, o vazio continua vazio)
      if (p.solido > 1) {
        const k = document.createElement('canvas'); k.width = w; k.height = h;
        const kx = k.getContext('2d'); kx.drawImage(c, 0, 0);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        const n = Math.min(6, p.solido);
        for (let i = 1; i < Math.floor(n); i++) x.drawImage(k, 0, 0);
        if (n % 1) { x.globalAlpha = n % 1; x.drawImage(k, 0, 0); x.globalAlpha = 1; }
      }
      return c;
    });
  },
  // 🖊 contorno (FF.Pintura → opts.contorno): silhueta na cor carimbada em volta do desenho; devolve {c, pad}.
  // estilo "solido" = borda dura (pixel art), "brilho" = borda borrada, "duplo" = traço fino escuro + brilho por fora.
  // Espessura em pixels de arte. Só composição de canvas (sem getImageData).
  contorno(set, f, o) {
    return this.obter('C|' + set.chaveQuadro(f) + '|' + o.estilo + '|' + o.cor + '|' + o.cor2 + '|' + o.esp, () => {
      const [ai, sx, sy, w, h] = f, img = set.images[ai], esp = Math.max(1, o.esp);
      const pad = o.estilo === 'solido' ? Math.ceil(esp) + 1 : Math.ceil(esp * 2.5) + 2;
      const W = w + pad * 2, H = h + pad * 2;
      const tela = () => { const k = document.createElement('canvas'); k.width = W; k.height = H; return k; };
      // silhueta reforçada (a parte meio transparente conta como cheia) na cor pedida
      const sil = (cor) => {
        const k = document.createElement('canvas'); k.width = w; k.height = h;
        const kx = k.getContext('2d');
        for (let i = 0; i < 3; i++) kx.drawImage(img, sx, sy, w, h, 0, 0, w, h);
        kx.globalCompositeOperation = 'source-in'; kx.fillStyle = cor; kx.fillRect(0, 0, w, h);
        return k;
      };
      const anel = (ctx, s, r) => {   // carimba a silhueta em todos os pontos do disco de raio r
        const ri = Math.max(1, Math.round(r));
        for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dy * dy <= ri * ri + ri * 0.8) ctx.drawImage(s, pad + dx, pad + dy);
      };
      const c = tela(), x = c.getContext('2d');
      const brilho = (cor, r) => {
        const t = tela(), tx = t.getContext('2d'), s = sil(cor);
        anel(tx, s, Math.max(1, r * 0.4));
        if ('filter' in x) {
          x.filter = 'blur(' + Math.max(1, r * 0.7).toFixed(1) + 'px)';
          x.drawImage(t, 0, 0); x.drawImage(t, 0, 0);
          x.filter = 'none';
        } else {   // sem filtro: anéis cada vez mais fracos
          for (let k = Math.round(r); k >= 1; k--) { x.globalAlpha = 0.18; anel(x, s, k); }
          x.globalAlpha = 1;
        }
      };
      if (o.estilo === 'brilho') brilho(o.cor, esp);
      else if (o.estilo === 'duplo') { brilho(o.cor, esp); anel(x, sil(o.cor2), Math.max(1, Math.round(esp / 3))); }
      else anel(x, sil(o.cor), esp);
      // tira o que fica debaixo do desenho (o contorno é só por fora; no brilho a aura também passa por baixo)
      if (o.estilo !== 'brilho') { x.globalCompositeOperation = 'destination-out'; x.drawImage(sil('#000'), pad, pad); x.globalCompositeOperation = 'source-over'; }
      return { c, pad };
    });
  },
};

// 🎨 Cor de efeitos/projéteis/camadas/raios (+ corLuz, corSat, corSolido): cor = matiz 0–359, corModo = "brilho" | "tingir" | "matiz" (o antigo
// filtro CSS, que só gira as cores — não funciona em cinza), corForca = intensidade (padrão 1). Clipe sem corModo e
// com cor = "matiz" (golpes salvos antes de 29/11). Sem cor no clipe, vale a cor padrão da animação (def.anims[n].cor).
FF.Pintura = {
  MODOS: ['brilho', 'tingir', 'matiz'],
  ESTILOS: ['solido', 'brilho', 'duplo'],
  // 🖊 contorno do clipe (efeito, projétil, camada, raio e animação de lutador): contorno = estilo, contornoCor (matiz),
  // contornoLuz/contornoSat (0–100; luz 0 = preto, 100 = branco), contornoEsp (px de arte, 1–8), contornoAlpha, contornoPulsar (vezes/s)
  contorno(c) {
    if (!c || !this.ESTILOS.includes(c.contorno)) return null;
    const num = (v, a, b, p) => v == null || v === '' || isNaN(+v) ? p : Math.max(a, Math.min(b, +v));
    const h = ((Math.round(num(c.contornoCor, -9999, 9999, 0)) % 360) + 360) % 360;
    const luz = num(c.contornoLuz, 0, 100, c.contornoCor == null ? 0 : 50), sat = num(c.contornoSat, 0, 100, 100);
    return { estilo: c.contorno, cor: 'hsl(' + h + ',' + sat + '%,' + luz + '%)', cor2: 'hsl(' + h + ',' + Math.round(sat * 0.6) + '%,7%)',
      esp: num(c.contornoEsp, 1, 8, 2), alpha: num(c.contornoAlpha, 0, 1, 1), pulsar: num(c.contornoPulsar, 0, 10, 0) };
  },
  de(c, animDef) {
    const k = this.contorno(c), r = this.cor(c, animDef);
    if (!k) return r;
    return Object.assign(r || {}, { contorno: k });
  },
  cor(c, animDef) {
    let o = c && c.cor != null && c.cor !== '' ? c : null;
    if (!o && animDef && animDef.cor != null) o = Object.assign({ corModo: 'brilho' }, animDef);
    if (!o) return null;
    const h = ((Math.round(+o.cor) % 360) + 360) % 360, forca = o.corForca != null ? +o.corForca : 1;
    const modo = o.corModo || 'matiz';
    if (modo === 'matiz') return { filtro: 'grayscale(1) sepia(1) saturate(' + (1 + 4 * forca).toFixed(2) + ') hue-rotate(' + Math.round(h - 38) + 'deg)' };
    const num = (v, a, b) => v == null || v === '' || isNaN(+v) ? null : Math.max(a, Math.min(b, +v));
    // corLuz = claro/escuro da cor (0–100; 30 = marrom com laranja), corSat = saturação (0–100), corSolido = cobertura (1–6)
    return { pintar: { h, modo: modo === 'tingir' ? 'tingir' : 'brilho', forca, luz: num(o.corLuz, 0, 100), sat: num(o.corSat, 0, 100), solido: num(o.corSolido, 1, 6) || 1, det: num(o.corDetalhe, 0, 1) || 0 } };
  },
};

FF.drawFrame = (function () {
  const tmp = document.createElement('canvas');
  const tctx = tmp.getContext('2d');
  return function (ctx, set, f, x, y, scale, flip, opts = {}) {
    if (!f) return;
    if (set.espelhar(f)) flip = !flip;   // sprite desenhado olhando para a esquerda (alguns pacotes do acervo)
    const [ai, sx, sy, w, h, ox, oy] = f;
    let src = set.images[ai], srcX = sx, srcY = sy;
    if (opts.recolor) { src = FF.Recolor.quadro(set, f, opts.recolor); srcX = 0; srcY = 0; }
    else if (opts.pintar) { src = FF.CacheQuadros.pintado(set, f, opts.pintar); srcX = 0; srcY = 0; }
    else if (opts.filtro) { src = FF.CacheQuadros.filtrado(set, f, opts.filtro); srcX = 0; srcY = 0; }
    if (opts.tint) {
      if (tmp.width < w) tmp.width = w;
      if (tmp.height < h) tmp.height = h;
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, w, h);
      tctx.drawImage(src, srcX, srcY, w, h, 0, 0, w, h);
      tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = opts.tint;
      tctx.fillRect(0, 0, w, h);
      src = tmp; srcX = 0; srcY = 0;
    }
    const dw = w * scale, dh = h * scale;
    let dx = flip ? x - (w - ox) * scale : x - ox * scale;
    let dy = y - oy * scale;
    // 🧪 024 Pixels firmes: encaixa o desenho na grade dos pixels de arte (sem o padrão de pixels "andando" ao mover)
    if (FF.Exp && FF.Exp.ligado('pixelFirme') && scale >= 1) { dx = Math.round(dx / scale) * scale; dy = Math.round(dy / scale) * scale; }
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    if (flip) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); dx = 0; dy = 0; }
    // 🖊 contorno por baixo do desenho (soContorno = só ele: o raio desenha todos os contornos antes das peças)
    const k = opts.contorno;
    if (k && k.alpha > 0) {
      const o = FF.CacheQuadros.contorno(set, f, k), a0 = ctx.globalAlpha;
      let a = k.alpha;
      if (k.pulsar) { const t = (FF.Clock && FF.Clock.t) || performance.now() / 1000; a *= 0.6 + 0.4 * Math.sin(t * k.pulsar * Math.PI * 2); }
      ctx.globalAlpha = a0 * a;
      ctx.drawImage(o.c, dx - o.pad * scale, dy - o.pad * scale, o.c.width * scale, o.c.height * scale);
      ctx.globalAlpha = a0;
    }
    if (!opts.soContorno) ctx.drawImage(src, srcX, srcY, w, h, dx, dy, dw, dh);
    ctx.restore();
  };
})();
