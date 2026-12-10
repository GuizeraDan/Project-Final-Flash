// Teste (fase 3, 10/12): 📍 posição única — a alça do efeito fica em cima do desenho e arrastar move 1 para 1
// em todas as situações: fileiras diferentes (perspectiva), quem solta da direita, tela larga e efeitos presos
// em quem solta, na mão, no alvo e na tela. Desenho (motor), alças e arrastar usam FF.Linha.posEfeito.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=kamehameha');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.palco && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  let falhas = 0; const ok = (c, m) => { if (!c) falhas++; if (!c || process.argv.includes('-v')) console.log((c ? 'ok: ' : 'FALHOU: ') + m); };
  const casos = [];
  for (const fila of [['fundo', 'frente'], ['frente', 'fundo'], ['meio', 'meio']])
    for (const lado of ['heroi', 'inimigo'])
      for (const em of ['atacante', 'disparo', 'alvo', 'tela']) casos.push({ fila, lado, em, larga: false });
  for (const em of ['atacante', 'alvo', 'tela']) casos.push({ fila: ['fundo', 'frente'], lado: 'heroi', em, larga: true });
  let n = 0;
  for (const k of casos) {
    const r = await p.evaluate(async (k) => {
      const g = FF.Estudio.Golpes;
      if (g.cfg.lado !== k.lado) await g.aplicarCfg(Object.assign({}, g.cfg, { lado: k.lado }), true);
      g.cfg.filaAtk = k.fila[0]; g.cfg.filaAlvo = k.fila[1];
      g.trocarLarga(k.larga);
      const tr = g.doc.linha.trilhas.find(t => t.id === 'efeitos');
      const c = { id: 'tpersp', tipo: 'efeito', t: 0.05, fx: 'Rochas', em: k.em, dx: k.em === 'tela' ? 700 : 220, dy: k.em === 'tela' ? 300 : -60, d: 2 };
      tr.clipes.push(c); g.mudou('x'); g.selecionar('tpersp', tr); g.irPara(0.3);
      const e = () => g.palco._b.fxList.find(x => x._clipe === 'tpersp');
      const h = g.alcas().find(x => x.k === 'mover'), e0 = e();
      const antes = { hx: h.x, hy: h.y, ex: e0.x, ey: e0.y };
      // arrastar a alça 60 px para a direita e 30 para baixo (mesma conta do ponteiro: case 'mover' em golpes.js)
      const rr = g.palco.ref.tpersp, q0 = g.posEf(c, rr);
      const v = FF.Linha.acharDeslocamento(g.palco._b, rr.s, c, q0.x + 60, q0.y + 30);
      c.dx = Math.round(v.dx); c.dy = Math.round(v.dy); g.mudou('x'); g.irPara(0.3);
      const e1 = e(), h1 = g.alcas().find(x => x.k === 'mover');
      // trocar "Preso em" sem sair do lugar
      const outro = k.em === 'alvo' ? 'disparo' : 'alvo', antesT = { x: e1.x, y: e1.y };
      g.trocarAncora(c, outro); g.irPara(0.3);
      const e2 = e();
      tr.clipes.splice(tr.clipes.indexOf(c), 1); g.mudou('x');
      g.trocarLarga(false);
      return { antes, depois: { ex: e1.x, ey: e1.y, hx: h1.x, hy: h1.y }, troca: { de: antesT, para: { x: e2.x, y: e2.y }, em: outro } };
    }, k);
    const a = r.antes, dd = r.depois, nome = `${k.fila.join('→')} ${k.lado} ${k.em}${k.larga ? ' larga' : ''}`;
    ok(Math.hypot(a.hx - a.ex, a.hy - a.ey) < 1.5, `${nome}: alça em cima do efeito (${a.hx.toFixed(1)},${a.hy.toFixed(1)} × ${a.ex.toFixed(1)},${a.ey.toFixed(1)})`);
    ok(Math.abs(dd.ex - a.ex - 60) < 2 && Math.abs(dd.ey - a.ey - 30) < 2, `${nome}: arrastar 60,30 move o efeito ${(dd.ex - a.ex).toFixed(1)},${(dd.ey - a.ey).toFixed(1)}`);
    ok(Math.hypot(dd.hx - dd.ex, dd.hy - dd.ey) < 1.5, `${nome}: alça continua em cima depois de arrastar`);
    ok(Math.hypot(r.troca.para.x - r.troca.de.x, r.troca.para.y - r.troca.de.y) < 2, `${nome}: trocar "Preso em" para ${r.troca.em} não sai do lugar (${(r.troca.para.x - r.troca.de.x).toFixed(1)},${(r.troca.para.y - r.troca.de.y).toFixed(1)})`);
    n++;
  }
  ok(!erros.length, 'console: ' + erros.join(' | '));
  console.log(falhas ? falhas + ' falha(s)' : 'posição única ok (' + n + ' situações)');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
