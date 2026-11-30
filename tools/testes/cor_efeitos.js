// 🎨 FF.Pintura: efeitos cinza do Beyond Jump pintados (brilho/tingir) + o matiz antigo; grava /tmp/cor_efeitos.png
const fs = require('fs');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '../..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/index.html');
  await p.waitForFunction(() => window.FF && FF.Assets && FF.Pintura, null, { timeout: 30000 });
  const r = await p.evaluate(async () => {
    const set = await FF.Assets.loadSprite('bjus_goku_efeitos');
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; document.body.innerHTML = ''; document.body.appendChild(cv);
    const x = cv.getContext('2d'); x.fillStyle = '#203040'; x.fillRect(0, 0, 1280, 720);
    const anims = ['Acao_7615', 'Acao_1360', 'Acao_3040'], linhas = [null, { cor: 210, corModo: 'brilho' }, { cor: 280, corModo: 'brilho', corForca: 2 }, { cor: 30, corModo: 'tingir' }, { cor: 26, corModo: 'tingir', corLuz: 32, corSat: 70, corSolido: 3 }];
    const amostra = [];
    linhas.forEach((c, j) => anims.forEach((n, i) => {
      const a = set.def.anims[n], f = a.frames[Math.floor(a.frames.length / 2)];
      const sc = Math.min(130 / f[4], 380 / f[3]) * 0.9;
      const o = FF.Pintura.de(c) || {};
      FF.drawFrame(x, set, set.anim(n).frames[Math.floor(a.frames.length / 2)], 60 + i * 420 + f[5] * sc, 10 + j * 142 + f[6] * sc, sc, false, o);
    }));
    // pixel do meio de cada linha (coluna 1): confere cor
    for (let j = 0; j < linhas.length; j++) {
      const d = x.getImageData(60, 10 + j * 142, 380, 130).data; let r = 0, g = 0, bb = 0, n = 0;
      for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - 0x20) + Math.abs(d[k + 1] - 0x30) + Math.abs(d[k + 2] - 0x40) > 60) { r += d[k]; g += d[k + 1]; bb += d[k + 2]; n++; }
      amostra.push(n ? [Math.round(r / n), Math.round(g / n), Math.round(bb / n)] : null);
    }
    // anim com cor padrão
    set.def.anims.Acao_7615.cor = 0;
    return { amostra, padrao: FF.Pintura.de(null, set.def.anims.Acao_7615), antigo: FF.Pintura.de({ cor: 50 }) };
  });
  await p.screenshot({ path: '/tmp/cor_efeitos.png' });
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ok = false; };
  const [cinza, azul, roxo, laranja] = r.amostra;
  t(cinza && Math.abs(cinza[0] - cinza[2]) < 25, 'sem cor: continua cinza ' + cinza);
  t(azul && azul[2] > azul[0] + 30, 'brilho azul (210°) ' + azul);
  t(roxo && roxo[0] > roxo[1] + 30 && roxo[2] > roxo[1] + 30, 'brilho roxo forte ' + roxo);
  t(laranja && laranja[0] > laranja[2] + 30, 'tingir laranja ' + laranja);
  t(r.padrao && r.padrao.pintar && r.padrao.pintar.modo === 'brilho', 'cor padrão da animação vale sem cor no clipe');
  t(r.antigo && r.antigo.filtro, 'clipe antigo (cor sem modo) continua com o matiz');
  const marrom = r.amostra[4];
  t(marrom && marrom[0] > marrom[2] + 20 && marrom[0] < 200, 'marrom (claro/escuro 32, saturação 70, mais sólido 3×) ' + marrom);
  t(!erros.length, 'sem erros ' + erros.join(' | '));
  await b.close();
  process.exit(ok ? 0 : 1);
})();
