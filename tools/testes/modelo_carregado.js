// Teste (10/12, fase 2): ＋ Novo → "Começar com modelo: Golpe carregado" monta pose com carga no penúltimo quadro,
// energia na mão ligada à carga, raio no quadro de soltar e acerto de energia; o palco toca até o fim sem erro.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + path.resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHOU ') + m); if (!c) process.exitCode = 1; };
  await p.evaluate(() => {
    const G = FF.Estudio.Golpes, s = G.spriteDe('atacante');
    const anim = Object.keys(s.def.anims).find(n => /kamehameha/i.test(n) && s.def.anims[n].frames.length >= 3) || Object.keys(s.def.anims)[0];
    window._anim = anim;
    FF.Estudio.escolherSprite = (o) => o.aoEscolher(anim, null);
    G.confirmarTroca = (fn) => fn();
  });
  await p.click('.es-aba-golpes .es-mais');
  await p.click('.es-escolha-bts button:has-text("Golpe carregado")');
  await p.waitForFunction(() => FF.Estudio.Golpes.doc.golpe.nome === 'Golpe carregado', null, { timeout: 10000 });
  const r = await p.evaluate(async () => {
    const G = FF.Estudio.Golpes, L = G.doc.linha, tr = (id) => L.trilhas.find(t => t.id === id).clipes;
    const pose = tr('atacante')[0], efs = tr('efeitos'), en = efs.find(c => c.tipo === 'efeito'), raio = efs.find(c => c.tipo === 'raio'), ac = tr('acertos')[0];
    const n = G.spriteDe('atacante').anim(pose.anim).frames.length;
    G.irPara(L.duracao - 0.01); await new Promise(r => setTimeout(r, 300));
    return { anim: pose.anim, n, carga: pose.carga, en: en && { id: en.id, em: en.em }, raioT: raio && raio.t, acerto: ac && { t: ac.t, hits: ac.hits, forca: ac.forca }, sel: G.sel, poseId: pose.id, sujo: G.sujo };
  });
  ok(r.carga && r.carga.ate === (r.n >= 3 ? r.n - 2 : r.n - 1), 'carga no penúltimo quadro da pose (' + r.anim + ', ' + r.n + ' quadros, até ' + (r.carga && r.carga.ate) + ')');
  ok(r.en && r.en.em === 'disparo' && r.carga.efeito === r.en.id, 'energia na mão ligada à carga');
  ok(r.raioT > 0 && r.acerto && r.acerto.t > r.raioT && r.acerto.hits === 5 && r.acerto.forca === 'energia', 'raio ao soltar e acerto de energia depois (' + JSON.stringify(r.acerto) + ')');
  ok(r.sel === r.poseId && r.sujo, 'abre com a pose selecionada e marcada para salvar');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
