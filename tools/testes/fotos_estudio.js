// Fotos das abas do Estúdio em 1600×900 para comparar o visual: node tools/testes/fotos_estudio.js <sufixo> [golpes,sprites,...] → /tmp/ux/<aba>_<sufixo>.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = '/home/claude/project-final-flash', suf = process.argv[2] || 'antes';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await p.route('https://api.github.com/**', r => r.abort());
  for (const aba of (process.argv[3] || 'golpes,sprites,personagens,sons').split(',')) {
    await p.goto('file://' + raiz + '/estudio.html?aba=' + aba);
    await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto, null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    await p.keyboard.press('Escape').catch(() => {});
    await p.screenshot({ path: '/tmp/ux/' + aba + '_' + suf + '.png' });
  }
  await b.close();
})();
