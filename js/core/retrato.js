// Retratos e banners dos personagens (arte de seleção do Z Legends 3, sprite "retratos").
// Cada forma do personagem pode ter "retrato": {"quadro": N, "banner": M}. Sem retrato, usa a
// cabeça do sprite de batalha (ex.: Saibaman).
window.FF = window.FF || {};

FF.Retrato = {
  info(def, formId) {
    const f = def.formas[formId || def.formaInicial] || Object.values(def.formas)[0];
    return { forma: f, r: f.retrato || null };
  },

  TAMANHOS: { retrato: [40, 56], banner: [134, 70], bannerInclinado: [134, 163] },
  // contorno da faixa inclinada dos banners do Z Legends 3 (medido nos 45 banners: topo x 2–56, base x 80–131 de 134)
  moldeInclinado(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.015, y);
    ctx.lineTo(x + w * 0.42, y);
    ctx.lineTo(x + w * 0.98, y + h);
    ctx.lineTo(x + w * 0.59, y + h);
    ctx.closePath();
  },
  // 🎴 banner no estilo do Z Legends 3: a faixa (com a franja pontilhada e os riscos laterais dos banners originais,
  // assets/img/molde_banner_borda.png) pintada com a cor de fundo, e a arte recortada dentro do miolo
  // (molde_banner_miolo.png). Fica em 2× (268×326) e é desenhada como um quadro do sprite "retratos".
  MOLDE: { borda: 'assets/img/molde_banner_borda.png', miolo: 'assets/img/molde_banner_miolo.png' },
  FUNDO_PADRAO: { c1: '#ffe14a', c2: '#ff9a1f' },
  _moldes: null,
  moldes() {
    if (!this._moldes || (!this._moldes.ok && !this._moldes.falhou)) {
      const b = FF.Assets.images[this.MOLDE.borda], m = FF.Assets.images[this.MOLDE.miolo];
      if (b && m) { this._moldes = { ok: true, b, m }; return this._moldes; }   // já carregadas: na hora
    }
    if (!this._moldes) {
      this._moldes = { ok: false };
      Promise.all([FF.Assets.loadImage(this.MOLDE.borda), FF.Assets.loadImage(this.MOLDE.miolo)])
        .then(([b, m]) => { this._moldes = { ok: true, b, m }; }).catch(() => { this._moldes = { ok: false, falhou: true }; });
    }
    return this._moldes.ok ? this._moldes : null;
  },
  _comp: new Map(),
  bannerComposto(im, r) {
    const M = this.moldes(); if (!M || !im) return null;
    const f = r.fundo || this.FUNDO_PADRAO;
    const ch = [r.x, r.y, r.w, r.h, f.nenhum ? '-' : f.c1 + f.c2].join('|');
    let porIm = this._comp.get(im); if (!porIm) { porIm = new Map(); this._comp.set(im, porIm); }
    let cv = porIm.get(ch);
    if (cv) return cv;
    const W = 268, H = 326;
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    if (!f.nenhum) {
      c.drawImage(M.b, 0, 0, W, H);
      c.globalCompositeOperation = 'source-in';
      const g = c.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, f.c1); g.addColorStop(1, f.c2);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    const a = document.createElement('canvas'); a.width = W; a.height = H;
    const ac = a.getContext('2d');
    ac.imageSmoothingEnabled = true; ac.imageSmoothingQuality = 'high';
    ac.drawImage(im, r.x, r.y, r.w, r.h, 0, 0, W, H);
    ac.globalCompositeOperation = 'destination-in';
    ac.imageSmoothingEnabled = false;
    ac.drawImage(f.nenhum ? M.b : M.m, 0, 0, W, H);
    c.drawImage(a, 0, 0);
    if (porIm.size > 12) porIm.delete(porIm.keys().next().value);
    porIm.set(ch, cv);
    return cv;
  },
  arte(r, tipo) { return tipo === 'banner' ? r?.arteBanner : r?.arteRetrato; },

  temRetrato(r) { return !!(r && (r.quadro != null || r.img || r.arteRetrato?.img)); },

  desenhoDaArte(ctx, im, r, x, y, w, h, espelhar, suavizar = true) {
    const inclinado = r.modelo === 'inclinado';
    const comp = inclinado && this.bannerComposto(im, r);
    if (comp) {   // igual a um banner do Z Legends 3: cobre a caixa, centralizado
      const s = Math.max(w / comp.width, h / comp.height), dw = comp.width * s, dh = comp.height * s;
      const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.imageSmoothingEnabled = false;
      if (espelhar) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); ctx.drawImage(comp, 0, 0, dw, dh); }
      else ctx.drawImage(comp, dx, dy, dw, dh);
      ctx.restore();
      return;
    }
    const ajustar = inclinado ? Math.min : Math.max;
    const escala = ajustar(w / r.w, h / r.h), dw = r.w * escala, dh = r.h * escala;
    const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.imageSmoothingEnabled = suavizar;
    ctx.translate(dx + (espelhar ? dw : 0), dy);
    if (espelhar) ctx.scale(-1, 1);
    if (inclinado) { this.moldeInclinado(ctx, 0, 0, dw, dh); ctx.clip(); }
    ctx.drawImage(im, r.x, r.y, r.w, r.h, 0, 0, dw, dh);
    if (inclinado) {
      ctx.lineWidth = Math.max(1, dh / 50);
      ctx.strokeStyle = '#f6c955';
      ctx.stroke();
    }
    ctx.restore();
  },

  // tipo: 'retrato' (rosto 40×56) ou 'banner' (arte de time 134×70). Desenha cobrindo a caixa.
  desenhar(ctx, def, formId, tipo, x, y, w, h, opts = {}) {
    if (tipo === 'banner') this.moldes();
    const set = FF.Assets.sprites.retratos;
    const { forma, r } = this.info(def, formId);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (opts.fundo !== false) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, opts.cor1 || '#2a3466'); g.addColorStop(1, opts.cor2 || '#0c0f22');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
    const idx = r ? (tipo === 'banner' ? r.banner : r.quadro) : null;
    const a = set && set.anim(tipo === 'banner' ? 'banner' : 'retrato');
    const arte = this.arte(r, tipo);
    const importada = arte && FF.Cartao.img(arte);
    // O recorte antigo do elenco mantém a preferência pelo sprite de batalha no banner.
    const doAcervo = r?.img && !(tipo === 'banner' && FF.Assets.sprites[forma.sprite]) && FF.Assets.images[r.img];
    if (importada || doAcervo) {
      this.desenhoDaArte(ctx, importada || doAcervo, importada ? arte : r, x, y, w, h, opts.espelhar, !!importada);
    } else if (a && idx != null && a.frames[idx]) {
      const f = a.frames[idx];
      const s = Math.max(w / f[3], h / f[4]);
      const dw = f[3] * s, dh = f[4] * s;
      const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
      if (opts.espelhar) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); ctx.drawImage(set.images[f[0]], f[1], f[2], f[3], f[4], 0, 0, dw, dh); }
      else ctx.drawImage(set.images[f[0]], f[1], f[2], f[3], f[4], dx, dy, dw, dh);
    } else {
      // sem retrato: cabeça e tronco do sprite de batalha
      const sp = FF.Assets.sprites[forma.sprite];
      const nome = (forma.anims || {}).parado || 'Parado';
      // animação "parado"; se ela for derivada (sprite incompleto, ex.: Saibaman), usa o quadro de origem
      const der = (forma.animsDerivadas || {})[nome];
      let fr = null;
      if (sp && sp.anim(nome)) fr = sp.anim(nome).frames[0];
      else if (sp && der && sp.anim(der.de)) { const src = sp.anim(der.de).frames; fr = src[Math.min((der.quadros || [0])[0], src.length - 1)]; }
      else if (sp) fr = sp.anim(Object.keys(sp.def.anims)[0]).frames[0];
      if (fr) {
        const s = Math.min((h / fr[4]) * 1.15, (w / fr[3]) * 1.1);   // tronco e cabeça, sem cortar demais
        FF.drawFrame(ctx, sp, fr, x + w / 2, y + h * 1.06, s, !!opts.espelhar);
      }
    }
    if (opts.escurecer) { ctx.fillStyle = opts.escurecer; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  },

  // versão para <canvas> do DOM (menus): carrega o que faltar e desenha
  async noCanvas(canvas, def, formId, tipo, opts) {
    const { forma, r } = this.info(def, formId);
    const arte = this.arte(r, tipo);
    const importada = arte && await FF.Cartao.carregar(arte);
    if (importada && arte.modelo === 'inclinado') await Promise.all([FF.Assets.loadImage(this.MOLDE.borda), FF.Assets.loadImage(this.MOLDE.miolo)]).catch(() => null);
    if (!importada) {
      if (r?.img && tipo !== 'banner') await FF.Assets.loadImage(r.img).catch(() => null);
      else await Promise.all([
        (r?.img ? FF.Assets.loadImage(r.img) : FF.Assets.loadSprite('retratos')).catch(() => null),
        FF.Assets.loadSprite(forma.sprite).catch(() => null),
      ]);
    }
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.desenhar(ctx, def, formId, tipo, 0, 0, canvas.width, canvas.height, opts);
  },
};

// 🪪 CARTÃO DE ATAQUE (como no Attack of the Saiyans): em todo golpe, um cartão com a arte de quem ataca e o nome do
// golpe desliza pelo lado dele e some. Arte (recorte de uma imagem importada no Estúdio, {img, x, y, w, h}):
//   golpe.arte → edicoes.artes["<personagem>:<forma>"] → edicoes.artes["<personagem>"] → banner do sprite "retratos"
FF.Cartao = {
  W: 520, H: 170,   // tamanho do cartão (o recorte da arte tem essa proporção)
  ENTRADA: 0.22, SAIDA: 0.25,   // tempo (s) de deslizar para dentro / para fora
  _carregando: {},
  arte(def, formId, move) {
    if (move && move.arte && move.arte.img) return move.arte;
    const ed = (FF.Edicoes && FF.Edicoes.dados().artes) || {}, id = def && def.id;
    return (id && (ed[id + ':' + formId] || ed[id])) || null;
  },
  exibir(move) { return move?.exibirCartao ?? (move?.anuncio !== false); },
  recorte(def, formId, move) {
    if (move?.recorteSupremo?.img) return move.recorteSupremo;
    const ed = FF.Edicoes?.dados().artesSupremo || {}, id = def?.id;
    return id ? ed[id + ':' + formId] || ed[id] || null : null;
  },
  desenharRecorte(ctx, im, x, base, largura, altura) {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const escala = Math.min(largura / w, altura / h);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, x - w * escala / 2, base - h * escala, w * escala, h * escala);
    ctx.restore();
  },
  // imagem da arte (carrega na primeira vez: cópia do aparelho se ainda não subiu, senão do site); null = ainda não
  img(a) {
    if (!a || !a.img) return null;
    const im = FF.Assets.images[a.img];
    if (im) return im;
    if (!this._carregando[a.img]) {
      this._carregando[a.img] = (FF.ImagensUsr ? FF.ImagensUsr.url(a.img) : Promise.resolve(a.img))
        .then(u => FF.Assets.loadImage(FF.urlAcervo && /^assets\/img\/acervo\//.test(u) ? FF.urlAcervo(u) : u)).then(img => { FF.Assets.images[a.img] = img; return img; })   // arte de quadro do acervo: repositório do acervo
        .catch(() => null);
    }
    return null;
  },
  async carregar(a) { if (!a || !a.img) return null; return this.img(a) || (await this._carregando[a.img]); },
  // deixa prontas as artes de um personagem (golpes + padrão) para o cartão não aparecer sem imagem
  preparar(def) {
    if (!def) return;
    for (const g of Object.values(def.golpes || {})) { this.img(g?.arte); this.img(g?.recorteSupremo); }
    const dados = FF.Edicoes?.dados();
    for (const ed of [dados?.artes, dados?.artesSupremo]) {
      for (const [chave, arte] of Object.entries(ed || {})) {
        if (chave === def.id || chave.startsWith(def.id + ':')) this.img(arte);
      }
    }
  },
  // desenha o cartão em (x, y) com largura w; k = 0..1 de entrada (alpha); espelhar = vem da direita
  desenhar(ctx, def, formId, arte, texto, x, y, w, opts = {}) {
    const h = w * this.H / this.W, inc = h * 0.28, esp = !!opts.espelhar;
    // paralelogramo inclinado (refeito antes de cada recorte/contorno: o retrato padrão mexe no caminho)
    const forma = () => {
      ctx.beginPath();
      if (!esp) { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - inc, y + h); ctx.lineTo(x, y + h); }
      else { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + inc, y + h); }
      ctx.closePath();
    };
    ctx.save();
    forma();
    ctx.save(); ctx.clip();
    const g0 = ctx.createLinearGradient(0, y, 0, y + h); g0.addColorStop(0, '#2a3466'); g0.addColorStop(1, '#0c0f22');
    ctx.fillStyle = g0; ctx.fillRect(x, y, w, h);
    const im = this.img(arte);
    if (im) {
      const a = arte, s = Math.max(w / a.w, h / a.h), dw = a.w * s, dh = a.h * s;
      ctx.imageSmoothingEnabled = true;
      if (esp) { ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(im, a.x, a.y, a.w, a.h, (w - dw) / 2, (h - dh) / 2, dw, dh); ctx.restore(); }
      else ctx.drawImage(im, a.x, a.y, a.w, a.h, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else if (def && def.formas) {
      try { FF.Retrato.desenhar(ctx, def, formId, 'banner', x + (esp ? 0 : w * 0.35), y - h * 0.6, w * 0.65, h * 2.2, { fundo: false, espelhar: esp }); } catch (e) { /* sem arte */ }
    }
    ctx.restore();
    forma();
    ctx.save(); ctx.clip();
    // faixa escura embaixo para o nome
    const g1 = ctx.createLinearGradient(0, y + h * 0.45, 0, y + h); g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = g1; ctx.fillRect(x, y, w, h);
    ctx.restore();
    forma();
    ctx.lineWidth = Math.max(2, w / 130); ctx.strokeStyle = opts.cor || '#ffcf3a'; ctx.stroke();
    if (texto) {
      const tam = Math.round(h * 0.24);
      const g2 = ctx.createLinearGradient(0, y + h - tam * 1.6, 0, y + h - tam * 0.3); g2.addColorStop(0, '#fffbb0'); g2.addColorStop(0.5, '#ffd21a'); g2.addColorStop(1, '#ff7a00');
      const tx = esp ? x + w - h * 0.12 : x + h * 0.12;
      if (FF.HUD && FF.HUD.textoHud) FF.HUD.textoHud(ctx, texto, tx, y + h - tam * 0.75, tam, g2, esp ? 'right' : 'left', w - inc - h * 0.24);
      else { ctx.font = 'bold ' + tam + 'px sans-serif'; ctx.fillStyle = '#ffd21a'; ctx.textAlign = esp ? 'right' : 'left'; ctx.fillText(texto, tx, y + h - tam * 0.5); }
    }
    ctx.restore();
  },
};
