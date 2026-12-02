// 🛡 Estúdio: "Último acerto defendido" também no "Testar na batalha" (antes o alvo sempre levava o dano cheio)
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const raiz = 'file://' + path.resolve(__dirname, '..', '..');
let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) ok = false; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  for (const golpe of ['kamehameha', 'combo']) {
    await p.goto(raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=' + golpe);
    await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
    const roda = (def) => p.evaluate((def) => new Promise((res) => {
      const G = FF.Estudio.Golpes; G.palco.opts.defendido = def; if (G.ckDefendido) G.ckDefendido.checked = def;
      FF.Clock.velocidade = 3;
      G.palco.naBatalha(G.golpeAtual(), G.doc.linha, (bt) => {
        const cont = (bt.eventos || []).filter(e => e.tipo === 'contato');
        res({ dano: bt.alvo.hpMax - bt.alvo.hp, guarda: !!(bt.ultimoAcerto && bt.ultimoAcerto.guarda), n: cont.length, ultimoGuarda: cont.length ? cont[cont.length - 1].dados && cont[cont.length - 1].dados.guarda : null });
      });
    }), def);
    const sem = await roda(false), com = await roda(true);
    console.log(golpe, JSON.stringify({ sem, com }));
    t(com.guarda && com.n > 0, golpe + ': último acerto defendido na batalha');
    t(com.dano < sem.dano || sem.guarda, golpe + ': defendido leva menos dano (' + sem.dano + ' → ' + com.dano + ')');
  }
  t(!erros.length, 'sem erros ' + erros.join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
