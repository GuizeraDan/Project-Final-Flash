// Desenho em pixel (64×36, de frente para a esquerda) dos peixes da praia (pesca, 15/12). Usado por js/ui/pescaria.js.
window.PeixesMar = (function () {
  const W = 64, H = 36, O = '#091528', BR = '#fff9df';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join(''); };

  function tela() {
    const px = Array.from({ length: H }, () => Array(W).fill(null));
    const p = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y][x] = c; };
    const ret = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, c); };
    const linha = (x, y, X, Y, c) => { const n = Math.max(1, Math.abs(X - x), Math.abs(Y - y)); for (let k = 0; k <= n; k++) p(x + (X - x) * k / n, y + (Y - y) * k / n, c); };
    const poli = (c, ...v) => {
      for (let y = 0; y < H; y++) {
        const a = [];
        for (let i = 0; i < v.length; i += 2) { const j = (i + 2) % v.length; if (v[i + 1] > y !== v[j + 1] > y) a.push(v[i] + (y - v[i + 1]) * (v[j] - v[i]) / (v[j + 1] - v[i + 1])); }
        a.sort((m, n) => m - n);
        for (let i = 0; i < a.length; i += 2) for (let x = Math.round(a[i]); x <= Math.round(a[i + 1]); x++) p(x, y, c);
      }
    };
    const disco = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) p(cx + x, cy + y, c); };
    return { px, p, ret, linha, poli, disco };
  }

  // corpo: nariz → fim; alt(u) = meia altura; cores por faixa vertical; padrao(x, j, a) pode trocar a cor
  function corpo(T, o) {
    const { nariz, fim, alt, c, d, onda = () => 0, padrao, meio = 18 } = o;
    const sh = mix(c, O, 0.42), hi = mix(c, BR, 0.5);
    for (let x = nariz; x <= fim; x++) {
      const u = (x - nariz) / (fim - nariz), m = meio + onda(x), r = alt(u);
      for (let j = -Math.floor(r); j <= r; j++) {
        const a = j / Math.max(1, r);
        let col = a < -0.6 ? sh : a < -0.38 ? hi : a < 0.3 ? c : a < 0.66 ? d : mix(d, BR, 0.5);
        if (padrao) col = padrao(x, j, a, u, col) || col;
        T.p(x, m + j, col);
      }
    }
  }
  const oval = (h, frente = 1.2, tras = 0.73) => (u) => h * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * (frente - tras * u) + 1;
  const olho = (T, x, y, grande) => { T.ret(x, y, grande ? 5 : 4, grande ? 5 : 4, O); T.ret(x + 1, y, 2, 2, BR); };
  const cauda = (T, tipo, x, y, c, d, k = 1) => {
    const sh = mix(c, O, 0.42);
    if (tipo === 'garfo') { T.poli(sh, x - 2, y, x + 11 * k, y - 10 * k, x + 8 * k, y, x + 11 * k, y + 10 * k); T.poli(d, x + 1, y, x + 10 * k, y - 8 * k, x + 6 * k, y, x + 10 * k, y + 8 * k); }
    if (tipo === 'lua') { T.poli(sh, x - 2, y, x + 12 * k, y - 12 * k, x + 7 * k, y, x + 12 * k, y + 12 * k); T.poli(c, x, y, x + 11 * k, y - 10 * k, x + 5 * k, y, x + 11 * k, y + 10 * k); }
    if (tipo === 'redonda') { T.disco(x + 5 * k, y, 6 * k, 7 * k, sh); T.disco(x + 5 * k, y, 5 * k, 6 * k, d); }
    if (tipo === 'leque') { T.poli(sh, x - 1, y, x + 9 * k, y - 8 * k, x + 11 * k, y, x + 9 * k, y + 8 * k); T.poli(d, x + 1, y, x + 8 * k, y - 6 * k, x + 9 * k, y, x + 8 * k, y + 6 * k); }
    if (tipo === 'tubarao') { T.poli(sh, x - 2, y, x + 12, y - 13, x + 8, y, x + 9, y + 7); T.poli(c, x, y, x + 10, y - 11, x + 6, y, x + 7, y + 5); }
  };
  const brilho = (T) => { for (const [x, y] of [[3, 5], [59, 4], [57, 31]]) { T.linha(x - 2, y, x + 2, y, BR); T.linha(x, y - 2, x, y + 2, BR); } };
  const contorno = (T) => {
    const n = T.px.map((l) => l.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!T.px[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => T.px[y + b] && T.px[y + b][x + a] && T.px[y + b][x + a] !== BR)) n[y][x] = O;
    T.px = n;
  };

  const ESPECIES = {
    manjuba(T,c,d) {
      cauda(T,'garfo',45,18,c,d);
      T.poli(c,24,16,30,9,33,15);
      corpo(T,{nariz:7,fim:46,alt:oval(4),c,d,padrao:(x,j)=>j===0?BR:null});
      olho(T,11,15);
    },
    gobio(T,c,d) {
      cauda(T,'redonda',44,18,c,d);
      T.poli(d,17,13,21,5,27,14,34,7,42,16);
      T.poli(c,8,22,15,30,26,25);
      corpo(T,{nariz:5,fim:46,alt:oval(8,1.42,1.15),c,d,padrao:(x,j)=>x>18&&j<2&&x%8<3?mix(c,O,.5):null});
      olho(T,10,9,true);
    },
    donzela(T,c,d) {
      cauda(T,'leque',39,18,c,'#ffca26');
      T.poli(d,13,13,22,3,40,8,35,20,41,29,26,29);
      corpo(T,{nariz:9,fim:42,alt:oval(11),c,d,padrao:(x,j)=>x>30&&j<0&&j>-5&&x<36?O:null});
      olho(T,14,13);
    },
    voador(T,c,d) {
      cauda(T,'lua',46,18,c,d);
      T.poli(c,17,17,49,1,39,16);
      corpo(T,{nariz:5,fim:48,alt:oval(5),c,d});
      T.poli(d,18,17,51,26,47,32,29,28);
      for(let i=0;i<3;i++) T.linha(19,18,31+i*8,27+i,c);
      olho(T,9,14);
    },
    borboleta(T,c,d) {
      cauda(T,'redonda',41,18,c,d);
      T.poli(c,17,10,38,2,39,29,20,32);
      corpo(T,{nariz:6,fim:44,alt:oval(13,1.22,.56),c,d,padrao:(x,j)=>[14,26,36].some(v=>Math.abs(x+j*.28-v)<2)?O:null});
      T.disco(34,12,4,4,BR);T.disco(34,12,3,3,O);olho(T,12,14);
    },
    salmonete(T,c,d) {
      cauda(T,'garfo',44,18,c,d);
      T.poli(c,18,13,24,5,29,13,34,7,38,16);
      corpo(T,{nariz:7,fim:46,alt:oval(8),c,d,padrao:(x,j)=>j===-2?'#ffcd39':null});
      T.linha(9,21,2,30,d);T.linha(11,22,7,32,d);olho(T,11,12);
    },
    bonito(T,c,d) {
      cauda(T,'lua',46,18,c,d);
      T.poli(c,15,15,22,4,35,14);
      corpo(T,{nariz:4,fim:48,alt:oval(8),c,d,padrao:(x,j)=>j>0&&x>18&&j%3===1?c:null});
      T.poli(O,16,18,30,23,22,23);olho(T,9,13);
    },
    leao(T,c,d) {
      cauda(T,'leque',40,18,c,d);
      for(let i=0;i<7;i++){
        T.poli(i%2?d:c,14+i*4,15,11+i*6,2+i,20+i*4,15);
        T.linha(18+i*3,19,12+i*6,33-i%2*3,d);
      }
      corpo(T,{nariz:7,fim:44,alt:oval(10),c,d,padrao:(x,j)=>(x+Math.floor(j*.5))%7<2?BR:null});
      olho(T,11,13,true);
    },
    arraia(T,c,d) {
      T.linha(35,18,55,21,c);T.linha(55,21,62,13,c);
      T.poli(c,6,18,28,1,39,18,29,34);
      T.poli(d,9,18,27,6,21,18,28,29);
      corpo(T,{nariz:5,fim:40,alt:oval(6),c,d,padrao:(x,j)=>x%6===0&&j%4===0?BR:null});
      olho(T,10,14);
    },
    veleiro(T,c,d) {
      cauda(T,'lua',48,18,c,d);
      T.poli(c,16,16,23,1,39,3,46,17);
      for(let x=23;x<41;x+=4) T.linha(x,4,x-3,14,d);
      corpo(T,{nariz:13,fim:50,alt:oval(7),c,d,padrao:(x,j)=>j===0?BR:null});
      T.linha(1,16,16,17,d);T.poli(d,24,20,40,30,30,22);olho(T,17,14);
    },
    sardinha(T, c, d) {
      cauda(T, 'garfo', 46, 18, c, d);
      T.poli(mix(c, O, 0.3), 24, 13, 30, 8, 34, 13);
      corpo(T, { nariz: 8, fim: 48, alt: oval(6), c, d, padrao: (x, j) => (j === -1 && x > 18 && x < 44 ? '#3d6f9e' : j === -2 && x % 4 === 0 && x > 18 && x < 44 ? '#2a4f78' : null) });
      olho(T, 12, 14);
    },
    baiacu(T, c, d) {
      cauda(T, 'leque', 41, 18, c, d, 0.8);
      for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; T.linha(26 + 11 * Math.cos(a), 18 + 10 * Math.sin(a), 26 + 15 * Math.cos(a), 18 + 14 * Math.sin(a), mix(d, O, 0.25)); }
      corpo(T, { nariz: 13, fim: 40, alt: (u) => 11 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) + 1, c, d, padrao: (x, j, a) => (a < 0.2 && (x * 7 + j * 13) % 11 === 0 ? mix(c, O, 0.6) : null) });
      olho(T, 17, 13, true); T.ret(13, 19, 3, 2, mix(c, O, 0.5));
    },
    cavala(T, c, d) {
      cauda(T, 'lua', 47, 18, c, d);
      T.poli(mix(c, O, 0.35), 22, 13, 27, 7, 31, 13);
      for (let i = 0; i < 4; i++) T.p(36 + i * 3, 12, mix(c, O, 0.3));
      corpo(T, { nariz: 7, fim: 48, alt: oval(7), c, d, padrao: (x, j, a) => (a < -0.05 && Math.sin(x * 0.7 + j * 1.1) > 0.55 ? mix(c, O, 0.55) : null) });
      olho(T, 11, 14);
    },
    palhaco(T, c, d) {
      cauda(T, 'redonda', 41, 18, c, c);
      T.poli(c, 20, 11, 30, 5, 40, 11);
      T.poli(c, 26, 25, 34, 31, 38, 24);
      corpo(T, { nariz: 10, fim: 43, alt: oval(9, 1.05, 0.35), c, d: c, padrao: (x) => ([17, 18, 19, 28, 29, 30, 38, 39].includes(x) ? ([16, 20, 27, 31, 37, 40].includes(x) ? O : '#fffdf2') : [16, 20, 27, 31, 37, 40].includes(x) ? O : null) });
      olho(T, 12, 14);
    },
    moreia(T, c, d) {
      const onda = (x) => Math.sin(x / 7) * 4;
      for (let x = 10; x < 60; x++) T.p(x, 18 + onda(x) - 6, mix(c, O, 0.2));
      corpo(T, { nariz: 4, fim: 61, alt: (u) => (u < 0.12 ? 3 + u * 20 : 5.4 - u * 3.2), c, d, onda, padrao: (x, j, a) => ((x * 5 + j * 7) % 9 === 0 && a < 0.5 ? mix(c, O, 0.65) : null) });
      T.ret(4, 19, 5, 2, '#3a0f12'); T.p(5, 19, BR); T.p(7, 19, BR); T.p(6, 20, BR);
      olho(T, 8, 13);
    },
    agulha(T, c, d) {
      cauda(T, 'garfo', 50, 18, c, d, 0.7);
      T.poli(mix(c, O, 0.3), 38, 15, 44, 11, 46, 15);
      corpo(T, { nariz: 14, fim: 52, alt: oval(3.4, 1.1, 0.4), c, d });
      T.linha(1, 18, 14, 18, mix(c, O, 0.2)); T.linha(3, 19, 14, 19, d);
      olho(T, 15, 15);
    },
    garoupa(T, c, d) {
      cauda(T, 'redonda', 44, 18, c, d);
      T.poli(mix(c, O, 0.3), 18, 10, 30, 4, 42, 11);
      corpo(T, { nariz: 6, fim: 46, alt: oval(10, 1.05, 0.45), c, d, padrao: (x, j, a) => (a < 0.35 && ((x % 6 === 0 && (j + 20) % 4 === 0) || ((x + 3) % 6 === 0 && (j + 22) % 4 === 0)) ? mix(c, BR, 0.55) : null) });
      T.ret(5, 18, 5, 3, mix(c, O, 0.35)); T.ret(5, 19, 4, 1, '#ffd5b0');
      olho(T, 11, 12);
    },
    espada(T, c, d) {
      cauda(T, 'lua', 49, 18, c, d);
      T.poli(mix(c, O, 0.25), 18, 13, 24, 5, 30, 13);
      corpo(T, { nariz: 15, fim: 51, alt: oval(5.2, 1.2, 0.6), c, d });
      T.linha(0, 17, 15, 16, mix(c, O, 0.15)); T.linha(1, 18, 15, 17, BR);
      olho(T, 17, 14);
    },
    lanterna(T, c, d) {
      cauda(T, 'leque', 42, 19, c, mix(c, '#7dfff3', 0.2), 0.9);
      T.linha(16, 10, 13, 4, mix(c, BR, 0.3)); T.linha(13, 4, 7, 4, mix(c, BR, 0.3));
      T.disco(6, 5, 3, 3, '#7dfff3'); T.p(5, 4, BR);
      corpo(T, { nariz: 8, fim: 44, alt: oval(9, 1.1, 0.5), c, d, meio: 19, padrao: (x, j, a) => (a > 0.1 && x % 5 === 0 && j % 2 === 0 ? '#7dfff3' : null) });
      T.ret(7, 21, 9, 3, '#120818'); for (let x = 8; x < 16; x += 2) { T.p(x, 21, BR); T.p(x + 1, 23, BR); }
      olho(T, 14, 14, true);
    },
    marlim(T, c, d) {
      cauda(T, 'lua', 50, 19, c, d);
      T.poli('#5ad0ff', 16, 13, 20, 1, 34, 3, 42, 13);
      T.linha(22, 4, 26, 12, '#ffe14a'); T.linha(30, 4, 33, 12, '#ffe14a');
      corpo(T, { nariz: 11, fim: 52, alt: oval(7.5, 1.15, 0.6), c, d, meio: 19, padrao: (x, j) => (j === 0 && x % 6 < 3 && x > 18 && x < 48 ? '#ffe14a' : null) });
      T.linha(0, 19, 11, 18, mix(c, O, 0.2)); T.linha(1, 20, 11, 19, d);
      olho(T, 13, 15);
    },
    remo(T, c, d) {
      const onda = (x) => Math.sin(x / 9) * 2.5;
      for (let x = 12; x < 62; x += 1) T.p(x, 18 + onda(x) - 6, x % 3 ? '#e2342f' : '#ff7a5a');
      for (let k = 0; k < 4; k++) T.linha(10, 14, 6 + k * 4, 1 + k * 2, k % 2 ? '#ff7a5a' : '#e2342f');
      corpo(T, { nariz: 5, fim: 62, alt: (u) => (u < 0.1 ? 2 + u * 30 : 5 - u * 3.4), c, d, onda, padrao: (x, j) => ((x + j * 3) % 7 === 0 ? '#4f86c6' : null) });
      olho(T, 7, 15);
    },
    martelo(T, c, d) {
      cauda(T, 'tubarao', 47, 18, c, d);
      T.poli(mix(c, O, 0.3), 24, 12, 31, 2, 35, 12);
      T.poli(mix(c, O, 0.2), 30, 22, 36, 30, 38, 22);
      corpo(T, { nariz: 10, fim: 49, alt: oval(7, 1.15, 0.6), c, d });
      T.ret(4, 10, 7, 17, mix(c, O, 0.15)); T.ret(5, 11, 5, 15, c); T.ret(5, 20, 5, 6, d);
      olho(T, 4, 10); olho(T, 4, 23);
      for (let i = 0; i < 3; i++) T.linha(17 + i * 3, 16, 17 + i * 3, 21, mix(c, O, 0.45));
    },
    serpente(T, c, d) {
      const onda = (x) => Math.sin((x - 8) / 6) * (x - 8) * 0.12;
      for (let x = 14; x < 58; x += 3) T.poli(d, x, 18 + onda(x) - 5, x + 2, 18 + onda(x) - 10, x + 3, 18 + onda(x) - 5);
      cauda(T, 'leque', 55, 18 + onda(55), c, d, 0.8);
      corpo(T, { nariz: 6, fim: 57, alt: (u) => (u < 0.15 ? 3 + u * 22 : 6.4 - u * 3.6), c, d, onda, padrao: (x, j, a) => (a < 0.25 && (x + j) % 4 === 0 ? mix(c, d, 0.55) : null) });
      T.linha(6, 20, 1, 27, d); T.linha(7, 17, 1, 12, d);
      olho(T, 9, 14);
      brilho(T);
    },
    lua(T, c, d) {
      T.poli(mix(c, O, 0.25), 26, 6, 34, -2, 40, 7);
      T.poli(mix(c, O, 0.25), 26, 30, 34, 38, 40, 29);
      for (let y = 6; y <= 30; y += 2) T.p(46 + Math.sin(y) * 1.4, y, mix(d, O, 0.2));
      corpo(T, { nariz: 10, fim: 46, alt: (u) => 13 * Math.sqrt(Math.max(0, 1 - (u * 1.6 - 0.75) ** 2)) + 2, c, d, padrao: (x, j, a) => (a < 0.25 && (x * 2 + j) % 9 === 0 ? mix(c, BR, 0.6) : null) });
      olho(T, 14, 14, true); T.ret(10, 20, 3, 2, mix(c, O, 0.5));
      brilho(T);
    },
    celacanto(T, c, d) {
      cauda(T, 'leque', 46, 18, c, d);
      T.disco(52, 18, 3, 3, mix(c, BR, 0.25));
      T.disco(22, 27, 4, 3, mix(c, O, 0.2)); T.disco(34, 27, 4, 3, mix(c, O, 0.2)); T.disco(30, 9, 4, 3, mix(c, O, 0.2));
      corpo(T, { nariz: 6, fim: 48, alt: oval(9, 1.08, 0.5), c, d, padrao: (x, j, a) => (a < 0.45 && (x * 5 + j * 3) % 7 === 0 ? '#cfe6ff' : null) });
      olho(T, 10, 13, true);
      brilho(T);
    },
  };

  function desenhar(f, escala = 1) {
    const T = tela();
    ESPECIES[f.forma](T, f.c, f.d);
    contorno(T);
    const cv = document.createElement('canvas'); cv.width = W * escala; cv.height = H * escala;
    const g = cv.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (T.px[y][x]) { g.fillStyle = T.px[y][x]; g.fillRect(x * escala, y * escala, escala, escala); }
    return cv;
  }
  return { desenhar, ESPECIES };
})();
