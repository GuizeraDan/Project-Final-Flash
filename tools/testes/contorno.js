// 🖊 Contorno (FF.Pintura.contorno: sólido / brilho / duplo) e 🎨 detalhes internos da cor (corDetalhe); grava /tmp/contorno.png
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '../..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/index.html');
  await p.waitForFunction(() => window.FF && FF.Assets && FF.Pintura && FF.Pintura.contorno, null, { timeout: 30000 });
  const r = await p.evaluate(async () => {
    const goku = await FF.Assets.loadSprite('gokubase'), fx = await FF.Assets.loadSprite('fx');
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; document.body.innerHTML = ''; document.body.appendChild(cv);
    const x = cv.getContext('2d'); x.fillStyle = '#203040'; x.fillRect(0, 0, 1280, 720);
    const fr = goku.anim('Parado').frames[0];
    // conta pixels "vermelhos" numa caixa
    const vermelhos = (x0, y0, w, h) => { const d = x.getImageData(x0, y0, w, h).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 150 && d[k + 1] < 90 && d[k + 2] < 90) n++; return n; };
    const casos = [null, { contorno: 'solido', contornoCor: 0, contornoLuz: 50, contornoEsp: 3 }, { contorno: 'brilho', contornoCor: 0, contornoLuz: 50, contornoEsp: 5 },
      { contorno: 'duplo', contornoCor: 0, contornoLuz: 50, contornoEsp: 5 }];
    const cont = [];
    casos.forEach((c, i) => {
      const o = FF.Pintura.de(c) || {};
      FF.drawFrame(x, goku, fr, 120 + i * 260, 330, 2.5, false, o);
      cont.push(vermelhos(i * 260, 0, 250, 360));
    });
    // espelhado conta parecido
    FF.drawFrame(x, goku, fr, 120 + 4 * 260, 330, 2.5, true, FF.Pintura.de(casos[1]));
    const esp = vermelhos(4 * 260, 0, 250, 360);
    // preto por padrão (sem cor escolhida)
    const preto = FF.Pintura.contorno({ contorno: 'solido' });
    // detalhes internos: variação de luz dentro do efeito com det 0 e 1
    const luzVar = (o, y0) => {
      const f = fx.anim('explosao1').frames[3];
      x.fillStyle = '#000'; x.fillRect(0, y0, 400, 330);
      FF.drawFrame(x, fx, f, 200, y0 + 165, 1.5, false, Object.assign({}, FF.Pintura.de(o)));
      const d = x.getImageData(0, y0, 400, 330).data; const v = [];
      for (let k = 0; k < d.length; k += 4) if (d[k + 3] && (d[k] + d[k + 1] + d[k + 2]) > 30) v.push(0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]);
      const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length);
    };
    const v0 = luzVar({ cor: 54, corModo: 'brilho' }, 380), v1 = luzVar({ cor: 54, corModo: 'brilho', corDetalhe: 1 }, 380);
    x.save(); x.translate(420, 0); const v2 = 0; x.restore();
    // pulsar muda a opacidade com o tempo
    const pul = FF.Pintura.contorno({ contorno: 'brilho', contornoPulsar: 2 });
    // raio com contorno desenha sem erro; lutador com contornoExtra
    let raioOk = true;
    try { FF.drawFrame(x, fx, fx.anim('hit1').frames[0], 700, 500, 2, false, { contorno: pul, soContorno: true }); } catch (e) { raioOk = false; }
    return { cont, esp, preto, v0, v1, pul, raioOk, campos: FF.Linha.camposCor({ cor: 3, contorno: 'solido', contornoEsp: 2, fx: 'x' }) };
  });
  await p.screenshot({ path: '/tmp/contorno.png' });
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ok = false; };
  const [sem, sol, bri, dup] = r.cont;
  t(sol > sem + 300, 'sólido vermelho aparece em volta (' + sem + ' → ' + sol + ')');
  t(bri > sem + 150, 'brilho vermelho aparece (' + bri + ')');
  t(dup > sem + 150, 'duplo aparece (' + dup + ')');
  t(Math.abs(r.esp - sol) < sol * 0.15, 'espelhado conta parecido (' + r.esp + ' x ' + sol + ')');
  t(r.preto && /,0%\)$/.test(r.preto.cor) && r.preto.esp === 2, 'sem cor = preto, 2 px ' + (r.preto && r.preto.cor));
  t(r.v1 > r.v0 + 5, 'detalhes internos devolvem o claro/escuro (' + r.v0.toFixed(1) + ' → ' + r.v1.toFixed(1) + ')');
  t(r.pul && r.pul.pulsar === 2, 'pulsar');
  t(r.raioOk, 'só contorno (passo do raio) desenha');
  t(r.campos.cor === 3 && r.campos.contorno === 'solido' && r.campos.contornoEsp === 2 && !r.campos.fx, 'campos de cor/contorno passam para o efeito');
  t(!erros.length, 'sem erros ' + erros.join(' | '));
  await b.close();
  process.exit(ok ? 0 : 1);
})();
