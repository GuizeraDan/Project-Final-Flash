// A tela recebe o inventário do mapa. Só a janela do jogo acessa FF.Save.
window.addEventListener('message', function iniciar(e) {
  if (e.source !== parent || !e.ports[0] || e.data?.tipo !== 'pesca') return;
  window.removeEventListener('message', iniciar);
  const { save, dados, bank } = e.data,
    canal = e.ports[0];

  const $ = (id) => document.getElementById(id),
    rar = ['Comum', 'Incomum', 'Raro', 'Épico', 'Lendário'],
    colors = ['#cbd8e4', '#6ef1a2', '#68c9ff', '#d69aff', '#ffca44'];
  const { fish, baits, base } = dados;
  const effects = (f) =>
    Object.entries(f.buff)
      .map(([k, v]) => '+' + v + ' ' + base[k][0])
      .join(' · ');
  const stats = (f) =>
    Object.entries(f.buff)
      .map(
        ([k, v]) =>
          base[k][0] +
          ' ' +
          base[k][1] +
          ' → ' +
          (k === 'ki' ? Math.min(base.max[1], base[k][1] + v) : base[k][1] + v),
      )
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
  fish.forEach((f) => (f.img = art(f)));
  const ctx = $('water').getContext('2d'),
    hero = new Image();
  hero.src = 'assets/img/pesca/goku.png';
  ctx.imageSmoothingEnabled = false;
  function persist() {
    canal.postMessage({ save });
  }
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
  const icons = baits.map((_, i) => token(i));
  const show = (k, on) => ($(k).hidden = !on);
  let phase = 'idle',
    sound = false,
    audio,
    hook = null,
    t0 = 0,
    last = 0,
    power = 0,
    success = 0,
    pulse = -1e5,
    next = 0,
    spotX = 1020,
    spotY = 510,
    spent = 0,
    lastBait = 0,
    closing = 0,
    win = false;
  function beep(hz, len = 0.13, delay = 0) {
    if (!sound) return;
    let o = audio.createOscillator(),
      v = audio.createGain(),
      t = audio.currentTime + delay;
    o.type = 'sine';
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
    audio ??= new AudioContext();
    audio.resume();
    sound = !sound;
    $('sound').textContent = sound ? '♪ ✓' : '♪ ×';
    beep(660);
  };
  function view(p) {
    phase = p;
    show('dock', p === 'idle');
    show('fight', p === 'fight');
    show('shade', ['guide', 'result', 'shop'].includes(p));
    for (let k of ['guide', 'result', 'shop']) show(k, k === p);
    for (let k of ['book', 'voltar', 'wallet']) show(k, p === 'idle');
    show('tip', p === 'cast' || p === 'finish');
    $('count').textContent = save.caught.filter(Boolean).length + ' / ' + fish.length;
    $('wallet').textContent = save.money + ' Z';
  }
  function idle() {
    if (save.bait && !save.stock[save.bait]) save.bait = 0;
    view('idle');
    persist();
    let i = save.bait,
      f = fish[save.active];
    $('region').textContent = 'Isca equipada  ·  ' + (i ? save.stock[i] + ' un.' : 'ilimitada');
    $('area').textContent = baits[i][0];
    $('icon').src = icons[i];
    $('explain').textContent = 'Toque na água ou use o botão Lançar linha.';
    show('bonus', !!f);
    if (f) $('bonus').textContent = '★ ' + f.name + '   ·   ' + effects(f);
  }
  function shop(msg = 'Use o Zeni das batalhas para comprar iscas.') {
    view('shop');
    $('notice').textContent = msg;
    $('balance').textContent = save.money + ' Z';
    $('store').innerHTML = '';
    baits.forEach(([name, desc, odds, price], i) => {
      let row = document.createElement('div');
      row.className = 'bait' + (save.bait === i ? ' chosen' : '');
      row.innerHTML =
        '<img src="' +
        icons[i] +
        '"><div><b>' +
        name +
        '</b><p>' +
        desc +
        ' · ' +
        (i ? save.stock[i] + ' un.' : '∞') +
        '</p></div><div class="odds">' +
        odds
          .map(
            (n, j) =>
              '<div style="color:' +
              colors[j] +
              '">' +
              rar[j] +
              '<strong>' +
              String(n).replace('.', ',') +
              '%</strong></div>',
          )
          .join('') +
        '</div><button class="buy">' +
        (price ? price + ' Z' : 'Grátis') +
        '</button><button class="pick">' +
        (i === save.bait ? 'Equipada' : 'Equipar') +
        '</button>';
      const buy = row.querySelector('.buy'),
        pick = row.querySelector('.pick');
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
      pick.disabled = i === save.bait || (i > 0 && !save.stock[i]);
      pick.onclick = () => {
        save.bait = i;
        idle();
      };
      $('store').append(row);
    });
  }
  $('market').onclick = $('wallet').onclick = () => shop();
  $('close').onclick = $('back').onclick = idle;
  function guide() {
    view('guide');
    $('grid').innerHTML = '';
    $('total').textContent = save.caught.filter(Boolean).length + ' de 15 espécies descobertas';
    fish.forEach((f) => {
      let b = document.createElement('button'),
        num = String(f.id + 1).padStart(2, '0'),
        n = save.caught[f.id];
      b.className = 'fish' + (save.active === f.id ? ' new' : '');
      if (!n) {
        b.classList.add('locked');
        b.disabled = true;
        b.innerHTML =
          '<div>?</div><div><small style="color:#83a1b9">Nº ' + num + '</small><b>Não descoberto</b></div>';
      } else {
        b.style.setProperty('--color', colors[f.r]);
        b.innerHTML =
          '<img alt="" src="' +
          f.img +
          '"><div><small>Nº ' +
          num +
          ' · ' +
          rar[f.r] +
          ' · ×' +
          n +
          '</small><b>' +
          f.name +
          '</b><span>' +
          effects(f) +
          '</span></div><i>' +
          (save.active === f.id ? '★' : '') +
          '</i>';
        b.onclick = () => result(f, true);
      }
      $('grid').append(b);
    });
  }
  $('book').onclick = guide;
  function voltar() {
    canal.postMessage({ voltar: true });
  }
  $('voltar').onclick = voltar;
  function drawFish(i) {
    let n = Math.random() * 100;
    for (let j = 0; j < 5; j++) {
      n -= baits[i][2][j];
      if (n < 0 || j === 4) return fish[3 * j + Math.floor(Math.random() * 3)];
    }
  }
  function cast(e) {
    if (phase !== 'idle') return;
    lastBait = save.bait;
    hook = drawFish(lastBait);
    if (lastBait) {
      save.stock[lastBait]--;
      if (save.stock[lastBait] === 0) save.bait = 0;
      persist();
    }
    spotX = 900 + Math.random() * 390;
    spotY = 430 + Math.random() * 146;
    if (e) {
      let r = $('water').getBoundingClientRect();
      spotX = Math.min(1420, Math.max(675, (1672 * (e.clientX - r.left)) / r.width));
      spotY = Math.min(620, Math.max(380, (941 * (e.clientY - r.top)) / r.height));
    }
    if (matchMedia('(max-aspect-ratio:2/3) and (min-height:700px)').matches) spotX = Math.min(spotX, 1150);
    t0 = performance.now();
    next = t0 + 1750 + Math.random() * 1750;
    view('cast');
    $('tip').textContent = 'Lançando…';
    beep(305);
    beep(180, 0.12, 0.42);
  }
  $('cast').onclick = () => cast();
  document.querySelector('main').addEventListener('click', (e) => {
    if (e.target.closest('button,#shade')) return;
    if (phase === 'fight') press();
    else if (phase === 'idle') cast(e);
  });
  function bite(t) {
    t0 = t;
    power = 0.13;
    success = 0;
    spent = 0;
    pulse = -1e5;
    view('fight');
    beep(900);
    beep(1120, 0.15, 0.12);
  }
  function press() {
    if (phase !== 'fight') return;
    if (performance.now() - pulse > 470) pulse = performance.now();
    power = Math.min(1, power + 0.081);
    beep(240 + power * 320, 0.065);
  }
  $('pull').onclick = press;
  $('quit').onclick = idle;
  function finish(ok, t) {
    win = ok;
    closing = t;
    view('finish');
    $('tip').textContent = ok ? 'Pegou!' : 'Escapou!';
    if (ok) {
      save.caught[hook.id]++;
      persist();
      beep(680);
      beep(880, 0.17, 0.1);
      beep(1090, 0.36, 0.21);
    } else beep(155, 0.34);
  }
  function result(f, fromGuide = false) {
    view('result');
    let ok = fromGuide || win,
      a = fish[save.active];
    $('result').style.setProperty('--color', ok ? colors[f.r] : '#97aeca');
    $('stamp').textContent = fromGuide
      ? 'DIÁRIO DE PESCA'
      : !ok
        ? 'FIM DA DISPUTA'
        : save.caught[f.id] === 1
          ? 'NOVA ESPÉCIE DESCOBERTA!'
          : 'CAPTURA Nº ' + save.caught[f.id];
    $('tier').textContent = ok ? rar[f.r] + ' · Nº ' + String(f.id + 1).padStart(2, '0') : 'Espécie desconhecida';
    show('catchImg', ok);
    $('catchImg').src = ok ? f.img : icons[lastBait];
    $('title').textContent = ok ? f.name : 'O peixe escapou';
    $('stats').textContent = ok ? effects(f) : 'O tempo acabou.';
    $('details').textContent = ok
      ? 'Goku  •  ' +
        stats(f) +
        '\n' +
        (a && a !== f
          ? 'Substitui ' + a.name + ' (' + effects(a) + ').'
          : 'Um bônus por vez, até o fim da missão.')
      : 'Aperte em sequência para subir. Solte para descer.\nO tempo que você passa no verde se acumula.';
    $('details').style.whiteSpace = 'pre-line';
    $('again').textContent = fromGuide ? 'Voltar ao diário' : 'Voltar à pesca';
    $('use').textContent = ok
      ? a === f
        ? 'Retirar bônus'
        : 'Equipar bônus'
      : 'Tentar com ' + baits[save.bait][0];
    $('use').onclick = () => {
      if (ok) {
        save.active = a === f ? null : f.id;
        idle();
      } else {
        idle();
        cast();
      }
    };
    $('again').onclick = fromGuide ? guide : idle;
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (phase === 'idle') voltar();
      else if (phase !== 'finish') idle();
      return;
    }
    if (e.code === 'Enter' && e.target.tagName === 'BUTTON') return;
    if (['Enter', 'Space', 'KeyZ'].includes(e.code) && ['idle', 'cast', 'fight'].includes(phase)) {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'idle') cast();
      else press();
    }
  });
  function contest(t, dt) {
    if (pulse < 0) dt = 0;
    let r = hook.r;
    spent += dt;
    let half = [0.186, 0.16, 0.135, 0.112, 0.095][r],
      rate = [1.05, 1.34, 1.73, 2.12, 2.48][r];
    let mid = 0.55 + (0.115 + 0.019 * r) * Math.sin(rate * spent) + 0.038 * Math.sin(1.75 * rate * spent);
    power = Math.max(0, power - dt * (0.147 + r * 0.023));
    let inside = Math.abs(power - mid) <= half;
    if (inside) success += dt / (1.65 + 0.28 * r);
    $('meter').style.width = $('needle').style.left = 100 * power + '%';
    $('safe').style.width = 200 * half + '%';
    $('safe').style.left = 100 * (mid - half) + '%';
    $('safe').style.filter = inside ? 'brightness(1.35)' : 'none';
    $('attempt').textContent =
      (inside ? 'No verde! ' : 'Força  ') +
      Math.floor(power * 100) +
      '%     ·     Captura ' +
      Math.min(100, Math.floor(success * 100)) +
      '%';
    $('fill').style.width = Math.min(100, success * 100) + '%';
    $('life').textContent = Math.ceil(20 - spent) + ' s';
    if (success >= 1 || spent >= 20) finish(success >= 1, t);
  }
  function ellipse(x, y, w, h, c, stroke = false) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    if (stroke) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = c;
      ctx.fill();
    }
  }
  function line(x, y, a, b, c, w) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function frame(t) {
    let dt = Math.min(0.08, (t - last) / 1000);
    last = t;
    let time = t / 1000;
    if (phase === 'cast' && t >= next) bite(t);
    if (phase === 'fight') contest(t, dt);
    if (phase === 'finish' && t - closing > 1100) result(hook);
    ctx.clearRect(0, 0, 1672, 941);
    for (let i = 0; i < 80; i++) {
      let x = 508 + ((i * 137) % 890),
        y = 344 + ((i * 71) % 370),
        l = Math.sin(time * 2 + i * 78);
      if (l > 0.53)
        line(x + (time % 10), y, x + 12 * l + (time % 10), y, 'rgba(200,255,255,' + (l - 0.5) + ')', 2);
    }
    for (let i = 0; i < 50; i++) {
      let p = (time * 0.79 + i * 0.618) % 1;
      ellipse(
        1090 + ((i * 37) % 183) - 78 + p * 14,
        282 - 4 * Math.sin(i) - p * 52,
        1.7,
        1.7,
        'rgba(245,255,255,' + (0.8 - p * 0.8) + ')',
      );
    }
    for (let i = 0; i < 5; i++) {
      let u = time * (0.34 + i * 0.032) + i * 2,
        xx = 720 + i * 149 + 91 * Math.cos(u),
        yy = 520 + 116 * Math.sin(u * 0.81);
      if (phase === 'fight' && i === 1) {
        xx = spotX + 45 * Math.sin(u * 4);
        yy = spotY + 19;
      }
      ctx.save();
      ctx.translate(xx, yy);
      ctx.rotate(Math.atan2(81 * Math.cos(u * 0.81), -94 * Math.sin(u)));
      ctx.scale(1, 0.74);
      ellipse(0, 0, 35, 12, '#021f3b8c');
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-44, -12);
      ctx.lineTo(-40, 0);
      ctx.lineTo(-44, 12);
      ctx.fill();
      ctx.restore();
    }
    if (hero.complete && hero.naturalWidth) {
      const anim = (j) => bank.anims[bank.names[j]];
      let elapsed = Math.max(0, t - t0),
        delay = t - closing,
        j = 0,
        i = Math.floor(time * 8) % 12;
      if (phase === 'cast') {
        j = 1;
        i = Math.min(15, Math.floor(elapsed / 53));
        if (elapsed > 900) $('tip').textContent = 'Linha na água • Aguarde…';
        else ellipse(spotX, spotY, 40 + 10 * Math.sin(time * 8), 14, '#fff4a0', true);
      }
      if (phase === 'fight') {
        j = 2;
        i = Math.floor(elapsed / 100) % 10;
        if (t - pulse < 600) {
          j = 3;
          i = Math.max(0, Math.floor((t - pulse) / 50));
        }
      }
      if (phase === 'finish') {
        j = win ? 4 : 5;
        i = Math.min(11, Math.floor(delay / 78));
      }
      const scale = 1.92,
        baseX = 335,
        baseY = 554;
      ellipse(baseX, baseY, 72, 12, '#48222580');
      let [, sx, sy, w, h, ax, ay] = anim(j).frames[i];
      ctx.drawImage(hero, sx, sy, w, h, baseX - ax * scale, baseY - ay * scale, w * scale, h * scale);
      let [u, v] = bank.tips[j][i],
        tx = baseX + u * scale,
        ty = baseY + v * scale;
      let p =
        j === 1
          ? Math.min(1, Math.max(0, (elapsed - 371) / 520))
          : j === 2 || j === 3
            ? 1
            : j >= 4
              ? Math.max(0, 1 - delay / 615)
              : 0;
      let bx =
        (j === 1 && p > 0 ? 590 : tx + 20 * Math.sin(time * 2)) * (1 - p) + (spotX + Math.sin(time * 5) * 7) * p;
      let by =
        (j === 1 && p > 0 ? 210 : ty + 118) * (1 - p) + (spotY + Math.sin(time * 6) * 6) * p - 360 * p * (1 - p);
      if (j === 4 && i >= 8) {
        bx = 445;
        by = 350 + 6 * Math.sin(time * 10);
      } else {
        if (phase === 'fight') {
          by += Math.sin(time * 17) * 6;
          bx += Math.sin(time * 8) * 18;
        }
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + bx) / 2, (ty + by) / 2 + 19, bx, by);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#fff5d5e8';
        ctx.stroke();
        if (p === 1) {
          let u = (time * 1.8) % 1;
          ellipse(bx, by + 9, 24 + 40 * u, 9 + 13 * u, 'rgba(230,255,255,' + (1 - u) + ')', true);
          ellipse(bx, by + 9, 22, 7, '#b4efffc2', true);
        }
        ellipse(bx, by, 11, 13, '#181e39');
        ellipse(bx, by, 9, 11, '#fffce3');
        ctx.beginPath();
        ctx.arc(bx, by, 9, Math.PI, 2 * Math.PI);
        ctx.fillStyle = '#ff4023';
        ctx.fill();
        line(bx, by - 8, bx, by - 20, '#fa4e28', 5);
      }
      if (j === 1 && elapsed > 890 && elapsed < 1260) {
        let a = (elapsed - 890) / 370;
        for (let k = -4; k <= 4; k++)
          ellipse(bx + k * 21 * a, by - (220 + 80 * Math.cos(k)) * a * (1 - a), 4, 7, '#b9fbff');
      }
      if (phase === 'finish' && win && delay > 100) {
        let im = images[hook.id];
        ctx.save();
        ctx.translate(bx, by + 17);
        ctx.rotate(-1.25 + 0.18 * Math.sin(time * 18));
        ctx.drawImage(im, -24, -36, 128, 72);
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }
  let images = fish.map((f) => {
    let im = new Image();
    im.src = f.img;
    return im;
  });
  document.body.hidden = false;
  idle();
  requestAnimationFrame(frame);
});
