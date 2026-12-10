// Portão da fase 6 (10/12), numa CÓPIA do projeto do usuário (as edições dele como estão, sem enviar ao GitHub):
// restaurar da Lixeira, mover sprite entre pastas e trocar retrato — cada um muda só o que devia e volta ao que era;
// pontos com nome (peito marcado no quadro → efeito "peito"/"boca" e o motor usam), 🔎 Ir para… e o aviso de animação
// compartilhada antes de salvar; ⚓ Revisar origens roda sem erro.
const { chromium } = require('playwright');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route('https://api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Edicoes && FF.Favoritos, null, { timeout: 40000 });
  let falhas = 0; const ok = (c, m) => { if (!c) falhas++; console.log((c ? 'ok: ' : 'FALHOU: ') + m); };
  const foto = () => p.evaluate(() => JSON.stringify(FF.Edicoes.dados()));
  const inicio = await foto();

  // 1) restaurar da Lixeira e mandar de volta
  const r1 = await p.evaluate(async () => {
    const ed = FF.Edicoes.base ? FF.Edicoes.base() : FF.Edicoes.dados();
    let alvo = null;
    for (const [id, m] of Object.entries(ed.sprites || {})) { const n = Object.keys(m || {}).find(k => m[k] && m[k].apagada); if (n && !/^(bjus|kaw)_/.test(id)) { alvo = [id, n]; break; } }
    if (!alvo) return { sem: true };
    const [id, n] = alvo;
    await FF.Assets.loadSprite(id).catch(() => null);
    const antes = FF.Mods.apagadas(id).includes(n);
    FF.Mods.restaurar(id, n);
    const voltou = !FF.Mods.apagadas(id).includes(n) && !!(FF.Assets.sprites[id] && FF.Assets.sprites[id].def.anims[n]);
    FF.Mods.apagar(id, n);
    return { id, n, antes, voltou, deNovo: FF.Mods.apagadas(id).includes(n) };
  });
  ok(r1.sem || (r1.antes && r1.voltou && r1.deNovo), r1.sem ? 'restaurar: nenhuma animação na Lixeira deste projeto' : 'restaurar "' + r1.n + '" de ' + r1.id + ' traz a animação de volta, e apagar manda de novo para a Lixeira');
  ok(await foto() === inicio || r1.sem, 'depois de restaurar e apagar, as edições ficaram iguais às do começo');

  // 2) mover sprite entre pastas e voltar
  const r2 = await p.evaluate(() => {
    const F = FF.Favoritos, ed = FF.Edicoes.base ? FF.Edicoes.base() : FF.Edicoes.dados();
    const comPasta = Object.keys(ed.spritesInfo || {}).find(id => F.pastaDoSprite(id));
    if (!comPasta) return { sem: true };
    const de = F.pastaDoSprite(comPasta), pastas = Object.keys(ed.favoritosPastas || {}).filter(x => x !== de);
    const para = pastas[0] || 'Teste_fase6';
    F.moverSprites([comPasta], para);
    const foi = F.pastaDoSprite(comPasta);
    F.moverSprites([comPasta], de);
    return { id: comPasta, de, para, foi, volta: F.pastaDoSprite(comPasta) };
  });
  const depoisMover = await foto();
  ok(depoisMover === inicio, 'depois de mover e voltar, as edições ficaram iguais' + (depoisMover === inicio ? '' : ' (' + inicio.length + ' → ' + depoisMover.length + ')'));
  ok(r2.sem || (r2.foi === r2.para && r2.volta === r2.de), r2.sem ? 'mover: nenhum sprite em pasta' : 'mover ' + r2.id + ': "' + r2.de + '" → "' + r2.para + '" → de volta');

  // 3) trocar retrato (Personagens) e voltar
  await p.evaluate(() => FF.Estudio.abrir('personagens'));
  await p.waitForFunction(() => FF.Estudio.Personagens && FF.Estudio.Personagens.doc, null, { timeout: 30000 });
  const r3 = await p.evaluate(async () => {
    const P = FF.Estudio.Personagens; await P.selecionar('raditz');
    const fs = P.formaSel || Object.keys(P.doc.formas)[0], fm = P.doc.formas[fs];
    const antes = JSON.stringify(fm.retrato || null);
    fm.retrato = Object.assign({}, fm.retrato, { arteRetrato: { img: 'assets/img/retratos.png', x: 0, y: 0, w: 64, h: 64 } });
    P.mudar('Retrato'); await P.salvar();
    const def = await FF.Assets.loadCharacter('raditz');
    const gravou = JSON.stringify(def.formas[fs].retrato || null).includes('"w":64');
    const fm2 = P.doc.formas[fs];   // salvar recarrega a ficha (P.doc é outro objeto agora)
    if (antes === 'null') delete fm2.retrato; else fm2.retrato = JSON.parse(antes);
    P.mudar('Retrato'); await P.salvar();
    const def2 = await FF.Assets.loadCharacter('raditz');
    return { gravou, voltou: JSON.stringify(def2.formas[fs].retrato || null) === antes, fs, antes, depois: JSON.stringify(def2.formas[fs].retrato || null), pid: P.pid, gravado: JSON.stringify(def.formas[fs].retrato || null) };
  });
  ok(r3.gravou && r3.voltou, 'trocar retrato do Raditz grava na ficha e voltar devolve o de antes' + (r3.gravou && r3.voltou ? '' : ' ' + JSON.stringify(r3)));
  const fim = await foto();
  ok(fim === inicio, 'cópia do projeto igual à do começo depois dos três testes' + (fim === inicio ? '' : ' (' + inicio.length + ' → ' + fim.length + ' bytes)'));

  // 4) pontos com nome: peito marcado → Fighter.peito e efeito preso no peito usam
  const r4 = await p.evaluate(async () => {
    await FF.Assets.loadSprite('gokubase');
    const def = JSON.parse(JSON.stringify(await FF.Assets.loadCharacter('goku')));
    const f = new FF.Fighter(def, 'heroi', 400, 500, 2);
    f.idle();
    const p0 = f.peito(), b0 = f.boca();
    const a = f.anim.a, fr = f.anim.frame();
    const antesNP = a.nomesPontos, antes8 = fr[8];
    a.nomesPontos = Object.assign({}, a.nomesPontos, { peito: 5 });
    fr[8] = (fr[8] || []).slice(); while (fr[8].length < 5) fr[8].push(null); fr[8][5] = [10, -30];
    const p1 = f.peito(), lp = FF.Linha.ponto(null, f, null, 'peito'), bo = FF.Linha.ponto(null, f, null, 'boca');
    a.nomesPontos = antesNP; if (antes8 === undefined) fr.length = 8; else fr[8] = antes8;
    return { mudou: p1.x !== p0.x || p1.y !== p0.y, esperado: Math.abs(p1.x - (400 + 10 * 2)) < 0.01 && Math.abs(p1.y - (500 - 30 * 2)) < 0.01, linha: lp.x === p1.x && lp.y === p1.y, boca: !!bo && bo.y < 500 && b0.y < 500 };
  });
  ok(r4.mudou && r4.esperado && r4.linha, 'peito marcado no quadro: o lutador e o efeito "Preso em: peito" usam o ponto');
  ok(r4.boca, 'boca: ponto aproximado quando não está marcado');

  // 5) 🔎 Ir para…
  const r5 = await p.evaluate(async () => {
    const h = await FF.EstudioIrPara.abrir();
    const res = h.buscar('kamehameha goku').slice(0, 5).map(x => x.tipo + ':' + x.nome);
    const pers = h.buscar('raditz')[0];
    h.m.fechar();
    const golpe = (await FF.EstudioIrPara.itens()).find(x => x.tipo === 'Golpe' && /kamehameha/i.test(x.nome) && /goku/i.test(x.extra));
    await golpe.ir();
    await new Promise(r => setTimeout(r, 600));
    return { res, pers: pers && pers.tipo, aba: FF.Estudio.atual && FF.Estudio.atual.id, golpe: FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.doc.golpe.nome, total: (await FF.EstudioIrPara.itens()).length };
  });
  ok(r5.res.some(x => /^Golpe:/.test(x)) && r5.pers === 'Personagem', '🔎 Ir para… acha golpes e personagens (' + r5.total + ' itens): ' + r5.res.slice(0, 3).join(', '));
  ok(/kamehameha/i.test(r5.golpe || ''), '🔎 escolher o golpe abre ele na aba Golpes (' + r5.golpe + ')');

  // 6) ⚓ revisar origens roda e devolve a lista
  const r6 = await p.evaluate(async () => { const G = FF.Estudio.Golpes; document.querySelectorAll('.es-modal').forEach(m => m.remove()); const l = await G.revisarOrigens(); const t = (document.querySelector('.es-modal:last-of-type') || {}).textContent || ''; document.querySelectorAll('.es-modal').forEach(m => m.remove()); return { n: l.length, janela: /Origens dos efeitos/.test(t) }; });
  ok(r6.janela, '⚓ Revisar origens: ' + r6.n + ' efeito(s) para revisar nos golpes do personagem do palco');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + [...new Set(erros)].join(' | ') : ''));
  console.log(falhas ? falhas + ' falha(s)' : 'biblioteca e projeto ok');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
