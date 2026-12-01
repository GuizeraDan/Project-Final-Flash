// ✸ Rajada de hits (01/12): um acerto com hits > 1 dá vários hits dentro da barra dele, dividindo o dano; ritmo
// "animacao" = um hit por golpe da animação de quem solta; defendido = nenhum hit no contador e só o dano da guarda.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=combo');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const r = await p.evaluate(() => {
    const G = FF.Estudio.Golpes, L = G.doc.linha, ac = L.trilhas.find(t => t.tipo === 'acertos'), atk = L.trilhas.find(t => t.tipo === 'lutador' && t.quem === 'atacante');
    ac.clipes = [{ id: 'r1', tipo: 'acerto', t: 0.5, fracao: 1, forca: 'media', hits: 10, d: 0.9, anel: true }];
    L.duracao = Math.max(L.duracao, 2.5);
    const ts = G.temposHits(ac.clipes[0]);
    const ver = (def) => { G.ckDefendido.checked = def; G.ckDefendido.onchange(); G.irPara(2.2); const B = G.palco._b; return { combo: B.combo ? B.combo.n : 0, dano: B.alvo.hpMax - B.alvo.hp }; };
    const normal = ver(false), defendido = ver(true);
    ac.clipes[0].hits = 1; const um = ver(false);
    const c = ac.clipes[0]; delete c.hits; c.ritmo = 'animacao'; c.d = 0.9;
    atk.clipes = atk.clipes.filter(k => k.tipo !== 'anim'); atk.clipes.push({ id: 'aa', tipo: 'anim', t: 0.5, d: 1, anim: 'Attack_Light_1', loop: true });
    const R = FF.Linha.animDaRajada(c, L, G.palco._b.atk), tsA = G.temposHits(c);
    const ciclo = FF.Linha.duracaoAnim(R.a, R.fps);
    G.sel = 'r1'; G.renderProps();
    return { ts, normal, defendido, um, anim: R.nome, tsA, ciclo, props: !!document.querySelector('.es-rajada'), rot: G.tl.rotulo(c) };
  });
  ok(r.ts.length === 10 && Math.abs(r.ts[9] - 1.4) < 0.002, '10 hits espaçados de 0,5 s a 1,4 s');
  ok(r.normal.combo === 10, 'não defendido: contador chega a 10 (' + r.normal.combo + ')');
  ok(Math.abs(r.normal.dano - r.um.dano) <= r.um.dano * 0.25, 'dano dos 10 hits ≈ dano de 1 hit com a mesma fração total (' + r.normal.dano + ' × ' + r.um.dano + ')');
  ok(r.defendido.combo === 0 && r.defendido.dano > 0 && r.defendido.dano < r.normal.dano * 0.6, 'defendido: nenhum hit no contador, só um pouco de dano (' + r.defendido.dano + ')');
  ok(r.anim === 'Attack_Light_1' && r.tsA.length >= 1 && r.tsA.every((t, i) => !i || Math.abs(t - r.tsA[i - 1] - r.ciclo) < 0.01), 'ritmo da animação: um hit por volta da animação (' + r.tsA.join(', ') + ' · volta ' + r.ciclo.toFixed(3) + ' s)');
  ok(r.props && /×/.test(r.rot), 'propriedades da rajada e rótulo ×N na trilha (' + r.rot + ')');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
