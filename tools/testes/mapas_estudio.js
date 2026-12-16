// 🏝 Teste do editor de mapas (História → 🏝 Mapas, 15/12) e dos personagens livres nas cenas (modelo 1).
// Estúdio (16/12): abre o mapa-múndi, escolhe a Ilha Papaya clicando na elipse, arrasta a área, põe o nome em cima,
// arrasta o ponto, liga um caminho, põe um lugar novo, desfaz, salva → edicoes.mapas só com o que mudou.
// Jogo: o mapa-múndi usa os lugares editados. Cena: arrastar o Goku na prévia grava pos.x; canto muda o tamanho;
// arrastar outro personagem cria um 🧍 Mover/Ajustar; o tocador usa o sprite escolhido na cena.
// Fotos: /tmp/mapas_editor.png, /tmp/mapas_cena.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch({ executablePath: require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const semEd = () => { let v; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get: () => v, set: (x) => { if (x) { delete x.historia; delete x.mapas; } v = x; } }); };
  try {
    const c = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await c.addInitScript(semEd);
    const p = await c.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/estudio.html?aba=historia');
    await p.waitForFunction(() => window.FF && FF.Estudio && FF.Estudio.Historia && FF.Estudio.Historia.doc, null, { timeout: 60000 });
    await p.evaluate(() => { FF.Edicoes.enviar = async () => ({ ok: true }); FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'mundo' }); });
    await p.waitForSelector('.es-mp-cv', { timeout: 20000 }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const c = document.querySelector('.es-mp-cv').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width }; });
    const k = r.w / 1672, em = (x, y) => [r.x + x * k, r.y + y * k];
    // 16/12: o mapa-múndi é um mapa como os outros: lugares (destinos), pontos e linhas editáveis
    await p.mouse.click(...em(730, 792)); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const m = FF.Estudio.Historia.mp(); return m.sel.tipo === 'destino' && m.doc.destinos[m.sel.i].id === 'papaya'; }), 'clicar na elipse escolhe o lugar (Ilha Papaya)');
    // 16/12: o teste nunca prende o Estúdio — Esc e ✕ fecham, teclas não vão para o editor, um teste por vez, erro não trava
    {
      const nDest = await p.evaluate(() => { const H = FF.Estudio.Historia, m = H.mp(); m.sel = { tipo: 'destino', i: 0 }; H.render(); return m.doc.destinos.length; });
      await p.evaluate(() => { const H = FF.Estudio.Historia; H.testarMapa(); H.testarMapa(); });
      await p.waitForSelector('#atlas-terra[open], #ilha-mestre[open]', { timeout: 20000 }); await p.waitForTimeout(800);
      await p.keyboard.press('Delete');
      ok(await p.evaluate((n) => document.querySelectorAll('body > dialog[open]').length === 1 && FF.Estudio.Historia.mp().doc.destinos.length === n, nDest), 'Testar mapa duas vezes abre um teste só, e Delete durante o teste não apaga o lugar do editor');
      await p.evaluate(() => { const d = document.querySelector('body > dialog[open]'); d.dispatchEvent(new Event('cancel', { cancelable: true })); });
      if (await p.$('#atlas-terra')) await p.locator('#atlas-terra .ilha-fechar-teste').click({ timeout: 8000 }).catch(() => {});
      await p.waitForFunction(() => !document.querySelector('body > dialog[open]') && !FF.Estudio.Historia._testando, null, { timeout: 15000 });
      // mapa da Kame House: ✕ Fechar teste e Esc; erro no desenho mostra aviso e continua fechável
      await p.evaluate(() => FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'kame' })); await p.waitForTimeout(1500);
      await p.evaluate(() => { FF.Estudio.Historia.testarMapa(); }); await p.waitForSelector('#ilha-mestre[open] .ilha-fechar-teste', { timeout: 15000 });
      await p.keyboard.press('Escape'); await p.waitForTimeout(600);
      ok(await p.evaluate(() => !document.querySelector('#ilha-mestre')), 'Esc fecha o teste do mapa');
      await p.evaluate(() => { window.__q = FF.Mapas.quadroEm; FF.Mapas.quadroEm = () => { throw new Error('teste de erro'); }; FF.Estudio.Historia.testarMapa(); });
      await p.waitForSelector('#ilha-mestre[open] .ilha-fechar-teste', { timeout: 15000 }); await p.waitForTimeout(500);
      const aviso = await p.evaluate(() => document.querySelector('#ilha-mestre > span').textContent);
      await p.locator('#ilha-mestre .ilha-fechar-teste').click(); await p.waitForTimeout(600);
      await p.evaluate(() => { FF.Mapas.quadroEm = window.__q; });
      ok(/Erro no mapa: teste de erro/.test(aviso) && !(await p.$('#ilha-mestre')) && !(await p.evaluate(() => FF.Estudio.Historia._testando)), 'erro ao desenhar aparece no mapa e "✕ Fechar teste" ainda fecha');
      await p.evaluate(() => FF.Estudio.Historia.escolher({ vista: 'mapas', mapa: 'mundo' })); await p.waitForTimeout(1200);
    }
    // 16/12: bonecos animados (relógio do jogo), andar adivinhado ao trocar o personagem, acompanhantes atrás no caminho
    ok(await p.evaluate(async () => { const set = await FF.Assets.loadSprite('gokubase'), a = FF.Mapas.animDe(set, 'Parado'); const vistos = new Set(); for (let t = 0; t < 3; t += 0.05) vistos.add(FF.Mapas.quadroEm(set, 'Parado', t)); return a.frames.length < 2 || vistos.size > 1; }), 'a animação parado toca no mapa (FF.Mapas.quadroEm troca de quadro com o tempo)');
    ok(await p.evaluate(async () => { const H = FF.Estudio.Historia, m = H.mp(), a = { sprite: 'gokubase', anim: 'Parado' }; await H.trocarBoneco(m, a, 'Parado', 'krillin'); return a.sprite === 'krillin' && !!a.animAndar && !a.spriteAndar && FF.Mapas.trilhaInicial(m.doc, 0, 2, 70).length === 2; }), 'trocar o personagem acha a animação de andar do mesmo sprite; acompanhantes ganham lugar no caminho');
    // 16/12: arte grande (quadro alto) — trocar a animação parado mantém a altura, 📏 sugerido, pés no caminho, sombra visível
    ok(await p.evaluate(async () => {
      const H = FF.Estudio.Historia, m = H.mp(), A = { sprite: 'gokubase', anim: 'Parado', esc: 2 };
      await H.setDe(m, 'gokubase'); const antes = H.fotoParado(m, A); A.anim = 'Parado';
      const vis = FF.Mapas.visivel(m.sets.gokubase, 'Parado');
      return antes.altura > 90 && antes.altura < 100 && vis.w > 10 && vis.pe >= 0;
    }), 'altura no mapa e parte desenhada do quadro (largura do corpo, pés) medidas');
    ok(await p.evaluate(async () => {
      const H = FF.Estudio.Historia, m = H.mp(), A = { sprite: 'gokubase', anim: 'Parado', esc: 2 }, set = await H.setDe(m, 'gokubase');
      const grande = Object.keys(set.def.anims).find(n => FF.Mapas.medida(set, n).h > 150);
      if (!grande) return true;   // (sem animação grande neste sprite: nada a conferir)
      const antes = H.fotoParado(m, A); A.anim = grande; await H.depoisDoParado(m, A, antes);
      return Math.abs(H.alturaNoMapa(m, A) - antes.altura) < 6;
    }), 'trocar o parado por uma animação de resolução bem maior mantém a mesma altura no mapa');
    // 16/12: sempre dá para voltar às opções do mapa; a Kame House do mapa-múndi entra no mapa "kame"
    await p.locator('.es-mp-voltar').click(); await p.waitForTimeout(200);
    // clicar no boneco de quem anda abre o painel dele (16/12: a lista de quem anda inclui os acompanhantes)
    const jog = await p.evaluate(() => { const H = FF.Estudio.Historia, m = H.mp(), j = H.jogadorNoMapa(m)[0], b = H.caixaPers(m, j); return [b.x + b.w / 2, b.y + b.h * 0.15]; });
    await p.mouse.click(...em(jog[0], jog[1])); await p.waitForTimeout(250);
    ok(await p.evaluate(() => FF.Estudio.Historia.mp().sel.tipo === 'jogador'), 'clicar no boneco de quem anda abre "Quem anda"');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => FF.Estudio.Historia.mp().sel.tipo === 'mapa'), '"← Opções do mapa" volta às opções gerais');
    ok(await p.evaluate(() => { const H = FF.Estudio.Historia, k = H.mp().doc.destinos.find(d => d.id === 'kame'); return k.atividade.tipo === 'mapa' && k.atividade.mapa === 'kame' && H.mapasDeFora('kame').some(f => f.id === 'mundo') && H.idsMapas()[0] === 'mundo'; }), 'Kame House do mapa-múndi entra no mapa "kame" (e o mapa-múndi vem primeiro na lista)');
    await p.mouse.move(...em(730, 792)); await p.mouse.down(); await p.mouse.move(...em(770, 812), { steps: 5 }); await p.mouse.up();
    const ar = await p.evaluate(() => FF.Estudio.Historia.mp().doc.destinos[6].area); ok(ar[0] === 770 && ar[1] === 796 && ar[2] === 58, 'arrastar a elipse move a área de clique ' + JSON.stringify(ar));
    await p.locator('.es-mp-chips button', { hasText: 'Em cima' }).click();
    ok(await p.evaluate(() => FF.Estudio.Historia.mp().doc.destinos[6].lado === -1), 'inspetor do lugar: nome em cima do ponto');
    // arrastar o ponto do lugar
    const pt = await p.evaluate(() => FF.Estudio.Historia.mp().doc.pontos[6]);
    await p.mouse.move(...em(pt[0], pt[1])); await p.mouse.down(); await p.mouse.move(...em(pt[0] + 30, pt[1] - 20), { steps: 5 }); await p.mouse.up();
    ok(await p.evaluate((pt) => { const q = FF.Estudio.Historia.mp().doc.pontos[6]; return q[0] === pt[0] + 30 && q[1] === pt[1] - 20; }, pt), 'arrastar o ponto muda onde o lugar fica');
    // ligar dois pontos com a ferramenta de linha
    await p.locator('.es-mp-ferr button', { hasText: 'Ligar caminho' }).click();
    const p0 = await p.evaluate(() => FF.Estudio.Historia.mp().doc.pontos[0]);
    await p.mouse.click(...em(pt[0] + 30, pt[1] - 20)); await p.mouse.click(...em(p0[0], p0[1]));
    ok(await p.evaluate(() => { const m = FF.Estudio.Historia.mp(); return m.doc.pais[6] === 0 || m.doc.pais[0] === 6; }), 'ligar caminho funciona no mapa-múndi');
    await p.locator('.es-mp-ferr button', { hasText: 'Mover' }).click();
    // novo destino + desfazer
    const n0 = await p.evaluate(() => FF.Estudio.Historia.mp().doc.destinos.length);
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.mp().sel = { tipo: 'mapa' }; H.renderInsp(); });
    await p.locator('.es-hist-insp button', { hasText: '＋ Destino' }).click();
    ok(await p.evaluate((n) => FF.Estudio.Historia.mp().doc.destinos.length === n + 1, n0), '＋ Destino cria um lugar novo');
    await p.keyboard.press('Control+z');
    ok(await p.evaluate((n) => FF.Estudio.Historia.mp().doc.destinos.length === n, n0), 'Ctrl+Z desfaz');
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.mp().sel = { tipo: 'destino', i: 6 }; H.render(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: '/tmp/mapas_editor.png' });
    await p.locator('.es-hist-rodape button', { hasText: 'Salvar mapa' }).click();
    const ed = await p.evaluate(() => FF.Edicoes.dados().mapas.mundo);
    ok(ed && ed.destinos && ed.pontos && !ed.nome && !ed.atlas, 'salvou em edicoes.mapas só o que mudou (' + Object.keys(ed || {}).join(', ') + ')');
    // jogo: o mapa-múndi usa os lugares editados
    const pend = await p.evaluate(() => localStorage.getItem('ff_edicoes_pendentes'));
    const g = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); g.on('pageerror', e => erros.push('jogo: ' + e.message));
    await g.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/index.html'); await g.evaluate((v) => { localStorage.setItem('ff_edicoes_pendentes', v); }, pend);
    await g.goto((process.env.FF_TEST_URL || 'file://' + raiz) + '/index.html');
    await g.waitForFunction(() => window.FF && FF.viajarMundo);
    await g.evaluate(async () => { const m = await FF.Mapas.carregar('mundo'); FF.viajarMundo(m, {}, { teste: true }); });
    await g.waitForSelector('#atlas-terra iframe'); await g.waitForTimeout(2500);
    const fr = g.frames().find(f => f.url().endsWith('atlas.html'));
    const lg = await fr.evaluate(() => ({ x: loc[6][1], lado: loc[6][4], nomes: [...document.querySelectorAll('select option')].map(o => o.textContent) }));
    ok(lg.x === pt[0] + 30 && lg.lado === -1 && lg.nomes.length === 11, 'o mapa-múndi do jogo usa os lugares editados (' + JSON.stringify(lg.x) + ', lado ' + lg.lado + ')');
    ok(await g.locator('#atlas-terra .ilha-fechar-teste').isVisible() && await fr.evaluate(() => document.querySelector('#sair').hidden), 'teste do mapa-múndi: sem "← História", com "✕ Fechar teste"');
    await fr.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))); await g.waitForTimeout(600);
    ok(!(await g.$('#atlas-terra')), 'Esc dentro do mapa-múndi fecha o teste');
    await g.close();
    // ---------- cena: personagens livres
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.sel = { vista: 'cena', cap: 0, cena: 'antes', ev: 2 }; H.render(); });
    await p.waitForTimeout(2500);
    const bx = await p.evaluate(() => { const H = FF.Estudio.Historia, pp = H.persNoPalco('goku'), r = H.sobre.el.getBoundingClientRect(); return { r: { x: r.x, y: r.y, w: r.width }, b: pp._box }; });
    const kk = bx.r.w / 1280, cx = bx.r.x + (bx.b.x + bx.b.w / 2) * kk, cy = bx.r.y + (bx.b.y + bx.b.h * 0.6) * kk;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 160 * kk, cy, { steps: 6 }); await p.mouse.up();
    const ev1 = await p.evaluate(() => { const H = FF.Estudio.Historia; return H.eventos()[2]; });
    ok(ev1.quem === 'goku' && ev1.pos && ev1.pos.x > 0.3, 'arrastar o Goku na prévia grava o lugar na fala dele (x ' + (ev1.pos && ev1.pos.x) + ')');
    const h = await p.evaluate(() => { const r = document.querySelector('.es-hist-alca-esc.ne').getBoundingClientRect(); return [r.x + 5, r.y + 5]; });
    await p.mouse.move(...h); await p.mouse.down(); await p.mouse.move(h[0] + 30, h[1] - 50, { steps: 5 }); await p.mouse.up();
    ok(await p.evaluate(() => (FF.Estudio.Historia.eventos()[2].pos || {}).esc > 1.05), 'puxar o canto aumenta o tamanho');
    // arrastar outro personagem (com a fala do Goku escolhida) cria um 🧍 Mover/Ajustar
    const n1 = await p.evaluate(() => FF.Estudio.Historia.eventos().length);
    await p.evaluate(() => { const H = FF.Estudio.Historia; H.sel.ev = 4; H.render(); });   // fala do Kuririn: Goku e Gohan na cena
    await p.waitForTimeout(1500);
    const outro = await p.evaluate(() => { const H = FF.Estudio.Historia, pp = H.palco.pers.find(x => x.id !== 'krillin' && x._box), r = H.sobre.el.getBoundingClientRect(); return { id: pp.id, r: { x: r.x, y: r.y, w: r.width }, b: pp._box }; });
    const k3 = outro.r.w / 1280, ox = outro.r.x + (outro.b.x + outro.b.w / 2) * k3, oy = outro.r.y + (outro.b.y + outro.b.h * 0.75) * k3;
    await p.mouse.move(ox, oy); await p.mouse.down(); await p.mouse.move(ox - 80 * k3, oy, { steps: 5 }); await p.mouse.up();
    const cr = await p.evaluate(() => { const H = FF.Estudio.Historia; return { n: H.eventos().length, ev: H.eventos()[H.sel.ev] }; });
    ok(cr.n === n1 + 1 && cr.ev.tipo === 'ajustar' && cr.ev.quem === outro.id && cr.ev.pos.x != null, 'arrastar ' + outro.id + ' criou um Mover/Ajustar');
    // sprite escolhido na cena: o tocador usa
    const usa = await p.evaluate(async () => {
      const H = FF.Estudio.Historia, ev = H.eventos()[H.sel.ev];
      H.antes(); ev.sprite = 'gokussj'; ev.expr = 'Parado'; H.mudou({ insp: true });
      await FF.Dialogo.preparar(H.eventos(), H.doc); H.mostrarNoPalcoJa();
      const pp = H.persNoPalco(ev.quem); return pp && pp._sid;
    });
    ok(usa === 'gokussj', 'o tocador usa o sprite escolhido na cena (' + usa + ')');
    await p.waitForTimeout(400);
    await p.screenshot({ path: '/tmp/mapas_cena.png' });
    ok(!erros.length, 'sem erros ' + erros.join(' | '));
  } catch (x) { console.log('FALHOU (exceção) ' + x.stack); falhas++; }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
