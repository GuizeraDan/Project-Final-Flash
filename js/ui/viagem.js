// O jogo e o Estúdio são donos do som e do progresso. O atlas só controla a viagem.
FF.abrirAtlas = async function (config, ambiente, pescar) {
  const tela = document.createElement('dialog'),
    quadro = document.createElement('iframe');
  const { port1, port2 } = new MessageChannel();
  tela.id = 'atlas-terra';
  quadro.title = 'Mapa-múndi';
  const dupla = await Promise.all(
    [
      [config.lider, config.animLider, 'gokubase'],
      [config.parceiro, config.animParceiro, 'piccolo'],
    ].map(async ([id, anim, padrao]) => {
      const set = await FF.Assets.loadSprite(id || padrao).catch(() => FF.Assets.loadSprite(padrao));
      const a = set.anim(anim) || set.anim('Dash') || Object.values(set.def.anims)[0];
      return {
        src: set.images.map((im) => im.src),
        frames: a.frames,
        fps: a.fps || 11,
        inverter: !!set.def.espelhar,
      };
    }),
  );
  quadro.onload = () => quadro.contentWindow.postMessage({ ...config, dupla, pesca: !!pescar }, '*', [port2]);
  quadro.src = 'atlas.html';
  let ocupado = false,
    resultado = 'sair';
  port1.onmessage = async ({ data }) => {
    if (ocupado || !tela.open) return;
    if (data.sair) return tela.close();
    if (data.acao != null) {
      resultado = { acao: data.acao };
      return tela.close();
    }
    if (data.lugar) ambiente.mudar(data.lugar);
    if (data.pescar != null && data.pescar !== false && pescar) {
      ocupado = true;
      port1.postMessage({ pausa: true });
      try {
        await pescar(data.pescar);
      } finally {
        ocupado = false;
        port1.postMessage({ pausa: false });
        quadro.focus();
      }
    }
  };
  tela.append(quadro);
  // 16/12: teste do Estúdio — botão fixo para sair (o atlas não tem mais "← História")
  if (config.teste) {
    const x = document.createElement('button'); x.className = 'ilha-fechar-teste'; x.textContent = '✕ Fechar teste'; x.title = 'Fechar o teste (Esc)';
    x.onclick = () => { if (!ocupado) tela.close(); };
    tela.append(x);
  }
  tela.oncancel = (e) => { e.preventDefault(); if (config.teste && !ocupado) tela.close(); };
  document.body.append(tela);
  try {
    tela.showModal();
    await new Promise((resolve) => {
      tela.onclose = resolve;
    });
  } finally {
    port1.close();
    tela.remove();
    ambiente.mudar('ilha');
  }
  return resultado; // {acao: i} = pousou no lugar i e apertou o botão da luta/história; 'sair' = fechou
};

FF.ambienteMapa = function (config) {
  const ac = new AudioContext(),
    { sin, PI } = Math,
    rand = Math.random;
  const master = ganho(FF.Audio.volSfx * FF.Audio.mix('efeitos'), ac.destination);
  const canto = ganho(0, master),
    surf = ganho(0, master),
    vento = ganho(0, master);
  let lugar,
    timer,
    vez = 0;
  function ganho(n, pai) {
    const g = ac.createGain();
    g.gain.value = n;
    g.connect(pai);
    return g;
  }
  function pan(p, pai) {
    const bal = ac.createStereoPanner();
    bal.pan.value = p;
    bal.connect(pai);
    return bal;
  }
  function ruido(freq, q, alvo, lado, taxa) {
    const b = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1;
    const fonte = ac.createBufferSource(),
      f = ac.createBiquadFilter();
    fonte.buffer = b;
    fonte.loop = true;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ganho(0.61, pan(lado, alvo)),
      mod = ac.createOscillator();
    mod.frequency.value = taxa;
    mod.connect(ganho(0.34, g.gain));
    mod.start();
    fonte.connect(f);
    f.connect(g);
    fonte.start();
  }
  function trinado(inicio, voz, lado) {
    const motivo = [
      [
        [0, 1980, 2760, 2070, 0.22],
        [0.24, 2240, 3180, 2520, 0.16],
        [0.44, 2800, 3250, 1860, 0.19],
        [0.71, 2130, 2450, 2600, 0.14],
      ],
      [
        [0, 3160, 3840, 2130, 0.155],
        [0.19, 3500, 3650, 2000, 0.14],
        [0.36, 3350, 3900, 2300, 0.13],
        [0.54, 2990, 3800, 2100, 0.155],
      ],
      [
        [0, 1470, 1990, 1780, 0.26],
        [0.32, 1700, 2120, 1520, 0.32],
        [0.76, 1560, 2040, 1780, 0.23],
      ],
    ][voz];
    for (const [d, a, b, f, dur] of motivo) {
      const o = ac.createOscillator(),
        s = inicio + d,
        g = ganho(0, pan(lado, canto));
      o.connect(g);
      const curva = new Float32Array(80);
      for (let k = 0; k < 80; k++) {
        let p = k / 79;
        curva[k] =
          a * (1 - p) ** 2 + 2 * b * (1 - p) * p + f * p * p + 42 * sin(p * 49) * p + 120 * sin(PI * p);
      }
      o.frequency.setValueCurveAtTime(curva, s, dur);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.25, s + 0.022);
      g.gain.linearRampToValueAtTime(0.15, s + dur * 0.66);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.start(s);
      o.stop(s + dur + 0.01);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
    }
  }
  ruido(270, 0.68, surf, -0.7, 0.19);
  ruido(800, 1, surf, 0.6, 0.22);
  ruido(2700, 1.6, surf, -0.35, 0.19);
  ruido(350, 0.73, vento, 0.1, 0.16);
  function aves() {
    if (lugar !== 'ilha' || !config.aves) return;
    trinado(ac.currentTime + 0.1, vez % 3, vez % 2 ? 0.64 : -0.65);
    vez++;
    timer = setTimeout(aves, 2750 + Math.random() * 1300);
  }
  const retomar = () => {
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  };
  const visibilidade = () => (document.hidden ? ac.suspend() : retomar());
  document.addEventListener('visibilitychange', visibilidade);
  document.addEventListener('pointerdown', retomar, true);
  document.addEventListener('keydown', retomar, true);
  const anterior = FF.Musica?.atual()?.id;
  return {
    mudar(novo) {
      if (lugar === novo) return;
      const inicial = !lugar;
      lugar = novo;
      clearTimeout(timer);
      const ilha = novo === 'ilha';
      canto.gain.setTargetAtTime(ilha ? config.aves * 0.002 : 0, ac.currentTime, 0.045);
      surf.gain.setTargetAtTime(ilha ? config.mar * 0.0035 : 0, ac.currentTime, 0.045);
      vento.gain.setTargetAtTime(
        ilha ? 0 : config.vento * (novo === 'voo' ? 0.009 : 0.003),
        ac.currentTime,
        0.14,
      );
      aves();
      if (!inicial && FF.Musica) {
        if (ilha && FF.Musica.cfgTela('mapa').ao === 'continuar') FF.Musica.tocar(anterior, { fade: 0.4 });
        FF.Musica.tela(ilha ? 'mapa' : novo === 'ceu' ? 'ceu' : 'mundo');
      }
    },
    fechar() {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibilidade);
      document.removeEventListener('pointerdown', retomar, true);
      document.removeEventListener('keydown', retomar, true);
      ac.close();
    },
  };
};
