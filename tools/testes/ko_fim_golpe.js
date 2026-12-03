// Teste (03/12): 💀 quem zera a vida no meio de um golpe continua apanhando até o fim da animação e só cai depois.
// Na luta ("Testar na batalha" do Estúdio, que usa o execute de verdade): o alvo morre no 1º acerto do combo do Goku;
// a cena de KO só começa depois que o golpe termina; a vida fica zerada na hora; os acertos seguintes ainda fazem o alvo
// reagir (dano/lançado); no fim ele está nocauteado. Fora de um golpe (palco do Estúdio), cai na hora, como antes.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.route('https://api.github.com/**', r => r.abort());
  await p.goto('file://' + require('path').resolve(__dirname, '..', '..') + '/estudio.html?aba=golpes&personagem=goku&golpe=combo');
  await p.waitForFunction(() => FF.Estudio.pronto && FF.Estudio.Golpes && FF.Estudio.Golpes.doc && FF.Estudio.Golpes.palco._b, null, { timeout: 30000 });
  const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) process.exitCode = 1; };
  const nAcertos = await p.evaluate(() => FF.Estudio.Golpes.doc.linha.trilhas.find(t => t.tipo === 'acertos').clipes.length);
  ok(nAcertos >= 2, 'combo com vários acertos (' + nAcertos + ')');
  await p.evaluate(() => {
    const G = FF.Estudio.Golpes;
    window._k = { log: [], rodando: false, hitsDepois: 0, reacoes: [] };
    const run = FF.Script.run; FF.Script.run = async function () { _k.rodando = true; _k.log.push('golpe-inicio'); try { return await run.apply(this, arguments); } finally { _k.rodando = false; _k.log.push('golpe-fim'); } };
    const tocar = FF.KO.tocar; FF.KO.tocar = function (bb, att, def) { _k.log.push('ko' + (_k.rodando ? '-durante' : '-depois')); _k.koHp = def.hp; return tocar.apply(this, arguments); };
    const ah = FF.Battle.prototype.applyHit;
    FF.Battle.prototype.applyHit = function (att, def, move, spec, qte) {
      if (def !== att && def.lado !== att.lado && !def._zerar) { def._zerar = true; def.hp = 1; }   // morre no 1º acerto
      const zerado = def.hp <= 0, r = ah.apply(this, arguments);
      if (zerado) { _k.hitsDepois++; _k.reacoes.push(def.anim && def.anim.name); }
      if (def.hp <= 0 && !('hp0' in _k)) { _k.hp0 = def.hp; _k.koNaHora = def.ko; }
      return r;
    };
    FF.Battle.prototype.guardaDaIA = () => null;   // a IA não defende
    G.naBatalha();
  });
  await p.waitForFunction(() => FF.Estudio.Golpes.palco._fimBatalha, null, { timeout: 40000 });
  const k = await p.evaluate(() => { const B = FF.battle || FF.Estudio.Golpes.palco._bat; const alvo = B ? B.all.find(f => f._zerar) : null; return Object.assign({}, _k, { koFim: alvo ? alvo.ko : null, hpFim: alvo ? alvo.hp : null }); });
  console.log('   ', JSON.stringify(k.log));
  ok(k.hp0 === 0 && k.koNaHora === false, 'vida zera na hora, mas ainda não caiu (' + k.hp0 + ', ko ' + k.koNaHora + ')');
  ok(k.hitsDepois >= 1 && k.reacoes.length, 'acertos depois da vida zerada continuam (' + k.hitsDepois + ': ' + k.reacoes.join(',') + ')');
  ok(k.log.includes('ko-depois') && !k.log.includes('ko-durante'), 'cena de KO só depois do golpe');
  ok(k.log.indexOf('ko-depois') > k.log.indexOf('golpe-fim'), 'queda vem depois do fim da animação');
  ok(k.koFim !== false, 'no fim está nocauteado (' + k.koFim + ')');
  // palco do Estúdio (sem execute): cai na hora, como antes
  const palco = await p.evaluate(() => {
    const B = new FF.Battle({ herois: [], inimigos: [] }, FF.Estudio.Golpes.palco.stage, null, { entrada: false });
    const a = { lado: 'heroi', ko: false, dir: 1, stat: () => 100, addRage() {}, peito: () => ({ x: 0, y: 0 }), boost: 0, def: {} };
    let caiu = null; const tocar = FF.KO.tocar; FF.KO.tocar = () => { caiu = true; return Promise.resolve(); };
    const d = { lado: 'inimigo', ko: false, hp: 0, hpMax: 100, def: {}, isHero: false };
    B.derrubar(a, d, {}); FF.KO.tocar = tocar;
    return { caiu, ko: d.ko };
  });
  ok(palco.caiu && palco.ko, 'fora de um golpe: cai na hora');
  ok(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
})();
