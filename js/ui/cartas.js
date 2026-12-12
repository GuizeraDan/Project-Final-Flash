// 🃏 Cartas dos golpes e medalhões do seletor de ações (11/12, pedido do usuário: "medalhões do modelo 1 + cartas do
// modelo 4, em tom sério, e que eu possa editar os cartões").
// Usado pelo jogo (js/ui/comando.js) e pelo Estúdio (js/estudio/cartas_ui.js) — o que o Estúdio mostra é o que a luta mostra.
//
// Estilo geral (edicoes.interface.cartas, editado no Estúdio → "🃏 Estilo das cartas e medalhões"):
//   { escala (0.5–1.2, padrão 0.8), ouro, impulso: {sprite, anim, quadro},
//     cats: { corpo|energia|ki|supremo|formas|buffs|tecnicas: { nome?, icone: {sprite, anim, quadro, disco?}, a1, a2, brilho } } }
//   (a1/a2 = degradê do fundo da arte da carta; brilho = luz atrás da pose e do ícone)
// Carta de cada golpe (golpe.carta, editada em Golpes → propriedades do golpe → "🃏 Carta do golpe"):
//   { sprite?, anim?, quadro?  (pose; sem eles = automática: a pose do primeiro acerto do golpe),
//     zoom? (1 = cabe na janela), dx?, dy? (px da arte), espelhar?, a1?, a2?, brilho? (cores só desta carta), legenda? }
window.FF = window.FF || {};

FF.Cartas = {
  PADRAO: {
    escala: 0.8,
    ouro: '#c9a24a',
    impulso: { sprite: 'zl3_dragonball', anim: 'Default', quadro: 0 },
    cats: {
      corpo: { nome: 'Corpo a corpo', icone: { sprite: 'zl3_hud_control', anim: 'Default', quadro: 8 }, a1: '#7a2e1c', a2: '#260b06', brilho: '#ff7a4a' },
      energia: { nome: 'Golpes de Ki', icone: { sprite: 'dw_sactx_512x512_etc2_control_ui_pack_14ae2d2c', anim: 'Todos', quadro: 5 },   // (bola de ki, pedido do usuário 11/12)
      a1: '#1e5d93', a2: '#0b2440', brilho: '#5cc8ff' },
      ki: { nome: 'Carregar Ki', icone: { sprite: 'zl3_hud_control', anim: 'Default', quadro: 11 }, a1: '#6a5714', a2: '#221b04', brilho: '#ffd65a' },
      supremo: { nome: 'Supremo', icone: { sprite: 'zl3_hud_control', anim: 'Super', quadro: 0 }, a1: '#7a5a12', a2: '#271b02', brilho: '#ffcf5a' },
      formas: { nome: 'Transformações', icone: { sprite: 'zl3_hud_control', anim: 'Default', quadro: 13 }, a1: '#56287a', a2: '#1b0a29', brilho: '#c88bff' },
      buffs: { nome: 'Buffs', icone: { sprite: 'zl3_hud_control', anim: 'Default', quadro: 10 }, a1: '#7a1c1c', a2: '#270707', brilho: '#ff5a3a' },
      tecnicas: { nome: 'Técnicas', icone: { sprite: 'zl3_hud_control', anim: 'Default', quadro: 14 }, a1: '#1c5a4a', a2: '#07241d', brilho: '#5affc8' },
    },
  },
  ORDEM: ['corpo', 'energia', 'ki', 'supremo', 'formas', 'buffs', 'tecnicas'],

  // estilo em uso: o padrão com as edições por cima (campo a campo; o ícone é trocado inteiro)
  config(extra) {
    const P = this.PADRAO;
    const ed = extra || ((FF.Edicoes && (FF.Edicoes.dados().interface || {}).cartas) || {});
    const out = { escala: ed.escala != null ? +ed.escala : P.escala, ouro: ed.ouro || P.ouro, impulso: Object.assign({}, P.impulso, ed.impulso || {}), cats: {} };
    for (const c of this.ORDEM) out.cats[c] = Object.assign({}, P.cats[c], (ed.cats || {})[c] || {});
    out.escala = Math.max(0.5, Math.min(1.2, out.escala || 0.8));
    return out;
  },
  cat(c, cfg) { return (cfg || this.config()).cats[c] || this.PADRAO.cats.corpo; },
  nomeCat(c, cfg) { return this.cat(c, cfg).nome || (this.PADRAO.cats[c] || {}).nome || c; },

  // medalhão do golpe (a mesma regra do menu da batalha: FF.MenuGolpes.categoriaDoLutador), sem precisar do lutador
  categoria(m, def) {
    if (!m) return 'corpo';
    const passos = (m.roteiro || []).flatMap(p => [p, ...((p && p.linha && p.linha.trilhas) || []).flatMap(tr => (tr.clipes || []).filter(c => c.tipo === 'acao').map(c => c.passo || {}))]);
    if (m.supremo) return 'supremo';
    if (FF.Battle.formaDestino && FF.Battle.formaDestino(m)) return 'formas';
    const af = FF.Battle.tipoGolpe(m);
    if (af === 'corpo' || af === 'energia') return af;
    const aplica = passos.filter(p => typeof p.aplicar === 'string');
    if (aplica.length) return 'buffs';
    if (passos.some(p => p.ki > 0) && !FF.Battle.ofensivo(m)) return 'ki';
    return FF.Battle.ofensivo(m) ? 'corpo' : 'tecnicas';
  },

  // ---------------------------------------------------------------- quadros de sprites
  async quadro(spec) {
    if (!spec || !spec.sprite) return null;
    const set = FF.Assets.sprites[spec.sprite] || await FF.Assets.loadSprite(spec.sprite).catch(() => null);
    if (!set) return null;
    const a = set.anim(spec.anim) || Object.values(set.def.anims || {})[0];
    if (!a || !a.frames || !a.frames.length) return null;
    const i = Math.max(0, Math.min(a.frames.length - 1, Math.round(+spec.quadro || 0)));
    return { set, f: a.frames[i], n: a.frames.length };
  },
  // desenha um quadro inteiro, centrado, ocupando o canvas (ícones)
  desenharCentro(cv, set, f, cheio) {
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const [ai, sx, sy, w, h] = f, img = set.images[ai]; if (!img) return;
    const s = Math.min(cv.width / w, cv.height / h) * (cheio || 1);
    const dw = w * s, dh = h * s;
    g.save();
    if (set.espelhar && set.espelhar(f)) { g.translate(cv.width, 0); g.scale(-1, 1); }
    g.drawImage(img, sx, sy, w, h, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
    g.restore();
  },
  // canvas com o ícone (medalhão). spec.disco = desenha o disco vazio do Z Legends 3 atrás (ícones soltos)
  icone(spec, px) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = px || 96;
    cv.className = 'ffc-icone';
    this.pintarIcone(cv, spec);
    return cv;
  },
  async pintarIcone(cv, spec) {
    const ver = (cv._ver = (cv._ver || 0) + 1);
    const q = await this.quadro(spec);
    const disco = spec && spec.disco ? await this.quadro({ sprite: 'zl3_hud_control', anim: 'Default', quadro: 6 }) : null;
    if (cv._ver !== ver) return;
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    if (disco) this.desenharCentro(cv, disco.set, disco.f);
    if (q) this.desenharCentro(cv, q.set, q.f, disco ? 0.62 : 1);
    cv.classList.toggle('vazio', !q);
  },

  // ---------------------------------------------------------------- pose automática da carta
  // a pose do golpe no instante do primeiro acerto (ou projétil/raio), na trilha "Quem solta";
  // entre os quadros até ali, o último que ainda é "pose" (sem o raio esticado do lado)
  linhaDe(move) { return ((move && move.roteiro) || []).map(p => p && p.linha).find(Boolean) || (move && move.linha) || null; },
  poseAuto(def, formaId, move) {
    const forma = (def && def.formas && (def.formas[formaId] || def.formas[(def.formaInicial || 'base')] || Object.values(def.formas)[0])) || {};
    const spriteForma = forma.sprite;
    const traduz = (sprite, anim) => {
      if (!sprite || sprite === spriteForma) {
        const bib = forma.animsBiblioteca && forma.animsBiblioteca[anim];
        if (bib && bib.sprite) return { sprite: bib.sprite, anim: bib.anim };
        return { sprite: spriteForma, anim: (forma.anims && forma.anims[anim]) || anim };
      }
      return { sprite, anim };
    };
    const parado = traduz(null, 'parado');
    const L = this.linhaDe(move);
    if (!L) return Object.assign(parado, { quadro: 0 });
    let tHit = Infinity, clipes = [];
    (L.trilhas || []).forEach(tr => {
      (tr.clipes || []).forEach(c => {
        if (c.tipo === 'acerto' || c.tipo === 'projetil' || c.tipo === 'raio') tHit = Math.min(tHit, +c.t || 0);
        if (tr.tipo === 'lutador' && (tr.quem || 'atacante') === 'atacante' && c.tipo === 'anim' && c.anim) clipes.push(c);
      });
    });
    if (!clipes.length) return Object.assign(parado, { quadro: 0 });
    clipes.sort((a, b) => (+a.t || 0) - (+b.t || 0));
    if (!isFinite(tHit)) { const longo = clipes.slice().sort((a, b) => (+b.d || 0) - (+a.d || 0))[0]; tHit = (+longo.t || 0) + (+longo.d || 0.4) / 2; }
    const antes = clipes.filter(k => (+k.t || 0) <= tHit + 0.001);
    const lista = (antes.length ? antes : [clipes[0]]).reverse();   // do clipe do acerto para trás (se ele não mostra o lutador)
    const cands = lista.map((c, j) => Object.assign(traduz(c.sprite, c.anim), { _clipe: c, _t: j === 0 ? Math.max(0, tHit - (+c.t || 0)) : Infinity }));
    return Object.assign({}, cands[0], { _cands: cands });
  },
  // escolhe o quadro da pose automática (precisa do sprite carregado)
  async resolverPose(def, formaId, move) {
    const cfg = (move && move.carta) || {};
    if (cfg.sprite && cfg.anim) return { sprite: cfg.sprite, anim: cfg.anim, quadro: +cfg.quadro || 0, manual: true };
    const p = this.poseAuto(def, formaId, move);
    if (p.quadro != null) return p;
    // tamanho do lutador parado: a pose da carta não pode ser só o raio nem ter os anéis de energia em volta
    let ref = null;
    const forma = (def && def.formas && (def.formas[formaId] || Object.values(def.formas)[0])) || {};
    const setF = forma.sprite && (FF.Assets.sprites[forma.sprite] || await FF.Assets.loadSprite(forma.sprite).catch(() => null));
    const ap = setF && setF.anim((forma.anims && forma.anims.parado) || 'Parado');
    if (ap && ap.frames.length) ref = ap.frames[0];
    const cabe = (f) => ref ? f[3] <= ref[3] * 1.6 && f[4] <= ref[4] * 1.35 && f[4] >= ref[4] * 0.55 : f[3] <= f[4] * 1.7;
    let reserva = null;
    for (const c0 of p._cands || [p]) {
      const set = FF.Assets.sprites[c0.sprite] || await FF.Assets.loadSprite(c0.sprite).catch(() => null);
      const a = set && set.anim(c0.anim);
      if (!a || !a.frames.length) continue;
      const n = a.frames.length, c = c0._clipe || {};
      const de = Math.max(0, Math.min(n - 1, +c.de || 0)), ate = c.ate != null ? Math.max(de, Math.min(n - 1, +c.ate)) : n - 1;
      const fps = +c.fps || +a.fps || 12;
      let i = isFinite(c0._t) ? de + Math.floor(c0._t * fps) : ate;
      if (i > ate) i = a.loop ? de + ((i - de) % (ate - de + 1)) : ate;
      let j = i;
      while (j > de && !cabe(a.frames[j])) j--;
      if (cabe(a.frames[j])) return { sprite: c0.sprite, anim: c0.anim, quadro: j };
      if (!reserva) { j = i; while (j > de && a.frames[j][3] > a.frames[j][4] * 1.7) j--; reserva = { sprite: c0.sprite, anim: c0.anim, quadro: j }; }
    }
    return reserva || { sprite: p.sprite, anim: p.anim, quadro: 0 };
  },
  // desenha a pose na janela da arte (pé embaixo, centrado; zoom/dx/dy/espelhar da carta)
  async pintarArte(cv, def, formaId, move, dir) {
    const ver = (cv._ver = (cv._ver || 0) + 1);
    const pose = await this.resolverPose(def, formaId, move);
    const q = pose && await this.quadro(pose);
    if (cv._ver !== ver) return;
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    cv._pose = pose;
    if (!q) return;
    const k = (move && move.carta) || {};
    const [ai, sx, sy, w, h] = q.f, img = q.set.images[ai]; if (!img) return;
    const W = cv.width, H = cv.height;
    let s = Math.min(H * 0.84 / h, W * 0.92 / w);
    s = Math.min(s, H * 0.84 / 60 * 1.6);   // quadros pequenos não viram um borrão gigante
    s *= (+k.zoom || 1);
    const dw = w * s, dh = h * s;
    const x = (W - dw) / 2 + (+k.dx || 0) * W / 136, y = H - 6 * H / 120 - dh + (+k.dy || 0) * H / 120;
    let flip = !!k.espelhar !== (dir < 0);
    if (q.set.espelhar && q.set.espelhar(q.f)) flip = !flip;
    g.save();
    if (flip) { g.translate(x + dw, y); g.scale(-1, 1); g.drawImage(img, sx, sy, w, h, 0, 0, dw, dh); }
    else g.drawImage(img, sx, sy, w, h, x, y, dw, dh);
    g.restore();
  },

  // ---------------------------------------------------------------- a carta
  // o = { def, forma, move, cat, dano: [a, b] | texto, bloqueio: texto, sel, cfg, dir, parceiro }
  custoTexto(m) {
    if (!m) return ['', ''];
    if (m.custoFuria) return [m.custoFuria + '%', 'FÚRIA'];
    if (m.custoKi) return [String(m.custoKi), 'KI'];
    return ['—', ''];
  },
  tipoTexto(m) {
    const t = FF.Battle && FF.Battle.tipoGolpe ? FF.Battle.tipoGolpe(m) : (m && m.tipo);
    return { corpo: 'Corpo', energia: 'Energia', suporte: 'Suporte', transformacao: 'Forma' }[t] || (m && m.supremo ? 'Supremo' : 'Técnica');
  },
  cores(el, cat, move, cfg) {
    const C = this.cat(cat, cfg), k = (move && move.carta) || {};
    el.style.setProperty('--ffc-a1', k.a1 || C.a1);
    el.style.setProperty('--ffc-a2', k.a2 || C.a2);
    el.style.setProperty('--ffc-brilho', k.brilho || C.brilho);
    el.style.setProperty('--ffc-ouro', (cfg || this.config()).ouro);
  },
  carta(o) {
    const cfg = o.cfg || this.config();
    const m = o.move || {}, k = m.carta || {};
    const mk = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const el = mk('div', 'ffc-carta' + (o.sel ? ' sel' : '') + (o.bloqueio ? ' off' : ''));
    this.cores(el, o.cat, m, cfg);
    const inn = mk('div', 'ffc-in');
    const [cv, cu] = this.custoTexto(m);
    const custo = mk('div', 'ffc-custo', '<div><b></b><small></small></div>');
    custo.querySelector('b').textContent = cv; custo.querySelector('small').textContent = cu;
    const emb = this.icone(this.cat(o.cat, cfg).icone, 64); emb.classList.add('ffc-emb');
    const arte = mk('div', 'ffc-arte');
    const acv = document.createElement('canvas'); acv.width = 272; acv.height = 240;
    arte.appendChild(acv);
    this.pintarArte(acv, o.def, o.forma, m, o.dir || 1);
    inn.append(custo, emb, arte);
    if (o.bloqueio) {
      const v = mk('div', 'ffc-veu', '<svg viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="6" width="10" height="7" rx="1"/><path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6"/></svg><span></span>');
      v.querySelector('span').textContent = o.bloqueio;
      inn.appendChild(v);
    }
    const nome = mk('div', 'ffc-nome'); nome.textContent = (m.nome || '—') + (o.boost ? ' ×' + (o.boost + 1) : '');
    if (k.legenda) { const l = mk('small'); l.textContent = k.legenda; nome.appendChild(l); }
    const st = mk('div', 'ffc-st', '<span>Dano<b></b></span><span><i></i><b></b></span>');
    const dano = Array.isArray(o.dano) ? o.dano[0] + '–' + o.dano[1] : (o.dano || '—');
    st.querySelector('span b').textContent = dano;
    st.querySelector('span:last-child i').textContent = o.parceiro ? 'Conjunto' : 'Tipo';
    st.querySelector('span:last-child b').textContent = o.parceiro || this.tipoTexto(m);
    inn.append(nome, st);
    el.appendChild(inn);
    el._arte = acv;
    return el;
  },
};
