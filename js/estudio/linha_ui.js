// Estúdio — linha do tempo estilo editor de vídeo (desenhada num canvas).
// O "host" (aba Golpes) fornece os dados e recebe as mudanças:
//   host.linha() → {duracao, trilhas}; host.dur(c, tr) → duração exibida; host.quadros(c, tr) → [tempos dos quadros]
//   host.t; host.irPara(t, arrastando); host.sel (id do clipe); host.trSel (id da trilha)
//   host.selecionar(clipeId|null, trilhaId); host.mudou(rotulo, juntar); host.adicionar(trilhaId, t)
//   host.loop {a, b} | null; host.redimensionavel(c) → pode esticar
window.FF = window.FF || {};

FF.EstudioLinha = class {
  constructor(box, host) {
    this.host = host;
    this.pxs = 220;            // pixels por segundo (zoom)
    this.ima = true;           // snap
    this.RG = 38; this.LH = FF.Estudio.rascunho.ler('tl_compacto') ? 20 : 30;
    box.classList.add('es-tl');
    box.innerHTML = '';
    const redim = FF.Estudio.el('div', 'es-tl-redim');
    this.barra = FF.Estudio.el('div', 'es-barra es-tl-barra');
    const corpo = FF.Estudio.el('div', 'es-tl-corpo');
    this.nomes = FF.Estudio.el('div', 'es-tl-nomes');
    this.area = FF.Estudio.el('div', 'es-tl-area');
    this.cv = document.createElement('canvas');
    // A folha define a extensão rolável. O bitmap cobre somente a parte visível.
    this.folha = FF.Estudio.el('div', 'es-tl-folha');
    this.folha.appendChild(this.cv);
    this.area.appendChild(this.folha);
    corpo.append(this.nomes, this.area);
    box.append(redim, this.barra, corpo);
    this.box = box;
    this.montarBarra();
    this.area.addEventListener('scroll', () => { this.nomes.scrollTop = this.area.scrollTop; this.desenhar(); });
    this.area.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const r = this.area.getBoundingClientRect();
        const tx = (e.clientX - r.left + this.area.scrollLeft) / this.pxs;
        this.zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, tx, e.clientX - r.left);
      } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && this.folha.offsetHeight <= this.area.clientHeight + 2) {
        e.preventDefault(); this.area.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    this.ligarPonteiro();
    // redimensionar a altura da linha do tempo
    redim.addEventListener('pointerdown', (e) => {
      const y0 = e.clientY, h0 = box.offsetHeight;
      const mv = (ev) => { box.style.height = Math.max(110, Math.min(window.innerHeight * 0.75, h0 - (ev.clientY - y0))) + 'px'; };
      const up = () => { window.removeEventListener('pointercancel', up); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); FF.Estudio.rascunho.gravar('tl_altura', box.offsetHeight); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    const alt = FF.Estudio.rascunho.ler('tl_altura');
    if (alt) box.style.height = alt + 'px';
    new ResizeObserver(() => this.render()).observe(this.area);
  }

  montarBarra() {
    const E = FF.Estudio, b = this.barra;
    b.innerHTML = '<b class="es-tl-tit">🎞 Linha do tempo</b>';
    b.appendChild(E.botao('−', () => this.zoom(1 / 1.4), 'Diminuir zoom (Ctrl + roda)'));
    b.appendChild(E.botao('＋', () => this.zoom(1.4), 'Aumentar zoom (Ctrl + roda)'));
    b.appendChild(E.botao('⤢', () => this.enquadrar(), 'Mostrar tudo'));
    const ferramentas = E.menu('Ferramentas');
    b.appendChild(ferramentas.raiz);
    ferramentas.painel.appendChild(E.botao('Enquadrar seleção', () => this.enquadrarSelecao(), 'Zoom na seleção (os clipes marcados enchem a linha do tempo)'));
    ferramentas.painel.appendChild(E.botao('Contato anterior', e => this.saltar(-1, e), 'Contato anterior (Shift: começo de clipe anterior)'));
    ferramentas.painel.appendChild(E.botao('Próximo contato', e => this.saltar(1, e), 'Próximo contato (Shift: próximo começo de clipe)'));
    ferramentas.painel.appendChild(E.botao('Simular regras do golpe', () => this.host.simularRegras && this.host.simularRegras(), 'Simula o golpe inteiro e mostra embaixo o que o motor fez: anel de guarda/crítico, contatos, escudo e quebra — e a diferença entre a chegada prevista e a real dos projéteis'));
    ferramentas.painel.appendChild(E.botao('Nomear fase', () => this.novaFase(), 'Nomeia um trecho (Preparação, Guarda abre, Contato, Hitstop, Recuperação…). Clique na faixa da fase para repetir só ela; duplo clique renomeia/apaga'));
    this.btIma = E.botao('🧲 Ímã', () => { this.ima = !this.ima; this.btIma.classList.toggle('on', this.ima); }, 'Encaixar nos quadros das animações, no cursor e nos outros clipes (segure Alt para soltar)');
    this.btIma.classList.add('on');
    b.appendChild(this.btIma);
    this.btLoop = E.botao('🔁 Trecho', () => { if (this.host.loop) this.host.loop = null; else this.host.loop = { a: Math.max(0, this.host.t - 0.5), b: this.host.t + 0.5 }; this.render(); this.host.aoMudarLoop && this.host.aoMudarLoop(); }, 'Repetir um trecho (Shift + arrastar na régua para marcar)');
    b.appendChild(this.btLoop);
    this.btComp = E.botao('▤ Compacto', () => { this.LH = this.LH === 30 ? 20 : 30; FF.Estudio.rascunho.gravar('tl_compacto', this.LH === 20); this.btComp.classList.toggle('on', this.LH === 20); this.render(); }, 'Trilhas mais baixas: cabem todas (Ações, Tela…) sem rolar');
    this.btComp.classList.toggle('on', this.LH === 20);
    b.appendChild(this.btComp);
    b.appendChild(E.el('span', 'sep'));
    this.info = E.el('span', 'es-tl-info');
    b.appendChild(this.info);
    const ajuda = E.menu('Atalhos');
    const dicas = ['Duplo clique em uma trilha vazia cria um clipe.', 'Duplo clique no clipe abre a biblioteca na pasta da animação ou efeito dele (escolher outro troca); Shift + duplo clique abre a troca do jeito antigo. Arraste para mover e use as bordas para ajustar.', 'Shift + clique adiciona à seleção. Arrastar no vazio seleciona uma área.', 'Alt suspende o ímã. Shift + arrastar na régua marca um trecho.', 'Delete apaga a seleção. Ctrl+D duplica.'];
    for (const dica of dicas) { const p = E.el('p'); p.textContent = dica; ajuda.painel.appendChild(p); }
    b.appendChild(ajuda.raiz);
  }

  zoom(f, tAncora, xTela) {
    const t = tAncora != null ? tAncora : this.host.t;
    const x = xTela != null ? xTela : (t * this.pxs - this.area.scrollLeft);
    this.pxs = Math.max(30, Math.min(3000, this.pxs * f));
    this.render();
    this.area.scrollLeft = t * this.pxs - x;
  }
  enquadrar() {
    const d = (this.host.linha().duracao || 1) + 0.3;
    this.pxs = Math.max(30, Math.min(3000, (this.area.clientWidth - 20) / d));
    this.area.scrollLeft = 0;
    this.render();
  }

  // 033/105: eventos de regra da última simulação completa (host.regras), só se o golpe não mudou desde então
  regrasAtuais() { const r = this.host.regras; return r && r.chave === JSON.stringify(this.host.linha()) ? r : null; }
  desenharRegras(ctx, pxs) {
    const r = this.regrasAtuais(); if (!r || this.lay.yRegras == null) return;
    const y = this.lay.yRegras;
    ctx.fillStyle = 'rgba(22,24,32,0.96)'; ctx.fillRect(this.area.scrollLeft, y, this.cv.width, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(this.area.scrollLeft, y, this.cv.width, 1);
    this._evRegras = [];
    r.evs.forEach(ev => {
      const x = ev.lt * pxs;
      if (ev.tipo === 'anel') { const x1 = ev.lfim * pxs; ctx.fillStyle = ev.modo === 'guarda' ? 'rgba(80,160,255,0.55)' : 'rgba(255,200,60,0.55)'; ctx.fillRect(x, y + 3, Math.max(2, x1 - x), 6); this._evRegras.push({ ev, x0: x, x1: Math.max(x + 4, x1), y0: y + 2, y1: y + 10 }); return; }
      const ic = { contato: '◆', escudo: '🛡', quebra: '💥' }[ev.tipo]; if (!ic) return;
      ctx.font = ev.tipo === 'contato' ? 'bold 12px sans-serif' : '11px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.fillStyle = ev.tipo === 'contato' ? (ev.semDano ? '#aaa' : '#ff5a6a') : '#fff';
      ctx.fillText(ic, x, y + 16); ctx.textAlign = 'left';
      this._evRegras.push({ ev, x0: x - 6, x1: x + 6, y0: y + 10, y1: y + 24 });
    });
    // previsto × executado: projétil com a chegada estimada (c.t + d) e a real (contato dele na simulação)
    (r.diferencas || []).forEach(d => {
      const xa = d.previsto * pxs, xb = d.real * pxs;
      ctx.strokeStyle = '#ffd84a'; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(xa, y + 12); ctx.lineTo(xb, y + 12); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffd84a'; ctx.font = '9px sans-serif'; ctx.fillText((d.real > d.previsto ? '+' : '') + Math.round((d.real - d.previsto) * 1000) + ' ms', Math.min(xa, xb) + 2, y + 21);
    });
  }
  eventoRegraEm(p) { return (this._evRegras || []).find(e => p.x >= e.x0 && p.x <= e.x1 && p.y >= e.y0 && p.y <= e.y1) || null; }

  // 031: salto para o contato (acerto/chegada de projétil) ou começo de clipe seguinte/anterior
  saltar(dir, ev) {
    const shift = !!ev?.shiftKey;
    const t0 = this.host.t, pts = [];
    for (const { c, tr } of this.todos()) {
      if (shift) pts.push(c.t || 0);
      else if (c.tipo === 'acerto') pts.push(c.t);
      else if (c.tipo === 'projetil') pts.push((c.t || 0) + (c.d || this.host.dur(c, tr) || 0));
    }
    const ord = [...new Set(pts.map(x => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
    const alvo = dir > 0 ? ord.find(x => x > t0 + 0.0005) : ord.reverse().find(x => x < t0 - 0.0005);
    if (alvo == null) return;
    this.host.irPara(alvo);
    const x = alvo * this.pxs;
    if (x < this.area.scrollLeft || x > this.area.scrollLeft + this.area.clientWidth - 30) this.area.scrollLeft = Math.max(0, x - this.area.clientWidth / 3);
    this.render();
  }
  // 032: fases nomeadas (linha.fases = [{nome, a, b}]): faixa colorida na régua; clicar repete só a fase
  async novaFase() {
    const E = FF.Estudio, L = this.host.linha();
    const NOMES = ['Preparação', 'Guarda abre', 'Contato', 'Hitstop', 'Recuperação'];
    const fs = L.fases || [];
    const lp = this.host.loop;
    const a = lp ? lp.a : this.host.t, b = lp ? lp.b : Math.min((L.duracao || 1), this.host.t + 0.3);
    const nome = await E.perguntar('🏷 Fase', 'Nome do trecho ' + this.fmt(a) + ' → ' + this.fmt(b) + ' (marque o trecho com Shift+arrastar na régua antes, se quiser):', NOMES[fs.length % NOMES.length]);
    if (!nome) return;
    L.fases = fs.concat([{ nome: String(nome).trim(), a: Math.round(a * 1000) / 1000, b: Math.round(Math.max(a + 0.02, b) * 1000) / 1000 }]).sort((x, y) => x.a - y.a);
    this.host.mudou('Fase "' + nome + '"');
    this.render();
  }
  faseEm(p) { const L = this.host.linha(); if (p.y < this.RG - 12 || p.y >= this.RG) return null; const t = p.x / this.pxs; return (L.fases || []).find(f => t >= f.a && t <= f.b) || null; }
  async editarFase(f) {
    const E = FF.Estudio, L = this.host.linha();
    const esc = await E.escolha('🏷 ' + f.nome, f.nome + ': ' + this.fmt(f.a) + ' → ' + this.fmt(f.b), [{ txt: '✏ Renomear', valor: 'nome' }, { txt: '⇔ Usar o trecho marcado', valor: 'trecho' }, { txt: '🗑 Apagar', valor: 'apagar', cls: 'es-bt-perigo' }]);
    if (esc === 'nome') { const n = await E.perguntar('Renomear fase', 'Nome:', f.nome); if (n) f.nome = String(n).trim(); }
    else if (esc === 'trecho' && this.host.loop) { f.a = Math.round(this.host.loop.a * 1000) / 1000; f.b = Math.round(this.host.loop.b * 1000) / 1000; }
    else if (esc === 'apagar') L.fases = (L.fases || []).filter(x => x !== f);
    else return;
    if (L.fases && !L.fases.length) delete L.fases;
    this.host.mudou('Fase');
    this.render();
  }

  // 031: zoom que encaixa os clipes selecionados (sem seleção = tudo)
  enquadrarSelecao() {
    const ids = this.host.multi && this.host.multi.size ? [...this.host.multi] : (this.host.sel ? [this.host.sel] : []);
    const cs = this.todos().filter(o => ids.includes(o.c.id)).map(o => o.c);
    if (!cs.length) return this.enquadrar();
    const a = Math.min(...cs.map(c => c.t || 0)), b = Math.max(...cs.map(c => (c.t || 0) + Math.max(c.d || 0, 0.15)));
    const marg = Math.max(0.05, (b - a) * 0.1);
    this.pxs = Math.max(30, Math.min(3000, (this.area.clientWidth - 20) / (b - a + 2 * marg)));
    this.render();
    this.area.scrollLeft = Math.max(0, (a - marg) * this.pxs);
  }

  // ---------- camadas: clipes que se sobrepõem vão para uma linha embaixo (como num editor de vídeo) ----------
  // Só visual: o tempo e a trilha do clipe não mudam. Clipes instantâneos (som, acerto…) ocupam o tamanho do nome.
  larguraTexto(txt) {
    if (!this._medidor) { this._medidor = document.createElement('canvas').getContext('2d'); this._medidor.font = '11px sans-serif'; }
    return this._medidor.measureText(txt).width;
  }
  fantasmasDe(L) {
    const l = [];
    for (const { c, tr } of this.todos()) {
      if (c.tipo === 'projetil' && c.impacto) l.push({ t: c.t + this.host.dur(c, tr), fx: c.impacto, id: c.id });
      else if (c.tipo === 'acerto' && c.fx) l.push({ t: c.t, fx: c.fx, id: c.id });
    }
    return l;
  }
  calcularLayout(L) {
    const pxs = this.pxs, LH = this.LH, lane = new Map(), rows = [];
    const fantasmas = this.fantasmasDe(L);
    const proximoInicio = new Map();
    let y = this.RG;
    L.trilhas.forEach((tr, i) => {
      const itens = (tr.clipes || []).map((c, k) => {
        const d = this.host.dur(c, tr);
        const ext = d > 0 ? Math.max(d * pxs, 12) : 16 + Math.min(150, this.larguraTexto(this.rotulo(c)));
        return { c, k, x: c.t * pxs, fim: c.t * pxs + (d > 0 ? d * pxs : ext) };
      });
      if (tr.tipo === 'efeitos') fantasmas.forEach((f, k) => itens.push({ f, k: 1e6 + k, x: f.t * pxs, fim: f.t * pxs + 65 }));
      itens.sort((a, b) => a.x - b.x || a.k - b.k);
      const fins = [], ultimos = [];
      itens.forEach(it => {
        let n = fins.findIndex(fx => fx <= it.x + 0.5);   // encostado (um termina, outro começa) fica na mesma linha
        if (n < 0) { n = fins.length; fins.push(0); }
        fins[n] = it.fim;
        if (it.c) {
          lane.set(it.c, n);
          if (ultimos[n]) proximoInicio.set(ultimos[n], it.c.t || 0);
          ultimos[n] = it.c;
        } else it.f.lane = n;
      });
      const n = Math.max(1, fins.length);
      rows.push({ tr, i, y, h: n * LH, n });
      y += n * LH;
    });
    const reg = this.regrasAtuais();
    this.lay = { rows, lane, proximoInicio, fantasmas, altura: y + (reg ? 24 : 0), yRegras: reg ? y : null };
    return this.lay;
  }
  // y do topo da linha (camada) de um clipe
  yDe(c, tr) {
    const r = this.lay.rows.find(x => x.tr === tr) || this.lay.rows[0];
    return r.y + (this.lay.lane.get(c) || 0) * this.LH;
  }

  // ---------- montagem dos nomes + tamanho do canvas ----------
  render() {
    const L = this.host.linha();
    if (!L) return;
    const E = FF.Estudio;
    const lay = this.calcularLayout(L);
    // a coluna dos nomes só é refeita quando muda algo nela (arrastar um clipe chamava render() a cada movimento
    // e recriava todos os botões); mesmas trilhas (os mesmos objetos), alturas, nomes e seleção = mantém o DOM
    const chave = JSON.stringify([!!lay.yRegras, this.LH, this.host.trSel, L.trilhas.map((tr, i) => [tr.id, this.nomeTrilha(tr), !!tr.oculta, tr.tipo, lay.rows[i].h, lay.rows[i].n])]);
    const mesmos = this._trNomes && this._trNomes.length === L.trilhas.length && L.trilhas.every((tr, i) => tr === this._trNomes[i]);
    if (chave === this._chaveNomes && mesmos && this.nomes.childElementCount) return this.renderCanvas(L, lay);
    this._chaveNomes = chave; this._trNomes = L.trilhas.slice();
    this.nomes.innerHTML = '';
    const rg = E.el('div', 'es-tl-regua-n', '<small>tempo (s) · quadros<br>🏷 fases</small>');
    this.nomes.appendChild(rg);
    L.trilhas.forEach((tr, i) => {
      const n = E.el('div', 'es-tl-nome' + (tr.id === this.host.trSel ? ' sel' : '') + (this.LH < 30 ? ' compacto' : ''));
      n.style.height = lay.rows[i].h + 'px';
      if (lay.rows[i].n > 1) n.title = lay.rows[i].n + ' camadas (clipes ao mesmo tempo ficam um embaixo do outro)';
      n.style.borderLeft = '4px solid ' + this.cor(tr.tipo);
      const nome = E.el('b'); nome.textContent = this.nomeTrilha(tr); nome.title = this.nomeTrilha(tr);
      n.appendChild(nome);
      n.appendChild(E.botao(tr.oculta ? '🙈' : '👁', () => { tr.oculta = !tr.oculta; this.host.mudou(tr.oculta ? 'Esconder trilha' : 'Mostrar trilha'); }, tr.oculta ? 'Trilha desligada (não toca)' : 'Desligar esta trilha'));
      n.appendChild(E.botao('＋', () => this.host.adicionar(tr.id, this.host.t), 'Novo clipe nesta trilha no tempo do cursor'));
      n.onclick = (e) => { if (e.target.tagName !== 'BUTTON') this.host.selecionar(null, tr.id); };
      this.nomes.appendChild(n);
    });
    if (lay.yRegras != null) { const n = E.el('div', 'es-tl-nome es-tl-regras-n', '<b>⚖ Regras</b>'); n.style.height = '24px'; n.title = 'O que o motor fez na simulação: anel de guarda/crítico (faixa), contato (◆), escudo (🛡), quebra (💥). Clique num evento para ir ao clipe que o causou.'; this.nomes.appendChild(n); }
    this.renderCanvas(L, lay);
  }
  renderCanvas(L, lay) {
    const dur = Math.max(L.duracao || 1, ...this.todos().map(x => x.c.t + this.host.dur(x.c, x.tr)));
    const w = Math.max(this.area.clientWidth, Math.ceil((dur + 1.5) * this.pxs));
    const h = lay.altura;
    this.folha.style.width = w + 'px';
    this.folha.style.height = h + 'px';
    const largura = Math.max(1, Math.min(w, this.area.clientWidth));
    const altura = Math.max(1, Math.min(h, this.area.clientHeight));
    if (this.cv.width !== largura) this.cv.width = largura;
    if (this.cv.height !== altura) this.cv.height = altura;
    this.btLoop.classList.toggle('on', !!this.host.loop);
    this.desenhar();
  }

  todos() { const l = []; (this.host.linha().trilhas || []).forEach((tr, i) => (tr.clipes || []).forEach(c => l.push({ c, tr, i }))); return l; }

  nomeTrilha(tr) {
    // 🎭 trilha do Alvo própria de um personagem (golpes.js: sincAlvo)
    if (tr._ver) { const d = this.host.defs && this.host.defs[tr._ver]; return (tr.nome || 'Alvo') + ' · 🎭 ' + ((d && d.nome) || tr._ver); }
    if (tr.nome) return tr.nome;
    return { lutador: 'Lutador', efeitos: 'Efeitos', projeteis: 'Projéteis', camadas: 'Camadas', cutscenes: 'Cutscenes', sons: 'Sons', acertos: 'Acertos', tela: 'Tela', acoes: 'Ações' }[tr.tipo] || tr.tipo;
  }
  cor(tipo) { return { lutador: '#5a8cff', efeitos: '#ff8a3a', projeteis: '#ffd84a', camadas: '#b06cff', cutscenes: '#e78bc0', sons: '#3ad08a', acertos: '#ff4a5a', tela: '#9aa8c0', acoes: '#36c8d8' }[tipo] || '#888'; }

  rotulo(c) { return this.rotuloBase(c); }
  rotuloBase(c) {
    const v = (x) => Array.isArray(x) ? x[0] + (x.length > 1 ? ' +' + (x.length - 1) : '') : (x || '');
    switch (c.tipo) {
      case 'anim': return (c.anim || '?') + (c.empurrao ? ' ⇠' : '');
      case 'mover': return '→ ' + ({ alvo: 'até o alvo', casa: 'para casa', frente: 'para frente', tras: 'para trás', x: 'x=' + c.x }[c.para] || c.para);
      case 'caminho': return '〰 caminho · ' + ((c.pontos || []).length) + ' ponto' + ((c.pontos || []).length === 1 ? '' : 's');
      case 'teleporte': return '⚡ ' + ({ alvo: 'até o alvo', casa: 'para casa', frente: 'frente', tras: 'trás', x: 'x' }[c.para] || c.para);
      case 'visivel': return (c.alpha ? '👁 aparece' : '🙈 some');
      case 'vaporizar': return '💨 vaporiza';
      case 'escurecer': return '🌑 escurece ' + (c.forca != null ? c.forca : 0.65);
      case 'linhas': return '💨 linhas';
      case 'anuncio': return '🎌 ' + ({ cartao: 'Cartão', recorte: 'Recorte + nome', nome: 'Só nome', nenhum: 'Sem anúncio' }[c.modo] || 'Anúncio do golpe');
      case 'faixa': return '🎌 ' + (c.texto || '{golpe}');
      case 'efeito': return '✺ ' + (c.fx || '?');
      case 'raio': return '⚡ Raio' + (c.corpo && c.corpo.fx ? ' · ' + c.corpo.fx : '');
      case 'trecho': { const T = FF.Linha.pedaco(c.trecho); return '🧩 ' + (T ? T.nome || c.trecho : c.trecho + ' (não existe)'); }
      case 'projetil': return '➶ ' + (c.fx || 'kiblast_amarelo');
      case 'cutscene': return '🎞 ' + (c.anim || 'Escolher animação');
      case 'camada': return '▣ ' + (c.anim || '?');
      case 'som': return '♪ ' + v(c.som) + (c.vol != null ? ' 🔉' + c.vol + '%' : '');
      case 'voz': return '🗣 ' + (c.vozTipo ? 'voz de ' + c.vozTipo + (c.quem === 'alvo' ? ' (alvo)' : '') : v(c.voz)) + (c.vol != null ? ' 🔉' + c.vol + '%' : '');
      case 'acerto': return '✸ ' + (this.host.rajada && this.host.rajada(c) ? '×' + this.host.temposHits(c).length + ' ' : '') + (c.forca || 'leve') + ' ' + (c.fracao != null ? c.fracao : 1) + (c.lanca ? ' ⇠' : '') + (c.anel ? ' ◎' : '') + (c.som ? ' ♪' : '');
      case 'tremer': return '〰 ' + (c.forca || 6) + (c.d ? ' · ' + c.d + ' s' : '');
      case 'flash': return '✦ ' + (c.forca || 0.5) + (c.d ? ' · ' + c.d + ' s' : '');
      case 'corte': return '✂ corte';
      case 'cartao': return '🪪 cartão' + (c.estilo === 'zoom' ? ' (zoom)' : '');
      case 'retrato': return '🖼 retrato' + (c.quem === 'alvo' ? ' do alvo' : '');
      case 'mensagem': return '💬 ' + (c.texto || '');
      case 'camera': return '🎥 ×' + (c.zoom || 1) + ' ' + (c.foco || 'centro');
      case 'acao': return '⚙ ' + Object.keys(c.passo || {}).join(', ');
    }
    return c.tipo;
  }

  // ---------- desenho ----------
  desenhar() {
    const t0 = performance.now();
    this._desenhar();
    if (FF.Estudio.Perf) FF.Estudio.Perf.medir('linha_desenho', performance.now() - t0);
  }
  _desenhar() {
    const L = this.host.linha();
    if (!L) return;
    const ctx = this.cv.getContext('2d');
    const W = this.folha.offsetWidth, H = this.folha.offsetHeight, pxs = this.pxs, RG = this.RG, LH = this.LH;
    const x0 = this.area.scrollLeft, x1 = x0 + this.area.clientWidth;
    ctx.setTransform(1, 0, 0, 1, -x0, -this.area.scrollTop);
    ctx.clearRect(x0, this.area.scrollTop, this.cv.width, this.cv.height);
    // trilhas
    if (!this.lay || this.lay.rows.length !== L.trilhas.length) this.calcularLayout(L);
    this.lay.rows.forEach(({ tr, i, y, h, n }) => {
      ctx.fillStyle = tr.id === this.host.trSel ? '#2a1c4c' : (i % 2 ? '#1a1030' : '#1e1336');
      ctx.fillRect(0, y, W, h);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let k = 1; k < n; k++) ctx.fillRect(0, y + k * LH, W, 1);
      ctx.fillStyle = '#2a1c48'; ctx.fillRect(0, y + h - 1, W, 1);
    });
    // além do fim
    const xf = (L.duracao || 0) * pxs;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(xf, RG, W - xf, H - RG);
    // trecho em loop
    if (this.host.loop) {
      const { a, b } = this.host.loop;
      ctx.fillStyle = 'rgba(108,200,255,0.12)'; ctx.fillRect(a * pxs, 0, (b - a) * pxs, H);
      ctx.fillStyle = 'rgba(108,200,255,0.8)'; ctx.fillRect(a * pxs, 0, (b - a) * pxs, 4);
    }
    // régua
    ctx.fillStyle = '#120a22'; ctx.fillRect(0, 0, W, RG);
    const passos = [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5];
    const maior = passos.find(p => p * pxs >= 70) || 5;
    const menor = 1 / 60 * pxs >= 5 ? 1 / 60 : maior / 5;
    ctx.font = '10px monospace'; ctx.textBaseline = 'top';
    for (let t = Math.floor(x0 / pxs / menor) * menor; t * pxs <= x1; t += menor) {
      const x = Math.round(t * pxs) + 0.5;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, RG - 5, 1, 5);
    }
    for (let t = Math.floor(x0 / pxs / maior) * maior; t * pxs <= x1 + 1; t += maior) {
      const x = Math.round(t * pxs) + 0.5;
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x, 8, 1, RG - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, RG, 1, H - RG);
      ctx.fillStyle = '#d8ccff';
      ctx.fillText((Math.round(t * 1000) / 1000).toString().replace('.', ',') + 's', x + 3, 2);
      ctx.fillStyle = '#8a7cb0';
      ctx.fillText('q' + Math.round(t * 60), x + 3, 13);
    }
    // 🏷 fases nomeadas (032)
    (L.fases || []).forEach((f, k) => {
      const xa = f.a * pxs, xb = f.b * pxs, cor = ['#ffb24a', '#6fe0ff', '#ff6a8a', '#c8a0ff', '#7dffb0'][k % 5];
      const ativa = this.host.loop && Math.abs(this.host.loop.a - f.a) < 0.001 && Math.abs(this.host.loop.b - f.b) < 0.001;
      ctx.fillStyle = cor; ctx.globalAlpha = ativa ? 0.9 : 0.45; ctx.fillRect(xa, RG - 11, Math.max(2, xb - xa), 10); ctx.globalAlpha = 1;
      ctx.save(); ctx.beginPath(); ctx.rect(xa, RG - 11, Math.max(2, xb - xa), 10); ctx.clip();
      ctx.fillStyle = '#10081c'; ctx.font = 'bold 9px sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText((ativa ? '🔁 ' : '') + f.nome, xa + 3, RG - 6);
      ctx.restore();
    });
    // fim da linha
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(xf), 0, 2, H);
    // clipes
    for (const { c, tr } of this.todos()) {
      const y = this.yDe(c, tr) + 3;
      const d = this.host.dur(c, tr);
      const x = c.t * pxs;
      const w = Math.max(d * pxs, 12);
      if (x > x1 || x + w < x0) continue;
      const sel = c.id === this.host.sel || !!(this.host.multi && this.host.multi.size > 1 && this.host.multi.has(c.id));
      const cor = this.cor(tr.tipo);
      ctx.globalAlpha = tr.oculta ? 0.3 : 1;
      ctx.fillStyle = cor + (d > 0 ? 'cc' : 'ff');
      this.ret(ctx, x, y, w, LH - 7, 4);
      ctx.fill();
      if (c.segurar) {   // espera parada no 1º quadro (anel)
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x, y, c.segurar * pxs, LH - 7);
      }
      if (c.tipo === 'projetil' && c.espera > 0) {   // projétil carregando no ar antes de voar
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x, y, Math.min(c.espera * pxs, w), LH - 7);
      }
      // quadros das animações
      const qs = this.host.quadros(c, tr);
      if (qs && qs.length && d * pxs > qs.length * 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        qs.forEach(q => { if (q > 0 && q < d) ctx.fillRect(Math.round(x + q * pxs), y + LH - 13, 1, 6); });
      }
      if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; this.ret(ctx, x, y, w, LH - 7, 4); ctx.stroke(); }
      ctx.save();
      // o rótulo não invade o próximo clipe da mesma fileira (antes cobria até 160 px por cima dos vizinhos)
      let lim = Math.max(w, 160);
      const proximo = this.lay.proximoInicio.get(c);
      if (proximo != null) lim = Math.min(lim, Math.max(w, (proximo - c.t) * pxs - 2));
      ctx.beginPath(); ctx.rect(x, y, lim, LH - 7); ctx.clip();
      ctx.font = (sel ? 'bold ' : '') + '11px sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillStyle = d * pxs > 40 ? '#10081c' : '#e8e0ff';
      ctx.fillText(this.rotulo(c), x + (d * pxs > 40 ? 4 : 14), y + (LH - 7) / 2);
      ctx.restore();
      if (d > 0 && this.host.redimensionavel(c)) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + w - 3, y + 4, 2, LH - 15); }
      if (this.host.cortavel && this.host.cortavel(c) && w >= 20) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + 1, y + 4, 2, LH - 15);
        // ✂ cortada: dentes na borda que foi cortada
        ctx.fillStyle = '#ffd84a';
        if (c.de > 0) for (let k = 0; k < 3; k++) ctx.fillRect(x, y + 3 + k * 5, 3, 2);
        if (c.ate != null) for (let k = 0; k < 3; k++) ctx.fillRect(x + w - 3, y + 3 + k * 5, 3, 2);
      }
      ctx.globalAlpha = 1;
    }
    // explosões que fazem parte de outro clipe (projétil, acerto): marca clarinha na trilha Efeitos; clicar abre o clipe dono
    this._fantasmas = [];
    const rEf = this.lay.rows.find(r => r.tr.tipo === 'efeitos');
    if (rEf) {
      const hE = LH - 7;
      for (const f of this.lay.fantasmas) {
        const x = f.t * pxs, w = 62, yE = rEf.y + (f.lane || 0) * LH + 3;
        if (x > x1 || x + w < x0) continue;
        ctx.save();
        ctx.globalAlpha = f.id === this.host.sel ? 0.85 : 0.45;
        ctx.setLineDash([3, 3]); ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 1;
        this.ret(ctx, x, yE, w, hE, 4); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.rect(x, yE, w, hE); ctx.clip();
        ctx.fillStyle = '#ffc89a'; ctx.font = '10px sans-serif'; ctx.textBaseline = 'middle';
        ctx.fillText('↳ ' + f.fx, x + 3, yE + hE / 2);
        ctx.restore();
        this._fantasmas.push({ x, y: yE, w, h: hE, id: f.id });
      }
    }
    // efeitos presos ao impacto de um objeto lançado: linha até o clipe do lançamento
    for (const { c, tr } of this.todos()) {
      if (!c.prende) continue;
      const a = this.host.achar(c.prende); if (!a) continue;
      const xa = a.c.t * pxs + 6, ya = this.yDe(a.c, a.tr) + LH / 2, xe = c.t * pxs + 2, ye = this.yDe(c, tr) + LH / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(54,200,216,0.55)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa, ye); ctx.lineTo(xe, ye); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#36c8d8'; ctx.font = '10px sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText('🔗', xe - 13, ye);
    }
    // caixa de seleção (arrastar no espaço vazio)
    if (this.caixa) {
      const k = this.caixa, xa = Math.min(k.x0, k.x1), ya = Math.min(k.y0, k.y1);
      ctx.save();
      ctx.fillStyle = 'rgba(60,240,255,0.12)'; ctx.fillRect(xa, ya, Math.abs(k.x1 - k.x0), Math.abs(k.y1 - k.y0));
      ctx.strokeStyle = '#3cf0ff'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.strokeRect(Math.round(xa) + 0.5, Math.round(ya) + 0.5, Math.round(Math.abs(k.x1 - k.x0)), Math.round(Math.abs(k.y1 - k.y0)));
      ctx.restore();
    }
    // guias de alinhamento (ao arrastar um clipe): linha ciano onde o início/fim bate com outros clipes, quadros ou o cursor
    for (const g of (this.guias || [])) {
      const x = Math.round(g.t * pxs) + 0.5;
      const ys = g.linhas.map(({ c, tr }) => this.yDe(c, tr));
      let ya = Math.min(...ys) + 1, yb = Math.max(...ys) + LH - 3;
      if (g.cursor || g.limite) { ya = RG; yb = H; }
      ctx.save();
      ctx.strokeStyle = '#3cf0ff'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]);
      ctx.shadowColor = '#3cf0ff'; ctx.shadowBlur = 4;
      ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, yb); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
      // marquinhas nas bordas que batem (losango = borda de clipe, traço = quadro da animação)
      ctx.fillStyle = '#3cf0ff';
      g.linhas.forEach(({ c, tr, tipo }) => {
        const ym = this.yDe(c, tr) + 3 + (LH - 7) / 2;
        if (tipo === 'quadro') ctx.fillRect(x - 3, ym - 1, 7, 2);
        else { ctx.beginPath(); ctx.moveTo(x, ym - 4); ctx.lineTo(x + 4, ym); ctx.lineTo(x, ym + 4); ctx.lineTo(x - 4, ym); ctx.closePath(); ctx.fill(); }
      });
      // etiqueta com o tempo na régua
      const txt = this.fmt(g.t).replace(/ s \(/, 's (') + (this._encaixeRotulo ? ' · 🧲 ' + this._encaixeRotulo : '');
      ctx.font = 'bold 10px monospace'; ctx.textBaseline = 'top';
      const tw = ctx.measureText(txt).width + 8;
      ctx.fillStyle = '#0e3d47'; ctx.fillRect(x - tw / 2, RG - 13, tw, 13);
      ctx.fillStyle = '#3cf0ff'; ctx.fillText(txt, x - tw / 2 + 4, RG - 12);
      ctx.restore();
    }
    this.desenharRegras(ctx, pxs);
    // cursor
    const xc = Math.round(this.host.t * pxs) + 0.5;
    ctx.fillStyle = '#ff4a6a'; ctx.fillRect(xc - 0.5, 0, 2, H);
    ctx.beginPath(); ctx.moveTo(xc - 6, 0); ctx.lineTo(xc + 7, 0); ctx.lineTo(xc + 0.5, 9); ctx.closePath(); ctx.fill();
    this.info.textContent = this.fmt(this.host.t) + ' / ' + this.fmt(L.duracao || 0);
  }
  fmt(t) { return (Math.round(t * 1000) / 1000).toFixed(3).replace('.', ',') + ' s (q' + Math.round(t * 60) + ')'; }
  ret(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // ---------- ponteiro ----------
  pos(e) { const r = this.folha.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  achar(p) {
    const L = this.host.linha();
    if (!this.lay) this.calcularLayout(L);
    const row = this.lay.rows.find(r => p.y >= r.y && p.y < r.y + r.h);
    if (!row) return { tr: null };
    const tr = row.tr, i = row.i, camada = Math.floor((p.y - row.y) / this.LH);
    let melhor = null;
    for (const c of tr.clipes) {
      if ((this.lay.lane.get(c) || 0) !== camada) continue;
      const x = c.t * this.pxs, w = Math.max(this.host.dur(c, tr) * this.pxs, 12);
      if (p.x >= x - 2 && p.x <= x + w + 2) {
        if (!melhor || c.t > melhor.c.t) {
          const corta = this.host.cortavel && this.host.cortavel(c) && w >= 20;
          melhor = { c, borda: this.host.dur(c, tr) > 0 && this.host.redimensionavel(c) && p.x >= x + w - (this._toque ? 16 : 7), bordaEsq: corta && p.x <= x + (this._toque ? 12 : 4) };
        }
      }
    }
    return { tr, i, c: melhor && melhor.c, borda: melhor && melhor.borda, bordaEsq: melhor && melhor.bordaEsq };
  }

  // pontos de encaixe
  encaixar(t, ignorar, alt) {
    this._encaixeRotulo = null;
    if (!this.ima || alt) return Math.max(0, Math.round(t * 1000) / 1000);
    const lim = 7 / this.pxs;
    // 034: cada ponto de encaixe sabe o que é (aparece na etiqueta da guia enquanto arrasta)
    const cand = [{ t: 0, r: 'começo do golpe' }, { t: this.host.t, r: 'cursor' }, { t: this.host.linha().duracao || 0, r: 'fim do golpe' }];
    for (const { c, tr } of this.todos()) {
      if (c === ignorar || (this._ignorar && this._ignorar.has(c))) continue;
      const d = this.host.dur(c, tr), nome = this.rotulo(c);
      cand.push({ t: c.t, r: c.tipo === 'acerto' ? 'contato (' + nome + ')' : 'início de ' + nome, prio: c.tipo === 'acerto' ? 1 : 0 });
      if (d > 0) cand.push({ t: c.t + d, r: 'fim de ' + nome });
      (this.host.quadros(c, tr) || []).forEach((q, k) => cand.push({ t: c.t + q, r: 'quadro ' + (k + 1) + ' de ' + nome }));
    }
    let best = null, bd = lim;
    // empate (marcas quase no mesmo lugar): contato > borda > quadro; a escolhida é destacada
    cand.forEach(x => { const dd = Math.abs(x.t - t) - (x.prio ? 0.0005 : 0); if (dd < bd) { bd = dd; best = x; } });
    this._encaixou = best != null;   // true = bateu num clipe/quadro/cursor (não só na grade de 1/60 s)
    if (best != null) { this._encaixeRotulo = best.r; return Math.max(0, Math.round(best.t * 1000) / 1000); }
    return Math.max(0, Math.round(Math.round(t * 60) / 60 * 1000) / 1000);
  }

  // onde o clipe arrastado (início e fim) bate exatamente com outras coisas da linha
  alinhamentos(c0, tr0) {
    const eps = 0.0015, d0 = this.host.dur(c0, tr0);
    const pts = d0 > 0 ? [c0.t, c0.t + d0] : [c0.t];
    const L = this.host.linha();
    const res = [];
    for (const p of pts) {
      const linhas = [{ c: c0, tr: tr0, tipo: 'borda' }];
      for (const { c, tr } of this.todos()) {
        if (c === c0 || (this._ignorar && this._ignorar.has(c))) continue;
        const d = this.host.dur(c, tr);
        if (Math.abs(c.t - p) < eps || (d > 0 && Math.abs(c.t + d - p) < eps)) { linhas.push({ c, tr, tipo: 'borda' }); continue; }
        if ((this.host.quadros(c, tr) || []).some(q => q > 0 && q < d && Math.abs(c.t + q - p) < eps)) linhas.push({ c, tr, tipo: 'quadro' });
      }
      const cursor = Math.abs(this.host.t - p) < eps, limite = p > 0 && Math.abs((L.duracao || 0) - p) < eps;
      if (linhas.length > 1 || cursor || limite) res.push({ t: p, linhas, cursor, limite });
    }
    return res;
  }

  ligarPonteiro() {
    let arr = null;
    this.cv.addEventListener('pointerdown', (e) => {
      this._toque = e.pointerType === 'touch' || e.pointerType === 'pen';   // 📱 bordas de esticar/cortar mais largas no toque
      const p = this.pos(e);
      this.cv.setPointerCapture(e.pointerId);
      const t = Math.max(0, p.x / this.pxs);
      if (p.y < this.RG) {
        const fase = !e.shiftKey && this.faseEm(p);
        if (fase) {   // clique na faixa da fase: repete só ela (de novo = solta); duplo clique edita
          if (e.detail >= 2) { this.editarFase(fase); arr = null; return; }
          const lp = this.host.loop;
          this.host.loop = lp && Math.abs(lp.a - fase.a) < 0.001 && Math.abs(lp.b - fase.b) < 0.001 ? null : { a: fase.a, b: fase.b };
          if (this.host.loop) this.host.irPara(fase.a);
          this.render(); this.host.aoMudarLoop && this.host.aoMudarLoop(); arr = null; return;
        }
        arr = { modo: e.shiftKey ? 'loop' : 'cursor', t0: t };
        if (arr.modo === 'cursor') this.host.irPara(this.encaixar(t, null, e.altKey), true);
        return;
      }
      const evr = this.eventoRegraEm(p);
      if (evr) { this.host.irPara(evr.ev.lt); if (this.host.irCausa) this.host.irCausa(evr.ev); arr = null; this.render(); return; }
      const fan = (this._fantasmas || []).find(f => p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h);
      if (fan && !this.achar(p).c) { this.host.selecionar(fan.id); arr = null; return; }
      const h = this.achar(p);
      const multi = this.host.multi || (this.host.multi = new Set());
      if (h.c) {
        // Shift + clique: junta (ou tira) o clipe da seleção múltipla; arrastar um deles leva todos juntos
        if (e.shiftKey) {
          if (this.host.sel && !multi.size) multi.add(this.host.sel);
          if (multi.has(h.c.id) && multi.size > 1) { multi.delete(h.c.id); this.host.selecionar([...multi].pop(), null, true); arr = null; this.render(); return; }
          multi.add(h.c.id);
        } else if (!multi.has(h.c.id)) multi.clear();
        this.host.selecionar(h.c.id, h.tr.id, true);
        const grupo = multi.size > 1 ? [...multi].map(id => this.host.achar(id)).filter(Boolean).map(a => ({ c: a.c, t0: a.c.t })) : null;
        this._ignorar = grupo ? new Set(grupo.map(g => g.c)) : null;
        arr = { modo: h.borda && !grupo ? 'esticar' : h.bordaEsq && !grupo ? 'cortarIni' : 'mover', c: h.c, tr: h.tr, x0: p.x, t0: h.c.t, d0: this.host.dur(h.c, h.tr), mexeu: false, grupo,
          foto: { t: h.c.t, de: h.c.de, ate: h.c.ate, d: h.c.d } };
      } else {
        // espaço vazio: arrastar desenha uma caixa e seleciona todos os clipes dentro dela (Shift = soma à seleção);
        // só clicar (sem arrastar) continua levando o cursor até ali
        const antes = e.shiftKey ? new Set(multi.size ? multi : (this.host.sel ? [this.host.sel] : [])) : new Set();
        arr = { modo: 'caixa', x0: p.x, y0: p.y, x1: p.x, y1: p.y, t, tr: h.tr, alt: e.altKey, antes, mexeu: false };
      }
    });
    this.cv.addEventListener('pointermove', (e) => {
      const p = this.pos(e);
      if (!arr) {
        const h = p.y >= this.RG ? this.achar(p) : {};
        this.cv.style.cursor = h.borda || h.bordaEsq ? 'ew-resize' : h.c ? 'grab' : p.y < this.RG ? 'col-resize' : 'default';
        return;
      }
      const t = Math.max(0, p.x / this.pxs);
      if (arr.modo === 'caixa') {
        if (!arr.mexeu && Math.hypot(p.x - arr.x0, p.y - arr.y0) < 5) return;
        arr.mexeu = true;
        arr.x1 = p.x; arr.y1 = Math.max(this.RG, p.y);
        this.caixa = arr;
        this.selecionarCaixa(arr);
        // rola sozinho quando a caixa chega na borda
        const ar = this.area, r = ar.getBoundingClientRect();
        if (e.clientX > r.right - 20) ar.scrollLeft += 12; else if (e.clientX < r.left + 20) ar.scrollLeft -= 12;
        if (e.clientY > r.bottom - 14) ar.scrollTop += 8; else if (e.clientY < r.top + 14) ar.scrollTop -= 8;
        return;
      }
      if (arr.modo === 'cursor') { this.host.irPara(this.encaixar(t, null, e.altKey), true); return; }
      if (arr.modo === 'loop') { const a = Math.min(arr.t0, t), b = Math.max(arr.t0, t); if (b - a > 0.02) this.host.loop = { a, b }; this.render(); return; }
      if (Math.abs(p.x - arr.x0) < 3 && !arr.mexeu) return;
      arr.mexeu = true;
      const dt = (p.x - arr.x0) / this.pxs;
      if (arr.modo === 'mover') {
        const novo = this.encaixar(arr.t0 + dt, arr.c, e.altKey), realIni = !!this._encaixou, rIni = this._encaixeRotulo;
        // encaixa também pelo fim do clipe (um encaixe de verdade ganha da grade de quadros)
        const fim = this.encaixar(arr.t0 + dt + arr.d0, arr.c, e.altKey) - arr.d0, realFim = !!this._encaixou, rFim = this._encaixeRotulo;
        const usarFim = realFim !== realIni ? realFim : Math.abs(fim - (arr.t0 + dt)) < Math.abs(novo - (arr.t0 + dt));
        this._encaixeRotulo = usarFim ? (rFim && 'fim do clipe → ' + rFim) : rIni;
        arr.c.t = Math.max(0, usarFim ? Math.round(fim * 1000) / 1000 : novo);
        if (arr.grupo) {   // os outros selecionados andam o mesmo tanto (nenhum passa do zero)
          let desl = arr.c.t - arr.t0;
          desl = Math.max(desl, -Math.min(...arr.grupo.map(g => g.t0)));
          arr.c.t = Math.round((arr.t0 + desl) * 1000) / 1000;
          arr.grupo.forEach(g => { g.c.t = Math.max(0, Math.round((g.t0 + desl) * 1000) / 1000); });
        }
      } else if (arr.modo === 'cortarIni') {   // ✂ borda esquerda de uma animação: corta o começo (o fim fica onde está)
        this.host.cortarInicio(arr.c, arr.tr, arr.foto, this.encaixar(arr.t0 + dt, arr.c, e.altKey));
      } else if (this.host.cortarFim && this.host.cortavel && this.host.cortavel(arr.c)) {   // ✂ borda direita: corta o fim (ou repete, se passar do fim)
        this.host.cortarFim(arr.c, arr.tr, arr.foto, this.encaixar(arr.t0 + arr.d0 + dt, arr.c, e.altKey));
      } else {
        const fim = this.encaixar(arr.t0 + arr.d0 + dt, arr.c, e.altKey);
        arr.c.d = Math.max(0.02, Math.round((fim - arr.c.t) * 1000) / 1000);
      }
      this.guias = this.alinhamentos(arr.c, arr.tr);
      this.host.mudou(arr.modo === 'mover' ? (arr.grupo ? 'Mover clipes' : 'Mover clipe') : arr.modo === 'cortarIni' ? 'Cortar o começo' : 'Esticar clipe', true, true);
    });
    const fim = () => {
      if (arr && arr.modo === 'caixa') {
        this.caixa = null;
        if (!arr.mexeu) {   // foi só um clique: comportamento antigo (cursor até ali)
          const multi = this.host.multi || (this.host.multi = new Set());
          multi.clear();
          this.host.selecionar(null, arr.tr ? arr.tr.id : null);
          this.host.irPara(this.encaixar(arr.t, null, arr.alt), false);
        } else this.selecionarCaixa(arr, true);
        arr = null;
        this.render();
        return;
      }
      if (arr && arr.mexeu) this.host.mudou(arr.modo === 'mover' ? 'Mover clipe' : arr.modo === 'cortarIni' ? 'Cortar o começo' : 'Esticar clipe', true);
      if (arr && arr.modo === 'cursor') this.host.irPara(this.host.t, false);
      if (arr && arr.modo === 'loop') this.host.aoMudarLoop && this.host.aoMudarLoop();
      arr = null;
      this._ignorar = null;
      if (this.guias) { this.guias = null; this.desenhar(); }
    };
    this.cv.addEventListener('pointerup', fim);
    this.cv.addEventListener('pointercancel', fim);
    this.cv.addEventListener('dblclick', (e) => {
      const p = this.pos(e);
      const h = this.achar(p);
      if (h.tr && !h.c) this.host.adicionar(h.tr.id, this.encaixar(p.x / this.pxs, null, e.altKey));
      // duplo clique no clipe (10/12, pedido do usuário): abre a biblioteca já na pasta/sprite da animação, com ela marcada;
      // Shift + duplo clique, ou clipe sem sprite (som, voz…), abre a troca do jeito antigo
      else if (h.c && !e.shiftKey && this.host.abrirNoAcervo && this.host.abrirNoAcervo(h.c, h.tr)) { /* aberto */ }
      else if (h.c && this.host.trocarConteudo) this.host.trocarConteudo(h.c, h.tr);
    });
  }

  // seleção por caixa: clipes que encostam no retângulo entram na seleção múltipla
  selecionarCaixa(cx, final) {
    const xa = Math.min(cx.x0, cx.x1), xb = Math.max(cx.x0, cx.x1), ya = Math.min(cx.y0, cx.y1), yb = Math.max(cx.y0, cx.y1);
    const LH = this.LH, pxs = this.pxs;
    const multi = this.host.multi || (this.host.multi = new Set());
    multi.clear();
    cx.antes.forEach(id => multi.add(id));
    let ultimo = null;
    for (const { c, tr } of this.todos()) {
      if (tr.oculta) continue;
      const y = this.yDe(c, tr) + 3, x = c.t * pxs, w = Math.max(this.host.dur(c, tr) * pxs, 12);
      if (x <= xb && x + w >= xa && y <= yb && y + LH - 7 >= ya) { multi.add(c.id); ultimo = { c, tr }; }
    }
    if (final) {
      const ids = [...multi];
      if (!ids.length) { this.host.selecionar(null); return; }
      const ult = ultimo || this.host.achar(ids[ids.length - 1]);
      this.host.selecionar(ult.c.id, ult.tr.id, true);
      if (ids.length > 1) FF.Estudio.aviso(ids.length + ' clipes selecionados · arraste um deles para mover todos · Del apaga');
    }
    this.desenhar();
  }

  // ⚡ 16/12: fora da reprodução, o "seguir" fica para o próximo quadro — ler a rolagem logo depois de montar a tela
  // forçava o navegador a calcular o layout inteiro no meio da troca de golpe/aba (≈300 ms com CPU 4×)
  seguirDepois() {
    if (this._seguirPend) return;
    this._seguirPend = true;
    requestAnimationFrame(() => { this._seguirPend = false; if (this.area.isConnected) this.seguir(); });
  }
  // garante que o cursor apareça na tela
  seguir() {
    const x = this.host.t * this.pxs;
    if (x < this.area.scrollLeft || x > this.area.scrollLeft + this.area.clientWidth - 30) this.area.scrollLeft = Math.max(0, x - 60);
  }
};
