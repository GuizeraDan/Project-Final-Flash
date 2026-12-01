// Teste do bloco Sprites/acervo/Projeto das 112 melhorias (040, 041, 044, 045, 046, 047, 048, 049, 050, 078, 079, 080).
// Uso: node tools/testes/estudio_projeto_112.js
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const RAIZ = require('path').resolve(__dirname, '..', '..');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA ') + m); if (!c) process.exitCode = 1; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + RAIZ + '/estudio.html?aba=sprites&sprite=gokubase&anim=' + 'Special_Kamehameha_Chao_Frente');
  await p.waitForFunction(() => FF.Estudio && FF.Estudio.pronto && FF.Estudio.Sprites.st.set, null, { timeout: 30000 });
  await p.waitForTimeout(500);

  // 040/041
  const r1 = await p.evaluate(() => ({ prev: !!document.querySelector('.ess-prev1'), titulo: (document.querySelector('.ess-q') || {}).title || '' }));
  ok(r1.prev, '041: prévia 1× na barra da aba Sprites');
  ok(/ms/.test(r1.titulo), '040: tira mostra o tempo real do quadro (' + r1.titulo.slice(0, 40) + '…)');

  // 046: onde é usado — preciso pelo sprite (Kamehameha do Goku usa esta animação)
  const r2 = await p.evaluate(async () => {
    const st = FF.Estudio.Sprites.st;
    const refs = await FF.EstudioUsos.buscar(st.id, st.nome);
    const outro = await FF.EstudioUsos.buscar('gokussj', st.nome);   // mesmo nome em outro sprite não se confunde
    return { n: refs.length, golpe: refs.some(r => r.onde === 'golpe' && r.clipe), rot: refs.slice(0, 3).map(r => r.rot), outro: outro.filter(r => refs.some(x => x.gid === r.gid && x.clipe === r.clipe && x.pid === r.pid)).length };
  });
  ok(r2.n > 0 && r2.golpe, '046: Onde é usado acha golpe + clipe (' + r2.n + ': ' + r2.rot.join(' | ') + ')');
  ok(r2.outro === 0, '046: referências de outro sprite com o mesmo nome não se misturam');
  // trocar: grava como edição de golpe
  const r3 = await p.evaluate(async () => {
    const st = FF.Estudio.Sprites.st, refs = (await FF.EstudioUsos.buscar(st.id, st.nome)).filter(r => r.onde === 'golpe').slice(0, 1);
    const novo = Object.keys(st.set.def.anims).find(n => n !== st.nome);
    const n = await FF.EstudioUsos.trocar(refs, st.id, st.nome, st.id, novo);
    const g = FF.Edicoes.dados().golpes[refs[0].pid][refs[0].gid];
    const tem = JSON.stringify(g).includes('"' + novo + '"');
    FF.Edicoes.set(['golpes', refs[0].pid, refs[0].gid], null);   // desfaz
    return { n, tem };
  });
  ok(r3.n >= 1 && r3.tem, '046: Trocar grava a animação nova no golpe (' + r3.n + ')');

  // 045 recentes
  const r4 = await p.evaluate(() => { FF.Estudio.Recentes.add('sprites', { sprite: 'fx', anim: 'Explosao4' }); FF.Estudio.Recentes.add('sons', 'tap_sound'); return { s: FF.Estudio.Recentes.lista('sprites')[0], a: FF.Estudio.Recentes.lista('sons')[0] }; });
  ok(r4.s && r4.s.anim === 'Explosao4' && r4.a === 'tap_sound', '045: 🕘 recentes de sprites e sons');
  await p.evaluate(() => FF.Estudio.abrir('favoritos'));
  await p.waitForTimeout(400);
  ok(/Usados por último/.test(await p.evaluate(() => document.body.innerText)), '045: Favoritos abre com "Usados por último"');

  // 050: nome acessível e foco de volta
  const r5 = await p.evaluate(async () => {
    const b = FF.Estudio.botao('✕', () => {}, 'Fechar (Esc)');
    const alvo = document.createElement('button'); document.body.appendChild(alvo); alvo.focus();
    const m = FF.Estudio.modal('Teste', document.createElement('div')); await new Promise(r => setTimeout(r, 20));
    const dentro = m.el.contains(document.activeElement); m.fechar(); await new Promise(r => setTimeout(r, 20));
    return { aria: b.getAttribute('aria-label'), voltou: document.activeElement === alvo, dentro, role: m.el.getAttribute('role') };
  });
  ok(r5.aria === 'Fechar' && r5.role === 'dialog', '050: botão de ícone com nome acessível e janela com role=dialog');
  ok(r5.dentro && r5.voltou, '050: foco entra na janela e volta ao fechar');

  // 078/079: importação com mídia com defeito não grava nada; falha no meio desfaz
  const r6 = await p.evaluate(async () => {
    const P = FF.Estudio.Projeto;
    const png = document.createElement('canvas'); png.width = png.height = 2;
    const bom = png.toDataURL('image/png');
    const pend0 = FF.Edicoes.pendentes().length;
    const ruim = { final_flash_projeto: 1, edicoes: { habilidades: { teste_x: { id: 'teste_x', nome: 'X', personagem: 'goku', golpe: { nome: 'X' } } } }, imagens: { 'assets/img/usr/a.png': bom, 'assets/img/usr/b.png': 'data:image/png;base64,QUJD' } };
    const v = await P.validar(ruim);
    let barrou = false; try { await P.aplicar(ruim, v, false); } catch (e) { barrou = true; }
    const nadaGravado = FF.Edicoes.pendentes().length === pend0 && !(await FF.ImagensUsr.ler('assets/img/usr/a.png'));
    // pacote bom, mas falha simulada depois da 1ª mídia: volta tudo
    const bomPkg = { final_flash_projeto: 1, edicoes: ruim.edicoes, imagens: { 'assets/img/usr/a.png': bom, 'assets/img/usr/c.png': bom } };
    P._falharDepois = 1;
    let falhou = false; try { await P.aplicar(bomPkg, null, false); } catch (e) { falhou = true; }
    P._falharDepois = null;
    const desfeito = FF.Edicoes.pendentes().length === pend0 && !(await FF.ImagensUsr.ler('assets/img/usr/a.png'));
    // sem falha: aplica e a diferença marca "criar"
    const dif = P.diferencas(bomPkg);
    const n = await P.aplicar(bomPkg, null, false);
    const aplicado = !!FF.Edicoes.dados().habilidades.teste_x && !!(await FF.ImagensUsr.ler('assets/img/usr/c.png'));
    FF.Edicoes.set(['habilidades', 'teste_x'], null);
    return { erros: v.erros.length, barrou, nadaGravado, falhou, desfeito, criar: dif[0] && dif[0].acao, n, aplicado };
  });
  ok(r6.erros === 1 && r6.barrou && r6.nadaGravado, '078: mídia com defeito no fim do pacote = nada gravado');
  ok(r6.falhou && r6.desfeito, '078: falha no meio da aplicação volta o aparelho ao estado de antes');
  ok(r6.criar === 'criar' && r6.n >= 1 && r6.aplicado, '079: diferenças (criar/substituir) e aplicação completa');

  // 080: V2 gravada durante o envio da V1 não é marcada como enviada
  const r7 = await p.evaluate(async () => {
    const I = FF.ImagensUsr, cam = 'assets/img/usr/v_teste.png';
    await I.gravar(cam, new Blob(['v1']), false);
    const gravarArq = FF.Edicoes.gravarArquivo;
    FF.Edicoes.gravarArquivo = async () => { await I.gravar(cam, new Blob(['v2']), false); };   // V2 chega no meio do envio
    try { await I.enviarPendentes(); } finally { FF.Edicoes.gravarArquivo = gravarArq; }
    const r = await I.ler(cam), txt = await r.blob.text();
    await I._op('readwrite', st => st.delete(cam));
    return { txt, enviada: r.enviada };
  });
  ok(r7.txt === 'v2' && !r7.enviada, '080: V2 local continua pendente depois da confirmação da V1');

  // 048: camadas no painel ☁
  await p.evaluate(() => FF.Estudio.abrirSync());
  await p.waitForTimeout(300);
  ok(/Neste aparelho/.test(await p.evaluate(() => (document.querySelector('.es-sync-camadas') || {}).textContent || '')), '048: painel ☁ mostra as camadas (tela, aparelho, enviando, publicado)');
  ok(!erros.length, 'sem erros de página' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
