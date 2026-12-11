// 🃏 Estúdio — cartas dos golpes e medalhões do seletor de ações (pedido do usuário, 11/12: "que eu possa editar esses cartões").
//  • FF.EstudioCartas.grupo(g, host): Golpes → propriedades do golpe → "🃏 Carta do golpe" — prévia igual à da luta + pose
//    (automática = a do primeiro acerto, ou qualquer animação/quadro da biblioteca), zoom, posição, espelhar, cores próprias, legenda.
//    Grava em golpe.carta (vai junto com o golpe ao salvar).
//  • FF.EstudioCartas.abrirEstilo(): janela "🃏 Estilo das cartas e medalhões" — para todos os golpes: ícone de cada medalhão
//    (qualquer quadro da biblioteca), nome, cores da carta, ícone das bolinhas do Impulso, ouro e o tamanho do menu na batalha.
//    Grava em edicoes.interface.cartas (FF.Cartas.config junta com o padrão).
window.FF = window.FF || {};

FF.EstudioCartas = {
  // ---------------------------------------------------------------- utilidades
  clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
  async nQuadros(sprite, anim) {
    const set = FF.Assets.sprites[sprite] || await FF.Assets.loadSprite(sprite).catch(() => null);
    const a = set && set.anim(anim);
    return a && a.frames ? a.frames.length : 1;
  },
  // linha "rótulo | controle deslizante | valor"
  deslizante(rotulo, valor, min, max, passo, aoMudar, fmt, dica) {
    const E = FF.Estudio;
    const row = E.el('label', 'es-campo es-campo-faixa');
    const r = E.el('span', 'es-rot'); r.textContent = rotulo; row.appendChild(r);
    const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = passo; inp.value = valor;
    const v = E.el('span', 'es-vol-v'); const mostra = () => { v.textContent = fmt ? fmt(+inp.value) : inp.value; }; mostra();
    inp.oninput = () => { mostra(); aoMudar(+inp.value, true); };
    inp.onchange = () => aoMudar(+inp.value, false);
    if (dica) row.title = dica;
    row.append(inp, v);
    row._inp = inp;
    return row;
  },
  corCampo(rotulo, valor, aoMudar) {
    const E = FF.Estudio;
    const row = E.el('label', 'es-campo es-campo-cor');
    const r = E.el('span', 'es-rot'); r.textContent = rotulo; row.appendChild(r);
    const inp = document.createElement('input'); inp.type = 'color'; inp.value = this.hex(valor);
    inp.oninput = () => aoMudar(inp.value, true); inp.onchange = () => aoMudar(inp.value, false);
    row.appendChild(inp);
    return row;
  },
  hex(c) { if (/^#[0-9a-f]{6}$/i.test(c || '')) return c; if (/^#[0-9a-f]{3}$/i.test(c || '')) return '#' + c.slice(1).split('').map(x => x + x).join(''); return '#888888'; },

  // ---------------------------------------------------------------- 🃏 carta de um golpe (inspetor do golpe)
  grupo(g, host, fechado) {
    const E = FF.Estudio, C = FF.Cartas, self = this;
    const k = fechado ? fechado('carta', '🃏 Carta do golpe') : E.grupo('🃏 Carta do golpe', false);
    k.classList.add('es-carta-grupo');
    const pid = host.cfg.atacante, def = host.defs[pid], fid = host.cfg.forma;
    // no Estúdio a cena do golpe mora em host.doc.linha (no jogo fica em golpe.roteiro)
    const mov = () => Object.assign({}, g, { roteiro: [{ linha: host.doc.linha }] });
    const cat = C.categoria(mov(), def), cfg = C.config();
    const carta = () => g.carta || (g.carta = {});
    const limpar = () => { if (g.carta && !Object.keys(g.carta).length) delete g.carta; };
    const mudou = (rot, aoVivo) => { limpar(); if (!aoVivo) host.mudou(rot); prev(); };

    // prévia (a mesma função da luta)
    const caixa = E.el('div', 'es-carta-previa');
    const prev = () => {
      caixa.innerHTML = '';
      const par = g.requer && g.requer.parceiro;
      const el = C.carta({ def, forma: fid, move: mov(), cat, cfg, dano: '—', parceiro: par ? String(par.id || par) : '', sel: true });
      caixa.appendChild(el);
      const leg = E.el('div', 'es-carta-leg');
      leg.innerHTML = '<b></b><span></span>';
      leg.querySelector('b').textContent = '● ' + C.nomeCat(cat, cfg);
      leg.querySelector('span').textContent = g.carta && g.carta.sprite ? 'pose escolhida' : 'pose automática (1º acerto)';
      caixa.appendChild(leg);
    };
    prev();
    k.appendChild(caixa);
    k.appendChild(E.el('p', 'es-dica', 'É assim que este golpe aparece no leque de cartas da batalha (o dano de verdade é calculado na luta, contra o alvo).'));

    // pose
    const manual = !!(g.carta && g.carta.sprite && g.carta.anim);
    k.appendChild(E.campo('select', 'Pose', manual ? 'manual' : 'auto', async (v) => {
      if (v === 'auto') { if (g.carta) { delete g.carta.sprite; delete g.carta.anim; delete g.carta.quadro; } mudou('Pose da carta'); host.renderProps(); return; }
      const p = await C.resolverPose(def, fid, Object.assign(mov(), { carta: null }));   // começa da automática
      Object.assign(carta(), { sprite: p.sprite, anim: p.anim, quadro: p.quadro || 0 });
      mudou('Pose da carta'); host.renderProps();
    }, { lista: [['auto', 'Automática — a pose do primeiro acerto'], ['manual', 'Escolhida por mim']],
      dica: 'Automática: o Estúdio pega a animação de quem solta no instante do primeiro acerto do golpe (muda sozinha se você mudar a cena).' }));
    if (manual) {
      const c = g.carta;
      const linha = E.el('div', 'es-linha-botoes');
      linha.appendChild(E.botao('🎞 Escolher na biblioteca…', () => {
        E.escolherSprite({ titulo: '🃏 Pose da carta — ' + (g.nome || 'golpe'), atual: { sprite: c.sprite, anim: c.anim }, inicio: c.sprite,
          aoEscolher: (anim, sprite) => { Object.assign(carta(), { sprite, anim, quadro: 0 }); mudou('Pose da carta'); host.renderProps(); } });
      }, 'Qualquer animação de qualquer sprite (do personagem, do acervo, importados)'));
      const nome = E.el('span', 'es-carta-pose'); nome.textContent = c.sprite + ' · ' + c.anim; linha.appendChild(nome);
      k.appendChild(linha);
      const fx = this.deslizante('Quadro', +c.quadro || 0, 0, 0, 1, (v, vivo) => { c.quadro = v; mudou('Quadro da carta', vivo); }, (v) => (v + 1) + '');
      k.appendChild(fx);
      this.nQuadros(c.sprite, c.anim).then(n => { fx._inp.max = Math.max(0, n - 1); fx.querySelector('.es-vol-v').textContent = ((+c.quadro || 0) + 1) + ' / ' + n; fx._inp.oninput = () => { c.quadro = +fx._inp.value; fx.querySelector('.es-vol-v').textContent = (c.quadro + 1) + ' / ' + n; mudou('Quadro da carta', true); }; });
    }
    k.appendChild(this.deslizante('Zoom', Math.round((g.carta && g.carta.zoom || 1) * 100), 40, 260, 5, (v, vivo) => { if (v === 100) delete carta().zoom; else carta().zoom = v / 100; mudou('Zoom da carta', vivo); }, (v) => v + '%'));
    k.appendChild(this.deslizante('Posição ↔', (g.carta && g.carta.dx) || 0, -70, 70, 1, (v, vivo) => { if (!v) delete carta().dx; else carta().dx = v; mudou('Posição da carta', vivo); }));
    k.appendChild(this.deslizante('Posição ↕', (g.carta && g.carta.dy) || 0, -70, 70, 1, (v, vivo) => { if (!v) delete carta().dy; else carta().dy = v; mudou('Posição da carta', vivo); }));
    k.appendChild(E.campo('check', 'Espelhar a pose', !!(g.carta && g.carta.espelhar), (v) => { if (v) carta().espelhar = true; else delete carta().espelhar; mudou('Espelhar a carta'); }));

    // cores
    const proprias = !!(g.carta && (g.carta.a1 || g.carta.a2 || g.carta.brilho));
    k.appendChild(E.campo('select', 'Cores do fundo', proprias ? 'proprias' : 'cat', (v) => {
      const C0 = C.cat(cat, cfg);
      if (v === 'cat') { delete carta().a1; delete carta().a2; delete carta().brilho; }
      else Object.assign(carta(), { a1: C0.a1, a2: C0.a2, brilho: C0.brilho });
      mudou('Cores da carta'); host.renderProps();
    }, { lista: [['cat', 'As da categoria (' + C.nomeCat(cat, cfg) + ')'], ['proprias', 'Próprias deste golpe']], dica: 'As cores de cada categoria se mudam em ⚙ Estilo das cartas e medalhões.' }));
    if (proprias) {
      [['a1', 'Fundo (centro)'], ['a2', 'Fundo (borda)'], ['brilho', 'Brilho atrás da pose']].forEach(([key, rot]) =>
        k.appendChild(this.corCampo(rot, g.carta[key] || C.cat(cat, cfg)[key], (v, vivo) => { carta()[key] = v; mudou('Cor da carta', vivo); })));
    }
    k.appendChild(E.campo('texto', 'Legenda (opcional)', g.carta && g.carta.legenda, (v) => { if (v) carta().legenda = v; else delete carta().legenda; mudou('Legenda da carta'); },
      { placeholder: 'ex.: Técnica da Tartaruga', dica: 'Linha pequena embaixo do nome, na carta.' }));
    const bts = E.el('div', 'es-linha-botoes');
    bts.appendChild(E.botao('↺ Carta padrão', () => { delete g.carta; host.mudou('Carta padrão'); host.renderProps(); }, 'Volta tudo desta carta ao automático'));
    bts.appendChild(E.botao('⚙ Estilo de todas as cartas e medalhões…', () => self.abrirEstilo(() => host.renderProps()), 'Ícones dos medalhões, cores de cada categoria, Esferas do Impulso e tamanho do menu'));
    k.appendChild(bts);
    return k;
  },

  // ---------------------------------------------------------------- ⚙ estilo geral (janela)
  abrirEstilo(aoSalvar, inicial, catInicial) {
    const E = FF.Estudio, C = FF.Cartas, self = this;
    const salvo = this.clone((FF.Edicoes.dados().interface || {}).cartas) || {};
    let ed = inicial ? this.clone(inicial) : this.clone(salvo);
    let catPrev = catInicial || 'energia', mexeu = false;
    const raiz = E.el('div', 'es-cartas-estilo');
    const esq = E.el('div', 'es-ce-prev'), dir = E.el('div', 'es-ce-campos');
    raiz.append(esq, dir);
    const cfg = () => C.config(ed);
    const marcar = () => { mexeu = true; previa(); };
    const catEd = (c) => { ed.cats = ed.cats || {}; return ed.cats[c] || (ed.cats[c] = {}); };

    // ---- prévia: arco com os medalhões + uma carta de exemplo da categoria escolhida
    const previa = () => {
      const k = cfg();
      esq.innerHTML = '';
      esq.style.setProperty('--oct-e', k.escala);
      const palco = E.el('div', 'es-ce-palco');
      const arco = E.el('div', 'es-ce-arco');
      const n = C.ORDEM.length, span = 130, ks = C.ORDEM.indexOf(catPrev);
      const w = C.ORDEM.map((c, i) => (i === ks ? 1.7 : 1)), tot = w.reduce((a, b) => a + b, 0) - (w[0] + w[n - 1]) / 2;
      let acc = 0; const ang = w.map((x, i) => { if (i) acc += (w[i - 1] + x) / 2; return (-span * 0.68 + span * acc / tot) * Math.PI / 180; });
      const R = 150 * k.escala / 0.8, cx = 205, cy = 250;
      const fio = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); fio.setAttribute('class', 'es-ce-fio'); fio.setAttribute('width', '100%'); fio.setAttribute('height', '100%');
      const pa = (a) => [cx - R * Math.cos(a), cy + R * Math.sin(a)];
      const [x0, y0] = pa(ang[0] - 0.1), [x1, y1] = pa(ang[n - 1] + 0.1);
      fio.innerHTML = '<path d="M' + x0 + ' ' + y0 + ' A' + R + ' ' + R + ' 0 0 0 ' + x1 + ' ' + y1 + '" fill="none" stroke="rgba(0,0,0,.65)" stroke-width="5"/><path d="M' + x0 + ' ' + y0 + ' A' + R + ' ' + R + ' 0 0 0 ' + x1 + ' ' + y1 + '" fill="none" stroke="' + k.ouro + '" stroke-width="1.6"/>';
      arco.appendChild(fio);
      C.ORDEM.forEach((c, i) => {
        const b = E.el('button', 'es-ce-med' + (c === catPrev ? ' sel' : ''));
        b.title = C.nomeCat(c, k) + ' — clique para ver a carta desta categoria';
        const [x, y] = pa(ang[i]); b.style.left = x + 'px'; b.style.top = y + 'px';
        b.style.setProperty('--ouro', k.ouro); b.style.setProperty('--brilho', k.cats[c].brilho);
        b.appendChild(C.icone(k.cats[c].icone, 96));
        b.onclick = () => { catPrev = c; previa(); const d = dir.querySelector('[data-cat="' + c + '"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } };
        arco.appendChild(b);
      });
      const faixa = E.el('div', 'es-ce-faixa'); faixa.innerHTML = '<b></b><small>3 cartas · 1 bloqueada</small>';
      faixa.querySelector('b').textContent = C.nomeCat(catPrev, k);
      const exemplo = { nome: 'Kamehameha', custoKi: 30, tipo: 'energia', carta: { sprite: 'gokubase', anim: 'Special_Kamehameha_Chao_Frente', quadro: 2 } };
      const cartas = E.el('div', 'es-ce-cartas');
      cartas.style.fontSize = (16 * k.escala / 0.8) + 'px';
      [['Kamehameha', '', 2], ['Bloqueada', 'Precisa do Kaioken ativo', 6]].forEach(([n, bl, q], j) => {
        const m = Object.assign({}, exemplo, { nome: j ? 'Kamehameha Kaioken' : n, custoKi: j ? 40 : 30, carta: j ? { sprite: 'gokubase', anim: 'Special_3xKaiokenKamehameha_Pt1', quadro: 6 } : exemplo.carta });
        const el = C.carta({ def: null, move: m, cat: catPrev, cfg: k, dano: j ? '170–196' : '118–136', bloqueio: bl, sel: !j });
        cartas.appendChild(el);
      });
      const imp = E.el('div', 'es-ce-imp'); imp.innerHTML = '<span>IMPULSO</span>';
      for (let i = 0; i < 5; i++) { const o = E.el('i', i < 2 ? 'usar' : ''); o.appendChild(C.icone(k.impulso, 48)); imp.appendChild(o); }
      palco.append(arco, faixa, cartas, imp);
      esq.appendChild(palco);
      esq.appendChild(E.el('p', 'es-dica', 'Prévia no tamanho da batalha numa tela de 1280 × 720 (' + Math.round(k.escala * 100) + '%). Clique num medalhão para ver a carta daquela categoria.'));
    };

    // ---- campos
    const geral = E.grupo('Geral', true); geral.setAttribute('data-sempre-aberto', '');
    geral.appendChild(this.deslizante('Tamanho do menu na batalha', Math.round(cfg().escala * 100), 50, 120, 5, (v) => { ed.escala = v / 100; marcar(); }, (v) => v + '%',
      'Medalhões, cartas, faixa e Impulso juntos. 80% é o tamanho aprovado nos modelos.'));
    geral.appendChild(this.corCampo('Dourado (fio, anéis, molduras)', cfg().ouro, (v) => { ed.ouro = v; marcar(); }));
    const impRow = E.el('div', 'es-ce-icone');
    const impCv = C.icone(cfg().impulso, 64);
    impRow.append(E.el('span', 'es-rot', 'Bolinhas do Impulso'), impCv);
    impRow.appendChild(E.botao('Trocar…', () => E.escolherSprite({ titulo: '🃏 Bolinha do Impulso', atual: cfg().impulso, inicio: cfg().impulso.sprite,
      aoEscolher: (anim, sprite) => { ed.impulso = { sprite, anim, quadro: 0 }; C.pintarIcone(impCv, ed.impulso); marcar(); quadroImp(); } })));
    geral.appendChild(impRow);
    const impQ = E.el('div'); geral.appendChild(impQ);
    const quadroImp = () => {
      impQ.innerHTML = '';
      const sp = cfg().impulso;
      const fx = this.deslizante('Quadro', +sp.quadro || 0, 0, 0, 1, (v) => { ed.impulso = Object.assign({}, cfg().impulso, { quadro: v }); C.pintarIcone(impCv, ed.impulso); marcar(); });
      impQ.appendChild(fx);
      this.nQuadros(sp.sprite, sp.anim).then(n => { fx._inp.max = Math.max(0, n - 1); if (n <= 1) fx.style.display = 'none'; });
    };
    quadroImp();
    dir.appendChild(geral);

    C.ORDEM.forEach(c => {
      const g = E.grupo(C.nomeCat(c, cfg()), c === catPrev); g.dataset.cat = c; g.setAttribute('data-sempre-aberto', '');
      g.addEventListener('toggle', () => { if (g.open) { catPrev = c; previa(); } });
      const titulo = g.querySelector('summary');
      g.appendChild(E.campo('texto', 'Nome na faixa', catEd(c).nome || '', (v) => { if (v) catEd(c).nome = v; else delete catEd(c).nome; titulo.textContent = C.nomeCat(c, cfg()); marcar(); },
        { placeholder: C.PADRAO.cats[c].nome }));
      const row = E.el('div', 'es-ce-icone');
      const cv = C.icone(cfg().cats[c].icone, 64);
      row.append(E.el('span', 'es-rot', 'Ícone do medalhão'), cv);
      const qbox = E.el('div');
      const montarQ = () => {
        qbox.innerHTML = '';
        const sp = cfg().cats[c].icone;
        const nm = E.el('div', 'es-dica'); nm.textContent = sp.sprite + ' · ' + sp.anim; qbox.appendChild(nm);
        const fx = this.deslizante('Quadro', +sp.quadro || 0, 0, 0, 1, (v) => { catEd(c).icone = Object.assign({}, cfg().cats[c].icone, { quadro: v }); C.pintarIcone(cv, catEd(c).icone); marcar(); }, (v) => (v + 1) + '');
        qbox.appendChild(fx);
        this.nQuadros(sp.sprite, sp.anim).then(n => { fx._inp.max = Math.max(0, n - 1); if (n <= 1) fx.style.display = 'none'; });
        qbox.appendChild(E.campo('check', 'Disco do Z Legends 3 atrás', !!sp.disco, (v) => { catEd(c).icone = Object.assign({}, cfg().cats[c].icone, { disco: v || undefined }); C.pintarIcone(cv, catEd(c).icone); marcar(); },
          { dica: 'Para ícones soltos (sem o círculo cinza): desenha o disco vazio do Z Legends 3 atrás.' }));
      };
      row.appendChild(E.botao('Trocar…', () => E.escolherSprite({ titulo: '🃏 Ícone — ' + C.nomeCat(c, cfg()), atual: cfg().cats[c].icone, inicio: cfg().cats[c].icone.sprite,
        aoEscolher: (anim, sprite) => { catEd(c).icone = { sprite, anim, quadro: 0 }; C.pintarIcone(cv, catEd(c).icone); marcar(); montarQ(); } }), 'Qualquer quadro de qualquer sprite da biblioteca'));
      g.appendChild(row);
      montarQ(); g.appendChild(qbox);
      [['a1', 'Fundo da carta (centro)'], ['a2', 'Fundo da carta (borda)'], ['brilho', 'Brilho (pose e medalhão)']].forEach(([key, rot]) =>
        g.appendChild(this.corCampo(rot, cfg().cats[c][key], (v) => { catEd(c)[key] = v; marcar(); })));
      g.appendChild(E.botao('↺ Padrão desta categoria', () => { if (ed.cats) delete ed.cats[c]; marcar(); m.fechar(); self._reabrir(ed, aoSalvar, c); }));
      dir.appendChild(g);
    });

    const pe = E.el('div', 'es-modal-botoes');
    pe.appendChild(E.botao('↺ Tudo padrão', () => { ed = {}; marcar(); m.fechar(); self._reabrir(ed, aoSalvar, catPrev); }, 'Volta ícones, cores e tamanho ao padrão (só vale depois de salvar)'));
    pe.appendChild(E.botao('Cancelar', () => m.fechar()));
    pe.appendChild(E.botao('💾 Salvar no jogo', () => {
      const limpo = this.limpar(ed);
      E.salvarNoJogo(['interface', 'cartas'], Object.keys(limpo).length ? limpo : null, '💾 Estilo das cartas e medalhões salvo.');
      mexeu = false; m.fechar(); aoSalvar && aoSalvar();
    }, 'Vale na hora neste aparelho e vai para todos pelo ☁', 'principal'));
    const corpo = E.el('div'); corpo.append(raiz, pe);
    const m = E.modal('🃏 Estilo das cartas e medalhões', corpo, { larga: true });
    this._ed = () => ed;
    previa();
    return m;
  },
  _reabrir(ed, aoSalvar, cat) { return this.abrirEstilo(aoSalvar, ed || {}, cat); },   // reabre com o rascunho (após ↺) sem perder o resto
  limpar(ed) {
    const o = this.clone(ed) || {};
    if (o.cats) { for (const c of Object.keys(o.cats)) { const x = o.cats[c]; Object.keys(x).forEach(k => { if (x[k] === undefined || x[k] === '') delete x[k]; }); if (!Object.keys(x).length) delete o.cats[c]; } if (!Object.keys(o.cats).length) delete o.cats; }
    if (o.escala === FF.Cartas.PADRAO.escala) delete o.escala;
    if (o.ouro === FF.Cartas.PADRAO.ouro) delete o.ouro;
    return o;
  },
};
