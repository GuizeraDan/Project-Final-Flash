// 🏝 Mapas de exploração da história (o 1º é a Ilha do Mestre, capítulo 1). Desde 15/12 tudo vem do arquivo do mapa
// (data/mapas/<id>.json + edições do Estúdio em edicoes.mapas[id], aba História → 🏝 Mapas): pontos do caminho, áreas de
// clique, destinos com atividade (nada | pesca | luta | historia) e prêmio, personagens parados na ilha, missão.
// Formato:
//   {nome, save (chave no FF.Save; padrão "mapa_<id>"), fundo, tamanho [w, h], pontos [[x, y]…], pais [ponto pai (−1 raiz)…],
//    inicio (ponto), jogador {sprite, anim, animAndar, esc, perspectiva, velocidade},
//    personagens [{nome, sprite, anim, x, y, esc, flip}], missao {titulo, objetivos [{texto, ate?: marca}]},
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
  const salvar = () => { if (!o.teste) FF.Save.set({ [M.chave(mapa)]: estado }); };
  const fundo = new Image();
  fundo.src = mapa.fundo;
  const spriteIds = [...new Set([J.sprite].concat((mapa.personagens || []).map(p => p.sprite)).filter(Boolean))];
  const sets = {};
  await Promise.all(spriteIds.map(id => FF.Assets.loadSprite(id).then(s => { sets[id] = s; }).catch(() => null)).concat([
    fundo.decode().catch(e => console.error('Mapa: arte não carregou', mapa.fundo, e))   // sem a arte, o mapa abre mesmo assim
  ]));
  const tela = document.createElement('dialog');
  tela.id = 'ilha-mestre';
  tela.setAttribute('aria-label', mapa.nome || 'Mapa');
  tela.innerHTML = '<div><canvas></canvas><strong hidden></strong></div><nav aria-label="Destinos"></nav><span role="status"></span>';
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

  function ancestrais(i) { const l = []; for (let n = 0; i >= 0 && n < 999; i = pais[i], n++) l.push(i); return l; }
  const aqui = () => destinos.find(d => d.ponto === atual) || null;
  const fechar = (r) => { resultado = r; tela.close(); };

  function atualizar() {
    botoes.forEach((b, i) => { b.setAttribute('aria-pressed', String(destino === destinos[i])); b.disabled = !M.liberado(mapa, estado, destinos[i]); });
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

  function indicar(d) {
    dica.hidden = !d;
    if (!d) return;
    dica.textContent = (d.icone ? d.icone + ' ' : '') + d.nome;
    dica.style.left = 100 * d.area[0] / canvas.width + '%';
    dica.style.top = 100 * Math.max(90, d.area[1] - 80) / canvas.height + '%';
  }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * canvas.width / r.width;
    const py = (e.clientY - r.top) * canvas.height / r.height;
    return destinos.find(({ area: [cx, cy, rx, ry] }) => Math.hypot((px - cx) / rx, (py - cy) / ry) <= 1);
  }

  canvas.onpointermove = e => { const d = local(e); indicar(d); canvas.style.cursor = d ? 'pointer' : 'default'; };
  canvas.onpointerleave = () => indicar(null);
  canvas.onclick = e => { const d = local(e); if (d) ir(d); indicar(null); };
  const botoes = destinos.map(d => {
    const b = document.createElement('button');
    b.textContent = d.nome;
    b.onclick = () => { ir(d); indicar(null); };
    b.onmouseenter = b.onfocus = () => indicar(d);
    b.onmouseleave = b.onblur = () => indicar(null);
    nav.append(b);
    return b;
  });
  const missao = document.createElement('div');
  missao.className = 'ilha-objetivo';
  tela.querySelector('div').append(missao);
  const acao = document.createElement('button'), sair = document.createElement('button');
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
  nav.append(sair, acao);
  tela.oncancel = e => { e.preventDefault(); pararPesca(); atualizar(); };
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

  function desenhar(set, nome, px, py, escala, lado, tempo) {
    if (!set) return;
    const quadros = (set.anim(nome) || set.anim('Parado') || set.anim(Object.keys(set.def.anims)[0]))?.frames;
    if (!quadros?.length) return;
    const [i, sx, sy, w, h, ax, ay] = quadros[Math.floor(tempo / 290) % quadros.length];
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.fillStyle = '#24173a66';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 * escala, 4 * escala, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(escala * lado, escala);
    ctx.drawImage(set.images[i], sx, sy, w, h, -ax, -ay, w, h);
    ctx.restore();
  }

  function quadro(t) {
    if (!tela.open) return;
    if (acao.disabled || viajando) { raf = requestAnimationFrame(quadro); return; }
    const passo = (+J.velocidade || 315) * Math.min(0.05, (t - anterior) / 1000);
    anterior = t;
    if (inicioPesca !== null) {
      posicao = 100 * (1 - Math.abs((Math.max(0, t - inicioPesca) / (volta * 1000)) % 2 - 1));
      cursor.style.left = posicao + '%';
    }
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
    if (fundo.naturalWidth) ctx.drawImage(fundo, 0, 0); else { ctx.fillStyle = '#0b3a66'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    // personagens parados e o jogador, de trás para frente (quem está mais embaixo fica na frente)
    const todos = (mapa.personagens || []).map(p => ({ set: sets[p.sprite], anim: p.anim, x: p.x, y: p.y, esc: +p.esc || 1, lado: p.flip ? -1 : 1 }));
    todos.push({ set: sets[J.sprite], anim: rota.length ? J.animAndar : J.anim, x, y, esc: (+J.esc || 1) + (+J.perspectiva || 0) * y, lado: direcao });
    todos.sort((a, b) => a.y - b.y).forEach(p => desenhar(p.set, p.anim, p.x, p.y, p.esc, p.lado, t));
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
  for (;;) {
    if (FF.Musica) FF.Musica.tela('mapa');
    const ambiente = FF.ambienteMapa(mapa.atlas || {});
    let r;
    try {
      r = await FF.abrirAtlas(Object.assign({}, mapa.atlas, { lugares, inicio }), ambiente, pescar);
    } finally {
      ambiente.fechar();
      salvar();
    }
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
