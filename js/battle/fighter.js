// Lutador em batalha. Os dados vêm do JSON do personagem; a forma atual
// (base, Super Saiyajin, ...) define sprite, multiplicadores e golpes disponíveis.
window.FF = window.FF || {};

FF.Fighter = class {
  constructor(def, lado, homeX, groundY, scale) {
    this.def = def;
    this.id = def.id;
    this.lado = lado;                 // 'heroi' | 'inimigo'
    this.isHero = lado === 'heroi';
    this.dir = this.isHero ? 1 : -1;  // para onde olha
    this.homeX = homeX;
    this.x = homeX;
    this.y = groundY;
    this.groundY = groundY;
    this.scale = scale;
    this.hpMax = def.atributos.hp;
    this.hp = this.hpMax;
    this.kiMax = def.atributos.kiMax || 100;
    this.ki = def.atributos.kiInicial || 0;
    this.buffs = {};
    this.rage = 0;         // Rage Gauge (0..100): cheia libera o ataque supremo
    this.ko = false;
    this.busy = false;     // executando um golpe (o roteiro controla a animação)
    this.react = null;     // reação temporária (dano, guarda, lançado)
    this.vx = 0;
    this.alpha = 1;
    this.setForm(FF.Fighter.formaInicial(def));
  }
  // forma inicial que está ligada (🧬 forma desligada no Estúdio não vale; cai na 1ª ligada)
  static formaInicial(def) {
    const fs = def.formas || {}, ok = (k) => fs[k] && !fs[k].desativada;
    if (ok(def.formaInicial)) return def.formaInicial;
    return Object.keys(fs).find(ok) || def.formaInicial || Object.keys(fs)[0];
  }

  get form() { return this.def.formas[this.formId]; }
  get nome() { return (this.form.nome || this.def.nome) + (this.sufixo || ''); }

  setForm(id) {
    // forma que não existe (tirada no Estúdio, ex.: a SSJ do Goku): fica na atual em vez de quebrar a luta
    if (!this.def.formas || !this.def.formas[id]) { console.warn('[Final Flash] forma "' + id + '" não existe em ' + (this.def.id || this.nome) + ' — continua em "' + this.formId + '"'); return false; }
    const keep = this.anim && this.anim.name;
    this.formId = id;
    this.turnosNaForma = 0;
    this._chaveSpriteBuff = null;
    this.refazerSprite();
    this.idle(keep && this.sprite.has(keep) ? keep : null);
  }

  // 🎞 buff com animações próprias (buff.animsBiblioteca: parado, dano, avanço… escolhidos no Estúdio → Buffs): enquanto
  // o buff durar, o conjunto do lutador é a forma atual com essas animações por cima (mesmo jeito das animações da
  // biblioteca de uma forma). Chamado ao trocar de forma e quando um buff entra ou sai.
  refazerSprite() {
    const extra = {};
    for (const b of Object.values(this.buffs || {})) if (b && b.animsBiblioteca) Object.assign(extra, b.animsBiblioteca);
    const chave = JSON.stringify(extra);
    if (this.sprite && this._chaveSpriteBuff === chave) return false;
    this._chaveSpriteBuff = chave;
    const forma = Object.keys(extra).length ? Object.assign({}, this.form, { animsBiblioteca: Object.assign({}, this.form.animsBiblioteca, extra) }) : this.form;
    this.sprite = FF.SpriteSet.daForma(forma) || this.sprite;
    this.anim = new FF.Animator(this.sprite);
    return true;
  }

  stat(nome) {
    let v = this.def.atributos[nome] || 0;
    const m = this.form.multiplicadores || {};
    if (m[nome]) v *= m[nome];
    for (const b of Object.values(this.buffs)) {
      if (b.multiplicadores && b.multiplicadores[nome]) v *= b.multiplicadores[nome];
    }
    return v;
  }

  animName(key) {
    return FF.Fighter.nomeAnimacao(this.form, this.sprite, key, FF.battle?.all);
  }

  static nomeAnimacao(forma, sprite, key, outros = []) {
    const a = forma.anims || {};
    const biblioteca = '@biblioteca:' + key;
    if (sprite?.has(biblioteca)) return biblioteca;
    if (a[key] || !sprite || sprite.has(key)) return a[key] || key;
    // nome de animação de OUTRO personagem (ex.: "SendoLancado_LADO" num golpe editado no Estúdio usado contra o
    // Saibaman): procura a chave equivalente (lancado) nos lutadores da luta e usa a deste lutador
    for (const f of outros) for (const fm of Object.values((f.def && f.def.formas) || {})) for (const [k, v] of Object.entries(fm.anims || {})) if (v === key && a[k]) return sprite.has('@biblioteca:' + k) ? '@biblioteca:' + k : a[k];
    const reacao = FF.Fighter.reacoes[key];
    if (reacao) {
      const nome = FF.Fighter.nomeAnimacao(forma, sprite, reacao);
      if (sprite.has(nome)) return nome;
    }
    return key;
  }

  play(name, opts) { return this.anim.play(this.animName(name), opts); }

  idle(name) {
    this.react = null; this.semReagirAte = 0;
    if (this.ko) { this.anim.play(this.animName('caido')); return; }
    this.anim.play(name || this.paradoSparking() || this.paradoBuff() || this.animName('parado'), { loop: true });
  }
  // ⚡ Sparking: pose parada própria (Estúdio → Personagens → Sparking), se o sprite tiver
  paradoSparking() {
    const v = this.rageCheia && FF.Sparking ? FF.Sparking.visual(this.def.id) : null;
    return v && v.parado && this.sprite.has(v.parado) ? v.parado : null;
  }

  // buff com pose própria (ex.: Kaioken → "Special_Kaioken_Parado"), se o sprite da forma atual tiver
  paradoBuff() {
    for (const b of Object.values(this.buffs)) if (b.parado && !(b.animsBiblioteca && b.animsBiblioteca.parado) && this.sprite.has(b.parado)) return b.parado;
    return null;
  }

  // aura presa a um buff: efeito em loop que acompanha o lutador enquanto o buff durar (não trava o turno)
  auraAtual() {
    // ⚡ Sparking (Fúria cheia): aura escolhida no Estúdio para este personagem
    const v = this.rageCheia && FF.Sparking ? FF.Sparking.visual(this.def.id) : null;
    if (v && v.aura && v.aura.anim) return Object.assign({ fx: v.aura.anim }, v.aura);
    for (const b of Object.values(this.buffs)) if (b.aura && b.aura.fx) return b.aura;
    return null;
  }
  // AURA DO IMPULSO: energia colada no corpo (contorno brilhante que segue a silhueta do quadro atual, labaredas
  // subindo da silhueta e um brilho leve por cima do corpo). Aparece enquanto você escolhe os pontos (impulsoMostra),
  // enquanto o golpe está planejado (impulsoReservado) e durante o golpe (boost). 1 = azul, 2 = dourado, 3 = vermelho.
  desenharImpulso(ctx, frente) {
    const n = Math.min(3, this.busy ? (this.boost || 0) : Math.max(this.impulsoMostra || 0, this.impulsoReservado || 0));
    if (this.ko || !(this.alpha > 0.05)) return;
    const vermelho = Object.entries(this.buffs).some(([id, buff]) => FF.Fighter.auraCorporal(id, buff));
    const nivel = vermelho ? 3 : n;
    if (!nivel) return;
    const sc = this.scale * (this.escExtra || 1), flip = (this.dir < 0) !== !!this.flipExtra;
    FF.Fighter.desenharEnergia(ctx, frente, nivel, this.sprite, this.anim.frame(),
      this.x + (this.offX || 0), this.y + (this.offY || 0), sc, flip, this.alpha, FF.Clock.t, this.rotExtra);
  }

  static auraCorporal(id, buff) {
    return buff.auraCorporal ?? (id === 'kaioken');
  }

  static desenharEnergia(ctx, frente, n, sprite, fr, x, y, sc, flip, alpha, t, giro = 0) {
    if (!fr) return;
    const espelhado = flip !== sprite.espelhar(fr);
    const COR = [null, [80, 200, 255], [255, 205, 40], [255, 60, 40]][n];
    const CLARO = [null, [150, 230, 255], [255, 236, 120], [255, 110, 80]][n];
    const cor = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    const pulso = 0.5 + 0.5 * Math.sin(t * 8);
    const sil = (dx, dy, c, a, esc) => FF.drawFrame(ctx, sprite, fr, x + dx, y + dy, sc * (esc || 1), flip, { tint: cor(c, 1), alpha: a * alpha });
    // silhueta borrada pronta (guardada por quadro): desenhada com o mesmo encaixe do quadro, só com a borda extra
    const aura = (c, raio, borrao, dx, dy, a, esc) => {
      const A = FF.CacheQuadros.aura(sprite, fr, cor(c, 1), raio, borrao), e = sc * (esc || 1);
      const w = fr[3], h = fr[4], ox = fr[5], oy = fr[6];
      const X = x + dx + (espelhado ? -(w - ox) * e : -ox * e) - A.pad * e, Y = y + dy - oy * e - A.pad * e;
      ctx.globalAlpha = a * alpha;
      if (espelhado) { ctx.save(); ctx.translate(X + A.c.width * e, Y); ctx.scale(-1, 1); ctx.drawImage(A.c, 0, 0, A.c.width * e, A.c.height * e); ctx.restore(); }
      else ctx.drawImage(A.c, X, Y, A.c.width * e, A.c.height * e);
      ctx.globalAlpha = 1;
    };
    ctx.save();
    if (giro) {
      const cx = x + (espelhado ? -1 : 1) * (fr[3] / 2 - fr[5]) * sc;
      const cy = y + (fr[4] / 2 - fr[6]) * sc;
      ctx.translate(cx, cy); ctx.rotate(giro * Math.PI / 180); ctx.translate(-cx, -cy);
    }
    if (!frente) {
      ctx.globalCompositeOperation = 'lighter';
      // 1) névoa de energia: silhueta borrada e um pouco maior, pulsando (raio em pixels do sprite)
      const r = 2 + n;
      aura(COR, r, 1.5 + 0.6 * n, 0, -r * sc * 0.3, (0.55 + 0.12 * n) * (0.8 + 0.3 * pulso));
      // 2) labaredas: cópias esticadas para cima que tremulam (a energia "sobe" do corpo)
      for (let k = 0; k < 2 + n; k++) {
        const f = (t * (2.2 + 0.4 * n) + k / (2 + n)) % 1;
        const sway = Math.sin(t * 6 + k * 2.1) * (1.5 + n) * sc;
        aura(k % 2 ? CLARO : COR, 1.5, 1.2 + 0.4 * n, sway, -f * (6 + 4 * n) * sc, (1 - f) * (0.4 + 0.1 * n), 1 + f * (0.05 + 0.03 * n));
      }
      // 3) contorno nítido colado no corpo (cor cheia, sem clarear: o vermelho continua vermelho na grama)
      ctx.globalCompositeOperation = 'source-over';
      aura(CLARO, 0.9 + 0.35 * n, 0, 0, 0, 0.7 + 0.2 * pulso);
    } else {
      // 4) por cima do corpo: brilho leve da cor da energia (o personagem fica "aceso")
      ctx.globalCompositeOperation = 'lighter';
      sil(0, 0, COR, 0.10 + 0.05 * n + 0.05 * pulso);
      // faíscas subindo em volta (nível 3 tem mais)
      const h = fr[6] * sc, w = Math.max(24 * sc, fr[5] * sc * 0.8);
      ctx.fillStyle = cor(CLARO, 0.9);
      for (let k = 0; k < 3 * n; k++) {
        const f = (t * 1.6 + k * 0.618) % 1;
        const px = x + Math.sin(k * 2.39 + t * 3) * w * 0.6, py = y - h * (0.1 + f * 1.05);
        const tam = (1 - f) * (1 + 0.4 * n) * sc * 0.6 + 0.6;
        ctx.globalAlpha = (1 - f) * alpha;
        ctx.fillRect(px - tam / 2, py - tam * 1.5, tam, tam * 3);
      }
    }
    ctx.restore();
  }

  desenharAura(ctx, frente) {
    const au = this.auraAtual();
    if (!au || !!au.frente !== frente || this.ko || !FF.battle) { if (!au) this._aura = null; return; }
    if (!this._aura || this._aura.fx !== au.fx || this._aura.sprite !== au.sprite) {
      if (au.sprite && !FF.Assets.sprites[au.sprite] && FF.Assets.loadSprite && !this._carregandoAura) { this._carregandoAura = true; FF.Assets.loadSprite(au.sprite).catch(() => {}); }
      const set = FF.battle.fxSet(au.fx, au.sprite);
      if (!set) return;
      const a = new FF.Animator(set);
      a.play(au.fx, { loop: true, fps: au.fps });
      this._aura = { fx: au.fx, sprite: au.sprite, set, a };
    }
    const base = au.em === 'peito' ? this.peito() : { x: this.x, y: this.y };
    FF.drawFrame(ctx, this._aura.set, this._aura.a.frame(), base.x + (au.dx || 0) * this.dir, base.y + (au.dy || 0),
      this.scale * (au.escala || 1) * (this._aura.set.def.escala || 1), this.dir < 0, { alpha: (au.alpha != null ? au.alpha : 1) * this.alpha });
  }

  voz(tipo, mult) {
    const v = (this.form.vozes || {})[tipo] || (this.def.vozes || {})[tipo];
    if (v) (this.audio || FF.Audio).voice(v, mult);
  }

  addKi(n) { this.ki = Math.max(0, Math.min(this.kiMax, this.ki + n)); }
  addRage(n) { this.rage = Math.max(0, Math.min(100, this.rage + n)); }
  get rageCheia() { return this.rage >= 100; }

  // buff que recolore a aura de certas animações (ex.: Kaioken deixa o carregar ki vermelho)
  recolor() {
    const nome = this.anim && this.anim.name;
    if (!nome) return null;
    for (const b of Object.values(this.buffs)) {
      const r = b.recolorir;
      if (r && (!r.anims || r.anims.includes(nome))) return r.cor || 'vermelho';
    }
    return null;
  }

  tint() {
    for (const b of Object.values(this.buffs)) if (b.tint) {
      const pulse = 0.5 + 0.5 * Math.sin(FF.Clock.t * 10);
      return b.tint.replace('$a', (0.18 + 0.2 * pulse).toFixed(3));
    }
    if (this.nevoa) return 'rgba(214,228,238,' + (0.22 * this.nevoa).toFixed(3) + ')';   // névoa da perspectiva (fileira de trás)
    return null;
  }

  // Reação a golpe recebido: anima por "dur" segundos e volta ao normal.
  reagir(tipo, dur) {
    if (this.busy) return;
    if (this.semReagirAte && FF.Clock.t < this.semReagirAte) return;   // depois de um "mover" com animação própria (ex.: arremessado), até o próximo clipe de animação
    const nomes = {
      dano: [this.animName('dano1'), this.animName('dano2')],
      guarda: [this.animName('guarda')],
      lancado: [this.animName('lancado')],
    }[tipo];
    const n = nomes[Math.floor(Math.random() * nomes.length)];
    this.anim.play(n, { loop: true });
    this.react = { tipo, ate: FF.Clock.t + dur };
  }

  lancar(forca) {
    this.vx = -this.dir * (forca || 520);
    this.voando = true;   // ao parar, a batalha solta poeira/rochas no chão
    this.reagir('lancado', 0.38);
  }

  update(dt) {
    this.anim.update(dt);
    // a Fúria encheu ou foi gasta: troca a pose parada do Sparking (se ele tiver uma) quando estiver parado
    const spk = this.rageCheia;
    if (spk !== this._spkPose) {
      this._spkPose = spk;
      const v = FF.Sparking && FF.Sparking.visual(this.def.id);
      if (v && v.parado && !this.busy && !this.react && !this.ko) this.idle();
    }
    if (this._aura) this._aura.a.update(dt);
    if (this.vx) {
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.02, dt);
      if (Math.abs(this.vx) < 20) { this.vx = 0; if (this.voando) { this.voando = false; this.pousou = true; } }
      this.x = Math.max(40, Math.min(FF.W - 40, this.x));
      if (this.voando && (this.x <= 40 || this.x >= FF.W - 40)) { this.vx = 0; this.voando = false; this.pousou = true; }
    }
    if (this.react && FF.Clock.t >= this.react.ate) {
      if (this.ko) { this.react = null; this.anim.play(this.animName('caido')); }
      else this.idle();
    }
  }

  draw(ctx, fx) {
    if (this.vaporizado) return this.desenharVapor(ctx);
    // sombra
    const sombra = fx && fx.anim('sombra');
    if (sombra && !this.semSombra) FF.drawFrame(ctx, fx, sombra.frames[1], this.x, this.groundY + 2, this.scale, false, { alpha: 0.45 * this.alpha });
    this.desenharImpulso(ctx, false);
    this.desenharAura(ctx, false);
    // offX/offY/escExtra/flipExtra: posição e tamanho por passo (linha do tempo do Estúdio); padrão sem efeito
    const x = this.x + (this.offX || 0), y = this.y + (this.offY || 0), sc = this.scale * (this.escExtra || 1), flip = (this.dir < 0) !== !!this.flipExtra;
    if (this.rotExtra) {   // giro (graus) em volta do meio do desenho do quadro atual — linha do tempo do Estúdio
      const fr = this.anim.frame();
      const cx = fr ? ((flip !== this.sprite.espelhar(fr)) ? -1 : 1) * (fr[3] / 2 - fr[5]) * sc : 0, cy = fr ? (fr[4] / 2 - fr[6]) * sc : -30 * sc;
      ctx.save(); ctx.translate(x + cx, y + cy); ctx.rotate(this.rotExtra * Math.PI / 180);
      FF.drawFrame(ctx, this.sprite, fr, -cx, -cy, sc, flip, { tint: this.tint(), alpha: this.alpha, recolor: this.recolor(), contorno: this.contornoExtra });
      ctx.restore();
    } else FF.drawFrame(ctx, this.sprite, this.anim.frame(), x, y, sc, flip, { tint: this.tint(), alpha: this.alpha, recolor: this.recolor(), contorno: this.contornoExtra });
    this.desenharAura(ctx, true);
    this.desenharImpulso(ctx, true);
  }

  // vaporizar: o desenho brilha e é "comido" de cima para baixo por uma linha de luz que solta faíscas;
  // tudo calculado pelo tempo (determinístico, funciona no palco do Estúdio)
  desenharVapor(ctx) {
    const v = this.vapor;
    if (!v) return;
    const dt0 = FF.Clock.t - v.t0;
    if (dt0 > v.d + 1.2) return;   // terminou: não sobra nada na tela
    const p = Math.min(1, dt0 / v.d);
    const fr = this.anim.frame();
    const x = this.x + (this.offX || 0), y = this.y + (this.offY || 0), sc = this.scale * (this.escExtra || 1), flip = (this.dir < 0) !== !!this.flipExtra;
    const larg = fr ? fr[3] * sc : 60 * sc, alt = fr ? fr[4] * sc : 70 * sc;
    const x0 = fr ? x - ((flip !== this.sprite.espelhar(fr)) ? fr[3] - fr[5] : fr[5]) * sc : x - larg / 2, y0 = fr ? y - fr[6] * sc : y - alt;
    const yl = y0 + alt * p;   // linha de luz
    if (p < 1 && fr) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0 - 20, yl, larg + 40, alt + 20); ctx.clip();
      // a parte que ainda não sumiu vai ficando branca (tint no quadro; ctx.filter na tela era caro)
      FF.drawFrame(ctx, this.sprite, fr, x, y, sc, flip, { alpha: this.alpha, tint: 'rgba(255,248,215,' + (0.85 * Math.min(1, p * 2)).toFixed(3) + ')' });
      ctx.restore();
      // a linha brilhando
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, yl - 6, 0, yl + 6); g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(0.5, 'rgba(255,250,220,0.95)'); g.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = g; ctx.fillRect(x0 - 6, yl - 6, larg + 12, 12);
      ctx.restore();
    }
    // faíscas: cada uma nasce quando a linha passa pela altura dela e sobe se apagando
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    let s = v.semente * 9973;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const N = 120;
    for (let i = 0; i < N; i++) {
      const nasce = i / N, rx = rnd(), vx = (rnd() - 0.5) * 60, vy = 60 + rnd() * 110, vida = 0.4 + rnd() * 0.5, tam = 3 + rnd() * 5, cor = rnd();
      const tv = dt0 - nasce * v.d;   // tempo real (as últimas faíscas também sobem e somem)
      if (tv < 0 || tv > vida) continue;
      const k = tv / vida;
      const px = x0 + rx * larg + vx * tv, py = y0 + alt * nasce - vy * tv;
      ctx.globalAlpha = (1 - k) * 0.95;
      ctx.fillStyle = cor < 0.35 ? '#ffffff' : cor < 0.75 ? '#ffe27a' : '#ff9a2a';
      const t2 = tam * (1 - 0.5 * k);
      ctx.fillRect(px - t2 / 2, py - t2 / 2, t2, t2);
    }
    ctx.restore();
  }

  // Ponto do corpo usado para efeitos/projéteis (mais ou menos o peito).
  // 📍 fase 6 (10/12): pontos com nome marcados no sprite (aba Sprites → 🎯 Pontos: Mão, Peito, Boca). A animação guarda
  // em nomesPontos o índice de cada nome na lista de pontos do quadro (f[8]); sem o ponto, vale o jeito antigo.
  pontoNomeado(nome) {
    const a = this.anim && this.anim.a, f = this.anim && this.anim.frame();
    const idx = nome === 'mao' ? ((a && a.nomesPontos && a.nomesPontos.mao) || 0) : a && a.nomesPontos ? a.nomesPontos[nome] : undefined;
    const pt = idx != null && f && f[8] && f[8][idx];
    if (!pt) return null;
    const x = this.x + (this.offX || 0), y = this.y + (this.offY || 0), sc = this.scale * (this.escExtra || 1);
    return { x: x + pt[0] * sc * this.dir, y: y + pt[1] * sc };
  }
  peito() { return this.pontoNomeado('peito') || { x: this.x, y: this.y - 26 * this.scale }; }
  boca() { return this.pontoNomeado('boca') || { x: this.x + 6 * this.scale * this.dir, y: this.y - 34 * this.scale }; }

  // Ponto de disparo do quadro atual (image point do Construct), em coordenadas de tela.
  pontoDisparo() {
    const f = this.anim.frame();
    const x = this.x + (this.offX || 0), y = this.y + (this.offY || 0), sc = this.scale * (this.escExtra || 1);
    if (f && f[8] && f[8][0]) {
      return { x: x + f[8][0][0] * sc * this.dir, y: y + f[8][0][1] * sc };
    }
    return { x: x + 22 * sc * this.dir, y: y - 26 * sc };
  }
};

// Reações específicas podem usar a pose equivalente da forma do alvo.
FF.Fighter.reacoes = {
  Dano_Aereo3: 'dano1',
  SendoLancado_BATENDO_NA_PAREDE: 'lancado',
  SendoLancado_GIRANDO: 'lancado',
};
