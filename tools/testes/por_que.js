// Teste (10/12, fase 3): ❓ FF.Habilidades.porQue dá a mesma resposta que o menu da batalha (FF.UI.visivel) para
// todos os golpes de cada personagem, em cada forma, com e sem cada buff; e o Estúdio mostra a explicação.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1400, height: 850 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  const raiz = path.resolve(__dirname, '..', '..');
  await p.goto('file://' + raiz + '/index.html');
  await p.waitForFunction(() => window.FF && FF.UI && FF.Assets && FF.Habilidades, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  const r = await p.evaluate(async () => {
    const ids = FF.Assets.listaPersonagens(), dif = []; let n = 0;
    for (const pid of ids) {
      let def; try { def = await FF.Assets.loadCharacter(pid); FF.Habilidades.sincronizar(def); } catch (e) { continue; }
      for (const forma of Object.keys(def.formas)) for (const buff of [null, ...Object.keys(def.buffs || {})]) {
        const buffs = buff ? { [buff]: Object.assign({ id: buff }, def.buffs[buff]) } : {};
        const hero = { def, formId: forma, form: def.formas[forma], buffs };
        for (const id of Object.keys(def.golpes)) {
          if (!(def.formas[forma].golpes || []).includes(id) && !def.golpes[id].habId) continue;
          const a = FF.UI.visivel(hero, def.golpes[id]), q = FF.Habilidades.porQue(def, id, { forma, buffs }).aparece; n++;
          if (a !== q) dif.push(pid + '/' + forma + '/' + (buff || '-') + '/' + id + ' menu=' + a + ' porQue=' + q);
        }
      }
    }
    return { n, dif: dif.slice(0, 8), total: dif.length };
  });
  ok(r.n > 50 && r.total === 0, 'porQue = menu da batalha em ' + r.n + ' casos' + (r.total ? ' — diferenças: ' + r.dif.join(' | ') : ''));
  await p.goto('file://' + raiz + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc, null, { timeout: 30000 });
  await p.click('.es-item-gerenciavel .es-acoes-golpe >> nth=1');
  await p.click('.es-escolha-bts button:has-text("Por que")');
  const txt = await p.locator('.es-escolha p').last().textContent();
  ok(/Aparece no menu|Não aparece no menu/.test(txt) && /forma/i.test(txt), 'Estúdio explica (' + txt.split('\n')[0] + ')');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
