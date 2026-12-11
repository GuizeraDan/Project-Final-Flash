// Auditoria de telas (10/12): fotos do Estúdio (cada aba) e do jogo em Full HD e 2K, mais um levantamento automático:
// - botões visíveis: altura, fonte, cantos e preenchimento por aba (para achar inconsistências);
// - elementos que saem da janela, textos cortados sem reticências e botões que se sobrepõem.
// Uso: node tools/testes/auditoria_telas.js [--saida /tmp/auditoria] [--so estudio|jogo]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SAIDA = arg('--saida', '/tmp/auditoria'), SO = arg('--so', '');
const RAIZ = path.resolve(__dirname, '..', '..');
// janela útil do navegador maximizado (tela menos barra de tarefas e barra do navegador)
// fullhd/2k = Windows em 100%; *_125 = Windows em 125% (o padrão de muitos monitores 2K e notebooks)
const TELAS = [['fullhd', 1920, 969, 1], ['2k', 2560, 1329, 1], ['2k_125', 2048, 1063, 1.25], ['fullhd_125', 1536, 775, 1.25]];
const ABAS = ['golpes', 'sprites', 'personagens', 'sons', 'batalhas', 'historia', 'favoritos', 'projeto'];

const LEVANTAR = () => {
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; if (el.closest('details:not([open])') && el.tagName !== 'SUMMARY') return null; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return null; if (el.closest('[hidden], [inert]')) return null; return r; };
  const W = innerWidth, H = innerHeight;
  const botoes = [...document.querySelectorAll('button, .es-bt, select, input[type=button]')].map(el => ({ el, r: vis(el) })).filter(x => x.r && x.r.bottom > 0 && x.r.top < H);
  const estilos = {};
  for (const { el, r } of botoes) {
    const cs = getComputedStyle(el);
    const k = Math.round(r.height) + 'px · fonte ' + cs.fontSize + ' · cantos ' + cs.borderRadius;
    (estilos[k] = estilos[k] || []).push((el.textContent || el.title || el.className || '').trim().slice(0, 18));
  }
  const fora = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = vis(el); if (!r) continue;
    if (el.closest('.es-tl-folha, canvas, .es-scroll, [style*="overflow"]')) continue;
    if (r.right > W + 2 || r.left < -2) {
      let p = el.parentElement, rolavel = false;
      while (p && p !== document.body) { const o = getComputedStyle(p); if (/auto|scroll|hidden/.test(o.overflowX + o.overflow)) { rolavel = true; break; } p = p.parentElement; }
      if (!rolavel) fora.push((el.className || el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
    }
  }
  const cortados = [];
  for (const { el, r } of botoes) {
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).textOverflow !== 'ellipsis' && el.tagName !== 'SELECT') cortados.push((el.textContent || '').trim().slice(0, 24) + ' (' + el.scrollWidth + '>' + el.clientWidth + ')');
  }
  const sobre = [];
  const recorte = (el, r) => {
    let o = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (!/auto|scroll|hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY)) continue;
      const q = p.getBoundingClientRect();
      o = { left: Math.max(o.left, q.left), right: Math.min(o.right, q.right), top: Math.max(o.top, q.top), bottom: Math.min(o.bottom, q.bottom) };
      if (o.right - o.left < 1 || o.bottom - o.top < 1) return null;
    }
    return o;
  };
  for (let i = 0; i < botoes.length; i++) for (let j = i + 1; j < botoes.length; j++) {
    const a = botoes[i], b = botoes[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    // 10/12: parte cortada por uma lista que rola não conta (o que passa da borda da lista fica escondido)
    if (!a.rc) a.rc = recorte(a.el, a.r); if (!b.rc) b.rc = recorte(b.el, b.r);
    if (!a.rc || !b.rc) continue;
    const x = Math.min(a.rc.right, b.rc.right) - Math.max(a.rc.left, b.rc.left), y0 = Math.min(a.rc.bottom, b.rc.bottom) - Math.max(a.rc.top, b.rc.top);
    if (x <= 4 || y0 <= 4) continue;
    void Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 4 && y > 4) sobre.push((a.el.textContent || '').trim().slice(0, 14) + ' × ' + (b.el.textContent || '').trim().slice(0, 14));
  }
  // botões escondidos atrás de um canvas (palco, linha do tempo): o clique cai no canvas
  const cobertos = [];
  for (const { el, r } of botoes) {
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.tagName === 'CANVAS' && !el.contains(hit)) cobertos.push((el.textContent || el.title || '').trim().slice(0, 20));
  }
  return { cobertos, botoes: botoes.length, estilos: Object.fromEntries(Object.entries(estilos).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, v.length + ': ' + [...new Set(v)].slice(0, 6).join(' | ')])), fora: [...new Set(fora)].slice(0, 15), cortados: cortados.slice(0, 15), sobre: sobre.slice(0, 15), rolagemPagina: document.documentElement.scrollWidth > W + 1 || document.documentElement.scrollHeight > H + 1 };
};

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const rel = {};
  for (const [nome, w, h, dpr] of TELAS) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage();
    const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.route('https://api.github.com/**', r => r.abort());
    if (SO !== 'jogo') for (const aba of ABAS) {
      await p.goto('file://' + RAIZ + '/estudio.html?aba=' + aba);
      await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto, null, { timeout: 30000 }).catch(() => {});
      await p.waitForTimeout(2500);
      await p.screenshot({ path: path.join(SAIDA, nome + '_estudio_' + aba + '.png') });
      rel[nome + ' estudio ' + aba] = await p.evaluate(LEVANTAR);
    }
    if (SO !== 'estudio') {
      await p.goto('file://' + RAIZ + '/index.html');
      await p.waitForTimeout(2500);
      await p.screenshot({ path: path.join(SAIDA, nome + '_jogo_menu.png') });
      rel[nome + ' jogo menu'] = await p.evaluate(LEVANTAR);
    }
    rel[nome + ' erros'] = erros;
    await p.close();
  }
  fs.writeFileSync(path.join(SAIDA, 'relatorio.json'), JSON.stringify(rel, null, 1));
  for (const [k, v] of Object.entries(rel)) {
    if (Array.isArray(v)) { if (v.length) console.log('ERROS', k, v.join(' | ')); continue; }
    console.log('\n## ' + k + ' — ' + v.botoes + ' controles, ' + Object.keys(v.estilos).length + ' estilos' + (v.rolagemPagina ? ' · PÁGINA ROLA' : ''));
    Object.entries(v.estilos).slice(0, 8).forEach(([e, l]) => console.log('  ' + e + ' → ' + l));
    if (v.fora.length) console.log('  fora da janela:', v.fora.join('; '));
    if (v.cortados.length) console.log('  cortados:', v.cortados.join('; '));
    if (v.sobre.length) console.log('  sobrepostos:', v.sobre.join('; '));
    if (v.cobertos.length) console.log('  ATRÁS DE CANVAS:', v.cobertos.join('; '));
  }
  await b.close();
})();
