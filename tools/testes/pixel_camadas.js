// Teste das camadas do 🖌 editor de pixels (melhoria 059): camada nova, pintar nela, ocultar/travar, aplicar juntando.
// Uso: node tools/testes/pixel_camadas.js
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '..', '..');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites&sprite=bills&anim=Parado');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 30000 });
  await p.click('.ess-pixel'); await p.waitForSelector('.px-raiz'); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('.px-raiz button')].find(x => /＋ Camada/.test(x.textContent)).click());
  await p.waitForSelector('.es-modal input'); await p.fill('.es-modal input', 'Aura'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const r = await p.evaluate(() => {
    const P = FF.EstudioPixel.aberto, S = P.S;
    const nCam = S.camadas.length, ativa = S.camadas.find(c => c.id === S.camAtiva).nome;
    S.cor = [0, 255, 0, 255];
    P.pintar(S.ax, 2);   // topo da célula, no eixo da origem (espelhar não tira da célula)
    const q = S.q[S.i], naBase = q.img.rgba[(2 * q.img.largura + S.ax) * 4 + 3], naCam = q.cams && Object.values(q.cams)[0] ? Object.values(q.cams)[0].rgba[(2 * S.W + S.ax) * 4 + 1] : 0;
    // travar: não pinta
    S.camadas.find(c => c.id === S.camAtiva).trava = true; P.pintar(S.ax + 1, 2);
    const travou = Object.values(S.q[S.i].cams)[0].rgba[(2 * S.W + S.ax + 1) * 4 + 3] === 0;
    S.camadas.find(c => c.id === S.camAtiva).trava = false;
    // ocultar no editor (continua entrando ao aplicar)
    S.camadas.find(c => c.id === S.camAtiva).vis = false;
    // espelhar leva a camada junto
    P.transformar('h'); const espelhou = !!S.q[S.i].cams; P.transformar('h');
    return { nCam, ativa, naBase, naCam, travou, espelhou, linhas: document.querySelectorAll('.px-cam').length };
  });
  ok(r.nCam === 2 && r.ativa === 'Aura' && r.linhas === 2, 'camada nova "Aura" criada e ativa');
  ok(r.naBase === 0 && r.naCam === 255, 'pintar vai para a camada ativa, não para o corpo');
  ok(r.travou, 'camada travada não pinta');
  ok(r.espelhou, 'transformar leva as camadas juntas');
  await p.evaluate(() => FF.EstudioPixel.aberto.aplicar(false, false));
  await p.waitForFunction(() => !document.querySelector('.px-raiz'), null, { timeout: 15000 });
  const v = await p.evaluate(() => {
    const st = FF.Estudio.Sprites.st, f = st.anim.frames[st.i], set = st.set;
    const c = document.createElement('canvas'); c.width = 300; c.height = 300; const x = c.getContext('2d');
    FF.drawFrame(x, set, f, 150, 250, 1, false);
    const d = x.getImageData(0, 0, 300, 300).data; let verdes = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 0 && d[i + 1] === 255 && d[i + 2] === 0 && d[i + 3] === 255) verdes++;
    return verdes;
  });
  ok(v >= 1, 'ao aplicar, a camada (mesmo oculta no editor) entra no desenho do jogo (' + v + ' px verdes)');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
