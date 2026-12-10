// Estúdio — palco ao vivo da aba Golpes. Usa o motor de batalha DE VERDADE (FF.Battle + FF.Linha) e
// simula a linha do tempo de forma determinística: para mostrar o instante T, recria a batalha e roda
// o golpe em passos fixos de 1/60 s até T (sem som e com sorteios previsíveis). Tocar continua dali em
// tempo real e com som. "Na batalha" roda o golpe completo com anéis de guarda/crítico e HUD.
window.FF = window.FF || {};

FF.EstudioPalco = class {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.DT = 1 / 60;
    this._b = null;
    this.ref = {};          // clipe id → pontos de referência gravados quando o clipe disparou
    this.opts = { grade: false, refs: true, cebola: false, hud: false };
    this.modo = 'edicao';   // 'edicao' | 'batalha'
  }

  // ---------- montagem ----------
  // cfg: { atacante, forma, alvo, alvoForma, lado: 'heroi'|'inimigo', parceiros: [ids], aliadosAlvo: [ids] } (até 3 por lado)
  async montar(cfg) {
    const ids = [cfg.atacante, cfg.alvo, ...(cfg.parceiros || []), ...(cfg.aliadosAlvo || [])].filter(Boolean);
    const defs = {};   // cfg e fichas trocam juntos no fim: enquanto carrega, o palco segue desenhando com os de antes
    // ⚡ todos os personagens e formas carregam juntos (antes: um de cada vez)
    const carregados = await Promise.all([...new Set(ids)].map(async id => {
      const d = await FF.Assets.loadCharacter(id);
      await Promise.all(Object.values(d.formas).flatMap(FF.SpriteSet.spritesDaForma).concat(FF.SpriteSet.spritesDosBuffs(d)).map(id => FF.Assets.loadSprite(id).catch(() => null)));
      return [id, d];
    }));
    for (const [id, d] of carregados) defs[id] = d;
    const stage = await FF.Assets.loadJSON('data/stages/campo.json');
    await FF.Assets.loadSprite(stage.sprite);
    this.cfg = cfg; this.defs = defs; this.stage = stage;
  }

  // cria uma batalha nova com os lutadores na posição inicial
  novaBatalha() {
    const cfg = this.cfg;
    const heroiAtaca = cfg.lado !== 'inimigo';
    const timeAtk = [cfg.atacante, ...(cfg.parceiros || [])].filter(Boolean).slice(0, 3);
    const timeAlvo = [cfg.alvo, ...(cfg.aliadosAlvo || [])].filter(Boolean).slice(0, 3);
    const herois = heroiAtaca ? timeAtk : timeAlvo;
    const inimigos = heroiAtaca ? timeAlvo : timeAtk;
    const pos = { 1: [170], 2: [250, 150], 3: [250, 150, 350] };
    const posI = { 1: [915], 2: [870, 990], 3: [820, 930, 1020] };
    const def = { id: 'estudio', titulo: 'Estúdio', cenario: 'campo', escala: herois.length === 1 && inimigos.length === 1 ? 2.5 : 2.2,
      posicoes: { herois: pos[herois.length], inimigos: posI[inimigos.length] }, herois, inimigos };
    const ui = { chooseMove: () => new Promise(() => {}), chooseTarget: (f) => Promise.resolve(f[0]), showEnd: () => {} };
    const b = new FF.Battle(def, this.stage, ui, this.servicos());
    b.semSparking = true;   // "Na batalha" do palco: sem a cena de entrada no Sparking depois do golpe
    herois.forEach((id, i) => b.addFighter(this.defs[id], 'heroi', i));
    inimigos.forEach((id, i) => b.addFighter(this.defs[id], 'inimigo', i));
    const atk = heroiAtaca ? b.heroes[0] : b.enemies[0];
    // quem é atacado (painel Palco: "Quem é atacado"): 0 = o Alvo, 1/2 = aliados do alvo
    const tAlvo = heroiAtaca ? b.enemies : b.heroes;
    const alvo = tAlvo[Math.min(tAlvo.length - 1, Math.max(0, cfg.alvoIdx || 0))];
    if (cfg.forma && atk.def.formas[cfg.forma]) atk.setForm(cfg.forma);
    if (cfg.alvoForma && tAlvo[0].def.formas[cfg.alvoForma]) tAlvo[0].setForm(cfg.alvoForma);
    if (cfg.buff && atk.def.buffs && atk.def.buffs[cfg.buff]) { atk.buffs[cfg.buff] = Object.assign({ id: cfg.buff }, atk.def.buffs[cfg.buff]); if (atk.refazerSprite) atk.refazerSprite(); atk.idle(); }
    // fileira forçada (painel Palco do Estúdio): 'frente' | 'meio' | 'fundo' (vazio = a do jogo)
    b.montarPerspectiva(); b.acaoAtual = { actor: atk, target: alvo };
    b.semDesafios = true;   // os desafios de botão ficam para o jogo
    b.atk = atk; b.alvo = alvo;
    this.estadoParaFicha = {
      atk, alvo, nome: alvo.nome, ataque: atk.stat('ataque'), defesa: alvo.stat('defesa'),
      escudos: alvo.escudosMax || 0, fraquezas: alvo.fraquezas || [],
      armadura: (alvo.capsulas || []).includes('armadura'),
    };
    FF.battle = b;
    return b;
  }

  // relógio limpo e sorteios previsíveis
  zerarRelogio() { Object.assign(FF.Clock, { t: 0, waits: [], freeze: 0, scale: 1, velocidade: 1, pausado: false }); this.semente = 12345; }
  // 067: o palco entrega os serviços à batalha (sem trocar Math.random nem FF.Audio do jogo inteiro):
  //   rndVisual = sorteio visual com semente do palco (re-simular dá o mesmo desenho), audio = toca ou fica mudo,
  //   entrada: false = a batalha do palco não escuta o teclado sozinha
  servicos() {
    if (!this._serv) {
      const self = this;
      const tocar = (k) => (...a) => (self._mudo ? null : FF.Audio[k](...a));
      this._serv = {
        audio: { play: tocar('play'), voice: tocar('voice'), music: () => null },
        rndVisual: () => { let s = self.semente = (self.semente + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
        entrada: false,
      };
    }
    return this._serv;
  }
  comSorteio(fn) { return fn(); }   // o sorteio visual já vem do serviço rndVisual (semente do palco)
  semSom(fn) { const m = this._mudo; this._mudo = true; try { return fn(); } finally { this._mudo = m; } }

  // começa o golpe (linha) do zero
  comecar(golpe, linha) {
    this.zerarRelogio();
    this.ref = {};
    const b = this.novaBatalha();
    this._b = b;
    if (golpe._previaSparking) { b.atk.rage = 100; b.atk.idle(); }
    this.golpe = golpe; this.linha = linha;
    // o palco mostra o que o jogo vai fazer: golpe que acerta alguém = a cena (só os dois, palco fixo);
    // o resto (buffs, carregar ki…) = a formação
    {
      const mv = Object.assign({}, golpe, { roteiro: [{ linha }] });
      const temAlvo = b.alvo && b.alvo !== b.atk && b.alvo.lado !== b.atk.lado;
      if (golpe._cenaDoc && temAlvo) {   // 🎬 entrada (começa na formação) / saída (começa na cena) — o ✂ corte troca
        const mvA = { roteiro: [{ linha: { trilhas: [{ tipo: 'acertos', clipes: [{ tipo: 'acerto', t: 0 }] }] } }] };
        if (golpe._cenaDoc === 'saida') { b.entrarCena(b.atk, b.alvo, mvA, true); b._corte = () => b.sairCena(b.cena, true); }
        else b._corte = () => b.entrarCena(b.atk, b.alvo, mvA, true);
      } else if (FF.Battle.ofensivo(mv) && b.alvo && b.alvo !== b.atk && b.alvo.lado !== b.atk.lado) b.entrarCena(b.atk, b.alvo, mv, true);
      else b.alinharFileira(b.atk, b.alvo, mv, true);
    }
    b.forcarDefesa = !!this.opts.defendido;   // 🛡 palco: ver como defendido
    b.atk.busy = true;
    const orig = FF.Linha.disparar;
    const self = this;
    // grava as referências de cada clipe no instante em que ele dispara (para as alças no palco)
    FF.Linha.disparar = self.envolver(orig);
    try {
      this.viva = this.comSorteio(() => FF.Linha.iniciar(b, b.atk, b.alvo, Object.assign({}, golpe, { roteiro: [{ linha }] }), linha, golpe && golpe._proprio ? { proprio: true } : undefined));
    } finally { FF.Linha.disparar = orig; }
    this._disp = orig;
    this.atraso = -this.viva.t;
    this.tempo = this.viva.t;
  }

  // grava referências e marca os efeitos criados com o id do clipe (para escolher clicando no palco)
  envolver(orig) {
    const self = this;
    return function (bb, viva, c) {
      try { self.gravarRef(bb, viva, c); } catch (e) { /* nada */ }
      const n = bb.fxList.length;
      const r = orig.apply(this, arguments);
      if (c.tipo === 'efeito' && bb.fxList.length > n) bb.fxList[bb.fxList.length - 1]._clipe = c.id;
      return r;
    };
  }

  gravarRef(b, viva, c) {
    const a = viva.actor, t = viva.target;
    const r = { dir: a ? a.dir : 1 };
    if (c.tipo === 'efeito') {
      const fx = c.fixar && viva.foto ? viva.foto : null;   // "Fixar no começo do golpe": a mesma foto que o motor usa
      r.p = fx ? FF.Linha.pontoFoto(fx, c.em, b) : FF.Linha.ponto(b, a, t, c.em);
      // todos os pontos de referência neste instante (trocar "Preso em" sem o efeito sair do lugar)
      r.pontos = {};
      ['atacante', 'peito', 'disparo', 'alvo', 'alvoPes', 'tela'].forEach(em => { try { r.pontos[em] = fx ? FF.Linha.pontoFoto(fx, em, b) : FF.Linha.ponto(b, a, t, em); } catch (e) { /* sem ponto */ } });
      r.kf = b.fov || 1;
      // perspectiva: o motor leva o efeito para a diagonal entre quem solta e o alvo (FF.Linha.mapaPersp) e muda o
      // tamanho pelo da fileira. As alças usam a mesma conta (com as posições deste instante) para ficar em cima dele.
      if (!FF.Linha.efeitoJunto(c) && c.em !== 'alvo' && c.em !== 'alvoPes' && a && t && a !== t) {
        const foto = (f) => ({ latX: f.latX, latG: f.latG, homeX: f.homeX, homeG: f.homeG, base: f.base ? { x: f.base.x, g: f.base.g } : null });
        const A = foto(fx && fx.actor || a), T = foto(fx && fx.target || t), tela = c.em === 'tela';
        r.mapa = (x, y) => (tela && y < 140) ? { x, y } : FF.Linha.mapaPersp(b, A, T, x, y, tela);
      }
      const dono = c.em === 'tela' ? null : (c.em === 'alvo' || c.em === 'alvoPes') ? (fx && fx.target || t) : (fx && fx.actor || a);
      r.kp = dono && dono.scale && b.scale ? dono.scale / b.scale : 1;
    }
    if (c.tipo === 'projetil') { r.de = a.pontoDisparo(); r.ate = t ? t.peito() : null; }
    if (c.tipo === 'acerto' && t) r.p = t.peito();
    if (c.tipo === 'anim') { const f = FF.Linha.lutadorDe(b, a, t, c._tr.quem); if (f) r.f = f; }
    if (c.tipo === 'caminho') { const f = FF.Linha.lutadorDe(b, a, t, c._tr.quem); if (f) { r.f = f; r.p0 = { x: f.x + (f.offX || 0), y: f.y + (f.offY || 0) }; r.r0 = c.reto ? 0 : f.rotExtra || 0; r.e0 = c.reto ? 1 : f.escExtra || 1; r.fl0 = c.flip != null ? !!c.flip : c.reto ? false : !!f.flipExtra; } }
    this.ref[c.id] = r;
  }

  // avança a simulação um passo (dt de jogo fixo)
  passo(dt) {
    const orig = FF.Linha.disparar, self = this;
    FF.Linha.disparar = self.envolver(orig);
    try {
      this.comSorteio(() => {
        const g = FF.Clock.tick(dt);
        this._b.update(g);
        this.tempo = FF.Clock.t - this.atraso;
      });
    } finally { FF.Linha.disparar = orig; }
  }

  // mostra o instante T (re-simula do começo, sem som)
  irPara(golpe, linha, T) {
    this.semSom(() => {
      this.comecar(golpe, linha);
      let guarda = 0;
      while (this.tempo < T - 1e-6 && guarda++ < 60 * 150) this.passo(this.DT);   // até 150 s de cena (antes 30 s)
    });
    this.tempoReal = 0;
  }

  // tempo real (tocando): avança com som
  tocar(dtReal) {
    this._acum = (this._acum || 0) + dtReal;
    let n = 0;
    const rodar = () => { while (this._acum >= this.DT && n++ < 10) { this._acum -= this.DT; this.passo(this.DT); } };
    if (this.opts.semAudio) this.semSom(rodar); else rodar();   // 038: 🔊 desligado = toca mudo
  }

  // ---------- batalha real ----------
  // o.soGolpe (🎮 Testar controles): só o golpe, já na cena (sem entrada, cartão nem saída), com carga e anéis
  async naBatalha(golpe, linha, aoFim, o) {
    clearTimeout(this._fimTimer);   // a luta anterior não pode tirar esta do modo batalha
    this.modo = 'batalha';
    this.zerarRelogio();
    const b = this.novaBatalha();
    this._b = b;
    const mv = Object.assign({}, golpe, { roteiro: [{ linha }] });
    b.atk.ki = b.atk.kiMax; b.atk.rage = 100;
    b.soGolpe = !!(o && o.soGolpe);
    b.testarCarga = true;   // 🔋 "carregar segurando" funciona no Testar na batalha (no palco a cena toca direto)
    b.forcarDefesa = !!this.opts.defendido;   // 🛡 "Último acerto defendido" vale também no Testar na batalha
    this._fimBatalha = false;
    try { await b.execute(b.atk, b.alvo, mv); }
    catch (e) { console.error(e); FF.Estudio.aviso('Erro ao rodar o golpe: ' + e.message, 'erro'); }
    if (this._b !== b) return;   // outra luta (ou a edição) já tomou o palco
    this._fimBatalha = true;
    this._fimTimer = setTimeout(() => { if (this._b === b) this.modo = 'edicao'; aoFim && aoFim(b); }, 600);
  }
  quadroBatalha(dtReal) {
    const g = FF.Clock.tick(dtReal);
    this._b.update(g);
  }
  apertar() { if (this._b) this._b.onPress(); }

  // ---------- desenho ----------
  // 🔍 "Ver fora da tela": o palco encolhe e mostra uma faixa em volta da tela do jogo (o que está fora dela)
  escalaFora() { return this.opts.fora && this.modo !== 'batalha' ? 0.62 : 1; }
  aplicarVista(ctx) { const k = this.escalaFora(); if (k !== 1) { ctx.translate(FF.W / 2, FF.H / 2); ctx.scale(k, k); ctx.translate(-FF.W / 2, -FF.H / 2); } }
  desenhar(extra) {
    const b = this._b, ctx = this.ctx;
    if (!b) return;
    ctx.imageSmoothingEnabled = false;
    const hud = FF.HUD.draw;
    if (!(this.modo === 'batalha' || this.opts.hud)) FF.HUD.draw = () => {};
    const fora = this.escalaFora() !== 1;
    ctx.save();
    if (fora) {
      ctx.fillStyle = '#0b0814'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
      this.aplicarVista(ctx);
    }
    b.vista = { semCenario: !!this.opts.semCenario, semCamera: !!this.opts.semCamera, semEfeitos: !!this.opts.semEfeitos, silhueta: !!this.opts.silhueta };
    // 017/109: teste de contraste — tudo em cinza (e borrado, como "apertar os olhos"): o que importa ainda se destaca?
    if (this.opts.contraste) ctx.filter = this.opts.contraste === 'borrar' ? 'grayscale(1) blur(3px)' : 'grayscale(1)';
    try { b.draw(ctx); } finally { FF.HUD.draw = hud; ctx.filter = 'none'; }
    if (!(this.modo === 'batalha' || this.opts.hud) && b.cartaoAtk && !b.cutsceneVisivel) FF.HUD.cartao(ctx, b);   // 🪪 o cartão aparece mesmo sem o HUD
    if (fora) {   // a borda da tela do jogo e um véu no que está fora dela
      ctx.save();
      ctx.strokeStyle = 'rgba(255,216,74,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.strokeRect(0, 0, FF.W, FF.H); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,216,74,0.9)'; ctx.font = 'bold 24px sans-serif'; ctx.fillText('tela do jogo', 8, -10);
      ctx.restore();
    }
    if (this.modo === 'batalha') { ctx.restore(); return; }
    ctx.save();
    const cam = b.cam;
    if (cam && (cam.zoom !== 1 || cam.x || cam.y)) {
      ctx.translate(FF.W / 2, FF.H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-FF.W / 2 - cam.x, -FF.H / 2 - cam.y);
    }
    if (this.opts.cebola) this.desenharCebola(ctx, b);
    if (this.opts.grade) this.desenharGrade(ctx);
    if (this.opts.refs) this.desenharRefs(ctx, b);
    extra && extra(ctx, b);
    ctx.restore();
    ctx.restore();
  }
  // canvas (px) → coordenadas do jogo (desfaz a vista "fora da tela" e a câmera)
  deCanvas(x, y) {
    const k = this.escalaFora();
    if (k !== 1) { x = (x - FF.W / 2) / k + FF.W / 2; y = (y - FF.H / 2) / k + FF.H / 2; }
    const cam = this._b && this._b.cam;
    if (cam && (cam.zoom !== 1 || cam.x || cam.y)) { x = (x - FF.W / 2) / cam.zoom + FF.W / 2 + cam.x; y = (y - FF.H / 2) / cam.zoom + FF.H / 2 + cam.y; }
    return { x, y };
  }
  // retângulo visível no palco, em coordenadas do jogo
  visivel() { const a = this.deCanvas(0, 0), b = this.deCanvas(this.cv.width, this.cv.height); return { x0: a.x, y0: a.y, x1: b.x, y1: b.y }; }

  desenharGrade(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x <= FF.W; x += 50) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, FF.H); ctx.stroke(); }
    for (let y = 0; y <= FF.H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(FF.W, y + 0.5); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,216,74,0.35)';
    ctx.beginPath(); ctx.moveTo(0, this._b.groundY + 0.5); ctx.lineTo(FF.W, this._b.groundY + 0.5); ctx.stroke();
    ctx.restore();
  }

  cruz(ctx, x, y, cor, r = 6) {
    ctx.strokeStyle = cor; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  }

  desenharRefs(ctx, b) {
    ctx.save();
    for (const f of b.all) {
      const x = f.x + (f.offX || 0), y = f.y + (f.offY || 0);
      this.cruz(ctx, x, y, 'rgba(120,255,140,0.9)');            // pés
      const p = f.peito();
      this.cruz(ctx, p.x, p.y, 'rgba(255,120,200,0.8)', 4);      // peito
      if (f === b.atk) { const d = f.pontoDisparo(); this.cruz(ctx, d.x, d.y, 'rgba(255,216,74,0.95)', 5); }
    }
    ctx.restore();
  }

  desenharCebola(ctx, b) {
    for (const f of b.all) {
      const a = f.anim.a;
      if (!a || a.frames.length < 2) continue;
      [[f.anim.i - 1, 'rgba(255,60,60,0.55)'], [f.anim.i + 1, 'rgba(60,140,255,0.55)']].forEach(([i, cor]) => {
        if (i < 0 || i >= a.frames.length) return;
        FF.drawFrame(ctx, f.sprite, a.frames[i], f.x + (f.offX || 0), f.y + (f.offY || 0), f.scale * (f.escExtra || 1), (f.dir < 0) !== !!f.flipExtra, { tint: cor, alpha: 0.4 });
      });
    }
  }

  // coordenadas do canvas a partir de um evento do mouse/toque (desfaz a câmera)
  pontoTela(e) {
    const r = this.cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * this.cv.width / r.width, y = (e.clientY - r.top) * this.cv.height / r.height;
    return this.deCanvas(x, y);
  }
};
