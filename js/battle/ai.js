// IA dos inimigos: escolhe um golpe pelos pesos definidos no JSON do personagem
// ("ia": [{golpe, peso, kiMin?, hpAbaixo?}]), respeitando o custo de ki.
// Personagens sem "ia" (ex.: heróis usados como inimigos na Batalha Livre) ganham regras automáticas.
// Habilidades criadas no Estúdio (hab_*) equipadas entram sempre: com a regra da lista, se houver, ou com a automática.
window.FF = window.FF || {};

FF.AI = {
  regrasAuto(actor) {
    return (actor.form.golpes || []).map(id => {
      const m = actor.def.golpes[id];
      if (!m || m.supremo) return null;
      if (FF.UI && FF.UI.visivel && !FF.UI.visivel(actor, m)) return null;
      const txt = JSON.stringify(m.roteiro || []);
      if (m.requer && FF.UI && FF.UI.meets && !FF.UI.meets(actor, m.requer)) return null;
      if (/"transformar"/.test(txt)) return { golpe: id, peso: actor.formId === (actor.def.formaInicial || 'base') ? 1 : 0 };
      if (/"ki"\s*:/.test(txt) && !/"(acerto|projetil)"/.test(txt)) return { golpe: id, peso: actor.ki < 30 ? 3 : 0.3 };
      if (/"(acerto|projetil|lancarObjeto|atordoar)"/.test(txt)) return { golpe: id, peso: m.custoKi ? 3 : 4 };
      return { golpe: id, peso: 1 };
    }).filter(r => r && r.peso > 0);
  },

  // peso: vazio/ausente = 1; 0 = regra desativada (antes "peso || 1" sorteava regras com peso 0)
  peso(r) { return r.peso == null || r.peso === '' ? 1 : Math.max(0, +r.peso || 0); },

  // por que cada regra está (ou não) elegível agora — usado na escolha, no log e no Estúdio
  avaliar(actor) {
    let regras = actor.form.ia || actor.def.ia || this.regrasAuto(actor);
    // IA de lista fixa: as ⭐ habilidades equipadas que não estão na lista entram com o peso automático
    if (actor.form.ia || actor.def.ia) {
      const na = new Set(regras.map(r => r.golpe));
      regras = regras.concat(this.regrasAuto(actor).filter(r => r.golpe.startsWith('hab_') && !na.has(r.golpe)));
    }
    return regras.map(r => ({ regra: r, golpe: r.golpe, peso: this.peso(r), motivo: this.motivo(actor, r) }));
  },
  // '' = elegível; senão a causa
  motivo(actor, r) {
    const m = actor.def.golpes[r.golpe];
    if (!m) return 'golpe inexistente';
    if (this.peso(r) <= 0) return 'peso 0 (desativada)';
    if (m.supremo) return 'supremo (só com a Fúria cheia)';
    if (FF.UI && FF.UI.visivel && !FF.UI.visivel(actor, m)) return 'não aparece nesta forma/buff';
    if ((m.custoKi || 0) > actor.ki) return 'faltam ' + ((m.custoKi || 0) - Math.floor(actor.ki)) + ' Ki';
    if (m.requer && FF.UI && FF.UI.meets && !FF.UI.meets(actor, m.requer)) return 'requisito não cumprido';
    if (r.hpAbaixo && actor.hp / actor.hpMax > r.hpAbaixo) return 'só com HP abaixo de ' + Math.round(r.hpAbaixo * 100) + '%';
    if (r.kiAbaixo && actor.ki >= r.kiAbaixo) return 'só com Ki abaixo de ' + r.kiAbaixo;
    if (r.kiMin && actor.ki < r.kiMin) return 'só com Ki a partir de ' + r.kiMin;
    return '';
  },
  // golpe válido para usar como reserva (mesma validação de custo, forma e requisito)
  valido(actor, id) {
    const m = actor.def.golpes[id];
    return !!m && !m.supremo && (m.custoKi || 0) <= actor.ki && (m.custoFuria || 0) <= (actor.rage || 0) && !(FF.UI && FF.UI.visivel && !FF.UI.visivel(actor, m)) && !(m.requer && FF.UI && FF.UI.meets && !FF.UI.meets(actor, m.requer));
  },
  // reserva quando nenhuma regra serve: o primeiro golpe válido da forma (grátis de preferência); se nada servir, null = esperar
  reserva(actor) {
    const ids = actor.form.golpes || [];
    return ids.find(id => this.valido(actor, id) && !(actor.def.golpes[id].custoKi)) || ids.find(id => this.valido(actor, id)) || null;
  },

  choose(actor, target, battle) {
    const av = this.avaliar(actor);
    const ok = av.filter(a => !a.motivo);
    const log = { ator: actor.nome || actor.id, quando: Date.now(), regras: av.map(a => ({ golpe: a.golpe, peso: a.peso, motivo: a.motivo })), escolhido: null, sorteio: null, reserva: false };
    let escolhido;
    if (!ok.length) { escolhido = this.reserva(actor); log.reserva = true; }
    else {
      const total = ok.reduce((s, a) => s + a.peso, 0);
      const rnd = (battle && battle.rnd) ? battle.rnd() : Math.random();
      let x = rnd * total; log.sorteio = { valor: +(rnd * total).toFixed(3), total: +total.toFixed(3) };
      escolhido = ok[ok.length - 1].golpe;
      for (const a of ok) { x -= a.peso; if (x <= 0) { escolhido = a.golpe; break; } }
    }
    log.escolhido = escolhido;
    this.ultimo = log;
    (this.historico = this.historico || []).push(log); if (this.historico.length > 30) this.historico.shift();
    if (battle && battle.registrar) battle.registrar('ia', { ator: actor, golpe: escolhido, log });
    return escolhido;
  },
  // texto para o "Por que <nome> escolheu isso?"
  explicar(log) {
    if (!log) return 'Nenhuma escolha registrada ainda.';
    const l = [log.ator + ' escolheu: ' + (log.escolhido || 'esperar') + (log.reserva ? ' (nenhuma regra servia — reserva válida)' : '')];
    if (log.sorteio) l.push('Sorteio ' + log.sorteio.valor + ' de ' + log.sorteio.total + ' (soma dos pesos elegíveis).');
    log.regras.forEach(r => l.push((r.motivo ? '✗ ' : '✓ ') + r.golpe + ' · peso ' + r.peso + (r.motivo ? ' — ' + r.motivo : '')));
    return l.join('\n');
  },
};
