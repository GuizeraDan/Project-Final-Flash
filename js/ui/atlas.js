'use strict';
const $ = (s) => document.querySelector(s),
  cv = $('canvas'),
  c = cv.getContext('2d'),
  nav = [...document.querySelectorAll('#local button')];
const fontes = [praiaKame.imagem];
let zona = 0,
  parado = matchMedia('(prefers-reduced-motion:reduce)').matches,
  seg = 1,
  anterior = 0,
  pronto = false;
let seed = 4573;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  { sin, cos, PI } = Math;
const cenas = [
  [0, 0, 668],
  [145, 20, 374],
  praiaKame.camera,
];
const imagens = fontes.map((url) => {
  const i = new Image();
  i.src = url;
  return i;
});
const ondas = [[], []];
// Camada de mar antes dos reflexos e dos cardumes animados.
function preparar(im, j) {
  const aux = document.createElement('canvas');
  aux.width = 668;
  aux.height = 376;
  const a = aux.getContext('2d');
  a.drawImage(im, 0, 0, 668, 376);
  let pix;
  try {
    pix = a.getImageData(0, 0, 668, 376).data;
  } catch {
    aguas[j] = () => {};
    return;
  }
  // Detecta água na arte para não iluminar pontes, areia, pedras ou plantas.
  function agua(x, y) {
    const i = 4 * (668 * y + x),
      r = pix[i],
      g = pix[i + 1],
      b = pix[i + 2];
    return !(x > 233 && x < 419 && y > 106 && y < 223) && b > 84 && b > r + 30 && b > g * 0.94 && g > 32;
  }
  superficie(j, agua);
  for (let k = 0; k < 5600; k++) {
    let x = 7 + Math.floor(rand() * 653),
      y = Math.floor(rand() * 375);
    if (j && (y < 115 || (y > 305 && x < 112))) continue;
    if (!agua(x, y) || !agua(x - 6, y) || !agua(x + 6, y)) continue;
    ondas[j].push([x, y, rand() * 6.28, rand() * 4 + 1, rand() * 1.3 + 1.2]);
  }
}
function elipse(x, y, w, h, cor) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, PI * 2);
  c.fillStyle = cor;
  c.fill();
}
function onda(x, y, w, h, op, t = 0) {
  c.globalAlpha = op;
  c.strokeStyle = '#cbffff';
  c.lineWidth = 1.1;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, t, t + 4.4);
  c.stroke();
  c.globalAlpha = 1;
}
function mar(t, j) {
  c.lineCap = 'round';
  for (const [x, y, f, w, v] of ondas[j]) {
    const pulso = sin(t * v + f + sin(x * 0.08 + y * 0.15 - t * 1.8)),
      ampl = sin(y * 0.26 + x * 0.05 + t * 2);
    if (pulso < 0.28) continue;
    const u = x + ampl * 3,
      b = y + sin(t * 2 + f) * 1.25;
    c.globalAlpha = (pulso - 0.28) ** 2 * (j ? 0.53 : 0.69);
    c.fillStyle = ampl > 0 ? '#adffff' : '#37cfee';
    c.fillRect(u - w * 0.65, b, w * (0.8 + ampl * 0.4), 0.7);
    if (pulso > 0.966 && w > 4) {
      c.fillStyle = '#fff';
      c.fillRect(u - 1, b - 0.3, 2, 1);
      c.fillRect(u - 0.25, b - 1.5, 0.55, 3);
    }
  }
  c.globalAlpha = 1;
  // Onda que se desfaz na margem, em segmentos defasados.
  const costa = [
    [89, 234],
    [122, 246],
    [147, 272],
    [202, 281],
    [259, 294],
    [322, 308],
    [368, 296],
    [413, 297],
    [446, 281],
    [479, 275],
    [520, 254],
    [554, 224],
  ];
  for (let k = 1; k < costa.length; k++) {
    const [x, y] = costa[k - 1],
      [u, v] = costa[k];
    for (let i = 0; i < 18; i++) {
      const a = i / 18,
        s = k + a,
        p = (t * 0.32 + 1 + 0.09 * sin(s * 2)) % 1;
      let X = x + (u - x) * a,
        Y = y + (v - y) * a + (1 - p) * (j ? 11 : 7) + sin(s * 12 + t) * 0.9;

      c.globalAlpha = sin(p * PI) ** 2 * (0.52 + 0.4 * sin(s * 17 + t));
      c.fillStyle = '#e4ffff';
      c.fillRect(X, Y, 1.7, 0.82);
    }
  }
  c.globalAlpha = 1;
}
// Superfície com trens de ondas independentes, brilho nas cristas e sombra nos vales.
const aguas = [];
function superficie(j, agua) {
  const tela = document.createElement('canvas');
  tela.width = 668;
  tela.height = 376;
  const g = tela.getContext('2d'),
    im = g.createImageData(668, 376),
    px = im.data,
    pontos = [];
  for (let y = 1; y < 375; y++)
    for (let x = 1; x < 667; x++) {
      if (!agua(x, y) || !agua(x, y + 1) || !agua(x + 1, y)) continue;
      if (j && (y < 115 || (y > 305 && x < 112))) continue;
      let d = j ? Math.hypot(x - 440, (y - 114) * 3) : 999;
      pontos.push([
        4 * (y * 668 + x),
        x * 0.094 + y * 0.43 + sin(x * 0.023 + y * 0.15) * 1.9,
        y * 0.68 - x * 0.03 + sin(y * 0.2 + x * 0.05),
        x * 0.045 + y * 0.14,
        d < (j ? 206 : 70) ? d * (j ? 0.22 : 0.61) : 0,
      ]);
    }
  aguas[j] = (t) => {
    for (let k = 0; k < pontos.length; k++) {
      const [i, a, b, d, r] = pontos[k],
        v =
          sin(a - t * 3.2 + sin(d + t * 0.97)) +
          0.65 * sin(b - t * 4.7) +
          0.46 * sin(d + t * 2) +
          (r ? 0.9 * cos(r - t * 6) : 0);
      const sol = v > 1.52;
      px[i] = sol ? 198 : 5;
      px[i + 1] = sol ? 255 : v > 0 ? 185 : 45;
      px[i + 2] = sol ? 255 : v > 0 ? 245 : 93;
      px[i + 3] = Math.min(152, Math.abs(v) * (sol ? 48 : 28));
    }
    g.putImageData(im, 0, 0);
    c.drawImage(tela, 0, 0);
  };
}
function cardume(t, cx, cy, rx, ry, n, esc, vel, cor) {
  for (let k = 0; k < n; k++) {
    let a = t * vel - k * 0.34 + cx,
      h = sin(a),
      d = cos(a);
    const x = cx + rx * h + sin(k * 7) * 2,
      y = cy + ry * sin(a * 2) * 0.63 + ry * sin(k * 4) * 0.45;
    const vx = vel * rx * d,
      vy = vel * 1.26 * ry * cos(2 * a);
    const rumo = Math.atan2(vy, vx);
    const f = t * (7.8 + k * 0.52) + k * 3.3,
      batida = sin(f),
      prof = 0.5 + 0.5 * sin(a + k);
    c.save();
    c.translate(x, y);
    c.rotate(rumo);
    c.scale(esc * (1 - 0.23 * prof), esc * 0.68);
    c.globalAlpha = 0.22;
    elipse(-1, 3, 8, 2.7, '#00122d');
    c.globalAlpha = 0.92 - prof * 0.32;
    // Corpo articulado e cauda bifurcada.
    c.fillStyle = '#052e43';
    c.beginPath();
    c.moveTo(-4, 0);
    c.lineTo(-12, batida * 3 - 3);
    c.lineTo(-10, batida * 3);
    c.lineTo(-12, batida * 3 + 3);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(8, 0);
    c.bezierCurveTo(5, -4.4, -0.5, -3.5, -8, batida * 1.6);
    c.bezierCurveTo(0, 3.4, 5, 4.4, 8, 0);
    c.fill();
    c.fillStyle = k % 3 === 0 ? cor : '#63e3de';
    c.beginPath();
    c.moveTo(6, 0);
    c.quadraticCurveTo(1, -3.9, -6, batida);
    c.quadraticCurveTo(2, 0.7, 6, 0);
    c.fill();
    elipse(4.6, -0.45, 0.7, 0.7, '#072333');
    c.restore();
  }
}
function peixes(t) {
  cardume(t, 72, 130, 44, 16, 4, 0.91, -0.53, '#ffeb9d');
  cardume(t, 525, 334, 64, 15, 5, 0.92, 0.45, '#ffae5f');
  cardume(t, 598, 143, 34, 19, 3, 1.05, -0.74, '#fffbc0');
  cardume(t, 143, 325, 59, 14, 4, 0.84, 0.59, '#ffbb65');
}
function passaros(t) {
  for (let i = 0; i < 4; i++) {
    const x = ((t * 24 + 37) % 860) - 105 - i * 14,
      y = 99 + 31 * sin(t * 0.31) + i * 6 + sin(i * 3 + t) * 5;
    const batida = sin(t * 8 + i) * 2.8 - 1.5;
    for (let h = 0; h < 2; h++) {
      c.strokeStyle = h ? '#fffcea' : '#07244266';
      c.lineWidth = h ? 1.3 : 1.8;
      c.beginPath();
      const b = y + (h ? 0 : 5);
      c.moveTo(x - 5, b + batida);
      c.quadraticCurveTo(x - 2, b - 2, x, b + 0.5);
      c.quadraticCurveTo(x + 2, b - 2, x + 5, b + batida);
      c.stroke();
    }
  }
}
function desenhar() {
  if (!pronto) return;
  if (V(atual) === 'cidade') {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(atlas, 234, 203, 591, 332.6, 0, 0, 1672, 941);
    return;
  }
  const [x, y, w] = cenas[zona],
    s = cv.width / w;
  c.setTransform(s, 0, 0, s, -s * x, -s * y);
  c.drawImage(imagens[0], 0, 0, 668, 376.1);
  aguas[0](seg);
  peixes(seg);
  mar(seg, 0);
  passaros(seg);
}
let canal,
  config = {};
function ajustar() {
  const lugar =
    tela === 'ilha' && V(atual) === 'ilha'
      ? 'ilha'
      : tela === 'voo'
        ? 'voo'
        : tela === 'ilha' && V(atual) === 'torre'
          ? 'ceu'
          : 'mundo';
  canal?.postMessage({ lugar });
  // atividade do lugar onde o jogador está: pesca (🎣) ou luta/história (botão da missão)
  const parado = tela === 'ilha' || (tela === 'mundo' && atual === alvo);
  $('#pescar').hidden = !parado || atv(atual).tipo !== 'pesca';
  $('#missao').hidden = !parado || !temAcao(atual);
  if (temAcao(atual)) $('#missao').textContent = atv(atual).botao || 'Seguir ▶';
}
window.addEventListener('message', (e) => {
  if (e.source !== parent || !e.ports[0] || canal) return;
  canal = e.ports[0];
  config = e.data;
  canal.onmessage = ({ data }) => {
    pausa = data.pausa;
  };
  for (const d of config.dupla) {
    d.im = d.src.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });
    dupla.push(d);
  }
  // 16/12: os lugares vêm do mapa do editor (destinos do data/mapas/mundo.json)
  if (Array.isArray(config.lugares) && config.lugares.length) {
    loc = config.lugares.map((l) => [l.nome, l.x, l.y, l.texto || '', l.lado || 1, l.vista || null, l.atividade || {}]);
    encherLista();
    atual = Math.max(0, Math.min(loc.length - 1, config.inicio || 0));
    const m = loc.findIndex((l, i) => ehMissao(i));   // o destino marcado ao abrir é o da missão
    alvo = m >= 0 ? m : atual;
  }
  iniciarAtlas();
  $('#sair').onclick = () => canal.postMessage({ sair: true });
  $('#sair').hidden = true;   // 16/12: sem "← História" (pedido do usuário); no teste do Estúdio sai pelo ✕ ou Esc
  $('#pescar').onclick = () => canal.postMessage({ pescar: atual });
  $('#missao').onclick = () => canal.postMessage({ acao: atual });
  ajustar();
});
const atlas = new Image();
atlas.src = 'assets/img/atlas/terra.png';
const dupla = [];
let pausa = false;
function nuvem(X, Y, s, op) {
  c.save();
  c.translate(X, Y);
  c.scale(s, s);
  c.globalAlpha = op;
  const g = c.createLinearGradient(0, -86, 0, 20);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.65, '#e9fdff');
  g.addColorStop(1, '#97d4ff');
  c.beginPath();
  c.moveTo(-250, 6);
  c.bezierCurveTo(-209, 4, -189, -11, -151, -6);
  c.bezierCurveTo(-144, -28, -108, -30, -83, -21);
  c.bezierCurveTo(-75, -53, -41, -60, -25, -45);
  c.bezierCurveTo(0, -123, 84, -86, 80, -43);
  c.bezierCurveTo(97, -54, 131, -37, 133, -16);
  c.bezierCurveTo(170, -17, 176, 3, 235, 3);
  c.quadraticCurveTo(112, 15, 19, 11);
  c.quadraticCurveTo(-91, 24, -250, 6);
  c.fillStyle = g;
  c.fill();
  c.restore();
}
const baseK = new Image();
baseK.src = 'assets/img/atlas/base.png';
let subida = 0;
function topo(x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const cont = '#312634',
    dourado = '#f7b54c';
  function grad(stops) {
    let g = c.createLinearGradient(-126, 0, 126, 0);
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
    return g;
  }
  const luz = grad(['#d9953d', '#fff7bb', '#fff3a2', '#e9ad52', '#a26844', '#74414a']),
    pedra = grad(['#aaa4a1', '#fffde8', '#fff7da', '#ded2b0', '#93a1aa', '#645664']),
    teto = grad(['#eaf2ff', '#ffffff', '#fffdec', '#e3eaff', '#bcc4e6', '#8290ad']);
  function forma(path, col, b = 2) {
    let z = new Path2D(path);
    c.fillStyle = col;
    c.fill(z);
    c.lineWidth = b;
    c.strokeStyle = cont;
    if (b) c.stroke(z);
  }
  function linha(path, col, b = 1) {
    c.lineWidth = b;
    c.strokeStyle = col;
    c.stroke(new Path2D(path));
  }
  function oval(x, y, a, b, col, borda = 1) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    if (borda) {
      c.strokeStyle = cont;
      c.lineWidth = borda;
      c.stroke();
    }
  }
  forma('M-11 95 L-12 86 Q-25 80 -24 66 L24 66 Q25 80 12 86 L11 95Z', luz);
  for (let i = -3; i < 4; i++) linha('M' + i * 5 + ' 70 L' + i * 3 + ' 85', cont);
  oval(0, 89, 13, 3, pedra);
  oval(0, -15, 118, 19, '#28253b', 2);
  forma('M-88 3 C-71 -43 72 -43 88 3 Z', pedra);
  for (let i = -4; i <= 4; i++) linha('M' + i * 9 + ' -27 Q' + i * 17 + ' -15 ' + i * 19 + ' 4', '#84614d');
  for (let i = -2; i <= 2; i++) {
    let X = i * 48,
      Y = -31 + i * i * 3;
    c.save();
    c.translate(X, Y);
    c.fillStyle = '#ecb859';
    c.fillRect(-3, 0, 6, 46);
    c.strokeStyle = cont;
    c.lineWidth = 1;
    c.strokeRect(-3, 0, 6, 46);
    for (let y of [2, 6, 11, 25, 32]) oval(0, y, 4, 1.8, '#ffe8a4');
    c.restore();
  }
  forma('M-118 -15 C-114 -54 -57 -84 0 -84 C57 -84 114 -54 118 -15 Q0 -51 -118 -15Z', teto, 2.5);
  for (let i = -6; i <= 6; i++)
    linha('M' + i * 1.7 + ' -83 Q' + i * 12 + ' -73 ' + i * 16 + ' -40', '#15536b', 1.2);
  forma('M-110 -37 Q0 -74 110 -37 L118 -15 Q0 -51 -118 -15Z', luz);
  for (let i = -10; i <= 10; i++) {
    let X = i * 10,
      Y = -41 + X * X * 0.0014;
    linha('M' + (X - 5) + ' ' + (Y + 4) + ' l5 -9 l5 9Z', '#86432e', 1.2);
    oval(X, Y - 9, 1.2, 1.2, '#fff3a4', 0.5);
  }
  forma('M-11 -83 Q-4 -87 -7 -96 L7 -96 Q4 -87 11 -83Z', luz);
  oval(0, -96, 12, 8, luz, 1.8);
  oval(-4, -99, 4, 2, '#fff8bf', 0);
  forma('M-117 15 Q0 -24 117 15 C96 88 -96 88 -117 15Z', pedra, 2.5);
  forma('M-91 50 Q0 25 91 50 Q0 104 -91 50Z', luz, 1.5);
  for (let k = -8; k <= 8; k++)
    linha('M' + k * 10 + ' ' + (39 + k * k * 0.16) + ' L' + k * 4 + ' 72', '#996242', 1);
  oval(0, 68, 33, 7, pedra);
  oval(0, 73, 23, 5, luz);
  for (const [X, Y, A, w] of [
    [-30, 23, -0.085, 40],
    [70, 29, 0.21, 32],
  ]) {
    c.save();
    c.translate(X, Y);
    c.rotate(A);
    c.beginPath();
    c.roundRect(-w, -7, w * 2, 14, 8);
    c.fillStyle = '#142838';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#897565';
    c.stroke();
    c.restore();
  }
  for (let k = -12; k <= 12; k++) {
    let X = k * 9.5;
    linha('M' + X + ' ' + (-4 + X * X * 0.00143) + ' v-6', cont, 1.4);
  }
  linha('M-117 9 Q0 -30 117 9', cont, 2.2);
  linha('M-117 12 Q0 -27 117 12', '#ffe698', 2.4);
  forma('M-94 48 v-13 q5 -12 10 0 v11Z', '#302839', 1);
  forma('M-89 43 l-38 -26 -7 3 37 28Z', pedra, 1.3);
  c.restore();
}
function pilar(x, y, fim, w) {
  c.save();
  c.imageSmoothingEnabled = false;
  const passo = w * 4;
  for (let Y = y; Y < fim; Y += passo) {
    let h = Math.min(passo, fim - Y);
    c.drawImage(baseK, 355, 7, 26, (104 * h) / passo, x - w / 2, Y, w, h + 0.4);
  }
  c.restore();
}
const torreArt = new Image(),
  temploArt = new Image();
torreArt.src = 'assets/img/atlas/karin.png';
temploArt.src = 'assets/img/atlas/templo.png';
let limite = 5;
function etapa() {
  const fim = subida >= limite,
    alto = limite === 10;
  $('#subir').textContent = !fim ? 'Pular subida' : alto ? 'Voltar à torre' : 'Subir ao templo ↑';
  $('#replay').hidden = !fim;
  $('h2').textContent = alto ? 'Kami’s Lookout' : 'Torre de Karin';
  $('#tag').textContent = alto ? 'Palácio de Kami-Sama' : 'Terra Sagrada de Karin';
  $('#txt').textContent = !fim
    ? 'Goku e Piccolo estão subindo.'
    : alto
      ? 'O pátio do templo fica acima das nuvens.'
      : 'Siga o Bastão Mágico até o palácio de Kami-Sama.';
}
function saltar() {
  if (subida < limite) subida = limite;
  else if (limite === 5) limite = 10;
  else subida = limite = 5;
  etapa();
}
function santuario() {
  const alto = subida > 5,
    t = alto ? subida - 5 : subida;
  const sat = (v) => Math.min(1, Math.max(0, v)),
    p = sat((t - 0.35) / 4),
    u = p * p * (3 - 2 * p);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const mostrar = (im) => {
    c.imageSmoothingEnabled = true;
    c.drawImage(im, 0, 0, W, H);
  };
  if (t < 4.5) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, alto ? '#042684' : '#125ac3');
    g.addColorStop(1, alto ? '#48abff' : '#c3f7fb');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const X = alto ? 836 : 1190 - u * 354,
      y = 262 + u * 4100;
    if (!alto) {
      c.drawImage(baseK, 0, 0, 512, 512, X - 1200, y - 880, 1672, 1672);
      pilar(X, y - 4520, y - 856, 85);
    } else {
      c.fillStyle = '#871537';
      c.fillRect(X - 6, 0, 12, H);
      c.fillStyle = '#ff6356';
      c.fillRect(X - 4, 0, 4, H);
    }
    for (let i = 0; i < 40; i++) {
      const x = ((i * 793 + seg * 20) % 2120) - 220,
        b = ((i * 317 + u * (1650 + 670 * (i % 4))) % 1600) - 330;
      const mist = c.createRadialGradient(x, b, 0, x, b, 280);
      mist.addColorStop(0, '#ffffffae');
      mist.addColorStop(1, '#ffffff00');
      c.fillStyle = mist;
      c.globalAlpha = sat(p * 10);
      c.fillRect(x - 280, b - 280, 560, 560);
    }
    c.globalAlpha = sat(p * 12) * sat((1 - p) * 6);
    for (let i = 0; i < 48; i++) {
      c.fillStyle = '#ffffff73';
      c.fillRect((i * 137) % W, ((i * 421 + u * 6500) % 1200) - 190, 2, 30 + 90 * (i % 3));
    }
    dash(0, X - 215, 880 - 650 * u, 2, -PI / 2, 1, sat(4 * sin(p * PI)));
    dash(1, X + 185, 980 - 630 * u, 1.92, -PI / 2, 1, sat(4 * sin(p * PI)));
    if (alto && t < 1) {
      c.globalAlpha = sat(1.9 - t * 2);
      mostrar(torreArt);
    }
  }
  if (t >= 3.6) {
    c.globalAlpha = sat((t - 3.6) / 0.9);
    mostrar(alto ? temploArt : torreArt);
  }
  c.globalAlpha = sat(1 - Math.abs(t - 4.05) / 0.55) * 0.93;
  c.fillStyle = '#f5fcff';
  c.fillRect(0, 0, W, H);
  c.restore();
}
// Lugares: [nome, x, y, texto, lado do nome (1 embaixo, -1 em cima), vista ao pousar ('ilha'|'cidade'|'torre'), atividade].
// 16/12: vêm do mapa do editor (data/mapas/mundo.json → config.lugares); esta lista é a reserva.
let loc = [
  ['Kame House', 1382, 740, 'A casa do Mestre Kame numa pequena ilha dos mares do sul.', 1, 'ilha'],
  ['Chegada de Raditz', 1363, 225, 'A cápsula caiu nas pastagens a oeste da Cidade do Leste.', -1],
  ['Monte Paozu', 1224, 470, 'A família Son vive nas montanhas do Distrito Leste 439.', 1],
  ['Cidade do Oeste', 514, 380, 'Sede da Corporação Cápsula e casa de Bulma.', 1, 'cidade'],
  ['Cidade Central', 766, 257, 'O Castelo do Rei fica na maior cidade da Terra.', -1],
  ['Torre de Karin', 246, 413, 'Bora e Upa guardam a clareira. Voe até lá para ver a subida.', 1, 'torre'],
  ['Ilha Papaya', 730, 768, 'O templo do torneio ainda tem as marcas da luta entre Goku e Piccolo.', 1],
  [
    'Região de Frypan',
    1026,
    535,
    'Antigo local da montanha que o Mestre Kame destruiu ao apagar o incêndio.',
    1,
  ],
  ['Planalto de Yunzabit', 325, 63, 'No extremo noroeste, os ventos varrem um planalto rochoso e desolado.', 1],
  ['Cidade do Leste', 1572, 293, 'A metrópole oriental ainda está intacta nesta fase da história.', 1],
  ['Deserto Diablo', 743, 370, 'Árvores em forma de cogumelo marcam o antigo território de Yamcha e Pual.', 1],
];
let atual = 0,
  alvo = 5,
  tela = 'ilha',
  voo = 0,
  tempo = 0,
  ult = 0;
const W = 1672,
  H = 941,
  sel = $('select'),
  azul = '#07182e',
  ouro = '#ffd051';
const V = (i) => loc[i] && loc[i][5],
  atv = (i) => (loc[i] && loc[i][6]) || {},
  ehMissao = (i) => ['luta', 'historia'].includes(atv(i).tipo),
  temAcao = (i) => ehMissao(i) || atv(i).tipo === 'mapa';   // 16/12: "mapa" = entrar no mapa do lugar (ex.: Kame House)
function encherLista() {
  sel.length = 0;
  loc.forEach(([nome], i) => sel.add(new Option(nome, i)));
}
encherLista();
function rotulo() {
  const local = tela === 'ilha',
    via = tela === 'voo',
    aqui = atual === alvo;
  $('#world').hidden = local || via;
  $('#local').hidden = !local || atual !== 0;
  $('#skip').hidden = !via;
  $('#map').setAttribute('aria-pressed', tela === 'mundo');
  $('#back').hidden = true;
  $('#subir').hidden = !local || atual !== 5;
  $('#home').hidden = !V(atual);
  $('#home').textContent = V(atual) === 'torre' ? 'Ver torre' : V(atual) === 'cidade' ? 'Ver cidade' : 'Ver ilha';
  sel.value = alvo;
  $('#go').disabled = aqui && !V(atual);
  $('#home').hidden = !V(atual) || atv(atual).tipo === 'mapa';   // lugar com mapa próprio: o "Entrar ▶" já leva para dentro
  $('#go').textContent = aqui
    ? atv(atual).tipo === 'mapa'
      ? 'Entrar ▶'
      : V(atual) === 'ilha'
      ? 'Ver ilha'
      : V(atual) === 'torre'
        ? 'Ver torre'
        : V(atual) === 'cidade'
          ? 'Corp. Cápsula'
          : 'Você está aqui'
    : 'Voar ▶';
  $('#tag').textContent = local
    ? V(atual) === 'torre'
      ? 'Terra Sagrada de Karin'
      : V(atual) === 'cidade'
        ? 'Cidade do Oeste'
        : 'Ilha do Mestre'
    : via
      ? 'Em voo'
      : aqui
        ? 'Local atual'
        : ehMissao(alvo)
          ? 'Missão principal'
          : 'Rota livre';
  $('h2').textContent = local
    ? V(atual) === 'torre'
      ? 'Torre de Karin'
      : V(atual) === 'cidade'
        ? 'Corporação Cápsula'
        : 'Ilha do Mestre'
    : loc[alvo][0];
  $('#txt').textContent =
    local && V(atual) === 'ilha'
      ? atv(atual).tipo === 'pesca'
        ? 'Pesque na praia ou escolha um destino no mapa-múndi.'
        : atv(atual).tipo === 'mapa'
          ? 'Entre para andar pela ilha, ou abra o mapa-múndi para viajar.'
          : 'Abra o mapa-múndi para viajar.'
      : local
        ? V(atual) === 'torre'
          ? 'O palácio de Kami-Sama fica ainda mais alto, acima da torre.'
          : 'Volte ao mapa-múndi para escolher o próximo destino.'
        : via
          ? 'Partida de ' + loc[atual][0]
          : aqui && temAcao(atual) && atv(atual).texto
            ? atv(atual).texto
            : loc[alvo][3];
  $('#replay').hidden = true;
  if (local && V(atual) === 'torre') etapa();
}
function mundo() {
  if (tela === 'voo') return;
  tela = 'mundo';
  zona = 0;
  ajustar();
  rotulo();
}
function ilha(i) {
  // 16/12 (pedido do usuário): lugar com mapa próprio (ex.: Kame House) entra direto no mapa — sem a vista parada com botão
  if (tela !== 'voo' && atv(atual).tipo === 'mapa' && canal) { tela = 'mundo'; canal.postMessage({ acao: atual }); return; }
  if (tela === 'voo' || !V(atual)) return;
  limite = 5;
  subida = -0.65;
  tela = 'ilha';
  zona = 0; // 16/12: só a vista da ilha (Casa e Praia saíram a pedido do usuário)
  nav.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  ajustar();
  rotulo();
}
function partir() {
  if (tela !== 'mundo') return;
  if (alvo === atual) {
    if (!!V(atual)) ilha(0);
    return;
  }
  voo = 0;
  tela = 'voo';
  rotulo();
  ajustar();
}
function pousar() {
  atual = alvo;
  tela = 'mundo';
  if (!!V(atual)) ilha(0);
  else {
    ajustar();
    rotulo();
  }
}
function camera(p) {
  const a = loc[atual],
    b = loc[alvo],
    u = p * p * (3 - 2 * p),
    curva = sin(u * PI),
    dx = b[1] - a[1],
    dy = b[2] - a[2],
    L = Math.hypot(dx, dy) || 1;
  return [
    a[1] + dx * u + (dy / L) * curva * Math.min(12, L * 0.014),
    a[2] + dy * u - (dx / L) * curva * Math.min(12, L * 0.014),
  ];
}
function marca(l, i) {
  const [nome, x, y, , lado] = l,
    sel = i === alvo,
    orig = i === atual;
  const borda = sel ? ouro : orig ? '#77fff0' : '#9fb8d5',
    larg = largura(l);
  const X = Math.max(larg / 2 + 12, Math.min(W - 12 - larg / 2, x)),
    Y = y + lado * (V(i) === 'cidade' ? 123 : 71);
  c.save();
  c.font = '26px FF';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 2;
  c.strokeStyle = borda;
  c.fillStyle = sel ? ouro : '#06142be8';
  c.beginPath();
  c.roundRect(X - larg / 2, Y - 21, larg, 42, 7);
  c.fill();
  c.stroke();
  c.fillStyle = sel ? azul : orig ? '#85fff1' : '#fff';
  c.fillText(nome, X, Y + 2);
  if (sel || orig) {
    c.strokeStyle = borda;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(x, y + 16, 41 + 4 * sin(tempo * 3), 15, 0, 0, 2 * PI);
    c.stroke();
    c.translate(x, V(i) === 'torre' ? 175 + 5 * sin(tempo * 4) : y - 34 + 5 * sin(tempo * 4));
    c.rotate(PI / 4);
    c.fillStyle = borda;
    c.strokeStyle = azul;
    c.fillRect(-11, -11, 22, 22);
    c.strokeRect(-11, -11, 22, 22);
  }
  c.restore();
}
function largura(l) {
  c.save();
  c.font = '26px FF';
  let w = c.measureText(l[0]).width + 32;
  c.restore();
  return w;
}
function ator(i, x, y, s, dir, ang, acao) {
  const d = dupla[i],
    f = d.frames,
    [k, sx, sy, w, h, ax, ay] = f[Math.floor(tempo * d.fps) % f.length];
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale((d.inverter ? -1 : 1) * dir * s, s);
  c.imageSmoothingEnabled = false;
  if (d.im[k]?.naturalWidth) c.drawImage(d.im[k], sx, sy, w, h, -ax, -ay, w, h);
  c.restore();
}
function dash(i, x, y, s, ang, dir, vel) {
  s *= (config.escala ?? 100) / 100;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale(s, s);
  const len = ((i ? 205 : 245) * vel * (config.rastro ?? 100)) / 100,
    half = i ? 10 : 15;
  if (len > 1) {
    c.save();
    c.globalAlpha *= vel;
    c.translate(-25, -dir * 17);
    const grad = c.createLinearGradient(-len, 0, 0, 0);
    grad.addColorStop(0, '#c6ddff00');
    grad.addColorStop(0.5, '#dadfff61');
    grad.addColorStop(1, '#fcfcffff');
    c.fillStyle = grad;
    for (let k = -2; k <= 2; k++) {
      const h = half * (1 + 0.07 * sin(tempo * 19 + k)),
        tip = -len * (1 - 0.12 * Math.abs(k) + 0.06 * sin(tempo * 12 + k * 9));
      c.beginPath();
      c.moveTo(0, h * (k - 0.9) * 0.54);
      c.lineTo(tip, k * h * 0.24);
      c.lineTo(0, h * (k + 0.9) * 0.54);
      c.fill();
    }
    for (let k = 0; k < 20; k++) {
      const q = (tempo * 2.5 + k * 0.173) % 1;
      c.fillStyle = 'rgba(244,249,255,' + 0.95 * (1 - q) + ')';
      c.fillRect(-len * q - 18, Math.sin(k * 47) * half * 1.42, Math.min(14 + q * 43, len * q), 1 + (k % 2));
    }
    c.restore();
  }
  ator(i, 0, 0, 1, dir, dir * 0.1 + (dir < 0 ? PI : 0), 'Dash');
  c.restore();
}
function planeta() {
  const via = tela === 'voo',
    p = Math.min(1, voo / 4.6),
    [x, y] = camera(p),
    a = sin(PI * p),
    z = via ? 1 + 1.48 * Math.pow(a, 0.72) : 1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  c.save();
  const tx = Math.min(0, Math.max(W * (1 - z), W / 2 - x * z)),
    ty = Math.min(0, Math.max(H * (1 - z), H / 2 - y * z));
  c.translate(tx, ty);
  c.scale(z, z);
  c.drawImage(atlas, 0, 0, W, H);
  // Torre e clareira
  c.fillStyle = '#51452288';
  c.beginPath();
  c.ellipse(256, 413, 18, 4, 0.25, 0, 2 * PI);
  c.fill();
  pilar(246, 253, 413, 11);
  topo(246, 228, 0.34);
  for (let k = 0; k < 5; k++) {
    c.globalAlpha = 0.4;
    elipse(230 + k * 10 + 15 * sin(tempo * 0.4), 284 + 4 * sin(k * 3), 14, 6, '#fffeeb');
  }
  c.globalAlpha = 1;

  for (let i = 0; i < 72; i++) {
    let X = 400 + ((i * 163) % 1220),
      Y = 815 + ((i * 43) % 122),
      l = sin(tempo * 2 + i * 1.3);
    if (l > 0.7 && !(X < 1010 && Y < 875)) {
      c.fillStyle = '#b6ffff99';
      c.fillRect(X, Y, l * 8, 2);
    }
  }
  if (!via) {
    if (atual !== alvo) {
      c.save();
      c.setLineDash([7, 12]);
      c.lineCap = 'round';
      c.lineDashOffset = -tempo * 32;
      c.beginPath();
      for (let i = 0; i <= 100; i++) c.lineTo(...camera(i / 100));
      c.strokeStyle = '#091632ab';
      c.lineWidth = 8;
      c.stroke();
      c.strokeStyle = ouro;
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }
    loc.forEach(marca);
  } else {
    const [xx, yy] = camera(Math.min(1, p + 0.005)),
      [bx, by] = camera(Math.max(0, p - 0.005)),
      ang = Math.atan2(yy - by, xx - bx),
      dir = loc[alvo][1] < loc[atual][1] ? -1 : 1;
    for (let i = 1; i >= 0; i--) {
      const X = x - i * 61 * cos(ang) + i * 50 * sin(ang),
        Y = y - i * 61 * sin(ang) - i * 50 * cos(ang);
      dash(i, X, Y, 0.84, ang, dir, Math.min(1, a * 3.5));
    }
  }
  c.restore();
}
nav.forEach((b, k) => (b.onclick = () => ilha(k)));
$('#map').onclick = () => (tela === 'voo' ? pousar() : mundo());
$('#subir').onclick = saltar;
$('#replay').onclick = () => ilha(0);
$('#back').onclick = mundo;
$('#home').onclick = () => ilha(0);
$('#go').onclick = partir;
$('#skip').onclick = pousar;
sel.onchange = () => {
  alvo = +sel.value;
  rotulo();
};
cv.onclick = (e) => {
  if (tela === 'ilha') {
    if (V(atual) === 'ilha' && atv(atual).tipo === 'pesca') {
      const r = cv.getBoundingClientRect();
      const [x,y,w] = cenas[zona];
      const px = x + (e.clientX-r.left)*w/r.width;
      const py = y + (e.clientY-r.top)*w*941/1672/r.height;
      if (zona === 2 || (px > 280 && px < 551 && py > 222 && py < 300)) {
        $('#pescar').click();
        return;
      }
    }
    if (V(atual) === 'torre') saltar();
    else mundo();
    return;
  }
  if (tela !== 'mundo') return;
  const r = cv.getBoundingClientRect(),
    X = ((e.clientX - r.left) * W) / r.width,
    Y = ((e.clientY - r.top) * H) / r.height;
  const i = loc.findIndex(
    (l, i) =>
      (V(i) === 'torre' && X > 196 && X < 285 && Y > 192 && Y < 428) ||
      (V(i) === 'cidade' && X > 364 && X < 639 && Y > 295 && Y < 480) ||
      Math.hypot(X - l[1], Y - l[2]) < 56 ||
      (Math.abs(X - Math.max(largura(l) / 2 + 12, Math.min(W - 12 - largura(l) / 2, l[1]))) < largura(l) / 2 &&
        Math.abs(Y - l[2] - l[4] * (V(i) === 'cidade' ? 123 : 71)) < 28),
  );
  if (i >= 0) {
    if (alvo === i) partir();
    else {
      alvo = i;
      rotulo();
    }
  }
};
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (config.teste && tela === 'mundo' && canal) return canal.postMessage({ sair: true });   // teste do Estúdio: Esc fecha
    if (tela === 'voo') pousar();
    else mundo();
  }
};
function frame(now) {
  if (!pausa && now - ult > 24) {
    const dt = Math.min(0.08, (now - ult) / 1000);
    ult = now;
    tempo += dt;
    seg += dt;
    if (tela === 'voo') {
      voo += dt;
      if (voo >= 4.6) pousar();
    }
    if (tela === 'ilha' && V(atual) === 'torre') {
      if (subida < limite) {
        subida = Math.min(limite, subida + dt);
        if (subida === limite) etapa();
      }
      santuario();
    } else if (tela === 'ilha') desenhar();
    else planeta();
  }
  requestAnimationFrame(frame);
}
function iniciarAtlas() {
  if (V(atual) && atv(atual).tipo !== 'mapa') ilha(0);   // voltando de um mapa de dentro: abre no globo, não entra de novo
  else mundo();
  Promise.all(
    [...imagens, torreArt, temploArt, baseK, atlas, ...dupla.flatMap((d) => d.im)]
      .map((i) => i.decode().catch(() => null))
      .concat(document.fonts.load('26px FF')),
  ).then(() => {
    imagens.forEach(preparar);
    pronto = true;
    requestAnimationFrame(frame);
  });
}
