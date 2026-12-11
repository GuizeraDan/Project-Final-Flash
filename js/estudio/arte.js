// Estúdio — 🪪 arte do cartão de ataque: importar uma imagem do aparelho e escolher o recorte (proporção do cartão).
//   FF.EstudioArte.abrir({ titulo, atual: {img, x, y, w, h} | null, chave, def, formId, texto, aoSalvar(arte | null) })
// A imagem vai para o IndexedDB do aparelho (FF.ImagensUsr, assets/img/usr/arte_<chave>_<marca>.png) e sobe para o
// GitHub junto com as edições; quem salva o recorte (golpe, personagem) decide onde ele fica.
window.FF = window.FF || {};

FF.EstudioArte = {
  MAX: 1400,   // lado maior da imagem guardada (artes enormes são reduzidas)
  E() { return FF.Estudio; },

  // lê um arquivo de imagem e devolve {img (canvas), blob} já reduzido
  async lerArquivo(file, gerarBlob = true) {
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('não é uma imagem')); i.src = url; });
      const k = Math.min(1, this.MAX / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(im, 0, 0, cv.width, cv.height);
      const blob = gerarBlob ? await this.comprimir(cv) : null;
      return { img: cv, blob };
    } finally { URL.revokeObjectURL(url); }
  },

  // ⚡ (11/12) artes guardadas em WebP (≈10× menor que PNG: o banner do Goku tinha 1,5 MB e carregava na tela de título).
  // Navegador que não gera WebP devolve PNG — a extensão do arquivo segue o tipo do blob (ext(blob)).
  async comprimir(cv) {
    const webp = await new Promise(ok => { try { cv.toBlob(ok, 'image/webp', 0.94); } catch (e) { ok(null); } });
    if (webp && webp.type === 'image/webp') return webp;
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  },
  ext(blob) { return blob && blob.type === 'image/webp' ? '.webp' : '.png'; },

  abrir(o) {
    const E = this.E(), C = FF.Cartao;
    const [W, H] = o.tamanho || [C.W, C.H];
    let modelo = o.banner ? (o.atual ? o.atual.modelo || 'retangular' : 'inclinado') : null;
    const proporcao = () => modelo === 'inclinado'
      ? FF.Retrato.TAMANHOS.bannerInclinado[0] / FF.Retrato.TAMANHOS.bannerInclinado[1] : W / H;
    const instrucoes = 'Arraste a moldura ou use as setas para enquadrar. Ajuste o zoom no controle.';
    const caixa = E.el('div', 'es-arte');
    const topo = E.el('div', 'es-arte-topo');
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    topo.append(E.botao('⬆ Do computador…', () => inp.click(), 'PNG, JPG ou WEBP do seu aparelho'), inp);
    if (o.acervo !== false) topo.appendChild(E.botao('🎞 Do acervo…', () => this.doAcervo(o, (im, fonte) => { if (fechado) return; ++pedido; st.blob = null; st.fonte = fonte; usarImagem(im); aplicar.disabled = false; }), 'Qualquer quadro de qualquer sprite (abre na pasta de retratos, se você tiver uma)'));
    const dica = E.el('span', 'es-dica', instrucoes);
    topo.appendChild(dica);
    caixa.appendChild(topo);
    if (o.banner) caixa.appendChild(E.campo('select', 'Modelo do banner', modelo, (v) => {
      modelo = v;
      if (st.im) zoomPara(+zoom.value);
      else desenhar();
    }, { lista: [['inclinado', 'Inclinado'], ['retangular', 'Retangular']] }));
    // 🎴 cor de fundo da faixa (banner inclinado, como os do Z Legends 3)
    let fundo = (o.atual && o.atual.fundo) || Object.assign({}, FF.Retrato.FUNDO_PADRAO);
    if (o.banner) {
      const lf = E.el('div', 'es-arte-fundo');
      const rot = E.el('span', null, 'Cor de fundo da faixa');
      const c1 = document.createElement('input'); c1.type = 'color'; c1.value = fundo.c1 || FF.Retrato.FUNDO_PADRAO.c1; c1.title = 'Cor de cima';
      const c2 = document.createElement('input'); c2.type = 'color'; c2.value = fundo.c2 || FF.Retrato.FUNDO_PADRAO.c2; c2.title = 'Cor de baixo';
      const sem = document.createElement('input'); sem.type = 'checkbox'; sem.checked = !!fundo.nenhum;
      const ls = E.el('label', null, ' sem fundo'); ls.prepend(sem);
      const mudar = () => { fundo = sem.checked ? { nenhum: true } : { c1: c1.value, c2: c2.value }; c1.disabled = c2.disabled = sem.checked; desenhar(); };
      c1.oninput = c2.oninput = sem.onchange = mudar; c1.disabled = c2.disabled = sem.checked;
      const pre = [['Z Legends 3', '#ffe14a', '#ff9a1f'], ['Azul', '#7fd8ff', '#2a5cff'], ['Vermelho', '#ff8a5a', '#c41818'], ['Roxo', '#d9a2ff', '#6a2bd8'], ['Verde', '#b4ff6a', '#1f9a3a']];
      const bp = E.el('span', 'es-arte-pre');
      pre.forEach(([n, a, b]) => { const x = document.createElement('button'); x.type = 'button'; x.title = n; x.style.background = 'linear-gradient(' + a + ',' + b + ')'; x.onclick = () => { sem.checked = false; c1.value = a; c2.value = b; mudar(); }; bp.appendChild(x); });
      lf.append(rot, c1, c2, bp, ls);
      caixa.appendChild(lf);
      FF.Retrato.moldes();
    }
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 420; cv.className = 'es-arte-cv';
    cv.tabIndex = 0; cv.setAttribute('aria-label', 'Moldura do recorte');
    caixa.appendChild(cv);
    const zoom = document.createElement('input'); zoom.type = 'range'; zoom.min = '0.08'; zoom.max = '1'; zoom.step = '0.01';
    const lz = E.el('label', 'es-arte-zoom', '🔍 Tamanho do recorte / zoom '); lz.appendChild(zoom);
    caixa.appendChild(lz);
    caixa.appendChild(E.el('div', 'es-sub', 'Como fica no jogo'));
    const pv = document.createElement('canvas'); pv.width = W; pv.height = H; pv.className = 'es-arte-pv';
    if (o.tamanho) { pv.style.aspectRatio = W + ' / ' + H; pv.style.maxWidth = W + 'px'; }
    caixa.appendChild(pv);
    const bts = E.el('div', 'es-escolha-bts');
    caixa.appendChild(bts);

    // estado: imagem (canvas ou <img>), recorte em pixels da imagem, arquivo novo (blob) se trocou
    const st = { im: null, blob: null, r: null, fonte: null };   // fonte: quadro do acervo {img: atlas, fx, fy} (sem arquivo novo)
    let pedido = 0, fechado = false;
    const larg = () => st.im ? (st.im.naturalWidth || st.im.width) : 1, alt = () => st.im ? (st.im.naturalHeight || st.im.height) : 1;
    const vista = () => { const k = Math.min(cv.width / larg(), cv.height / alt()); return { k, ox: (cv.width - larg() * k) / 2, oy: (cv.height - alt() * k) / 2 }; };
    const prender = () => {
      const R = proporcao(), r = st.r; r.w = Math.min(Math.max(1, r.w), larg(), alt() * R); r.h = r.w / R;
      r.x = Math.max(0, Math.min(larg() - r.w, r.x)); r.y = Math.max(0, Math.min(alt() - r.h, r.y));
      zoom.value = String(r.w / Math.min(larg(), alt() * R));
    };
    const recorteInicial = () => { const R = proporcao(), w = Math.min(larg(), alt() * R) * 0.8; st.r = { x: (larg() - w) / 2, y: (alt() - w / R) * 0.25, w, h: w / R }; prender(); };
    const desenhar = () => {
      const c = cv.getContext('2d');
      c.clearRect(0, 0, cv.width, cv.height);
      c.fillStyle = '#07040e'; c.fillRect(0, 0, cv.width, cv.height);
      if (!st.im) { c.fillStyle = '#9aa8c0'; c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('Importe uma imagem (⬆) para começar', cv.width / 2, cv.height / 2); }
      else {
        const v = vista(), r = st.r;
        c.imageSmoothingEnabled = !st.fonte;   // quadro de sprite (pixel art): sem borrar
        c.drawImage(st.im, v.ox, v.oy, larg() * v.k, alt() * v.k);
        const rx = v.ox + r.x * v.k, ry = v.oy + r.y * v.k, rw = r.w * v.k, rh = r.h * v.k;
        if (modelo === 'inclinado') FF.Retrato.moldeInclinado(c, rx, ry, rw, rh);
        else { c.beginPath(); c.rect(rx, ry, rw, rh); }
        c.strokeStyle = '#ffcf3a'; c.lineWidth = 2; c.stroke();
        c.rect(0, 0, cv.width, cv.height);
        c.fillStyle = 'rgba(0,0,0,0.55)';
        c.fill('evenodd');
      }
      const p = pv.getContext('2d'); p.clearRect(0, 0, pv.width, pv.height);
      if (o.prever) {
        o.prever(p, st.im, { ...st.r, modelo, ...(o.banner && { fundo }) }, W, H);
      } else {
        if (st.im) FF.Assets.images['__arte_previa'] = st.im;
        C.desenhar(p, o.def, o.formId, st.im ? { img: '__arte_previa', ...st.r } : null, o.texto ?? 'Nome do golpe', 0, 0, W);
      }
    };
    const usarImagem = (im, r) => { st.im = im; if (r) { st.r = Object.assign({}, r); prender(); } else recorteInicial(); desenhar(); };

    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; inp.value = '';
      if (!f) return;
      const versao = ++pedido;
      aplicar.disabled = true;
      try {
        const { img, blob } = await this.lerArquivo(f);
        if (!fechado && versao === pedido) { st.blob = blob; st.fonte = null; usarImagem(img); }
      } catch (e) { if (!fechado && versao === pedido) E.aviso('Não deu para abrir a imagem: ' + e.message, 'erro'); }
      finally { if (!fechado && versao === pedido) aplicar.disabled = !st.im; }
    };
    // arrastar a moldura
    let arr = null;
    cv.addEventListener('pointerdown', (e) => {
      if (!st.im) { inp.click(); return; }
      const b = cv.getBoundingClientRect(), v = vista();
      arr = { x0: e.clientX, y0: e.clientY, r0: Object.assign({}, st.r), k: v.k * b.width / cv.width };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => { if (!arr) return; st.r.x = arr.r0.x + (e.clientX - arr.x0) / arr.k; st.r.y = arr.r0.y + (e.clientY - arr.y0) / arr.k; prender(); desenhar(); });
    cv.addEventListener('lostpointercapture', () => { arr = null; });
    cv.onkeydown = (e) => {
      const direcoes = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const dir = direcoes[e.key];
      if (!st.im || !dir) return;
      e.preventDefault(); e.stopPropagation();
      const passo = (e.shiftKey ? 10 : 1) / vista().k;
      st.r.x += dir[0] * passo; st.r.y += dir[1] * passo;
      prender(); desenhar();
    };
    const zoomPara = (fr) => { if (!st.im) return; const R = proporcao(), r = st.r, cx = r.x + r.w / 2, cy = r.y + r.h / 2; r.w = fr * Math.min(larg(), alt() * R); r.h = r.w / R; r.x = cx - r.w / 2; r.y = cy - r.h / 2; prender(); desenhar(); };
    zoom.oninput = () => zoomPara(+zoom.value);
    cv.addEventListener('wheel', (e) => { if (!st.im) return; e.preventDefault(); zoomPara(Math.max(0.08, Math.min(1, +zoom.value * (e.deltaY > 0 ? 1.08 : 1 / 1.08)))); }, { passive: false });

    const m = E.modal(o.titulo || '🪪 Arte do cartão de ataque', caixa, { larga: true, aoFechar: () => { fechado = true; } });
    const aplicar = E.botao('✓ Usar esta arte', async () => {
      if (!st.im) return E.aviso('Importe uma imagem primeiro.', 'erro');
      const { im, blob } = st, r = { ...st.r }, modeloSalvo = modelo;
      if (st.fonte) {   // quadro do acervo: a arte aponta para o atlas (recorte no atlas), sem copiar imagem
        m.fechar();
        o.aoSalvar?.({ img: st.fonte.img, x: st.fonte.fx + r.x, y: st.fonte.fy + r.y, w: r.w, h: r.h, ...(modeloSalvo === 'inclinado' && { modelo: modeloSalvo, fundo }) });
        return;
      }
      aplicar.disabled = true; inp.disabled = true;
      try {
        let img = o.atual?.img;
        if (blob) {
          img = 'assets/img/usr/arte_' + String(o.chave || 'x').replace(/[^\w-]/g, '_') + '_' + Date.now().toString(36) + FF.EstudioArte.ext(blob);
          await FF.ImagensUsr.gravar(img, blob, false);
          if (fechado) { await FF.ImagensUsr._op('readwrite', store => store.delete(img)); return; }
          FF.Assets.images[img] = im;
        }
        m.fechar();
        o.aoSalvar?.({ img, x: r.x, y: r.y, w: r.w, h: r.h, ...(modeloSalvo === 'inclinado' && { modelo: modeloSalvo, fundo }) });
      } catch (e) {
        E.aviso('Não deu para guardar a arte: ' + e.message, 'erro');
        aplicar.disabled = false; inp.disabled = false;
      }
    }, null, 'es-bt-ouro');
    aplicar.disabled = true;
    bts.append(aplicar, E.botao('Cancelar', () => m.fechar()));
    desenhar();
    if (o.iniciar === 'arquivo') setTimeout(() => inp.click(), 0);
    else if (o.iniciar === 'acervo') setTimeout(() => topo.querySelector('button:nth-of-type(2)')?.click(), 0);
    else if (o.atual?.img) {
      dica.textContent = 'Carregando a arte…';
      C.carregar(o.atual).then(im => {
        if (fechado) return;
        dica.textContent = instrucoes;
        if (im && !pedido) { usarImagem(im, o.atual); aplicar.disabled = false; }
      });
    }
    return m;
  },

  // 🎞 escolhe um quadro de qualquer sprite (seletor completo; abre na pasta "Retratos" se existir) e devolve um canvas
  // com o quadro + a fonte {img: caminho do atlas, fx, fy} — salvar aponta para o atlas, sem gerar arquivo novo
  doAcervo(o, pronto) {
    const E = this.E();
    const ps = FF.Favoritos && FF.Favoritos.nomesPastas ? FF.Favoritos.nomesPastas() : [], folha = (n) => n.split('/').pop();
    const pasta = ps.find(n => /^retratos?$/i.test(folha(n))) || ps.find(n => /retrat|portrait|rostos?$/i.test(folha(n))) || null;
    E.escolherSprite({
      titulo: '🎞 Imagem do acervo' + (o.banner ? ' para o banner' : o.tamanho ? ' para o retrato' : ''),
      inicio: o.inicioAcervo || (pasta ? 'pasta:' + pasta : undefined),
      aoEscolher: async (anim, sid) => {
        try {
          const set = await FF.Assets.loadSprite(sid);
          const a = set && set.def.anims[anim];
          const q = a && a.frames && a.frames[Math.floor((a.frames.length - 1) / 2)];
          if (!q) throw new Error('animação vazia');
          const imA = set.images[q[0]];
          let caminho = (set.def.atlases || [])[q[0]];
          if (!caminho) caminho = Object.keys(FF.Assets.images).find(k => FF.Assets.images[k] === imA);
          if (!imA || !caminho) throw new Error('imagem do sprite não carregou');
          const cv = document.createElement('canvas'); cv.width = q[3]; cv.height = q[4];
          cv.getContext('2d').drawImage(imA, q[1], q[2], q[3], q[4], 0, 0, q[3], q[4]);
          FF.Assets.images[caminho] = FF.Assets.images[caminho] || imA;
          pronto(cv, { img: caminho, fx: q[1], fy: q[2] });
        } catch (e) { E.aviso('Não deu para usar essa imagem: ' + e.message, 'erro'); }
      },
    });
  },

  // caixinha de prévia + botões, usada nas propriedades do golpe e na aba Personagens
  // o: { def, formId, texto, atual, chave, titulo, herdada (texto quando usa a de outro nível), aoSalvar }
  painel(o) {
    const E = this.E(), C = FF.Cartao;
    const g = E.el('div', 'es-arte-painel');
    const pv = document.createElement('canvas'); pv.width = C.W; pv.height = C.H; pv.className = 'es-arte-mini';
    const desenhar = () => { const c = pv.getContext('2d'); c.clearRect(0, 0, pv.width, pv.height); C.desenhar(c, o.def, o.formId, o.atual || o.herdadaArte || null, o.texto ?? 'Nome do golpe', 0, 0, C.W); };
    desenhar();
    const a = o.atual || o.herdadaArte;
    if (a && !C.img(a)) C.carregar(a).then(desenhar);
    g.appendChild(pv);
    if (!o.atual) g.appendChild(E.el('p', 'es-dica', o.herdada || 'Sem arte própria: usa a arte do Z Legends 3.'));
    const bts = E.el('div', 'es-bts-linha');
    bts.appendChild(E.botao(o.atual ? '✂ Trocar / recortar' : '⬆ Importar imagem', () => this.abrir({ titulo: o.titulo, atual: o.atual, chave: o.chave, def: o.def, formId: o.formId, texto: o.texto, aoSalvar: o.aoSalvar })));
    if (o.atual) bts.appendChild(E.botao('✕ Tirar', () => o.aoSalvar(null), 'Volta a usar a arte padrão'));
    g.appendChild(bts);
    return g;
  },
};

// Recorte do supremo: identifica uma cor recorrente na borda e retira a região
// conectada a ela. A imagem original fica disponível para refazer o ajuste.
Object.assign(FF.EstudioArte, {
  fundoDaBorda({ data, width: w, height: h }) {
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return null;
    const amostras = [];
    const amostrar = (x, y) => amostras.push((y * w + x) * 4);
    for (let i = 0; i < 32; i++) {
      const x = Math.round((w - 1) * i / 31), y = Math.round((h - 1) * i / 31);
      amostrar(x, 0); amostrar(x, h - 1); amostrar(0, y); amostrar(w - 1, y);
    }
    const grupos = new Map();
    for (const i of amostras) {
      const chave = [data[i] >> 5, data[i + 1] >> 5, data[i + 2] >> 5].join(',');
      const grupo = grupos.get(chave) || [];
      grupo.push(i);
      grupos.set(chave, grupo);
    }
    const [grupo] = [...grupos.values()].sort((a, b) => b.length - a.length);
    if (grupo.length < amostras.length * 0.4) return null;
    return [0, 1, 2].map(c => grupo.reduce((soma, i) => soma + data[i + c], 0) / grupo.length);
  },

  recortarFundo(original, cor, tolerancia, ponto) {
    const { width: w, height: h } = original;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.drawImage(original, 0, 0);
    const pixels = ctx.getImageData(0, 0, w, h), d = pixels.data;
    if (cor) {
      const fila = new Int32Array(w * h);
      const limite = 3 * tolerancia ** 2;
      let fim = 0;
      const visitar = p => {
        const i = p * 4;
        if (!d[i + 3]) return;
        const dist = (d[i] - cor[0]) ** 2 + (d[i + 1] - cor[1]) ** 2 + (d[i + 2] - cor[2]) ** 2;
        if (dist > limite) return;
        d[i + 3] = 0;
        fila[fim++] = p;
      };
      if (ponto != null) visitar(ponto);
      for (let x = 0; x < w; x++) { visitar(x); visitar((h - 1) * w + x); }
      for (let y = 0; y < h; y++) { visitar(y * w); visitar(y * w + w - 1); }
      for (let i = 0; i < fim; i++) {
        const p = fila[i], x = p % w;
        if (x > 0) visitar(p - 1);
        if (x < w - 1) visitar(p + 1);
        if (p >= w) visitar(p - w);
        if (p < (h - 1) * w) visitar(p + w);
      }
      ctx.putImageData(pixels, 0, 0);
    }
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let p = 0; p < w * h; p++) {
      if (!d[p * 4 + 3]) continue;
      const x = p % w, y = Math.floor(p / w);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y);
      x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    if (x1 < 0) return null;
    if (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1) return cv;
    const recorte = document.createElement('canvas');
    recorte.width = x1 - x0 + 1; recorte.height = y1 - y0 + 1;
    recorte.getContext('2d').drawImage(cv, -x0, -y0);
    return recorte;
  },

  painelSupremo(o) {
    const E = this.E(), g = E.el('div', 'es-arte-painel');
    const arte = o.atual || o.herdada;
    if (arte) {
      const pv = E.el('canvas', 'es-recorte-mini'); pv.width = 280; pv.height = 145;
      g.appendChild(pv);
      FF.Cartao.carregar(arte).then(im => { if (im) FF.Cartao.desenharRecorte(pv.getContext('2d'), im, 140, 140, 265, 135); });
    }
    const bts = E.el('div', 'es-bts-linha');
    bts.appendChild(E.botao(o.atual ? 'Trocar imagem do supremo' : 'Importar imagem do supremo', () => this.abrirSupremo(o)));
    if (o.atual) bts.appendChild(E.botao('Tirar imagem própria', () => o.aoSalvar(null)));
    g.appendChild(bts);
    return g;
  },

  abrirSupremo(o) {
    const E = this.E(), g = E.el('div', 'es-arte');
    const arq = E.el('input');
    arq.type = 'file'; arq.accept = 'image/*'; arq.setAttribute('aria-label', 'Arquivo da imagem do supremo');
    const fonte = E.el('canvas', 'es-recorte-fonte');
    const previa = E.el('canvas', 'es-recorte-previa'); previa.width = 640; previa.height = 360;
    const estado = E.el('p', 'es-dica');
    estado.setAttribute('role', 'status');
    estado.textContent = 'Importe uma imagem. Fundos de cor uniforme são removidos automaticamente.';
    const ajuste = E.el('input'); ajuste.type = 'range'; ajuste.min = 8; ajuste.max = 95; ajuste.value = 34;
    const rotulo = E.el('label', 'es-arte-zoom', 'Tolerância do recorte'); rotulo.append(ajuste);
    const lado = E.el('div', 'es-recorte-paineis');
    const origem = E.el('div'), resultado = E.el('div');
    origem.append(E.el('div', 'es-sub', 'Imagem original'), fonte);
    resultado.append(E.el('div', 'es-sub', 'Prévia na arena'), previa);
    lado.append(origem, resultado);
    const bts = E.el('div', 'es-bts-linha');
    g.append(arq, estado, lado, rotulo, bts);
    let original, cor, ponto, recorte, atualizado = 0, fechado = false;
    const arena = E.el('canvas'); arena.width = previa.width; arena.height = previa.height;
    const fundo = arena.getContext('2d');
    if (o.palco?.width) fundo.drawImage(o.palco, 0, 0, arena.width, arena.height);
    const desenhar = () => {
      const ctx = previa.getContext('2d');
      ctx.fillStyle = '#293d39'; ctx.fillRect(0, 0, previa.width, previa.height);
      ctx.drawImage(arena, 0, 0);
      if (recorte) FF.Cartao.desenharRecorte(ctx, recorte, 320, 273, 326, 223);
      FF.HUD.textoHud(ctx, (o.texto || 'Golpe supremo').toUpperCase(), 320, 259, 26, '#ffd21a', 'center', 600);
    };
    const refazer = () => {
      if (!original) return;
      recorte = this.recortarFundo(original, cor, +ajuste.value, ponto);
      ok.disabled = !recorte;
      estado.textContent = recorte ? 'Se precisar, clique em uma área do fundo na imagem original e ajuste a tolerância.' : 'O recorte ficou vazio. Reduza a tolerância ou mantenha a imagem original.';
      desenhar();
    };
    const m = E.modal('Imagem do supremo', g, { larga: true, aoFechar: () => { fechado = true; } });
    const ok = E.botao('Usar esta imagem', async () => {
      const imagem = recorte;
      ok.disabled = true; arq.disabled = true;
      try {
        const blob = await FF.EstudioArte.comprimir(imagem);
        if (!blob) throw new Error('imagem indisponível');
        const chave = String(o.chave).replace(/[^\w-]/g, '_');
        const img = 'assets/img/usr/supremo_' + chave + '_' + Date.now().toString(36) + FF.EstudioArte.ext(blob);
        await FF.ImagensUsr.gravar(img, blob, false);
        if (fechado) { await FF.ImagensUsr._op('readwrite', st => st.delete(img)); return; }
        FF.Assets.images[img] = imagem;
        m.fechar(); o.aoSalvar({ img });
      } catch (e) {
        E.aviso('Falha ao guardar a imagem. ' + e.message, 'erro');
        ok.disabled = !recorte; arq.disabled = false;
      }
    }, null, 'es-bt-ouro');
    ok.disabled = true;
    bts.append(E.botao('Manter imagem original', () => { cor = null; ponto = null; refazer(); }), ok, E.botao('Cancelar', () => m.fechar()));
    arq.onchange = async () => {
      const f = arq.files[0], pedido = ++atualizado;
      if (!f) return;
      ok.disabled = true;
      try {
        const { img } = await this.lerArquivo(f, false);
        if (fechado || pedido !== atualizado) return;
        original = img; ponto = null;
        fonte.width = img.width; fonte.height = img.height;
        const ctx = fonte.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        cor = this.fundoDaBorda(ctx.getImageData(0, 0, img.width, img.height));
        refazer();
      } catch (e) {
        if (fechado || pedido !== atualizado) return;
        estado.textContent = 'Não foi possível abrir a imagem. ' + e.message;
        ok.disabled = !recorte;
      }
    };
    fonte.onclick = e => {
      if (!original) return;
      const r = fonte.getBoundingClientRect();
      const x = Math.min(fonte.width - 1, Math.floor((e.clientX - r.left) * fonte.width / r.width));
      const y = Math.min(fonte.height - 1, Math.floor((e.clientY - r.top) * fonte.height / r.height));
      ponto = y * fonte.width + x;
      cor = [...fonte.getContext('2d').getImageData(x, y, 1, 1).data.slice(0, 3)];
      refazer();
    };
    ajuste.onchange = refazer;
    desenhar();
    return m;
  },
});
