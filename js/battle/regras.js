// ⚙ Regras "quando ___, então ___" (11/12, no estilo das folhas de eventos do Construct) e 💬 falas na luta.
//
// Uma regra: { id, nome?, quando: {evento, quem, valor?}, se?: [{teste, quem, valor}], entao: [{acao, ...}], uma?: true, chance?: 0–100, desligada? }
//   Mora no personagem (def.regras — "eu" = esse personagem: passivas, IA especial, falas) ou na batalha
//   (batalha.regras — "eu" não existe; "quem" escolhe o lutador pelo id ou pelo lado).
// Eventos (quando.evento):
//   inicio      — a luta começou (depois das falas de abertura)
//   rodada      — começo de uma rodada (valor = nº da rodada; vazio = toda rodada)
//   vida        — a vida de alguém ficou abaixo de valor % (uma vez por luta, salvo uma: false)
//   acertou     — alguém acertou um golpe que não foi defendido (sujeito = quem bateu)
//   critico     — acerto crítico (sujeito = quem bateu)
//   defendeu    — alguém defendeu (sujeito = quem defendeu; valor "perfeito" = só guarda perfeita)
//   apanhou     — alguém levou dano (sujeito = quem apanhou)
//   quebra      — a guarda de alguém quebrou (sujeito = quem ficou sem escudos)
//   ko          — alguém caiu (sujeito = quem caiu)
//   furia       — a Fúria de alguém encheu (sujeito = quem encheu)
//   golpe       — alguém usou um golpe (valor = id ou nome do golpe; vazio = qualquer)
// quem (de quem é o evento): eu · inimigo · aliado · heroi · vilao · qualquer · <id do personagem>
// Condições extras (se): vida_abaixo / vida_acima (valor %), ki_acima / ki_abaixo, rodada_min, sozinho (só ele de pé no time)
// Ações (entao[].acao):
//   fala {texto, quem?: eu|sujeito|<id>}   — balão de fala na luta
//   mensagem {texto}                        — faixa no meio da tela
//   ki {valor} · furia {valor} · curar {valor % da vida máx.} · dano {valor %} — em "em": eu|sujeito|time|inimigos
//   buff {buff} · transformar {forma} · usar {golpe} (a IA usa esse golpe na próxima vez que agir) · som {som} · musica {som}
//   tremer {forca} · vencer / perder (a luta acaba ali: ex. "sobreviva 5 rodadas" = rodada 6 → vencer)
window.FF = window.FF || {};

FF.Regras = {
  EVENTOS: [['inicio', 'A luta começa'], ['rodada', 'Começa a rodada…'], ['vida', 'A vida fica abaixo de…'], ['acertou', 'Acerta um golpe'], ['critico', 'Acerto crítico'],
    ['defendeu', 'Defende'], ['apanhou', 'Leva dano'], ['quebra', 'A guarda quebra'], ['ko', 'Cai (KO)'], ['furia', 'A Fúria enche'], ['golpe', 'Usa o golpe…']],
  QUEM: [['eu', 'este personagem'], ['inimigo', 'um inimigo dele'], ['aliado', 'um aliado dele'], ['heroi', 'um herói'], ['vilao', 'um inimigo (lado direito)'], ['qualquer', 'qualquer um']],
  TESTES: [['vida_abaixo', 'vida abaixo de %'], ['vida_acima', 'vida acima de %'], ['ki_acima', 'ki acima de'], ['ki_abaixo', 'ki abaixo de'], ['rodada_min', 'a partir da rodada'], ['sozinho', 'é o último de pé no time']],
  ACOES: [['fala', '💬 Falar'], ['mensagem', '📢 Mostrar mensagem'], ['ki', '⚡ Ganhar/perder ki'], ['furia', '🔥 Ganhar Fúria'], ['curar', '💚 Curar (% da vida)'], ['dano', '💥 Tirar vida (%)'],
    ['buff', '✨ Aplicar buff'], ['transformar', '🧬 Transformar em…'], ['usar', '🤖 IA usa o golpe…'], ['som', '♪ Tocar som'], ['musica', '🎵 Trocar a música'], ['tremer', '〰 Tremer a tela'],
    ['vencer', '🏆 Os heróis vencem'], ['perder', '💀 Os heróis perdem']],

  // as regras ativas numa luta: as de cada lutador (dono) + as da batalha (sem dono)
  todas(b) {
    if (b._regras) return b._regras;
    const l = [];
    (b.all || []).forEach(f => ((f.def && f.def.regras) || []).forEach(r => { if (r && !r.desligada && r.quando) l.push({ r, dono: f }); }));
    ((b.def && b.def.regras) || []).forEach(r => { if (r && !r.desligada && r.quando) l.push({ r, dono: null }); });
    b._regras = l;
    b._regrasFeitas = b._regrasFeitas || new Set();
    return l;
  },
  bate(quem, s, dono) {
    if (!s) return !quem || quem === 'qualquer' || (quem === 'eu' && !dono);
    switch (quem || 'qualquer') {
      case 'qualquer': return true;
      case 'eu': return !!dono && s === dono;
      case 'inimigo': return dono ? s.isHero !== dono.isHero : !s.isHero;
      case 'aliado': return dono ? s.isHero === dono.isHero && s !== dono : !!s.isHero;
      case 'heroi': return !!s.isHero;
      case 'vilao': return !s.isHero;
      default: return s.id === quem || (s.def && (s.def.id === quem || s.def.familia === quem));
    }
  },
  testar(b, t, dono, s) {
    const f = t.quem === 'sujeito' ? s : dono || s;
    if (!f) return false;
    const v = +t.valor || 0, vida = 100 * f.hp / Math.max(1, f.hpMax);
    switch (t.teste) {
      case 'vida_abaixo': return vida < v;
      case 'vida_acima': return vida > v;
      case 'ki_acima': return f.ki > v;
      case 'ki_abaixo': return f.ki < v;
      case 'rodada_min': return (b.rodada || 0) >= v;
      case 'sozinho': return (f.isHero ? b.heroes : b.enemies).filter(x => !x.ko).length === 1;
      default: return true;
    }
  },
  // dispara um evento: regras que batem rodam as ações; devolve uma promessa (falas no início/rodada esperam)
  async evento(b, evento, s, extra) {
    if (!b || b.semRegras) return;
    const lista = this.todas(b).filter(({ r }) => r.quando.evento === evento);
    if (!lista.length) return;
    const esperar = [];
    for (const item of lista) {
      const { r, dono } = item;
      if (dono && dono.ko && evento !== 'ko') continue;
      const q = r.quando;
      if (evento === 'rodada' && q.valor && +q.valor !== (extra && extra.rodada)) continue;
      if (evento === 'golpe' && q.valor && !(extra && (extra.id === q.valor || extra.nome === q.valor))) continue;
      if (evento === 'defendeu' && q.valor === 'perfeito' && !(extra && extra.perfeito)) continue;
      if (evento !== 'inicio' && !this.bate(q.quem, s, dono)) continue;
      if (evento === 'vida') { const vida = s ? 100 * s.hp / Math.max(1, s.hpMax) : 100; if (!(vida < (+q.valor || 50))) continue; }
      if ((r.se || []).some(t => !this.testar(b, t, dono, s))) continue;
      const chave = (r.id || JSON.stringify(r.quando)) + '|' + (dono ? dono.id + dono.lado : '-') + (evento === 'vida' && s ? '|' + s.id + s.lado : '');
      const uma = r.uma != null ? r.uma : (evento === 'inicio' || evento === 'vida' || evento === 'furia');
      if (uma && b._regrasFeitas.has(chave)) continue;
      if (r.chance != null && r.chance !== '' && +r.chance < 100) { const x = (b.rnd ? b.rnd() : Math.random()) * 100; if (x >= +r.chance) continue; }
      b._regrasFeitas.add(chave);
      if (b.registrar) b.registrar('regra', { regra: r.nome || r.id || evento, ator: dono || s || null });
      for (const a of (r.entao || [])) { const p = this.agir(b, a, dono, s); if (p && p.then) esperar.push(p); }
    }
    if (esperar.length) await Promise.all(esperar);
  },
  alvos(b, em, dono, s) {
    const base = dono || s;
    switch (em || 'eu') {
      case 'sujeito': return s ? [s] : [];
      case 'time': return base ? (base.isHero ? b.heroes : b.enemies).filter(x => !x.ko) : [];
      case 'inimigos': return base ? (base.isHero ? b.enemies : b.heroes).filter(x => !x.ko) : [];
      default: return base ? [base] : [];
    }
  },
  agir(b, a, dono, s) {
    const n = +a.valor || 0;
    switch (a.acao) {
      case 'fala': {
        const quem = a.quem === 'sujeito' ? s : a.quem && a.quem !== 'eu' ? (b.all || []).find(f => f.id === a.quem || (f.def && f.def.familia === a.quem)) : dono || s;
        return FF.Falas.dizer(b, quem, a.texto || '', a.d);
      }
      case 'mensagem': if (b.banner) b.banner(a.texto || '', a.d || 1.8); return null;
      case 'som': if (a.som) (b.audio || FF.Audio).play(a.som, null, FF.Audio && FF.Audio.pct ? FF.Audio.pct(a.vol) : 1); return null;
      case 'tremer': if (b.shake) b.shake(n || 8); return null;
      case 'usar': this.alvos(b, a.em, dono, s).forEach(f => { f._regraUsar = a.golpe; }); return null;
      case 'musica': if (b.audio && b.audio.music) b.audio.music(a.som || null); return null;
      case 'vencer': case 'perder':
        if (!b.over && b.finish) { b.over = true; if (b._tirarInput) { b._tirarInput(); b._tirarInput = null; } b.finish(a.acao === 'vencer'); }
        return null;
    }
    for (const f of this.alvos(b, a.em, dono, s)) {
      switch (a.acao) {
        case 'ki': if (f.addKi) f.addKi(n); else f.ki = Math.max(0, Math.min(f.kiMax || 100, f.ki + n)); if (b.popup) b.popup(f, (n >= 0 ? '+' : '') + n + ' KI', '#7fd8ff', -70); break;
        case 'furia': f.rage = Math.max(0, Math.min(100, (f.rage || 0) + n)); if (b.popup) b.popup(f, '+' + n + ' FÚRIA', '#ff9a3a', -70); break;
        case 'curar': { const v = Math.round(f.hpMax * n / 100); f.hp = Math.min(f.hpMax, f.hp + v); if (b.popup) b.popup(f, '+' + v, '#7fff9a', -70); break; }
        case 'dano': { const v = Math.round(f.hpMax * n / 100); f.hp = Math.max(1, f.hp - v); if (b.popup) b.popup(f, '-' + v, '#ff7a7a', -70); break; }
        case 'transformar': if (a.forma && f.def && f.def.formas && f.def.formas[a.forma] && f.formId !== a.forma && f.setForm) { f.setForm(a.forma); if (f.idle) f.idle(); if (b.popup) b.popup(f, '🧬 ' + (f.def.formas[a.forma].nome || a.forma), '#ffe27a', -90); } break;
        case 'buff': { const bd = a.buff && ((f.def && f.def.buffs) || {})[a.buff]; if (bd) { f.buffs = f.buffs || {}; f.buffs[a.buff] = Object.assign({ id: a.buff }, bd, { turnos: bd.turnos || 3 }); if (f.refazerSprite) f.refazerSprite(); if (b.popup) b.popup(f, '✨ ' + (bd.nome || a.buff), '#ffe27a', -90); } break; }
      }
    }
    return null;
  },
  // depois de cada contato (Battle.registrar 'contato'): crítico, defesa, dano, vida baixa
  contato(b, d) {
    if (!b || b.semRegras || !d || !d.ator || !d.alvo) return;
    const att = d.ator, def = d.alvo;
    // uma vez por golpe para cada lutador (uma rajada de 10 hits não dá 10 vezes a passiva); zera em Battle.registrar('acao')
    const g = b._regrasNoGolpe = b._regrasNoGolpe || new Set();
    const uma = (ev, f, extra) => { const k = ev + '|' + f.id + '|' + f.lado; if (g.has(k)) return; g.add(k); this.evento(b, ev, f, extra); };
    if (d.guarda) uma('defendeu', def, { perfeito: d.guarda === 'perfeito' });
    else {
      uma('acertou', att);
      if (d.qte && /^critico:/.test(d.qte) && !/:nada$/.test(d.qte)) uma('critico', att);
    }
    if (d.dano > 0) uma('apanhou', def);
    // a vida baixa é conferida depois do dano ser descontado (applyHit desconta logo depois de registrar)
    Promise.resolve().then(() => { this.evento(b, 'vida', def); if ((att.rage || 0) >= 100) this.evento(b, 'furia', att); if ((def.rage || 0) >= 100) this.evento(b, 'furia', def); });
  },
};

// 💬 balões de fala dentro da luta (abertura/vitória da batalha e ação "fala" das regras)
FF.Falas = {
  // uma fala por vez; quem chega espera a anterior. Promise resolve quando a fala sai da tela.
  dizer(b, f, texto, d) {
    if (!b || !texto) return Promise.resolve();
    const dur = Math.max(1.2, d || Math.min(4.5, 1.1 + texto.length * 0.045));
    const ant = b._falaFila || Promise.resolve();
    const p = ant.then(() => new Promise(res => {
      b.falaAtual = { f, texto, t0: FF.Clock.t, dur, nome: f ? (f.nome || (f.def && f.def.nome) || '') : '' };
      const fim = () => { if (b.falaAtual && b.falaAtual.texto === texto) b.falaAtual = null; res(); };
      b._pularFala = fim;
      FF.Clock.wait(dur).then(fim);
    }));
    b._falaFila = p;
    return p;
  },
  // sequência [{quem, texto}] (quem = id do personagem ou "narrador")
  async tocar(b, falas) {
    for (const x of (falas || [])) {
      if (!x || !x.texto) continue;
      const f = (b.all || []).find(o => o.id === x.quem || (o.def && o.def.familia === x.quem)) || null;
      await this.dizer(b, f, x.texto, x.d);
    }
  },
  desenhar(ctx, b) {
    const fa = b.falaAtual;
    if (!fa) return;
    const k = Math.min(1, (FF.Clock.t - fa.t0) / 0.15), sai = Math.max(0, Math.min(1, (fa.t0 + fa.dur - FF.Clock.t) / 0.2));
    const a = Math.min(k, sai);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 18px "Trebuchet MS", Arial, sans-serif';
    const maxW = 420, linhas = [], palavras = fa.texto.split(/\s+/);
    let l = '';
    for (const p of palavras) { const t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > maxW && l) { linhas.push(l); l = p; } else l = t; }
    if (l) linhas.push(l);
    const w = Math.min(maxW, Math.max(...linhas.map(x => ctx.measureText(x).width), fa.nome ? ctx.measureText(fa.nome).width : 0)) + 28;
    const h = linhas.length * 22 + (fa.nome ? 24 : 12) + 10;
    let x, y, ponta = null;
    const f = fa.f;
    if (f && !f.ko && !f.escondido) {
      const topo = f.y - (f.altura ? f.altura() : 120 * (f.scale || 2.5) / 2.5) - 18;
      x = Math.max(10, Math.min(FF.W - w - 10, f.x - w / 2)); y = Math.max(10, topo - h);
      ponta = { x: Math.max(x + 16, Math.min(x + w - 16, f.x)), y: y + h };
    } else { x = (FF.W - w) / 2; y = FF.H - h - 40; }
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.strokeStyle = '#1b1e28'; ctx.lineWidth = 3;
    ctx.beginPath();
    const r = 12;
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    if (ponta) { ctx.lineTo(ponta.x + 10, y + h); ctx.lineTo(ponta.x, y + h + 14); ctx.lineTo(ponta.x - 10, y + h); }
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    ctx.fill(); ctx.stroke();
    let ty = y + 8;
    if (fa.nome) { ctx.fillStyle = '#c4581a'; ctx.font = 'bold 15px "Trebuchet MS", Arial, sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(fa.nome, x + 14, ty); ty += 22; }
    ctx.fillStyle = '#1b1e28'; ctx.font = 'bold 18px "Trebuchet MS", Arial, sans-serif'; ctx.textBaseline = 'top';
    linhas.forEach((ln, i) => ctx.fillText(ln, x + 14, ty + i * 22));
    ctx.restore();
  },
};
