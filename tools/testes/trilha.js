// 🎵 Teste da Trilha sonora (14/12, js/core/musica.js + js/estudio/trilha.js).
// Jogo: música por tela (mesma música não recomeça, troca cruza, "continuar", silêncio), introdução + loop (pula para o
// começo do loop no fim), música da luta (Perigo, Sparking, Supremo, Vitória) com batalha falsa, pausa abafa.
// Estúdio: Sons → 🎵 Trilha sonora abre, as 3 vistas montam, mudanças ficam no rascunho (_edPrevia) e 💾 grava em `trilha`.
// Fotos: /tmp/trilha_telas.png, trilha_musica.png, trilha_luta.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const raiz = path.resolve(__dirname, '..', '..');
  const porta = 8800 + Math.floor(Math.random() * 300);
  // servidor com Range (como o GitHub Pages): o http.server do Python não deixa pular para o meio de uma música longa
  const http = require('http'), fs = require('fs');
  const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf' };
  const srv = http.createServer((q, res) => {
    const arq = path.join(raiz, decodeURIComponent(q.url.split('?')[0]));
    if (!arq.startsWith(raiz) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); res.end(); return; }
    const tam = fs.statSync(arq).size, t = tipos[path.extname(arq)] || 'application/octet-stream', m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if (m) { const a = m[1] ? +m[1] : 0, z = m[2] ? +m[2] : tam - 1; res.writeHead(206, { 'Content-Type': t, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${z}/${tam}`, 'Content-Length': z - a + 1 }); fs.createReadStream(arq, { start: a, end: z }).pipe(res); }
    else { res.writeHead(200, { 'Content-Type': t, 'Accept-Ranges': 'bytes', 'Content-Length': tam }); fs.createReadStream(arq).pipe(res); }
  }).listen(porta, '127.0.0.1');
  srv.kill = () => srv.close();
  await new Promise(r => setTimeout(r, 200));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  let falhas = 0; const ok = (c, t) => { console.log((c ? 'OK   ' : 'FALHOU ') + t); if (!c) falhas++; };
  const semTrilha = () => {   // o teste não depende do que o usuário já mexeu na trilha
    let v; Object.defineProperty(window, 'FF_EDICOES', { configurable: true, get: () => v, set: (x) => { if (x) delete x.trilha; v = x; } });
  };
  const espera = (ms) => new Promise(r => setTimeout(r, ms));
  try {
    // ================= jogo =================
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(semTrilha);
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto('http://127.0.0.1:' + porta + '/index.html');
    await p.waitForFunction(() => window.FF && FF.Musica && FF.Edicoes, null, { timeout: 30000 });
    const r1 = await p.evaluate(async () => {
      const M = FF.Musica, w = (ms) => new Promise(r => setTimeout(r, ms)); M.pararJa();
      const out = {};
      M.tela('menu'); await w(1500);
      const el1 = M.atual().el; const t1 = el1.currentTime;
      M.tela('abertura'); await w(600);
      out.mesma = M.atual().el === el1 && M.atual().el.currentTime >= t1;
      M.tela('selecao'); await w(300);
      out.cruzando = M.faixas.length === 2 && M.atual().id === 'selecao_chala';
      await w(1200);
      out.trocou = M.faixas.length === 1 && M.atual().id === 'selecao_chala';
      M.tela('historia'); await w(300); out.continua = M.atual() && M.atual().id === 'selecao_chala';
      M.tela('derrota'); await w(1500); out.silencio = !M.atual();
      // introdução + loop: chegando no fim do trecho volta para o começo do loop
      M._edPrevia = { musicas: { menu_chala: { loop: 'introLoop', loopDe: 4, loopAte: 6 } } };
      M.tocar('menu_chala', { reiniciar: true, de: 5.6, fade: 0 }); await w(1100);
      const t = M.atual().el.currentTime; out.laco = t > 4 && t < 5.6; out.lacoT = t;
      M._edPrevia = null; M.pararJa();
      // tela com edição: Seleção continua a anterior
      M._edPrevia = { telas: { selecao: { ao: 'continuar' } } };
      M.tela('menu'); await w(900); M.tela('selecao'); await w(400); out.editada = M.atual().id === 'menu_chala' && M.faixas.length === 1;
      M._edPrevia = null; M.pararJa();
      // música da luta (batalha falsa)
      const heroi = { hp: 100, hpMax: 100, ko: false, rageCheia: false };
      const bt = { def: { musica: 'tournament_theme' }, heroes: [heroi], _musSupremo: null };
      M.tocar('tournament_theme', { fade: 0 }); await w(500);
      M.luta.iniciar(bt); out.lutaIni = M.luta.estado === 'luta';
      heroi.hp = 20; M.luta._t = 1; M.luta.avaliar(bt, 0.3);
      out.perigoPendente = M.luta._pendente === 'perigo';   // espera o compasso
      await w(3200); out.perigo = M.luta.estado === 'perigo' && Math.abs(M.atual().taxa - 1.06) < 0.001;
      heroi.rageCheia = true; M.luta._t = 1; M.luta.avaliar(bt, 0.3); await w(200);
      out.sparking = M.luta.estado === 'sparking' && Math.abs(M.atual().el.currentTime - 143.4) < 2;
      out.spDbg = [M.luta.estado, M.luta._pendente, M.atual() && M.atual().id, M.atual() && M.atual().el.currentTime];
      heroi.rageCheia = false; bt._musSupremo = { busy: true }; M.luta._t = 1; M.luta.avaliar(bt, 0.3); await w(200);
      out.supremo = M.luta.estado === 'supremo';
      M.luta.fim(true); await w(300); out.vitoria = M.luta.estado === 'vitoria' && M.atual().id === 'results_victory_theme';
      // pausa abafa
      M.abafar = 0.35; await w(200); out.abafa = M.atual().el.volume < 0.5 * FF.Audio.volMusica + 0.01; M.abafar = 1;
      M.luta.parar(); M.pararJa();
      return out;
    });
    ok(r1.mesma, 'Abertura → Menu: a mesma música não recomeça');
    ok(r1.cruzando && r1.trocou, 'Menu → Seleção: troca cruzada');
    ok(r1.continua, 'História continua a música anterior');
    ok(r1.silencio, 'Derrota = silêncio');
    ok(r1.laco, 'introdução + loop volta ao começo do trecho (t=' + (r1.lacoT || 0).toFixed(2) + ')');
    ok(r1.editada, 'edição da tela vale (Seleção continuando a do menu)');
    ok(r1.lutaIni && r1.perigoPendente && r1.perigo, 'Perigo espera o compasso e acelera a música');
    ok(r1.sparking, 'Sparking pula para o clímax ' + JSON.stringify(r1.spDbg));
    ok(r1.supremo, 'Supremo');
    ok(r1.vitoria, 'Vitória toca a música da tela Vitória');
    ok(r1.abafa, 'pausa abafa a música');
    ok(!erros.length, 'jogo sem erros na página ' + erros.join(' | '));

    // ================= Estúdio =================
    const c2 = await b.newContext({ viewport: { width: 1600, height: 900 } });
    await c2.addInitScript(semTrilha);
    const e = await c2.newPage(); const erros2 = []; e.on('pageerror', x => erros2.push(x.message));
    await e.goto('http://127.0.0.1:' + porta + '/estudio.html?aba=sons');
    await e.waitForSelector('.es-bt-trilha', { timeout: 40000 });
    // não envia nada ao GitHub: só o aparelho
    await e.evaluate(() => { FF.Edicoes.enviar = async () => ({ ok: true }); FF.Edicoes.conectado = () => false; });
    await e.click('.es-bt-trilha');
    await e.waitForSelector('.es-tri .es-tri-tela', { timeout: 10000 });
    ok(await e.locator('.es-tri-tela').count() === await e.evaluate(() => FF.Musica.TELAS.length), '🖥 Música por tela: todas as telas');
    ok(await e.locator('.es-tri-trilha').count() >= 4, 'faixas das músicas desenhadas');
    await e.click('.es-tri-tela[data-tela="historia"]');
    await e.waitForTimeout(200);
    ok(await e.locator('.es-tri-dir h3').innerText().then(t => /hist/i.test(t)), 'inspetor da tela escolhida');
    await e.locator('.es-tri-dir .es-tri-chip', { hasText: 'Trocar' }).click();
    await e.waitForTimeout(150);
    ok(await e.evaluate(() => FF.Musica._edPrevia && FF.Musica._edPrevia.telas.historia.ao === 'trocar'), 'mudança fica no rascunho (_edPrevia)');
    ok(await e.locator('.es-tri-sujo').isVisible(), 'aviso de alterações não salvas');
    await e.locator('.es-tri-dir .es-tri-chip', { hasText: 'Continuar a anterior' }).click();
    await e.click('.es-tri-tela[data-tela="selecao"]');
    await e.waitForTimeout(500);
    await e.screenshot({ path: '/tmp/trilha_telas.png' });
    // 🎞 ajuste
    await e.click('.es-tri-abas button[data-v="musica"]');
    await e.waitForSelector('.es-tri-grande canvas');
    await e.waitForFunction(() => FF.EstudioTrilha._picos.tournament_theme !== undefined, null, { timeout: 30000 });
    await e.waitForTimeout(400);
    ok(await e.evaluate(() => !!FF.EstudioTrilha._picos.tournament_theme), 'forma de onda lida pelo Web Audio');
    ok(await e.evaluate(() => FF.EstudioTrilha._bufBpm.tournament_theme > 60), 'ritmo detectado: ' + await e.evaluate(() => FF.EstudioTrilha._bufBpm.tournament_theme));
    await e.locator('.es-tri-dir .es-tri-chip', { hasText: 'Introdução + loop' }).click();
    await e.waitForTimeout(200);
    ok(await e.locator('.es-tri-sobre .m-de').count() === 1 && await e.locator('.es-tri-sobre .m-ate').count() === 1, 'linhas do loop aparecem');
    // arrasta o começo do loop até ~20 s
    const caixa = await e.locator('.es-tri-sobre').boundingBox();
    const de = await e.locator('.es-tri-sobre .m-de').boundingBox();
    const dur = await e.evaluate(() => FF.EstudioTrilha._dur.tournament_theme);
    await e.mouse.move(de.x + 1, de.y + 100); await e.mouse.down();
    await e.mouse.move(caixa.x + caixa.width * 20 / dur, de.y + 100, { steps: 5 }); await e.mouse.up();
    const ld = await e.evaluate(() => FF.Musica.cfgMusica('tournament_theme').loopDe);
    ok(ld > 15 && ld < 25, 'arrastar o começo do loop (' + ld + ' s)');
    await e.locator('.es-tri-ctl button', { hasText: 'Ajustar a emenda' }).click();
    const k = await e.evaluate(() => FF.Musica.cfgMusica('tournament_theme'));
    const n = (k.loopAte - k.loopDe) / (60 / k.bpm * 4);
    ok(Math.abs(n - Math.round(n)) < 0.01, 'emenda ajustada no compasso (' + n.toFixed(3) + ' compassos)');
    await e.waitForTimeout(300);
    await e.screenshot({ path: '/tmp/trilha_musica.png' });
    // ⚔ luta
    await e.click('.es-tri-abas button[data-v="luta"]');
    await e.waitForSelector('.es-tri-no');
    ok(await e.locator('.es-tri-no').count() === 7, '⚔ 7 caixas de estado');
    ok(await e.locator('.es-tri-grafo .seta').count() === 9, 'setas das transições');
    await e.locator('.es-tri-no', { hasText: 'Perigo' }).click();
    await e.waitForTimeout(150);
    await e.locator('.es-tri-sim .es-tri-chip', { hasText: 'Vida baixa' }).click();
    await e.waitForTimeout(400);
    ok(await e.evaluate(() => FF.Musica.luta._pendente === 'perigo' || FF.Musica.luta.estado === 'perigo'), 'simulador dispara a troca');
    // escolhe a transição Luta → Perigo e muda para "na hora"
    await e.locator('.es-tri-grafo .seta').nth(1).click();
    await e.waitForTimeout(150);
    await e.locator('.es-tri-dir .es-tri-chip', { hasText: 'Na hora' }).click();
    ok(await e.evaluate(() => FF.Musica.luta.transicao('luta', 'perigo').sair === 'hora'), 'transição editada vale na hora');
    await e.waitForTimeout(3000);
    await e.screenshot({ path: '/tmp/trilha_luta.png' });
    // 💾
    await e.click('.es-tri-salvar');
    await e.waitForTimeout(500);
    const salvo = await e.evaluate(() => FF.Edicoes.dados().trilha);
    ok(salvo && salvo.musicas.tournament_theme.loop === 'introLoop' && salvo.luta.transicoes.some(t => t.de === 'luta' && t.para === 'perigo' && t.sair === 'hora'), '💾 gravou em edicoes.trilha só o que mudou');
    ok(!salvo.telas || !salvo.telas.historia, 'tela devolvida ao padrão não fica gravada');
    ok(await e.locator('.es-tri-sujo').isHidden(), 'sem aviso depois de salvar');
    await e.click('.es-tri-voltar');
    ok(await e.locator('.es-tri').count() === 0 && await e.evaluate(() => !FF.Musica._edPrevia), 'voltar fecha e solta o rascunho');
    ok(!erros2.length, 'Estúdio sem erros na página ' + erros2.join(' | '));
  } catch (x) { console.log('FALHOU (exceção) ' + x.stack); falhas++; }
  await b.close(); srv.kill();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
