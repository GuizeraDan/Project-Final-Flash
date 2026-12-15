// Primeiro mapa da história. Só grava marcos do resgate e destinos alcançados.
FF.explorarIlha = async function (ilha) {
  if (FF.Musica) FF.Musica.tela('mapa');   // Estúdio → Sons → 🎵 Trilha sonora → tela "Mapa"
  const mapa = await FF.Assets.loadJSON('data/mapas/ilha_mestre.json');
  const { pontos, pais, destinos } = mapa;
  const fundo = new Image();
  fundo.src = mapa.fundo;
  const [goku, kuririn, piccolo] = await Promise.all([
    ...['gokubase', 'krillin', 'piccolo'].map(id => FF.Assets.loadSprite(id)),
    fundo.decode().catch(e => console.error('Ilha do Mestre: arte não carregou', mapa.fundo, e))   // sem a arte, o mapa abre mesmo assim
  ]);
  const tela = document.createElement('dialog');
  tela.id = 'ilha-mestre';
  tela.setAttribute('aria-label', 'Ilha do Mestre');
  tela.innerHTML = '<div><canvas aria-label="Ilha do Mestre"></canvas><strong hidden></strong></div>' +
    '<nav aria-label="Destinos"></nav><span role="status"></span>';
  const canvas = tela.querySelector('canvas'), ctx = canvas.getContext('2d');
  canvas.width = fundo.naturalWidth || 1672;   // tamanho da arte (coordenadas do mapa)
  canvas.height = fundo.naturalHeight || 941;
  ctx.imageSmoothingEnabled = false;
  const nav = tela.querySelector('nav'), dica = tela.querySelector('strong'), status = tela.querySelector('span');
  let atual = destinos.find(d => d.ponto === ilha.local)?.ponto || 0, [x, y] = pontos[atual], direcao = -1, destino = destinos.find(d => d.ponto === atual), rota = [];
  let anterior = 0, raf;

  function ancestrais(i) {
    const lista = [];
    for (; i >= 0; i = pais[i]) lista.push(i);
    return lista;
  }

  function atualizar() {
    botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(destino === destinos[i])));
    acao.hidden = !!rota.length;
    const objetivo = ilha.lobo ? (atual === 10 ? 'Parta com Piccolo.' : 'Sinal localizado. Volte à gruta.') : 'Encontre a passagem na gruta.';
    missao.textContent = 'Resgate de Gohan • ' + objetivo;
    status.textContent = rota.length ? 'A caminho • ' + destino.nome : destino.texto;
    if (rota.length) return;
    if (ilha.local !== atual) { ilha.local = atual; FF.Save.set({ ilha }); }
    if (atual === 13) {
      acao.textContent = 'Pescar';
      status.textContent = ilha.peixe ? 'Peixe guardado • +15 de Ki inicial nas lutas da ilha.' : 'Pesque para ganhar +15 de Ki inicial nesta missão.';
    } else if (atual === 11) {
      acao.textContent = ilha.treino ? 'Treinar novamente' : 'Treinar com Piccolo';
      status.textContent = ilha.treino ? 'Treino concluído • +10 de ataque para Goku contra Raditz.' : 'Vença Piccolo para ganhar +10 de ataque contra Raditz.';
    } else if (atual === 10) {
      acao.textContent = ilha.lobo ? 'Resgatar Gohan ▶' : 'Enfrentar o lobo';
      status.textContent = ilha.lobo ? 'O radar captou a esfera do chapéu de Gohan. Piccolo vai com você!' : 'Um lobo bloqueia a saída da gruta.';
    } else {
      acao.textContent = 'Ir à gruta';
      status.textContent = atual === 0 ? 'Kuririn • Leve o radar! Procure o sinal do chapéu na gruta.' : 'Raditz voou para leste. Daqui o radar não pega o sinal.';
    }
  }

  function ir(d) {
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
    dica.textContent = d.nome;
    dica.style.left = 100 * d.area[0] / canvas.width + '%';
    dica.style.top = 100 * Math.max(90, d.area[1] - 80) / canvas.height + '%';
  }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * canvas.width / r.width;
    const py = (e.clientY - r.top) * canvas.height / r.height;
    return destinos.find(({area: [cx, cy, rx, ry]}) => Math.hypot((px-cx)/rx, (py-cy)/ry) <= 1);
  }

  canvas.onpointermove = e => {
    const d = local(e);
    indicar(d);
    canvas.style.cursor = d ? 'pointer' : 'default';
  };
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
  sair.textContent = 'Menu';
  sair.onclick = () => location.assign(location.pathname);
  nav.append(sair, acao);
  tela.oncancel = e => { e.preventDefault(); pararPesca(); atualizar(); };
  const pesca = document.createElement('div');
  pesca.className = 'ilha-pesca';
  pesca.hidden = true;
  pesca.innerHTML = '<b>Puxe na faixa dourada</b><div><i></i></div>';
  tela.querySelector('div').append(pesca);
  const cursor = pesca.querySelector('i');
  let inicioPesca = null, posicao = 0;
  function pararPesca() {
    inicioPesca = null;
    pesca.hidden = true;
  }
  function pescar() {
    if (inicioPesca === null) {
      pesca.hidden = false;
      inicioPesca = performance.now();
      posicao = 0;
      acao.textContent = 'Puxar!';
      status.textContent = 'Puxe quando a boia estiver na faixa dourada.';
      return;
    }
    pararPesca();
    if (posicao >= 57 && posicao <= 81) {
      ilha.peixe = true;
      FF.Save.set({ ilha });
      status.textContent = 'Pegou um peixe! +15 de Ki inicial nesta missão. Bônus não cumulativo.';
    } else status.textContent = 'O peixe escapou. Tente outra vez!';
    acao.textContent = 'Pescar novamente';
  }
  acao.onclick = () => {
    if (rota.length) return;
    if (atual === 13) return pescar();
    if (atual === 11) return tela.close('treino');
    if (atual === 10) return tela.close(ilha.lobo ? 'resgate' : 'lobo');
    ir(destinos.find(d => d.ponto === 10));
  };

  function desenhar(set, nome, px, py, escala, lado, tempo) {
    const quadros = (set.anim(nome) || set.anim('Parado'))?.frames;
    if (!quadros?.length) return;
    const [i, sx, sy, w, h, ax, ay] = quadros[Math.floor(tempo/290) % quadros.length];
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.fillStyle = '#24173a66';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18*escala, 4*escala, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.scale(escala*lado, escala);
    ctx.drawImage(set.images[i], sx, sy, w, h, -ax, -ay, w, h);
    ctx.restore();
  }

  function quadro(t) {
    if (!tela.open) return;
    const passo = 315 * Math.min(0.05, (t-anterior)/1000);
    anterior = t;
    if (inicioPesca !== null) {
      posicao = 100 * (1 - Math.abs((Math.max(0, t-inicioPesca) / 1350) % 2 - 1));
      cursor.style.left = posicao + '%';
    }
    if (rota.length) {
      const [nx, ny] = pontos[rota[0]], dist = Math.hypot(nx-x, ny-y);
      direcao = nx < x ? -1 : 1;
      if (dist <= passo) {
        x = nx; y = ny;
        atual = rota.shift();
        if (!rota.length) { direcao = atual === 11 ? 1 : -1; atualizar(); }
      } else {
        x += (nx-x)*passo/dist;
        y += (ny-y)*passo/dist;
      }
    }
    if (fundo.naturalWidth) ctx.drawImage(fundo, 0, 0); else { ctx.fillStyle = '#0b3a66'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    desenhar(piccolo, 'Parado', 1455, 346, 1.37, -1, t);
    desenhar(kuririn, 'Parado', 270, 728, 1.65, 1, t);
    desenhar(goku, rota.length ? 'MovimentoParaFrente' : 'Parado', x, y, 1.05 + .0007*y, direcao, t);
    raf = requestAnimationFrame(quadro);
  }

  atualizar();
  document.body.append(tela);
  try {
    tela.showModal();
    indicar(null);
    quadro(performance.now());
    await new Promise(resolve => { tela.onclose = resolve; });
    return tela.returnValue;
  } finally {
    cancelAnimationFrame(raf);
    tela.remove();
  }
};

// Ajustes só na cópia da luta. Nenhuma ficha editada no Estúdio é alterada.
FF.prepararLutaIlha = async function (dados, ilha) {
  const def = JSON.parse(JSON.stringify(dados));
  const goku = (await FF.Assets.loadCharacter('goku')).atributos;
  const bonus = {};
  if (ilha.peixe) bonus.kiInicial = Math.min(goku.kiMax, goku.kiInicial + 15);
  if (ilha.treino && def.id === 'ilha_raditz') bonus.ataque = goku.ataque + 10;
  def.ajustesHerois = { ...def.ajustesHerois, goku: { ...def.ajustesHerois?.goku, ...bonus } };
  return def;
};

FF.fimEncontroIlha = function (venceu) {
  const { atividade, ilha } = FF.encontroIlha;
  const treino = atividade === 'treino';
  if (venceu) {
    ilha[atividade] = true;
    FF.Save.set({ ilha });
  }
  const fim = document.getElementById('fim');
  fim.querySelector('h2').textContent = treino ? (venceu ? 'Treino concluído' : 'Fim do treino') :
    (venceu ? 'Passagem livre!' : 'O lobo protege a passagem');
  fim.querySelector('#ap-ganho').textContent = !venceu ? 'Volte à ilha e tente novamente.' :
    treino ? 'Goku ganha 10 de ataque contra Raditz.' : 'O radar localizou Gohan! Parta pela gruta com Piccolo.';
  fim.querySelector('#denovo span').textContent = 'Voltar à ilha';
};
