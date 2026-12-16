// 🏝 Mapas de exploração da história (o 1º é a Ilha do Mestre, capítulo 1). Desde 15/12 tudo vem do arquivo do mapa
// (data/mapas/<id>.json + edições do Estúdio em edicoes.mapas[id], aba História → 🏝 Mapas): pontos do caminho, áreas de
// clique, destinos com atividade (nada | pesca | luta | historia) e prêmio, personagens parados na ilha, missão.
// Formato:
//   {nome, save (chave no FF.Save; padrão "mapa_<id>"), fundo, tamanho [w, h], pontos [[x, y]…], pais [ponto pai (−1 raiz)…],
//    inicio (ponto), jogador {sprite, anim (parado), spriteAndar?, animAndar, esc, perspectiva, velocidade, ritmo?,
//      acompanhantes? [{sprite, anim, spriteAndar?, animAndar, esc?, ritmo?, sombra?, escAndar?}] (16/12: seguem pelo caminho), distancia? (px entre eles),
//      sombra? (0 = sem, 1 = normal; proporcional à largura do boneco), escAndar? (andar com resolução diferente da do parado: escala para ficar da mesma altura)},
//    personagens [{nome, sprite, anim, x, y, esc, flip, ritmo?}], missao {titulo, objetivos [{texto, ate?: marca}]},
//    irPara (id do destino do botão dos lugares "nada"), botaoIr,
//    destinos [{id, ponto, nome, icone, area [cx, cy, rx, ry], texto, liberado? {depois: marca},
//      atividade {tipo (nada | pesca | luta | historia | mapa), botao, botaoFeito, marca, textoFeito, objetivoFeito,
//        mapa (16/12): mapa (id de outro data/mapas/<id>.json) = entra nesse mapa; o mapa de dentro usa o mesmo progresso
//        e tem um botão para voltar a este,
//        pesca: modalidade diario ou classica (padrão), faixa [de, até] (%), volta (s), msgOk, msgFalha · luta: batalha, depois ('historia'), botaoDepois,
//        tituloVitoria, tituloDerrota, msgVitoria, msgDerrota · premio {quem, atributo, valor, vale ('ilha' | id da batalha), acumula}}}]}
// O estado (FF.Save[save]) guarda abertura, local (ponto), as marcas (peixe, treino, lobo…), retentar e resgatado.
window.FF = window.FF || {};
// Pesca com diário e iscas (js/ui/pesca.js). Se a pesca não carregou, o lugar vira pesca da faixa dourada em vez de quebrar o mapa/editor.
FF.pescaDiario = (a) => !!(FF.Pesca && FF.Pesca.diario(a));

FF.Mapas = {
  VERSAO: 4,   // o editor (js/estudio/mapas_ui.js) confere: arquivos de versões diferentes = navegador com cópia velha
  async carregar(id) {
    const doc = structuredClone(await FF.Assets.loadJSON('data/mapas/' + id + '.json'));
    if (id === 'ilha_mestre') {
      // Migra somente as opções antigas de pesca. O Estúdio grava o local escolhido explicitamente.
      for (const d of doc.destinos) {
        const a = d.atividade;
        if (d.id === 'cais') {
          d.id = 'praia';
          if (d.nome === 'Cais') Object.assign(d, {nome:'Praia', icone:'🎣', area:[426,757,85,40]});
          if (a?.tipo === 'pesca' && (!a.local || a.local === 'cais')) Object.assign(a, { modalidade: 'diario', local: 'praia' });
        }
        if (a?.tipo !== 'pesca' || a.local) continue;
        if (d.id === 'casa' && a.marca === 'casa' && a.modalidade === 'diario') d.atividade = { tipo: 'nada' };
      }
    }
    return Object.assign({ id }, doc);
  },
  chave(m) { return m.save || ('mapa_' + m.id); },
  // ---- 16/12: animação dos bonecos no mapa (o mesmo relógio no jogo e no editor) ----
  // quadro da animação no instante t (s), com o fps e a duração de cada quadro do sprite; no mapa sempre repete
  // (do quadro "repetir de" do sprite, ou do começo). ritmo = multiplicador da velocidade (1 = a do sprite).
  animDe(set, nome) { if (!set) return null; return (nome && set.anim(nome)) || set.anim('Parado') || set.anim('parado') || set.anim(Object.keys(set.def.anims)[0]); },
  quadroEm(set, nome, t, ritmo) {
    const a = this.animDe(set, nome), fs = a && a.frames;
    if (!fs || !fs.length) return null;
    const fps = (a.fps || (fs.length > 1 ? 10 : 0)) * (+ritmo > 0 ? +ritmo : 1);
    if (!fps || fs.length === 1) return fs[0];
    const dur = (i) => (fs[i][7] || 1) / fps;
    let total = 0; for (let i = 0; i < fs.length; i++) total += dur(i);
    const r = Math.min(fs.length - 1, a.repeatTo || 0);
    let ate = 0; for (let i = 0; i < r; i++) ate += dur(i);
    if (t >= total) { const laco = total - ate; t = laco > 0 ? ate + ((t - total) % laco) : total - 1e-6; }
    for (let i = 0, acc = 0; i < fs.length; i++) { acc += dur(i); if (t < acc) return fs[i]; }
    return fs[fs.length - 1];
  },
  // largura e altura do 1º quadro da animação parada (base estável para a sombra e para "mesma altura")
  medida(set, nome) {
    const a = this.animDe(set, nome), f = a && a.frames && a.frames[0];
    return f ? { w: f[3], h: f[4] } : { w: 34, h: 48 };
  },
  // parte DESENHADA do 1º quadro (pixels): largura do corpo e quanto os pés ficam abaixo da origem (pe). Assim os pés
  // pisam no caminho e a sombra fica embaixo deles mesmo quando a origem do sprite não foi marcada nos pés.
  // Sem poder ler os pixels (file:// ou imagem de outro site), usa o retângulo do quadro.
  _visiveis: new WeakMap(),
  visivel(set, nome) {
    const a = this.animDe(set, nome), f = a && a.frames && a.frames[0];
    if (!f) return { w: 34, pe: 0 };
    let c = this._visiveis.get(set); if (!c) this._visiveis.set(set, c = new Map());
    const k = (a.name || nome || '') + '|' + f.slice(0, 7).join(',');
    if (c.has(k)) return c.get(k);
    let r = { w: f[3] * 0.8, pe: 0 };
    try {
      const im = set.images[f[0]], cv = document.createElement('canvas'); cv.width = f[3]; cv.height = f[4];
      const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, f[1], f[2], f[3], f[4], 0, 0, f[3], f[4]);
      const d = g.getImageData(0, 0, f[3], f[4]).data;
      let baixo = -1, esq = f[3], dir = -1;
      for (let y = f[4] - 1; y >= 0; y--) for (let x = 0; x < f[3]; x++) if (d[(y * f[3] + x) * 4 + 3] > 40) { if (baixo < 0) baixo = y; if (x < esq) esq = x; if (x > dir) dir = x; }
      if (baixo >= 0) r = { w: dir - esq + 1, pe: Math.max(0, baixo + 1 - f[6]) };
    } catch (e) { /* imagem que não deixa ler os pixels: fica o retângulo */ }
    c.set(k, r); return r;
  },
  // sombra no chão do tamanho do corpo (sombra: 0 = sem, 1 = normal)
  desenharSombra(ctx, set, nome, x, y, esc, sombra) {
    const k = sombra == null ? 1 : +sombra; if (!(k > 0)) return;
    const rx = Math.max(6, this.visivel(set, nome).w * Math.abs(esc) * 0.42) * k;
    ctx.save(); ctx.fillStyle = 'rgba(20,14,40,.45)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },
  // quadro do sprite com a escala do mapa, pés no ponto (x, y); encolhido (< 75%) desenha suavizado
  desenharQuadro(ctx, set, f, x, y, esc, lado, nome) {
    if (nome) y -= this.visivel(set, nome).pe * Math.abs(esc);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(esc * (lado < 0 ? -1 : 1), esc);
    const suave = esc < 0.75; ctx.imageSmoothingEnabled = suave; if (suave) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(set.images[f[0]], f[1], f[2], f[3], f[4], -f[5], -f[6], f[3], f[4]);
    ctx.restore();
  },
  // animação de andar/parado mais provável de um sprite (para escolher sozinho quando se troca o boneco)
  adivinhar(set, qual) {
    if (!set) return null;
    const ns = Object.keys(set.def.anims || {});
    const re = qual === 'andar' ? [/^(andar|andando|anda|walk|walking)/i, /movimento.*frente|movimentoparafrente/i, /(andar|walk|corr|run|mov)/i]
      : [/^(parado|idle|stand|espera)$/i, /^(parado|idle|stand)/i, /(parado|idle|stand)/i];
    for (const x of re) { const n = ns.find(k => x.test(k)); if (n) return n; }
    return qual === 'andar' ? null : ns[0] || null;
  },
  // onde os acompanhantes começam: atrás de quem anda, pelo caminho até a raiz (ficam na estrada, não no mato)
  trilhaInicial(mapa, inicio, n, dist) {
    const P = mapa.pontos || [], pais = mapa.pais || [], ini = P[inicio] || [0, 0];
    const cadeia = [ini]; for (let i = pais[inicio], k = 0; i >= 0 && P[i] && k < 99; i = pais[i], k++) cadeia.push(P[i]);
    const r = [];
    for (let j = 1; j <= n; j++) {
      let falta = j * dist, q = null;
      for (let s = 0; s + 1 < cadeia.length && !q; s++) {
        const [ax, ay] = cadeia[s], [bx, by] = cadeia[s + 1], L = Math.hypot(bx - ax, by - ay);
        if (falta <= L) q = [ax + (bx - ax) * falta / L, ay + (by - ay) * falta / L]; else falta -= L;
      }
      r.push(q || [ini[0] + j * dist * 0.6, ini[1] + 4]);   // sem caminho para trás: fica ao lado
    }
    return r;
  },
  // quantas vezes a marca foi feita (true conta 1)
  feito(estado, marca) { const v = marca ? (estado || {})[marca] : 0; return v === true ? 1 : (+v || 0); },
  atividade(d) { return (d && d.atividade) || { tipo: 'nada' }; },
  liberado(m, estado, d) { const l = d && d.liberado; return !l || !l.depois || this.feito(estado, l.depois) > 0; },
  objetivo(m, estado, aqui) {
    const M = m.missao || {}, A = aqui && this.atividade(aqui);
    if (A && A.objetivoFeito && this.feito(estado, A.marca)) return A.objetivoFeito;
    const os = M.objetivos || [];
    const o = os.find(x => x.ate && !this.feito(estado, x.ate)) || os[os.length - 1];
    return o ? o.texto : '';
  },
  // ajustes dos heróis por causa dos prêmios conquistados (só na cópia da luta; nenhuma ficha muda)
  // destinos deste mapa e dos mapas de dentro (atividade "mapa"; 16/12: a pesca da praia mora no mapa da Kame House)
  async todosDestinos(m, vistos = new Set([m.id])) {
    let l = (m.destinos || []).slice();
    for (const d of m.destinos || []) {
      const A = this.atividade(d);
      if (A.tipo !== 'mapa' || !A.mapa || vistos.has(A.mapa)) continue;
      vistos.add(A.mapa);
      try { l = l.concat(await this.todosDestinos(await this.carregar(A.mapa), vistos)); } catch (e) { console.warn('Mapa de dentro não carregou:', A.mapa, e); }
    }
    return l;
  },
  async premios(m, estado, def) {
    const aj = {}, todos = await this.todosDestinos(m);
    for (const d of todos) {
      const A = this.atividade(d), P = A.premio, n = this.feito(estado, A.marca);
      // O prêmio fixo só se aplica à pesca clássica e a saves anteriores ao diário.
      if (FF.pescaDiario(A) && 'peixeAtivo' in estado) continue;
      if (!P || !n || !P.quem || !P.atributo) continue;
      if (P.vale && P.vale !== 'ilha' && P.vale !== def.id) continue;
      const at = (await FF.Assets.loadCharacter(P.quem)).atributos || {};
      const q = aj[P.quem] = aj[P.quem] || {};
      const base = q[P.atributo] != null ? q[P.atributo] : (+at[P.atributo] || 0);
      let v = base + (+P.valor || 0) * (P.acumula ? n : 1);
      if (P.atributo === 'kiInicial' && at.kiMax) v = Math.min(at.kiMax, v);
      q[P.atributo] = v;
    }
    if (todos.some(d => FF.pescaDiario(this.atividade(d)))) await FF.Pesca.aplicar(estado, def, aj);
    return aj;
  },
};

// Abre o mapa e espera o jogador escolher uma atividade. Devolve {tipo: 'luta' | 'historia', destino}.
// o.teste = prévia do Estúdio (não grava nada no progresso).
FF.explorarMapa = async function (mapa, estado, o) {
  o = o || {};
  if (FF.Musica) FF.Musica.tela('mapa');   // Estúdio → Sons → 🎵 Trilha sonora → tela "Mapa"
  const M = FF.Mapas, pontos = mapa.pontos || [], pais = mapa.pais || [], destinos = mapa.destinos || [];
  const J = Object.assign({ sprite: 'gokubase', anim: 'Parado', animAndar: 'MovimentoParaFrente', esc: 1.05, perspectiva: 0.0007, velocidade: 315 }, mapa.jogador);
  const ACOMP = (J.acompanhantes || []).filter(a => a && a.sprite), DIST = +J.distancia || 70;
  const salvar = () => { if (!o.teste) FF.Save.set({ [M.chave(mapa)]: estado }); };
  const fundo = new Image();
  fundo.src = mapa.fundo;
  const spriteIds = [...new Set([J.sprite, J.spriteAndar].concat((mapa.personagens || []).map(p => p.sprite), ACOMP.flatMap(a => [a.sprite, a.spriteAndar])).filter(Boolean))];
  const sets = {};
  // 16/12: com tempo-limite — um sprite que não carrega não deixa o mapa preso esperando (ele abre sem aquele boneco)
  const limite = (pr, ms) => Promise.race([pr, new Promise(r => setTimeout(r, ms))]);
  await limite(Promise.all(spriteIds.map(id => FF.Assets.loadSprite(id).then(s => { sets[id] = s; }).catch(e => console.warn('Mapa: sprite não carregou', id, e))).concat([
    fundo.decode().catch(e => console.error('Mapa: arte não carregou', mapa.fundo, e))   // sem a arte, o mapa abre mesmo assim
  ])), 8000);
  const tela = document.createElement('dialog');
  tela.id = 'ilha-mestre';
  tela.setAttribute('aria-label', mapa.nome || 'Mapa');
  // 16/12 (pedido do usuário): os lugares são etiquetas no próprio mapa (clique = ir até lá); a ação do lugar aparece em cima
  // da etiqueta de onde ele está; voltar/menu ficam num canto pequeno — nada de barra de botões embaixo.
  tela.innerHTML = '<div><canvas></canvas><strong hidden></strong><nav class="ilha-canto" aria-label="Menu do mapa"></nav></div><span role="status"></span>';
  const canvas = tela.querySelector('canvas'), ctx = canvas.getContext('2d');
  canvas.setAttribute('aria-label', mapa.nome || 'Mapa');
  const tam = mapa.tamanho || [1672, 941];
  canvas.width = fundo.naturalWidth || tam[0];
  canvas.height = fundo.naturalHeight || tam[1];
  ctx.imageSmoothingEnabled = false;
  const nav = tela.querySelector('nav'), dica = tela.querySelector('strong'), status = tela.querySelector('span');
  // o.chaveLocal: mapa de dentro (mesmo progresso do mapa de fora) guarda onde parou em estado.locais[id]
  const lerLocal = () => o.chaveLocal ? (estado.locais || {})[o.chaveLocal] : estado.local;
  const inicio = pontos[lerLocal()] ? lerLocal() : (mapa.inicio || 0);
  let atual = inicio, [x, y] = pontos[atual] || [0, 0], direcao = -1, destino = destinos.find(d => d.ponto === atual) || null, rota = [];
  let anterior = 0, raf, resultado = null;
  // 16/12: acompanhantes seguem o rastro de quem anda (como um grupo de RPG)
  const rastro = [[x, y]].concat(M.trilhaInicial(mapa, atual, ACOMP.length, DIST));   // [0] = mais recente
  const seguidores = ACOMP.map((a, k) => { const [sx, sy] = rastro[k + 1]; return { a, x: sx, y: sy, lado: direcao, andando: false }; });
  function seguir() {
    const ult = rastro[0];
    if (Math.hypot(x - ult[0], y - ult[1]) >= 3) { rastro.unshift([x, y]); if (rastro.length > 4000) rastro.length = 4000; }
    seguidores.forEach((s, k) => {
      let falta = (k + 1) * DIST, q = rastro[rastro.length - 1];
      let ax = x, ay = y;
      for (let i = 0; i < rastro.length; i++) { const [bx, by] = rastro[i], L = Math.hypot(bx - ax, by - ay); if (falta <= L && L > 0) { q = [ax + (bx - ax) * falta / L, ay + (by - ay) * falta / L]; break; } falta -= L; ax = bx; ay = by; }
      const dx = q[0] - s.x, dy = q[1] - s.y, moveu = Math.hypot(dx, dy) > 0.3;
      s.andando = moveu;
      if (Math.abs(dx) > 0.3) s.lado = dx < 0 ? -1 : 1;
      else if (!moveu) s.lado = x < s.x ? -1 : 1;   // parado: olha para quem anda na frente
      s.x = q[0]; s.y = q[1];
    });
  }

  function ancestrais(i) { const l = []; for (let n = 0; i >= 0 && n < 999; i = pais[i], n++) l.push(i); return l; }
  const aqui = () => destinos.find(d => d.ponto === atual) || null;
  const fechar = (r) => { resultado = r; tela.close(); };

  function atualizar() {
    botoes.forEach((b, i) => { const lib = M.liberado(mapa, estado, destinos[i]); b.setAttribute('aria-pressed', String(destino === destinos[i])); b.disabled = !lib; grupos[i].hidden = !lib; grupos[i].classList.toggle('aqui', !rota.length && destino === destinos[i] && destinos[i].ponto === atual); });
    { const i = destinos.indexOf(aqui()); if (i >= 0 && !rota.length) grupos[i].prepend(acao); else nav.append(acao); }
    acao.hidden = !!rota.length;
    const d = aqui();
    missao.textContent = [mapa.missao && mapa.missao.titulo, M.objetivo(mapa, estado, rota.length ? null : d)].filter(Boolean).join(' • ');
    missao.hidden = !missao.textContent;   // mapa sem missão (ex.: Kame House): sem a caixinha vazia
    status.textContent = rota.length ? 'A caminho • ' + (destino ? destino.nome : '') : (d ? d.texto || '' : '');
    if (rota.length) return;
    if (lerLocal() !== atual) { if (o.chaveLocal) (estado.locais = estado.locais || {})[o.chaveLocal] = atual; else estado.local = atual; salvar(); }
    const A = M.atividade(d), feito = M.feito(estado, A.marca) > 0;
    acao.hidden = false;
    if (A.tipo === 'pesca') {
      acao.textContent = feito ? (A.botaoFeito || A.botao || 'Pescar') : (A.botao || 'Pescar');
      if (feito && A.textoFeito) status.textContent = A.textoFeito;
      if (FF.pescaDiario(A)) {
        const peixe = FF.Pesca.ativo(estado);
        if (peixe) status.textContent = 'Bônus de Goku • ' + peixe.name;
        status.textContent += ' · ' + (estado.pescaTeste || FF.Pesca.inventario(o.teste)).money + ' Z';
      }
    } else if (A.tipo === 'luta') {
      if (feito && A.depois === 'historia') acao.textContent = A.botaoDepois || 'Seguir ▶';
      else acao.textContent = feito ? (A.botaoFeito || A.botao || 'Lutar') : (A.botao || 'Lutar');
      if (feito && A.textoFeito) status.textContent = A.textoFeito;
    } else if (A.tipo === 'historia') {
      acao.textContent = A.botao || 'Seguir ▶';
    } else if (A.tipo === 'mapa') {
      acao.textContent = A.botao || 'Entrar ▶';
    } else {
      const alvo = destinos.find(z => z.id === mapa.irPara);
      if (alvo && alvo !== d) acao.textContent = mapa.botaoIr || ('Ir: ' + alvo.nome);
      else acao.hidden = true;
    }
  }

  function ir(d) {
    if (!d || !M.liberado(mapa, estado, d)) return;
    pararPesca();
    destino = d;
    const de = ancestrais(atual), para = ancestrais(d.ponto);
    const comum = de.find(i => para.includes(i));
    const caminho = de.slice(1, de.indexOf(comum) + 1).concat(para.slice(0, para.indexOf(comum)).reverse());
    // Se mudar de ideia no meio de um trecho, volte pelo mesmo chão até a bifurcação.
    if (rota.length && caminho[0] !== rota[0] && rota[0] !== atual) caminho.unshift(atual);
    if (rota[0] === atual) caminho.unshift(atual);
    rota = caminho;
    atualizar();
  }

  // 16/12: as etiquetas ficam sempre no mapa; passar o mouse no lugar só destaca a etiqueta dele
  function indicar(d) { grupos.forEach((g, k) => g.classList.toggle('foco', destinos[k] === d)); }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * canvas.width / r.width;
    const py = (e.clientY - r.top) * canvas.height / r.height;
    return destinos.find(({ area: [cx, cy, rx, ry] }) => Math.hypot((px - cx) / rx, (py - cy) / ry) <= 1);
  }

  canvas.onpointermove = e => { const d = local(e); indicar(d); canvas.style.cursor = d ? 'pointer' : 'default'; };
  canvas.onpointerleave = () => indicar(null);
  canvas.onclick = e => { const d = local(e); if (d) ir(d); indicar(null); };
  const grupos = destinos.map(d => {
    const g = document.createElement('span'); g.className = 'ilha-ponto';
    const b = document.createElement('button'); b.className = 'ilha-lugar'; b.type = 'button';
    b.textContent = (d.icone ? d.icone + ' ' : '') + d.nome;
    b.title = d.texto || d.nome;
    b.onclick = () => { ir(d); indicar(null); };
    b.onmouseenter = b.onfocus = () => indicar(d);
    b.onmouseleave = b.onblur = () => indicar(null);
    const [ax, ay] = d.area || pontos[d.ponto] || [0, 0];
    g._base = Math.max(70, ay - 80); g.style.left = 100 * ax / canvas.width + '%';
    g.style.top = 100 * g._base / canvas.height + '%';
    g.append(b); tela.querySelector('div').append(g);
    return g;
  });
  const botoes = grupos.map(g => g.lastChild);
  const missao = document.createElement('div');
  missao.className = 'ilha-objetivo';
  tela.querySelector('div').append(missao);
  const acao = document.createElement('button'), sair = document.createElement('button');
  acao.className = 'ilha-acao'; sair.className = 'ilha-sair';
  sair.textContent = o.teste ? 'Fechar' : 'Menu';
  sair.onclick = () => { if (o.teste) fechar(null); else location.assign(location.pathname); };
  // 16/12: mapa de dentro de outro (ex.: Kame House dentro do mapa-múndi) — botão para voltar ao de fora
  let voltar = null;
  if (o.voltar) { voltar = document.createElement('button'); voltar.className = 'ilha-voltar'; voltar.textContent = o.voltar; voltar.onclick = () => { pararPesca(); fechar({ tipo: 'voltar' }); }; }
  const ambiente = mapa.atlas ? FF.ambienteMapa(mapa.atlas) : null;
  let viajando = false;
  if (ambiente) {
    const abrir = document.createElement('button');
    abrir.textContent = '🌐 Mapa-múndi';
    abrir.onclick = async () => {
      if (viajando || rota.length || acao.disabled) return;
      pararPesca();
      viajando = true;
      const praia = destinos.find(d => FF.pescaDiario(d.atividade) && d.atividade.local === 'praia' && M.liberado(mapa, estado, d));
      try { await FF.abrirAtlas(mapa.atlas, ambiente, praia && (() => pescar(praia))); }
      finally { viajando = false; atualizar(); abrir.focus(); }
    };
    nav.append(abrir);
  }
  if (voltar) { nav.prepend(voltar); if (o.teste) sair.hidden = true; }
  nav.append(sair);
  if (o.teste && !voltar) sair.hidden = true;   // no teste o ✕ do canto já fecha
  // 16/12: no teste do Estúdio sempre dá para sair — ✕ no canto e Esc (no jogo o Esc continua sem fechar o mapa)
  if (o.teste) {
    const x = document.createElement('button'); x.className = 'ilha-fechar-teste'; x.textContent = '✕ Fechar teste'; x.title = 'Fechar o teste (Esc)';
    x.onclick = () => { pararPesca(); fechar(null); };
    tela.append(x);
  }
  tela.oncancel = e => { e.preventDefault(); pararPesca(); if (o.teste) { fechar(null); return; } atualizar(); };
  const pesca = document.createElement('div');
  pesca.className = 'ilha-pesca';
  pesca.hidden = true;
  pesca.innerHTML = '<b>Puxe na faixa dourada</b><div><i></i></div>';
  tela.querySelector('div').append(pesca);
  const cursor = pesca.querySelector('i');
  let inicioPesca = null, posicao = 0, faixa = [57, 81], volta = 1.35;
  function pararPesca() { inicioPesca = null; pesca.hidden = true; }
  function pescar(d) {
    const A = M.atividade(d);
    if (FF.pescaDiario(A)) {
      acao.disabled = true;
      return FF.Pesca.abrir(estado, A, o.teste, () => { salvar(); atualizar(); })
        .catch(e => { console.error(e); status.textContent = 'Não foi possível abrir a pesca. Tente novamente.'; })
        .finally(() => { acao.disabled = false; acao.focus(); });
    }
    if (inicioPesca === null) {
      faixa = A.faixa || [57, 81]; volta = +A.volta || 1.35;
      pesca.querySelector('div').style.background = `linear-gradient(to right,#30789f ${faixa[0]}%,#ffc532 ${faixa[0]}% ${faixa[1]}%,#30789f ${faixa[1]}%)`;
      pesca.hidden = false;
      inicioPesca = performance.now();
      posicao = 0;
      acao.textContent = 'Puxar!';
      status.textContent = 'Puxe quando a boia estiver na faixa dourada.';
      return;
    }
    pararPesca();
    if (posicao >= faixa[0] && posicao <= faixa[1]) {
      if (A.marca) { const n = M.feito(estado, A.marca); estado[A.marca] = A.premio && A.premio.acumula ? n + 1 : true; salvar(); }
      atualizar();
      status.textContent = A.msgOk || 'Pegou!';
    } else { atualizar(); status.textContent = A.msgFalha || 'Escapou. Tente outra vez!'; }
    acao.textContent = A.botaoFeito || A.botao || 'Pescar novamente';
  }
  acao.onclick = () => {
    if (rota.length) return;
    const d = aqui(), A = M.atividade(d), feito = M.feito(estado, A.marca) > 0;
    if (A.tipo === 'pesca') return pescar(d);
    if (A.tipo === 'luta') return fechar(feito && A.depois === 'historia' ? { tipo: 'historia', destino: d } : { tipo: 'luta', destino: d });
    if (A.tipo === 'historia') return fechar({ tipo: 'historia', destino: d });
    if (A.tipo === 'mapa' && A.mapa) return fechar({ tipo: 'mapa', destino: d });
    ir(destinos.find(z => z.id === mapa.irPara));
  };

  function desenhar(set, nome, px, py, escala, lado, tempo, ritmo, sombra, parado) {
    if (!set) return;
    const f = M.quadroEm(set, nome, tempo / 1000, ritmo);   // 16/12: velocidade e duração reais de cada quadro
    if (!f) return;
    M.desenharSombra(ctx, set, parado || nome, px, py, escala, sombra);   // sombra do tamanho do boneco
    M.desenharQuadro(ctx, set, f, px, py, escala, lado, nome);
  }

  // 16/12: um erro ao desenhar não congela mais o mapa — aparece embaixo e o laço continua (botões seguem funcionando)
  let erroMostrado = false;
  function quadro(t) {
    if (!tela.open) return;
    try { passoQuadro(t); }
    catch (e) {
      console.error('Mapa:', e);
      if (!erroMostrado) { erroMostrado = true; status.textContent = '⚠ Erro no mapa: ' + (e && e.message || e) + (o.teste ? ' — use ✕ Fechar teste.' : ''); }
      raf = requestAnimationFrame(quadro);
    }
  }
  function passoQuadro(t) {
    if (acao.disabled || viajando) { raf = requestAnimationFrame(quadro); return; }
    const passo = (+J.velocidade || 315) * Math.min(0.05, (t - anterior) / 1000);
    anterior = t;
    if (inicioPesca !== null) {
      posicao = 100 * (1 - Math.abs((Math.max(0, t - inicioPesca) / (volta * 1000)) % 2 - 1));
      cursor.style.left = posicao + '%';
    }
    if (rota.length && !pontos[rota[0]]) { rota.length = 0; atualizar(); }   // ponto do caminho que não existe: para ali
    if (rota.length) {
      const [nx, ny] = pontos[rota[0]], dist = Math.hypot(nx - x, ny - y);
      direcao = nx < x ? -1 : 1;
      if (dist <= passo) {
        x = nx; y = ny;
        atual = rota.shift();
        if (!rota.length) { const lf = (mapa.personagens || []).find(p => Math.hypot(p.x - x, p.y - y) < 260); direcao = lf ? (lf.x > x ? 1 : -1) : -1; atualizar(); }
      } else {
        x += (nx - x) * passo / dist;
        y += (ny - y) * passo / dist;
      }
    }
    seguir();
    if (fundo.naturalWidth) ctx.drawImage(fundo, 0, 0); else { ctx.fillStyle = '#0b3a66'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    // personagens parados e o jogador, de trás para frente (quem está mais embaixo fica na frente)
    const persp = (yy) => (+J.perspectiva || 0) * yy;
    const todos = (mapa.personagens || []).map(p => ({ set: sets[p.sprite], anim: p.anim, x: p.x, y: p.y, esc: +p.esc || 1, lado: p.flip ? -1 : 1, ritmo: p.ritmo, sombra: p.sombra }));
    const andando = rota.length > 0;
    // a sombra usa sempre a medida do parado (não pisca quando a animação de andar é de outro tamanho)
    todos.push({ set: sets[(andando && J.spriteAndar) || J.sprite], anim: andando ? J.animAndar : J.anim, x, y, esc: ((+J.esc || 1) + persp(y)) * (andando ? (+J.escAndar || 1) : 1), escSombra: (+J.esc || 1) + persp(y), lado: direcao, ritmo: J.ritmo, sombra: J.sombra, sombraDe: [sets[J.sprite], J.anim] });
    seguidores.forEach(s => { const a = s.a; todos.push({ set: sets[(s.andando && a.spriteAndar) || a.sprite], anim: s.andando ? (a.animAndar || a.anim) : a.anim, x: s.x, y: s.y, esc: ((+a.esc || +J.esc || 1) + persp(s.y)) * (s.andando ? (+a.escAndar || 1) : 1), escSombra: (+a.esc || +J.esc || 1) + persp(s.y), lado: s.lado, ritmo: a.ritmo, sombra: a.sombra != null ? a.sombra : J.sombra, sombraDe: [sets[a.sprite], a.anim] }); });
    todos.sort((a, b) => a.y - b.y).forEach(p => {
      if (p.sombraDe && p.sombraDe[0]) { M.desenharSombra(ctx, p.sombraDe[0], p.sombraDe[1], p.x, p.y, p.escSombra || p.esc, p.sombra); desenhar(p.set, p.anim, p.x, p.y, p.esc, p.lado, t, p.ritmo, 0); }
      else desenhar(p.set, p.anim, p.x, p.y, p.esc, p.lado, t, p.ritmo, p.sombra);
    });
    // 16/12: a etiqueta do lugar onde ele está fica acima da cabeça (não cobre o boneco; a ação vem em cima dela)
    const sJ = sets[J.sprite], gi = andando ? -1 : destinos.indexOf(aqui());
    let cabeca = null;
    if (gi >= 0 && sJ) { const a = M.animDe(sJ, J.anim), f = a && a.frames && a.frames[0]; if (f) cabeca = y - (f[6] + M.visivel(sJ, J.anim).pe) * ((+J.esc || 1) + persp(y)) - 10; }
    grupos.forEach((g, i) => { const topo = i === gi && cabeca != null ? Math.max(40, Math.min(g._base, cabeca)) : g._base; if (g._top !== topo) { g._top = topo; g.style.top = 100 * topo / canvas.height + '%'; } });
    raf = requestAnimationFrame(quadro);
  }

  atualizar();
  document.body.append(tela);
  try {
    tela.showModal();
    ambiente?.mudar("ilha");
    indicar(null);
    quadro(performance.now());
    await new Promise(resolve => { tela.onclose = resolve; });
    return resultado;
  } finally {
    ambiente?.fechar();
    cancelAnimationFrame(raf);
    tela.remove();
  }
};

// (compatível com o código de antes do 15/12)
FF.explorarIlha = async function (ilha) { const m = await FF.Mapas.carregar('ilha_mestre'); return FF.explorarMapa(m, ilha); };

// Ajustes só na cópia da luta. Nenhuma ficha editada no Estúdio é alterada.
// 🌐 16/12 (pedido do usuário): o jogo se dá pelo mapa-múndi. Mapa com `tipo: "mundo"` (data/mapas/mundo.json) abre o
// atlas (atlas.html): cada destino vira um lugar ({nome, x, y do ponto, texto, lado, vista: ilha|cidade|torre, atividade}).
// Atividade pesca = 🎣 no lugar; luta/historia = botão ao pousar. Linhas, pontos e lugares se editam em História → Mapas,
// como em qualquer mapa. Devolve {tipo: 'luta'|'historia', destino} (sair = 'historia', a história segue).
// 16/12: entra num mapa de dentro (atividade "mapa" de um lugar). O mapa de dentro usa o MESMO progresso do de fora
// (pesca, peixe ativo, marcas) e guarda onde o jogador parou em estado.locais[id]. Pode ter mapas dentro dele também.
// Devolve {tipo: 'voltar'} (botão de voltar ou Fechar no teste) ou o resultado do mapa ({tipo: 'luta'|'historia', destino}).
FF.entrarMapa = async function (id, estado, o, rotuloVoltar, chavePai) {
  const M = FF.Mapas;
  for (;;) {
    let sub;
    try { sub = await M.carregar(id); } catch (e) { console.error('Mapa não encontrado:', id, e); return { tipo: 'voltar' }; }
    if (chavePai) sub.save = chavePai;
    const r = await FF.explorarMapa(sub, estado, { teste: o.teste, voltar: rotuloVoltar, chaveLocal: id });
    if (!r || r.tipo === 'voltar') return { tipo: 'voltar' };
    if (r.tipo === 'mapa') {
      const r2 = await FF.entrarMapa(M.atividade(r.destino).mapa, estado, o, '↩ ' + (sub.nome || id), chavePai || M.chave(sub));
      if (r2.tipo === 'voltar') continue;
      return r2;
    }
    return r;
  }
};

FF.viajarMundo = async function (mapa, estado, o = {}) {
  const M = FF.Mapas, chave = M.chave(mapa);
  const salvar = () => { if (!o.teste) FF.Save.set({ [chave]: estado }); };
  const destinos = (mapa.destinos || []).filter(d => M.liberado(mapa, estado, d) && mapa.pontos[d.ponto]);
  const lugares = destinos.map(d => {
    const A = M.atividade(d), [x, y] = mapa.pontos[d.ponto];
    return { nome: d.nome, x, y, texto: d.texto, lado: d.lado || 1, vista: d.vista || null,
      atividade: { tipo: A.tipo, botao: A.botao, texto: A.textoFeito } };
  });
  let inicio = Math.max(0, destinos.findIndex(d => d.ponto === (mapa.inicio || 0)));
  const pescar = (i) => {
    const d = destinos[i], A = d && M.atividade(d);
    if (!A || A.tipo !== 'pesca') return;
    return FF.Pesca.abrir(estado, A, o.teste, salvar).catch(e => console.error(e));
  };
  // 16/12 (pedido do usuário): no jogo, se o lugar de começo tem mapa próprio (Kame House), a tela já abre dentro dele;
  // o mapa-múndi só aparece pelo "🌐 Mapa-múndi". No teste do Estúdio o mapa-múndi abre direto (é ele que se está testando).
  let primeiro = !o.teste;
  for (;;) {
    let r;
    const dIni = destinos[inicio], AIni = dIni && M.atividade(dIni);
    if (primeiro && AIni && AIni.tipo === 'mapa' && AIni.mapa) r = { acao: inicio };
    else {
      if (FF.Musica) FF.Musica.tela('mapa');
      const ambiente = FF.ambienteMapa(mapa.atlas || {});
      try {
        r = await FF.abrirAtlas(Object.assign({}, mapa.atlas, { lugares, inicio, teste: !!o.teste }), ambiente, pescar);
      } finally {
        ambiente.fechar();
        salvar();
      }
    }
    primeiro = false;
    const d = r && r.acao != null ? destinos[r.acao] : null, A = d && M.atividade(d);
    if (A && A.tipo === 'mapa' && A.mapa) {   // entra no mapa do lugar; "🌐 Mapa-múndi" volta para cá, pousado no mesmo lugar
      const res = await FF.entrarMapa(A.mapa, estado, o, '🌐 Mapa-múndi', chave);
      salvar();
      if (res.tipo === 'voltar') { inicio = r.acao; continue; }
      return res;
    }
    if (A && A.tipo === 'luta' && A.batalha) return { tipo: 'luta', destino: d };
    return { tipo: 'historia', destino: d };
  }
};

FF.prepararLutaMapa = async function (dados, mapa, estado) {
  const def = JSON.parse(JSON.stringify(dados));
  const aj = await FF.Mapas.premios(mapa, estado, def);
  def.ajustesHerois = Object.assign({}, def.ajustesHerois);
  Object.entries(aj).forEach(([q, v]) => { def.ajustesHerois[q] = Object.assign({}, def.ajustesHerois[q], v); });
  return def;
};

FF.fimEncontroMapa = function (venceu) {
  const { destino, estado, mapa } = FF.encontroIlha, A = FF.Mapas.atividade(destino);
  if (venceu && A.marca) {
    const n = FF.Mapas.feito(estado, A.marca);
    estado[A.marca] = A.premio && A.premio.acumula ? n + 1 : true;
    FF.Save.set({ [FF.Mapas.chave(mapa)]: estado });
  }
  const fim = document.getElementById('fim');
  fim.querySelector('h2').textContent = venceu ? (A.tituloVitoria || 'Vitória!') : (A.tituloDerrota || 'Derrota');
  fim.querySelector('#ap-ganho').textContent = venceu ? (A.msgVitoria || 'Vitória!') + (FF.Pesca ? FF.Pesca.premiar(FF.battle) : '') : (A.msgDerrota || 'Volte ao mapa e tente novamente.');
  fim.querySelector('#denovo span').textContent = 'Voltar ao mapa';
};
FF.fimEncontroIlha = FF.fimEncontroMapa;
