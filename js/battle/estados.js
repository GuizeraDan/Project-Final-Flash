// Fase 5 da reformulação (10/12): 🗂 tabela de estados.
// Um ESTADO é forma + buffs ligados + Sparking (Fúria cheia). Forma, buff e Sparking são CAMADAS: cada uma só troca o
// que tem por cima da anterior (o buff "veste" animações por cima da forma; o Sparking troca a pose parada e a aura).
// FF.Estados.pose(def, estado, acao) responde com o próprio código do lutador (FF.Fighter: refazerSprite, animName,
// paradoSparking, paradoBuff) — a tabela do Estúdio, a prévia de Personagens e a luta usam a mesma resposta.
(function () {
  window.FF = window.FF || {};
  const ACOES = [['parado', 'Parado'], ['dano1', 'Dano 1'], ['dano2', 'Dano 2'], ['guarda', 'Guarda'], ['lancado', 'Lançado'], ['caido', 'Caído'],
    ['avancar', 'Avançar'], ['recuar', 'Recuar'], ['teleporte', 'Teleporte']];

  // lutador "de mentira" com o protótipo do FF.Fighter (sem posição nem barra): só o necessário para escolher a pose
  function lutador(def, est) {
    const f = Object.create(FF.Fighter.prototype);
    f.def = def; f.id = def.id; f.buffs = {}; f.rage = est.sparking ? 100 : 0; f.ko = false;
    (est.buffs || []).forEach(id => { const b = (def.buffs || {})[id]; if (b) f.buffs[id] = Object.assign({ id }, b); });
    f.formId = est.forma && def.formas[est.forma] ? est.forma : FF.Fighter.formaInicial(def);
    f.sprite = null; f._chaveSpriteBuff = null;
    try { f.refazerSprite(); } catch (e) { f.sprite = null; }
    return f;
  }

  // de onde vem a pose: 'sparking' | 'buff' | 'biblioteca' (animação escolhida da biblioteca para a forma) | 'forma' | 'reacao' | 'falta'
  function pose(def, est, acao) {
    const f = lutador(def, est);
    if (!f.sprite) return { acao, anim: null, de: 'falta', existe: false };
    let anim, de = 'forma';
    if (acao === 'parado') {
      const s = f.paradoSparking(), b = !s && f.paradoBuff();
      anim = s || b || f.animName('parado');
      if (s) de = 'sparking'; else if (b) de = 'buff';
    } else anim = f.animName(acao);
    if (de === 'forma' && /^@biblioteca:/.test(anim)) {
      const k = anim.slice(12);
      de = Object.values(f.buffs).some(b => b.animsBiblioteca && b.animsBiblioteca[k]) ? 'buff' : 'biblioteca';
    } else if (de === 'forma' && !(f.form.anims || {})[acao] && anim !== acao) de = 'reacao';
    const existe = !!(anim && f.sprite.has(anim));
    return { acao, anim, de: existe ? de : 'falta', existe, set: f.sprite, f };
  }

  // estados que valem a pena mostrar: cada forma ligada; cada buff por cima da forma em que ele existe (mostrar.forma
  // ou a forma inicial); Sparking por cima da forma inicial
  function lista(def) {
    const out = [], fi = FF.Fighter.formaInicial(def);
    for (const [id, fm] of Object.entries(def.formas || {})) {
      if (fm.desativada) continue;
      out.push({ id: 'forma:' + id, nome: fm.nome || id, forma: id, buffs: [], camada: 'forma' });
    }
    for (const [id, b] of Object.entries(def.buffs || {})) {
      const fm = (b.mostrar && b.mostrar.forma && def.formas[b.mostrar.forma]) ? b.mostrar.forma : fi;
      out.push({ id: 'buff:' + id, nome: (b.nome || id), forma: fm, buffs: [id], camada: 'buff', sobre: (def.formas[fm] && def.formas[fm].nome) || fm });
    }
    out.push({ id: 'sparking', nome: '⚡ Sparking', forma: fi, buffs: [], sparking: true, camada: 'sparking', sobre: (def.formas[fi] && def.formas[fi].nome) || fi });
    return out;
  }

  // sprites de que a tabela precisa (forma de cada estado + animações emprestadas da biblioteca)
  function spritesDe(def) {
    const ids = new Set();
    Object.values(def.formas || {}).forEach(fm => { if (fm.sprite) ids.add(fm.sprite); Object.values(fm.animsBiblioteca || {}).forEach(v => v && v.sprite && ids.add(v.sprite)); });
    Object.values(def.buffs || {}).forEach(b => Object.values(b.animsBiblioteca || {}).forEach(v => v && v.sprite && ids.add(v.sprite)));
    return [...ids];
  }

  FF.Estados = { ACOES, lutador, pose, lista, spritesDe };
})();
