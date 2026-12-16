// Pesca (15/12, opção A "linha tensa" aprovada pelo usuário): vale para todos os lugares de data/pesca.json (locais).
// Mira + força do arremesso, zonas da água (locais[id].zonas/agua — tools/pesca_agua.py), fisgada (beliscadas + anel),
// disputa de linha tensa com o jeito de cada peixe (comp) e Puxão de Ki, recorde de tamanho e repetidos viram Zeni.
// A tela recebe o inventário do mapa. Só a janela do jogo acessa FF.Save. document.body.dataset.fase = fase atual (testes).
window.addEventListener('message', function iniciar(e) {
  if (e.source !== parent || !e.ports[0] || e.data?.tipo !== 'pesca') return;
  window.removeEventListener('message', iniciar);
  const { save, dados, bank } = e.data,
    canal = e.ports[0];
  const local = dados.locais && dados.locais[e.data.local] ? e.data.local : 'cachoeira',
    LC = (dados.locais || {})[local];

  const $ = (id) => document.getElementById(id),
    show = (k, on) => ($(k).hidden = !on),
    rar = ['Comum', 'Incomum', 'Raro', 'Épico', 'Lendário'],
    colors = ['#cbd8e4', '#6ef1a2', '#68c9ff', '#d69aff', '#ffca44'];
  const { fish, base } = dados;
  const baits = dados.baits.map(([nome, texto, chances, preco], i) =>
    [nome, texto, LC.chances?.[i] || chances, preco]);
  save.rec ||= [];
  const effects = (f) =>
    Object.entries(f.buff)
      .map(([k, v]) => '+' + v + ' ' + base[k][0])
      .join(' · ');
  const stats = (f) =>
    Object.entries(f.buff)
      .map(([k, v]) => base[k][0] + ' ' + base[k][1] + ' → ' + (k === 'ki' ? Math.min(base.max[1], base[k][1] + v) : base[k][1] + v))
      .join('   /   ');
  function art(f) {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 36;
    const q = cv.getContext('2d'),
      s = f.shape,
      c = f.c,
      d = f.d,
      O = '#091528',
      w = '#fff9df';
    const mix = (a, b, t) =>
      'rgb(' +
      [1, 3, 5]
        .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t))
        .join(',') +
      ')';
    const sh = mix(c, O, 0.42),
      hi = mix(c, w, 0.53),
      deep = mix(c, O, 0.7);
    function p(x, y, col, W = 1, H = 1) {
      q.fillStyle = col;
      q.fillRect(Math.round(x), Math.round(y), W, H);
    }
    function line(x, y, X, Y, col) {
      let n = Math.max(1, Math.abs(x - X), Math.abs(y - Y));
      for (let j = 0; j <= n; j++) p(x + ((X - x) * j) / n, y + ((Y - y) * j) / n, col);
    }
    function poly(col, ...v) {
      for (let y = 0; y < 36; y++) {
        let a = [];
        for (let i = 0; i < v.length; i += 2) {
          let j = (i + 2) % v.length;
          if (v[i + 1] > y != v[j + 1] > y)
            a.push(v[i] + ((y - v[i + 1]) * (v[j] - v[i])) / (v[j + 1] - v[i + 1]));
        }
        a.sort((a, b) => a - b);
        for (let i = 0; i < a.length; i += 2) p(a[i], y, col, 1 + Math.round(a[i + 1]) - Math.round(a[i]));
      }
    }
    let h = [6, 11, 9, 7, 5, 9, 7, 7, 5, 6, 7, 10, 9][s],
      nose = s === 4 ? 15 : 8;
    let wave = (x) => ([8, 10, 12].includes(s) ? Math.sin((x - 10) / 8) * (x - 10) * 0.17 : 0);
    if (s === 9) {
      poly(sh, 12, 17, 35, 2, 32, 15, 53, 18, 33, 22, 36, 34);
      poly(c, 12, 17, 33, 4, 25, 18, 33, 31);
      line(36, 17, 60, 25, d);
      line(60, 25, 63, 19, d);
    } else if (s === 1) {
      for (let j = 0; j < 16; j++) {
        let a = (j * Math.PI) / 8;
        line(26 + 10 * Math.cos(a), 18 + 9 * Math.sin(a), 26 + 19 * Math.cos(a), 18 + 14 * Math.sin(a), d);
      }
      poly(sh, 34, 19, 50, 11, 49, 26);
    } else {
      let y = 18 + wave(46),
        ty = s === 7 ? 1 : 6;
      poly(sh, 39, y, 57, ty, 54, 17, 58, 30);
      poly(c, 43, y, 57, ty, 51, 18, 57, 29);
      poly(d, 47, y, 58, ty, 52, 17, 57, 29);
      poly('#00000000', 48, y, 60, 11, 60, 26);
      if ([5, 10, 11, 12].includes(s)) {
        poly(d, 39, 17, 47, 5, 61, 3, 51, 11, 59, 12, 43, 21);
        poly(d, 40, 19, 51, 21, 60, 32, 46, 28);
      }
      let top = [4, 7].includes(s) ? 2 : 6;
      poly(sh, 17, 14, 28, top, 36, 14);
      poly(d, 19, 13, 28, top, 29, 12);
      if ([2, 6, 10, 12].includes(s))
        for (let i = 0; i < 6; i++) poly(i % 2 ? c : d, 16 + i * 4, 14, 21 + i * 4, 3 + i, 22 + i * 4, 14);
      poly(sh, 24, 21, 40, 24, 35, 30);
      poly(d, 25, 22, 39, 24, 34, 28);
    }
    let end = s === 1 ? 41 : s === 9 ? 40 : 48;
    for (let x = nose; x <= end; x++) {
      let u = (x - nose) / (end - nose),
        m = 18 + wave(x),
        r = h * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * (1.2 - 0.73 * u) + 1;
      for (let j = -Math.floor(r); j <= r; j++) {
        let a = j / r,
          col = a < -0.55 ? sh : a < -0.35 ? hi : a < 0.29 ? c : a < 0.63 ? d : mix(d, w, 0.5);
        if (x > nose + 11 && a < 0.35) {
          if ([0, 4, 7, 8].includes(s) && Math.abs(j + 1) < 1.1) col = d;
          if ([2, 5, 6, 12].includes(s) && (x - Math.floor(j * 0.45)) % 7 < 3) col = sh;
          if ([1, 3, 9, 10, 11].includes(s) && Math.cos(x * 0.8) * Math.sin(j * 0.94) > 0.49) col = d;
          if (s === 11 && Math.sin(x * 0.37 + j * 0.25) > 0.35) col = '#ec4a27';
        }
        p(x, m + j, col);
      }
    }
    if (s === 4) line(1, 16, 19, 16, d);
    if (s !== 9) {
      poly(deep, nose + 12, 19, nose + 22, 20, nose + 18, 26);
      poly(d, nose + 13, 19, nose + 20, 20, nose + 18, 24);
    }
    if ([3, 10, 11, 12].includes(s)) {
      line(nose, 19, 3, 25, d);
      line(3, 25, 1, 23, d);
      line(nose + 1, 18, 5, 15, d);
      line(5, 15, 2, 16, d);
    }
    if (s === 3) {
      line(14, 13, 11, 6, sh);
      line(11, 6, 5, 5, d);
      p(4, 4, d, 3, 3);
    }
    if (s === 7) {
      line(10, 21, 17, 20, O);
      for (let j = 0; j < 4; j++) p(10 + j * 2, 21, w);
    }
    if (s >= 10) {
      for (let i = 0; i < 3; i++) poly(d, 12 + i * 4, 12, 16 + i * 5, 2, 17 + i * 4, 13);
      for (let x of [3, 59]) {
        line(x - 2, 5, x + 2, 5, w);
        line(x, 3, x, 7, w);
      }
    }
    p(nose + 4, 14, O, 5, 5);
    p(nose + 5, 14, w, 2, 2);
    p(nose + 7, 17, d);
    p(nose, 20, deep, 4);
    let data = q.getImageData(0, 0, 64, 36).data;
    for (let y = 1; y < 35; y++)
      for (let x = 1; x < 63; x++) {
        let i = (y * 64 + x) * 4 + 3;
        if (!data[i] && [4, -4, 256, -256].some((k) => data[i + k])) p(x, y, O);
      }
    return cv.toDataURL();
  }
  function persist() {
    canal.postMessage({ save });
  }
  let sound = false,
    audio;
  function beep(hz, len = 0.13, delay = 0, tipo = 'sine') {
    if (!sound) return;
    const o = audio.createOscillator(),
      v = audio.createGain(),
      t = audio.currentTime + delay;
    o.type = tipo;
    o.frequency.value = hz;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v);
    v.connect(audio.destination);
    o.start(t);
    o.stop(t + len + 0.01);
  }
  $('sound').onclick = () => {
    try {
      audio ??= new AudioContext();
      audio.resume();
    } catch (err) {}
    sound = !sound;
    $('sound').textContent = sound ? '♪ ✓' : '♪ ×';
    beep(660);
  };
  function token(i) {
    const a = document.createElement('canvas');
    a.width = a.height = 32;
    const g = a.getContext('2d');
    function circle(x, y, r, c) {
      for (let j = -r; j <= r; j++) {
        let w = Math.floor(Math.sqrt(r * r - j * j));
        g.fillStyle = c;
        g.fillRect(x - w, y + j, w * 2 + 1, 1);
      }
    }
    const pairs = [
      ['#6d2733', '#ff8b85'],
      ['#ae5d11', '#ffe347'],
      ['#b3432f', '#ff9a58'],
      ['#6342a6', '#b4c7ff'],
      ['#d99117', '#ffdf47'],
    ];
    let [d, c] = pairs[i];
    function bead(x, y, r) {
      circle(x, y, r + 1, '#071225');
      circle(x, y, r, d);
      circle(x - 1, y - 1, r - 1, c);
      circle(x - 2, y - 2, 1, '#fff8d9');
    }
    if (!i) for (let j = 0; j < 12; j++) bead(5 + j * 2, Math.round(17 + 6 * Math.sin(j * 0.6)), 3);
    if (i === 1) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) bead(8 + j * 6 + k * 3, 12 + 7 * k, 5);
    if (i === 2) {
      for (let j = 0; j < 7; j++)
        bead(Math.round(16 + 9 * Math.cos(j * 0.58)), Math.round(16 - 8 * Math.sin(j * 0.58)), j < 2 ? 3 : 5);
      circle(9, 16, 2, '#101c39');
      circle(23, 21, 3, c);
    }
    if (i === 3) {
      for (let x of [7, 24]) for (let y of [9, 17]) bead(x, y, 5);
      for (let y = 26; y > 8; y -= 3) circle(16, y, 2, d);
      bead(16, 8, 4);
    }
    if (i === 4) {
      bead(16, 17, 10);
      circle(12, 13, 3, '#fff');
      for (let i = -3; i <= 3; i++) {
        circle(25, 6 + i, 0, 'white');
        circle(25 + i, 6, 0, 'white');
      }
    }
    return a.toDataURL();
  }
  // ------------------------------------------------------------------ peixes e iscas
  const meus = fish.filter((f) => (f.local || 'cachoeira') === local);
  for (const f of fish) {
    f.img = f.forma && window.PeixesMar ? PeixesMar.desenhar(f, 4).toDataURL() : art(f);
    f.im = new Image();
    f.im.src = f.img;
  }
  const icons = baits.map((_, i) => token(i));

  // ------------------------------------------------------------------ água e zonas deste lugar
  const CEL = 8, CW = Math.floor(1672 / CEL) + 1;
  const grade = new Uint8Array(CW * (Math.floor(941 / CEL) + 1));
  (LC.agua || []).forEach((l, j) => l.forEach(([x0, n]) => grade.fill(1, j * CW + x0, j * CW + x0 + n)));
  const agua = (x, y) => x >= 0 && y >= 0 && x < 1672 && y < 941 && grade[Math.floor(y / CEL) * CW + Math.floor(x / CEL)] === 1;
  const dentro = (p, P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  };
  const PE = [LC.heroi[0], LC.heroi[1]], ESC = LC.heroi[2] || 1;
  function zonaDe(x, y) {
    if (!agua(x, y)) return null;
    const d = Math.hypot(x - PE[0], (y - PE[1]) * 1.3);
    for (const z of LC.zonas) {
      if (z.area) { if (dentro([x, y], z.area)) return z; continue; }
      if (z.ate == null || d < z.ate) return z;
    }
    return LC.zonas[LC.zonas.length - 1];
  }
  const camada = document.createElement('canvas');
  camada.width = 1672;
  camada.height = 941;
  const pontosAgua = [];
  {
    const z = camada.getContext('2d');
    for (let y = 0; y < 941; y += CEL)
      for (let x = 0; x < 1672; x += CEL) {
        const n = zonaDe(x + 4, y + 4);
        if (!n) continue;
        z.fillStyle = n.cor + '44';
        z.fillRect(x, y, CEL, CEL);
        if ((x * 7 + y * 3) % 97 < 3) pontosAgua.push([x, y]);
      }
  }
  function pontoNaAgua(zona, de) {
    for (let k = 0; k < 80; k++) {
      const p = pontosAgua[Math.floor(Math.random() * pontosAgua.length)];
      if (!p || (zona && zonaDe(p[0], p[1]) !== zona)) continue;
      if (de) {
        if (Math.hypot(p[0] - de[0], p[1] - de[1]) > 260) continue;
        let ok = true;
        for (let u = 0.1; u < 1; u += 0.1) if (!agua(de[0] + (p[0] - de[0]) * u, de[1] + (p[1] - de[1]) * u)) { ok = false; break; }
        if (!ok) continue;
      }
      return [p[0], p[1]];
    }
    return de ? [de[0], de[1]] : pontosAgua[0] || [1200, 700];
  }
  const sombras = LC.zonas.flatMap((z, k) => Array.from({ length: k === 1 ? 3 : 2 }, () => z)).map((z, i, l) => {
    const p = pontoNaAgua(z), k = LC.zonas.indexOf(z);
    return { x: p[0], y: p[1], z, tam: 14 + k * 5 + Math.random() * 8, alvo: pontoNaAgua(z), ang: 0, brilho: i === l.length - 1 };
  });

  // ------------------------------------------------------------------ desenho
  const ctx = $('water').getContext('2d'),
    hero = new Image();
  hero.src = 'assets/img/pesca/goku.png';
  ctx.imageSmoothingEnabled = false;
  const ellipse = (x, y, w, h, c, stroke = false, lw = 2) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    if (stroke) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); }
  };
  function linha(a, b, curva, cor = '#fff5d5e8', w = 2) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + curva, b[0], b[1]);
    ctx.lineWidth = w;
    ctx.strokeStyle = cor;
    ctx.stroke();
  }
  function sombra(x, y, tam, ang, brilho, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(1, 0.55);
    ctx.rotate(ang);
    ctx.fillStyle = '#021f3b66';
    ctx.beginPath();
    ctx.ellipse(0, 0, tam, tam * 0.34, 0, 0, 7);
    ctx.fill();
    const ab = Math.sin(performance.now() / 120) * 0.12;
    ctx.beginPath();
    ctx.moveTo(tam * 0.6, 0);
    ctx.lineTo(tam * 1.25, -tam * (0.36 + ab));
    ctx.lineTo(tam * 1.12, 0);
    ctx.lineTo(tam * 1.25, tam * (0.36 - ab));
    ctx.fill();
    ctx.restore();
    if (brilho && Math.sin(performance.now() / 300) > 0.2) {
      ctx.fillStyle = '#fff3a8';
      ctx.fillRect(x - tam * 0.3, y - 2, 6, 2);
      ctx.fillRect(x - tam * 0.3 + 2, y - 4, 2, 6);
    }
  }
  function goku(j, i) {
    const fr = bank.anims[bank.names[j]].frames;
    i = Math.max(0, Math.min(fr.length - 1, i));
    const [, sx, sy, w, h, ax, ay] = fr[i];
    ellipse(PE[0], PE[1], 38 * ESC, 6 * ESC, '#2a161a55');
    if (hero.complete && hero.naturalWidth) ctx.drawImage(hero, sx, sy, w, h, PE[0] - ax * ESC, PE[1] - ay * ESC, w * ESC, h * ESC);
    const [u, v] = bank.tips[j][i];
    return [PE[0] + u * ESC, PE[1] + v * ESC];
  }
  function boia(x, y, afunda = 0) {
    ellipse(x, y + 8, 20 + afunda * 14, 6 + afunda * 4, '#e6ffffbb', true);
    y += afunda * 10;
    ellipse(x, y, 11, 13, '#181e39');
    ellipse(x, y, 9, 11, '#fffce3');
    ctx.beginPath();
    ctx.arc(x, y, 9, Math.PI, 2 * Math.PI);
    ctx.fillStyle = '#ff4023';
    ctx.fill();
    linha([x, y - 8], [x, y - 20], 0, '#fa4e28', 5);
  }

  // ------------------------------------------------------------------ estado
  let fase = 'idle', t0 = 0, mira = [1300, 700], segurando = false, carga = 0, ultimo = performance.now();
  let L = null, zona = null, hook = null, lanc = null, beliscadas = [], mordida = 0, janela = 0, msgAte = 0, fim = null, luta = null, lastBait = 0;
  const ponta = () => [PE[0] + bank.tips[0][0][0] * ESC, PE[1] + bank.tips[0][0][1] * ESC];
  {
    const a = ponta(), m = LC.zonas.find((z) => !z.area && z.ate == null) || LC.zonas[0];
    mira = m.rotulo ? [m.rotulo[0], m.rotulo[1]] : [a[0] + 400, a[1] + 200];
  }
  function avisar(txt, ms = 2200) {
    $('tip').textContent = txt;
    show('tip', true);
    msgAte = performance.now() + ms;
  }
  function grito(txt, x, y, cor) {
    const a = $('aviso');
    a.textContent = txt;
    a.style.left = x / 16.72 + '%';
    a.style.top = y / 9.41 + '%';
    a.style.color = cor || '#fff';
    a.hidden = false;
    clearTimeout(grito.t);
    grito.t = setTimeout(() => (a.hidden = true), 900);
  }
  function view(p) {
    fase = p;
    document.body.dataset.fase = p;
    show('dock', p === 'idle' || p === 'carga');
    show('fa', p === 'luta');
    show('forca', p === 'carga');
    const painel = ['guide', 'result', 'shop'].includes(p);
    show('shade', painel);
    for (const k of ['guide', 'result', 'shop']) show(k, k === p);
    for (const k of ['book', 'voltar', 'wallet']) show(k, p === 'idle' || p === 'carga');
    $('count').textContent = save.caught.filter(Boolean).length + ' / ' + fish.length;
    $('wallet').textContent = save.money + ' Z';
    show('ajuda', p === 'idle' && !save.ajudaVista);
  }
  function idle() {
    if (save.bait && !save.stock[save.bait]) save.bait = 0;
    segurando = false;
    luta = null;
    L = null;
    view('idle');
    persist();
    const i = save.bait, f = fish[save.active];
    $('region').textContent = 'Isca equipada  ·  ' + (i ? save.stock[i] + ' un.' : 'ilimitada');
    $('area').textContent = baits[i][0];
    $('icon').src = icons[i];
    $('explain').textContent = 'Mire e segure para lançar. Solte no ponto certo da força.';
    show('bonus', !!f);
    if (f) $('bonus').textContent = '★ ' + f.name + '   ·   ' + effects(f);
  }
  $('fecharAjuda').onclick = () => {
    save.ajudaVista = true;
    persist();
    show('ajuda', false);
  };

  // ------------------------------------------------------------------ sorteio
  function sortear(z) {
    let n = Math.random() * 100, r = 4;
    const odds = baits[lastBait][2];
    for (let j = 0; j < 5; j++) { n -= odds[j]; if (n < 0) { r = j; break; } }
    r = Math.max(0, Math.min(4, r + (z.raridade || 0)));
    const ok = (k) => meus.filter((f) => f.r === k && (!f.zonas || f.zonas.includes(z.nome)));
    for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
      const l = ok(r + d);
      if (l.length) return l[Math.floor(Math.random() * l.length)];
    }
    return meus[0];
  }

  // ------------------------------------------------------------------ arremesso, espera e fisgada
  function destino(p) {
    const a = ponta(), dx = mira[0] - a[0], dy = mira[1] - a[1], n = Math.hypot(dx, dy) || 1, d = 140 + p * 1080;
    return [Math.max(20, Math.min(1650, a[0] + (dx / n) * d)), Math.max(150, Math.min(930, a[1] + (dy / n) * d * 0.85))];
  }
  function comecarCarga() {
    if (fase !== 'idle') return;
    t0 = performance.now();
    view('carga');
    beep(300, 0.08);
  }
  function lancar() {
    if (fase !== 'carga') return;
    const alvo = destino(carga);
    lanc = { de: performance.now(), alvo, z: zonaDe(alvo[0], alvo[1]) };
    view('voo');
    show('tip', false);
    beep(305);
    beep(180, 0.12, 0.42);
  }
  function caiu() {
    L = lanc.alvo;
    zona = lanc.z;
    if (!zona) {
      avisar('Caiu fora da água! Mire no lago.');
      fase = 'agua';
      setTimeout(() => fase === 'agua' && idle(), 900);
      return;
    }
    lastBait = save.bait;
    if (lastBait) {
      save.stock[lastBait]--;
      if (!save.stock[lastBait]) save.bait = 0;
      persist();
    }
    hook = sortear(zona);
    const agora = performance.now(), espera = 1400 + Math.random() * 2000 + (zona.raridade > 0 ? 700 : 0);
    const nb = Math.floor(Math.random() * (2 + hook.r * 0.5));
    beliscadas = Array.from({ length: nb }, (_, k) => ({ t: agora + 600 + ((espera - 700) * (k + Math.random() * 0.6)) / Math.max(1, nb) }));
    mordida = agora + espera;
    janela = (dados.janela || [0.9, 0.8, 0.7, 0.58, 0.45])[hook.r] + (lastBait === 3 ? 0.15 : 0);
    fase = 'espera';
    beep(200, 0.1);
    avisar('Linha na água · ' + zona.nome + ' · aguarde…', 1800);
  }
  function apertar() {
    if (fase === 'espera') {
      beep(150, 0.25);
      avisar('Cedo demais! Era só uma beliscada: o peixe se assustou.');
      fuga();
    } else if (fase === 'mordida') comecarLuta();
  }
  function fuga() {
    fim = { ok: false, de: performance.now() };
    fase = 'fim';
  }

  // ------------------------------------------------------------------ disputa: linha tensa
  const COMP = { calmo: 'Calmo', arrancada: 'Arrancada', zigue: 'Zigue-zague', toca: 'Foge p/ toca', salto: 'Saltador', mergulho: 'Mergulha' };
  function comecarLuta() {
    beep(900);
    beep(1120, 0.15, 0.12);
    const d0 = Math.max(4, Math.hypot(L[0] - PE[0], L[1] - PE[1]) / 80) + hook.r, lim = zona.perigo || 0.75;
    luta = { t: 0, T: 0.4, dist: d0, d0, fol: 1, ki: 0, perigo: 0, frouxo: 0, enrosco: 0, ev: false, evAte: 0, prox: 2 + Math.random() * 2, lim };
    $('tensBoa').style.width = $('rotBoa').style.width = (lim - 0.28) * 100 + '%';
    const comp = hook.comp || 'calmo';
    $('faTit').textContent = hook.r >= 3 ? 'Algo MUITO pesado mordeu!' : hook.r >= 2 ? 'Algo pesado mordeu!' : 'Mordeu!';
    $('faComp').textContent = COMP[comp];
    $('faZona').textContent = zona.perigo ? zona.nome : '';
    $('faZona').hidden = !zona.perigo;
    view('luta');
  }
  function peixePos() {
    const l = luta;
    if (!l || !L) return L || [1200, 700];
    const p = LC.perto || ponta(), f = Math.max(0, Math.min(1, l.dist / l.d0)), zig = hook.comp === 'zigue';
    const lado = Math.sin(l.t * (zig ? 5 : 1.4)) * (zig ? 50 : 22) + (l.ev && hook.comp === 'arrancada' ? 70 : 0);
    return [p[0] + (L[0] - p[0]) * (0.1 + 0.9 * f) + lado, p[1] + (L[1] - p[1]) * (0.1 + 0.9 * f) + lado * 0.3];
  }
  function forcaPeixe(l) {
    const t = l.t, comp = hook.comp || 'calmo';
    if (t > l.prox && l.evAte < t) {
      l.evAte = t + ({ arrancada: 0.6, salto: 0.85, mergulho: 2.2 }[comp] || 0);
      l.prox = t + 2.4 + Math.random() * 2.4;
      if (l.evAte > t) {
        const p = peixePos();
        grito({ arrancada: 'Arrancada!', salto: 'Salto! Solte!', mergulho: 'Mergulhou!' }[comp], p[0] + 60, p[1] - 90, comp === 'salto' ? '#ffd350' : '#fff');
        beep(comp === 'salto' ? 520 : 220, 0.2, 0, 'square');
      }
    }
    l.ev = l.evAte > t;
    let F = 0.3;
    if (comp === 'calmo') F = 0.3 + 0.12 * Math.sin(t * 1.3);
    if (comp === 'zigue') F = 0.5 + 0.45 * Math.sin(t * 6.5);
    if (comp === 'arrancada') F = l.ev ? 1.6 : 0.28;
    if (comp === 'mergulho') F = l.ev ? 0.95 : 0.3;
    if (comp === 'salto') F = l.ev ? 0.2 : 0.35;
    if (comp === 'toca') F = 0.45 + 0.15 * Math.sin(t * 2);
    return F * (0.8 + hook.r * 0.13) * (0.45 + 0.55 * l.fol);
  }
  function passo(l, dt) {
    const F = forcaPeixe(l), salto = hook.comp === 'salto' && l.ev;
    const alvo = segurando ? (salto ? 1.45 : 0.55 + F * 0.5) : 0.12 + F * 0.3;
    l.T += (alvo - l.T) * Math.min(1, dt * (salto ? 4 : 2.6));
    const T = l.T, lim = l.lim;
    if (T >= lim) l.perigo += dt; else l.perigo = Math.max(0, l.perigo - dt * 1.5);
    if (T < 0.28) l.frouxo += dt; else l.frouxo = Math.max(0, l.frouxo - dt);
    if (segurando && T >= 0.28) {
      l.dist -= (T < lim ? 2 + (1 - l.fol) * 2 : 1.2) * dt;
      l.fol = Math.max(0, l.fol - (dt * (0.05 + 0.07 * T)) / (1 + hook.r * 0.12));
    } else l.dist = Math.min(l.d0 + 4, l.dist + 0.35 * l.fol * dt * (1 + hook.r * 0.1));
    if (!segurando) l.fol = Math.min(1, l.fol + dt * 0.015);
    if (T >= 0.28 && T < lim) l.ki = Math.min(1, l.ki + dt / 4.5);
    if (hook.comp === 'toca' && l.dist > 2.5) {
      if (!segurando || T < 0.28) l.enrosco += dt * 0.32;
      else l.enrosco = Math.max(0, l.enrosco - dt * 0.2);
    }
    $('agulha').style.left = Math.min(100, T * 100) + '%';
    $('tens').classList.toggle('perigo', T >= lim);
    $('faAviso').textContent =
      T >= lim ? '⚠ Solte um pouco — a linha vai arrebentar!' : T < 0.28 && l.frouxo > 0.8 ? '⚠ Linha frouxa — puxe ou ele escapa!' : salto ? 'Ele saltou: solte a linha!' : l.ev ? COMP[hook.comp] + '!' : '';
    $('distTxt').textContent = 'Distância · ' + Math.max(0, l.dist).toFixed(1).replace('.', ',') + ' m';
    $('distPeixe').style.left = 'calc(1.6cqw + ' + Math.max(0, Math.min(1, l.dist / (l.d0 + 4))) + ' * (100% - 3.2cqw))';
    $('folTxt').textContent = 'Fôlego do peixe · ' + Math.round(l.fol * 100) + '%';
    $('folFill').style.width = l.fol * 100 + '%';
    $('extraTxt').textContent = hook.comp === 'toca' && l.enrosco > 0.05 ? 'Indo para a toca: ' + Math.round(l.enrosco * 100) + '%' : '';
    $('kiFill').style.width = l.ki * 100 + '%';
    $('ki').classList.toggle('cheio', l.ki >= 1);
    if (l.perigo > 1.0) return terminar(false, 'A linha arrebentou!');
    if (l.frouxo > 2.6) return terminar(false, 'Linha frouxa demais: o peixe soltou o anzol.');
    if (l.enrosco >= 1) return terminar(false, 'Ele se escondeu na toca e escapou.');
    if (l.dist <= 0) terminar(true);
  }
  function puxaoKi() {
    const l = luta;
    if (!l || fase !== 'luta' || l.ki < 1) return;
    l.ki = 0;
    l.dist -= 4;
    l.T = Math.min(1.2, l.T + 0.3);
    l.fol = Math.max(0, l.fol - 0.12);
    l.flashKi = performance.now();
    const p = peixePos();
    grito('Puxão de Ki!', p[0] - 40, p[1] - 110, '#7ff3ff');
    beep(440, 0.1);
    beep(880, 0.25, 0.08);
  }
  function terminar(ok, motivo) {
    segurando = false;
    for (const b of document.querySelectorAll('.puxar')) b.classList.remove('on');
    fim = { ok, motivo, de: performance.now() };
    fase = 'fim';
    show('fa', false);
    if (ok) {
      beep(680);
      beep(880, 0.17, 0.1);
      beep(1090, 0.36, 0.21);
    } else {
      beep(155, 0.34);
      avisar(motivo || 'Escapou!', 2400);
    }
  }
  function capturou() {
    const f = hook, cm = Math.round(f.min + (f.max - f.min) * Math.pow(Math.random(), 1.8));
    const novo = !save.caught[f.id], recorde = cm > (save.rec[f.id] || 0);
    save.caught[f.id]++;
    if (recorde) save.rec[f.id] = cm;
    let zeni = 0;
    if (!novo) {
      zeni = (dados.zeni || [5, 10, 20, 40, 80])[f.r];
      save.money += zeni;
    }
    persist();
    result(f, { novo, cm, recorde, zeni });
  }

  // ------------------------------------------------------------------ resultado, diário e loja
  const ZN = (f) => (f.zonas || []).join(' / ');
  const doLugar = (k) => fish.filter((f) => (f.local || 'cachoeira') === k).sort((a, b) => a.r - b.r || a.id - b.id);
  const numero = (f) => String(doLugar(f.local || 'cachoeira').indexOf(f) + 1).padStart(2, '0');
  function result(f, o) {
    view('result');
    const a = fish[save.active];
    $('result').style.setProperty('--color', colors[f.r]);
    $('stamp').textContent = o.diario ? 'DIÁRIO DE PESCA' : o.novo ? 'NOVA ESPÉCIE DESCOBERTA!' : 'CAPTURA Nº ' + save.caught[f.id];
    $('tier').textContent = rar[f.r] + ' · Nº ' + numero(f) + (ZN(f) ? ' · ' + ZN(f) : '') + (f.comp ? ' · ' + COMP[f.comp] : '');
    $('catchImg').src = f.img;
    $('title').textContent = f.name;
    const rec = save.rec[f.id] || 0;
    $('tam').innerHTML = '';
    if (o.diario) $('tam').textContent = (rec ? 'Recorde: ' + rec + ' cm · ' : '') + 'pescado ' + save.caught[f.id] + '×';
    else {
      $('tam').textContent = o.cm + ' cm ';
      const c = document.createElement('span');
      c.className = o.recorde ? 'chip' : 'menor';
      c.textContent = o.recorde ? 'Novo recorde!' : '(recorde ' + rec + ' cm)';
      $('tam').append(c);
    }
    $('stats').textContent = effects(f);
    $('details').textContent = 'Goku  •  ' + stats(f) + '\n' + (a && a !== f ? 'Substitui ' + a.name + ' (' + effects(a) + ').' : a === f ? 'Este é o bônus ativo do Goku.' : 'Um bônus por vez, até o fim da missão.');
    $('zeniTxt').textContent = o.zeni ? 'Já estava no diário: virou Zeni na hora · +' + o.zeni + ' Z' : '';
    $('use').textContent = a === f ? 'Retirar bônus' : 'Equipar bônus';
    $('use').onclick = () => {
      save.active = a === f ? null : f.id;
      idle();
    };
    $('again').textContent = o.diario ? 'Voltar ao diário' : 'Voltar à pesca';
    $('again').onclick = o.diario ? () => guide(f.local || 'cachoeira') : idle;
  }
  function guide(aba = local) {
    view('guide');
    $('total').textContent = save.caught.filter(Boolean).length + ' de ' + fish.length + ' espécies descobertas · recordes de tamanho';
    const abas = $('abas');
    abas.innerHTML = '';
    for (const [k, Lk] of Object.entries(dados.locais)) {
      const doLugar = fish.filter((f) => (f.local || 'cachoeira') === k), b = document.createElement('button');
      b.textContent = (k === 'praia' ? '🏝 ' : '🎣 ') + Lk.nome.replace(/^Pesca (na|no) /, '').replace(/^./, (c) => c.toUpperCase()) + '  ' + doLugar.filter((f) => save.caught[f.id]).length + '/' + doLugar.length;
      b.className = k === aba ? 'on' : '';
      b.onclick = () => guide(k);
      abas.append(b);
    }
    $('grid').innerHTML = '';
    for (const f of fish.filter((f) => (f.local || 'cachoeira') === aba).sort((a,b) => a.r-b.r || a.id-b.id)) {
      const n = save.caught[f.id], b = document.createElement('button');
      b.className = 'fish' + (n ? '' : ' locked') + (save.active === f.id ? ' new' : '');
      b.style.setProperty('--color', colors[f.r]);
      const im = document.createElement('img'), d = document.createElement('div'), sm = document.createElement('small'), bb = document.createElement('b'), sp = document.createElement('span'), tg = document.createElement('span'), i = document.createElement('i');
      im.src = f.img;
      im.alt = '';
      sm.textContent = 'Nº ' + numero(f) + ' · ' + rar[f.r] + (n ? ' · ×' + n + (save.rec[f.id] ? ' · ' + save.rec[f.id] + ' cm' : '') : '');
      bb.textContent = n ? f.name : 'Não descoberto';
      sp.textContent = n ? effects(f) : 'Pista: vive em ' + ZN(f).toLowerCase();
      tg.className = 'tags';
      for (const t of [(f.zonas || [])[0], n ? COMP[f.comp] : '???']) {
        if (!t) continue;
        const e = document.createElement('em');
        e.textContent = t;
        tg.append(e);
      }
      i.textContent = save.active === f.id ? '★' : '';
      d.append(sm, bb, sp, tg);
      b.append(im, d, i);
      if (n) b.onclick = () => result(f, { diario: true });
      else b.disabled = true;
      $('grid').append(b);
    }
  }
  $('book').onclick = () => guide();
  $('back').onclick = idle;
  function shop(msg = 'Use o Zeni das batalhas (e dos peixes repetidos) para comprar iscas.') {
    view('shop');
    $('notice').textContent = msg + (LC.chances ? ' Chances no Recife e no Fundo. Não há lendários no Raso ou Médio.' : '');
    $('balance').textContent = save.money + ' Z';
    $('store').innerHTML = '';
    baits.forEach(([name, desc, odds, price], i) => {
      const row = document.createElement('div');
      row.className = 'bait' + (save.bait === i ? ' chosen' : '');
      row.innerHTML = '<img src="' + icons[i] + '"><div><b></b><p></p></div><div class="odds">' + odds.map((n, j) => '<div style="color:' + colors[j] + '">' + rar[j] + '<strong>' + String(n).replace('.', ',') + '%</strong></div>').join('') + '</div><button class="buy"></button><button class="pick"></button>';
      row.querySelector('b').textContent = name;
      row.querySelector('p').textContent = desc + (i === 3 ? ' · +0,15 s na fisgada' : '') + ' · ' + (i ? save.stock[i] + ' un.' : '∞');
      const buy = row.querySelector('.buy'), pick = row.querySelector('.pick');
      buy.textContent = price ? price + ' Z' : 'Grátis';
      buy.disabled = !price || save.money < price;
      buy.title = price ? 'Comprar e equipar' : 'Sempre disponível';
      buy.onclick = () => {
        if (save.money < price || !price) return;
        save.money -= price;
        save.stock[i]++;
        save.bait = i;
        persist();
        beep(730);
        shop(name + ' • compra concluída. Isca equipada.');
      };
      pick.textContent = i === save.bait ? 'Equipada' : 'Equipar';
      pick.disabled = i === save.bait || (i > 0 && !save.stock[i]);
      pick.onclick = () => {
        save.bait = i;
        idle();
      };
      $('store').append(row);
    });
  }
  $('market').onclick = $('wallet').onclick = () => shop();
  $('close').onclick = idle;
  $('voltar').onclick = () => canal.postMessage({ voltar: true });

  // ------------------------------------------------------------------ controles
  const main = document.querySelector('main'), cv = $('water');
  const naTela = (e) => {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * 1672) / r.width, ((e.clientY - r.top) * 941) / r.height];
  };
  const mirar = (e) => {
    const p = naTela(e);
    if (p[0] > ponta()[0] + 30) mira = p;
  };
  main.addEventListener('pointermove', (e) => (fase === 'idle' || fase === 'carga') && mirar(e));
  main.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,#shade,.panel')) return;
    if (fase === 'idle') {
      mirar(e);
      comecarCarga();
    } else if (fase === 'espera' || fase === 'mordida') apertar();
    else if (fase === 'luta') segurando = true;
  });
  const soltar = () => {
    if (fase === 'carga') lancar();
    segurando = false;
    for (const b of document.querySelectorAll('.puxar')) b.classList.remove('on');
  };
  main.addEventListener('pointerup', soltar);
  main.addEventListener('pointercancel', soltar);
  $('cast').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    comecarCarga();
  });
  $('cast').addEventListener('pointerup', lancar);
  $('cast').addEventListener('pointerleave', lancar);
  const pux = $('puxarA');
  pux.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    segurando = true;
    pux.classList.add('on');
  });
  pux.addEventListener('pointerup', soltar);
  pux.addEventListener('pointerleave', soltar);
  $('ki').onclick = puxaoKi;
  $('quit').onclick = () => terminar(false, 'Você recolheu a linha.');
  const teclas = {};
  window.addEventListener('keydown', (e) => {
    teclas[e.code] = true;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (fase === 'idle') canal.postMessage({ voltar: true });
      else if (['guide', 'shop', 'result'].includes(fase)) idle();
      return;
    }
    if (e.code === 'KeyZ') return puxaoKi();
    if (e.code === 'Enter' && e.target.tagName === 'BUTTON') return;
    if (['Enter', 'Space'].includes(e.code)) {
      e.preventDefault();
      if (e.repeat) return;
      if (fase === 'idle') comecarCarga();
      else if (fase === 'espera' || fase === 'mordida') apertar();
      else if (fase === 'luta') {
        segurando = true;
        pux.classList.add('on');
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    teclas[e.code] = false;
    if (['Space', 'Enter'].includes(e.code)) soltar();
  });

  // ------------------------------------------------------------------ quadro
  function frame(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000), tempo = agora / 1000;
    ultimo = agora;
    document.body.dataset.fase = fase;
    if (msgAte && agora > msgAte) {
      show('tip', false);
      msgAte = 0;
    }
    if ((fase === 'idle' || fase === 'carga') && (teclas.ArrowLeft || teclas.ArrowRight || teclas.ArrowUp || teclas.ArrowDown)) {
      const a = ponta(), r = Math.hypot(mira[0] - a[0], mira[1] - a[1]);
      let ang = Math.atan2(mira[1] - a[1], mira[0] - a[0]) + (teclas.ArrowRight || teclas.ArrowDown ? 1 : -1) * dt * 0.9;
      ang = Math.max(-0.9, Math.min(1.2, ang));
      mira = [a[0] + Math.cos(ang) * r, a[1] + Math.sin(ang) * r];
    }
    ctx.clearRect(0, 0, 1672, 941);
    if (fundo?.naturalWidth) {
      const [x,y,w] = LC.camera, k = fundo.naturalWidth / 668;
      ctx.drawImage(fundo,x*k,y*k,w*k,w*fundo.naturalHeight/668,0,0,1672,941);
    }
    for (let i = 0; i < pontosAgua.length; i += 2) {
      const [x, y] = pontosAgua[i], l = Math.sin(tempo * 2 + i * 78);
      if (l > 0.6) linha([x, y], [x + 10 * l, y], 0, 'rgba(220,255,255,' + (l - 0.55) + ')', 2);
    }
    if (LC.espuma)
      for (let i = 0; i < 50; i++) {
        const p = (tempo * 0.79 + i * 0.618) % 1, [ex, ey, ew] = LC.espuma;
        ellipse(ex + ((i * 37) % ew) - ew / 2 + p * 14, ey - 4 * Math.sin(i) - p * 52, 1.7, 1.7, 'rgba(245,255,255,' + (0.8 - p * 0.8) + ')');
      }
    if (fase === 'carga') {
      ctx.drawImage(camada, 0, 0);
      ctx.font = 'bold 22px Arial';
      ctx.textAlign = 'center';
      for (const z of LC.zonas) {
        if (!z.rotulo) continue;
        const [x, y] = z.rotulo, w = ctx.measureText(z.nome).width + 24;
        ctx.fillStyle = '#06142dcc';
        ctx.fillRect(x - w / 2, y - 18, w, 30);
        ctx.fillStyle = z.cor;
        ctx.fillText(z.nome, x, y + 5);
      }
    }
    for (const s of sombras) {
      const dx = s.alvo[0] - s.x, dy = s.alvo[1] - s.y, n = Math.hypot(dx, dy) || 1, nx = s.x + (dx / n) * dt * 34, ny = s.y + (dy / n) * dt * 34;
      if (n < 8 || !agua(nx, ny) || (L && Math.hypot(nx - L[0], ny - L[1]) < 120)) s.alvo = pontoNaAgua(s.z, [s.x, s.y]);
      else {
        s.x = nx;
        s.y = ny;
        s.ang = Math.atan2(dy, dx) + Math.PI;
      }
      sombra(s.x, s.y, s.tam, s.ang, s.brilho, 0.85);
    }
    let tip;
    if (['idle', 'carga', 'guide', 'shop', 'result'].includes(fase)) {
      tip = goku(fase === 'carga' ? 1 : 0, fase === 'carga' ? 2 : Math.floor(tempo * 8) % 12);
      if (fase !== 'carga') {
        linha(tip, [tip[0] + 14, tip[1] + 110], 0);
        boia(tip[0] + 14, tip[1] + 110);
      } else {
        const t = (agora - t0) / 1000;
        carga = 1 - Math.abs(((t * 0.75) % 2) - 1);
        $('forcaFill').style.width = carga * 100 + '%';
        $('forca').style.left = PE[0] / 16.72 + '%';
        $('forca').style.top = (PE[1] + 20) / 9.41 + '%';
        const alvo = destino(carga), z = zonaDe(alvo[0], alvo[1]);
        ctx.save();
        ctx.setLineDash([2, 12]);
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = z ? '#fff4a0' : '#ff8a6a';
        ctx.beginPath();
        ctx.moveTo(tip[0], tip[1]);
        ctx.quadraticCurveTo((tip[0] + alvo[0]) / 2, Math.min(tip[1], alvo[1]) - 260, alvo[0], alvo[1]);
        ctx.stroke();
        ctx.restore();
        ellipse(alvo[0], alvo[1], 40, 14, z ? '#fff4a0' : '#ff8a6a', true, 3);
        show('tip', true);
        msgAte = 0;
        $('tip').innerHTML = '';
        if (z) {
          const b = document.createElement('b');
          b.style.color = z.cor;
          b.textContent = z.nome;
          $('tip').append('Mirando: ', b, ' · ' + z.texto);
        } else $('tip').textContent = 'Fora da água — mire no lago';
      }
    } else if (fase === 'voo' || fase === 'agua') {
      const e = agora - lanc.de;
      tip = goku(1, 3 + Math.floor(e / 53));
      const p = Math.max(0, Math.min(1, (e - 120) / 520)), a = lanc.alvo;
      const bx = tip[0] + (a[0] - tip[0]) * p, by = tip[1] + (a[1] - tip[1]) * p - 300 * p * (1 - p);
      linha(tip, [bx, by], 10);
      boia(bx, by);
      if (fase === 'voo' && p >= 1) caiu();
    } else if (fase === 'espera' || fase === 'mordida') {
      tip = goku(0, 4);
      let yy = L[1];
      for (const b of beliscadas) {
        const d = agora - b.t;
        if (d > 0 && d < 260) yy += Math.sin((d / 260) * Math.PI) * 6;
        if (d > 0 && !b.tocou) {
          b.tocou = true;
          beep(700, 0.05);
        }
        if (d > 0 && d < 400) ellipse(L[0], L[1] + 8, 26 + d / 20, 8 + d / 60, 'rgba(255,255,255,' + (1 - d / 400) + ')', true);
      }
      const chega = Math.min(1, (agora - (mordida - 2600)) / 2600);
      if (chega > 0) sombra(L[0] + 160 * (1 - chega) + 20, L[1] + 18 + 40 * (1 - chega), 18 + hook.r * 9, 0.2, hook.r === 4, Math.min(1, chega * 1.5));
      if (fase === 'espera' && agora >= mordida) {
        fase = 'mordida';
        avisar('FISGUE AGORA! · Espaço / clique', janela * 1000 + 200);
        beep(900, 0.08);
        beep(1200, 0.12, 0.08);
      }
      let afunda = 0;
      if (fase === 'mordida') {
        afunda = 0.7;
        const f = Math.max(0, 1 - (agora - mordida) / (janela * 1000));
        ellipse(L[0], L[1] - 4, 30 + 70 * f, 30 + 70 * f, '#ffd350', true, 6);
        ellipse(L[0], L[1] - 4, 26, 26, '#ffffff', true, 2);
        ctx.font = 'normal 70px FF, Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#06142d';
        ctx.fillStyle = '#ffd350';
        ctx.strokeText('!', L[0], L[1] - 70);
        ctx.fillText('!', L[0], L[1] - 70);
        if (f <= 0) {
          avisar('Demorou para fisgar: o peixe levou a isca.');
          fuga();
        }
      }
      linha(tip, [L[0], yy], 18);
      boia(L[0], yy, afunda);
    } else if (fase === 'luta') {
      luta.t += dt;
      passo(luta, dt);
      if (fase === 'luta') {
        tip = goku(segurando ? 3 : 2, segurando ? Math.floor(tempo * 14) % 12 : Math.floor(tempo * 10) % 10);
        const p = peixePos(), salto = hook.comp === 'salto' && luta.ev;
        for (let k = 0; k < 3; k++) {
          const u = (tempo * 1.6 + k / 3) % 1;
          ellipse(p[0], p[1] + 8, 20 + 50 * u, 7 + 15 * u, 'rgba(255,255,255,' + (1 - u) * 0.8 + ')', true);
        }
        if (salto) {
          const u = (luta.t - (luta.evAte - 0.85)) / 0.85;
          ctx.save();
          ctx.translate(p[0], p[1] - Math.sin(u * Math.PI) * 120);
          ctx.rotate(-0.6 + u * 1.2);
          ctx.drawImage(hook.im, -64, -36, 128, 72);
          ctx.restore();
        } else sombra(p[0] + 20, p[1] + 14, 22 + hook.r * 9, -0.15 + Math.sin(tempo * 3) * 0.2, hook.r === 4);
        linha(tip, salto ? [p[0], p[1] - 100] : p, 30 * (1 - Math.min(1, luta.T)), luta.T >= luta.lim ? '#ff6a4a' : '#ffffff', 2.4);
        if (luta.flashKi && agora - luta.flashKi < 500) linha(tip, p, 0, 'rgba(127,243,255,' + (1 - (agora - luta.flashKi) / 500) + ')', 8);
      }
    }
    if (fase === 'fim') {
      const e = agora - fim.de, i = Math.min(11, Math.floor(e / 78));
      tip = goku(fim.ok ? 4 : 5, i);
      if (fim.ok && hook && e > 100) {
        ctx.save();
        ctx.translate(tip[0] + 10, tip[1] + 40);
        ctx.rotate(-1.25 + 0.18 * Math.sin(tempo * 18));
        ctx.drawImage(hook.im, -24, -36, 128, 72);
        ctx.restore();
        linha(tip, [tip[0] + 10, tip[1] + 30], 0);
      }
      if (e > 1150) {
        if (fim.ok) capturou();
        else idle();
      }
    }
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ começo
  const mainEl = document.querySelector('main');
  const fundo = LC.camera ? new Image() : null;
  if (fundo) {
    fundo.src = LC.fundo;
    mainEl.style.backgroundImage = 'none';
    document.body.classList.add('praia');
  } else mainEl.style.backgroundImage = 'url(' + LC.fundo + ')';
  mainEl.classList.toggle('pixelado', !!LC.pixelado);
  mainEl.classList.toggle('painel-cima', LC.painel === 'cima');
  document.querySelector('header h1').textContent = LC.nome;
  document.title = 'Final Flash • ' + LC.nome;
  // para os testes automáticos (tools/testes/pesca.js): estado atual, só leitura
  window.__pesca = () => ({ fase, local, luta, peixe: hook && hook.id, zona: zona && zona.nome, segurando });
  document.body.hidden = false;
  idle();
  requestAnimationFrame(frame);
});
