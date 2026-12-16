// Motor de batalha por turnos: fluxo de turnos, dano, guarda cronometrada,
// golpes críticos, efeitos, projéteis e desenho da cena.
window.FF = window.FF || {};

// TELA LÓGICA: 1280×720 (16:9). Telas mais largas ganham largura (até 1600, main.js); a altura é sempre 720.
// Conteúdo montado na tela antiga de 1084×580 (posições das batalhas, pontos de tela dos golpes) fica centralizado:
// FF.legado() = deslocamento desse conteúdo antigo dentro da tela atual.
FF.BW = 1280;
FF.W = 1280;
FF.legado = () => ({ x: (FF.W - 1084) / 2, y: (FF.H - 580) / 2 });
// versão mostrada no título e na batalha (aviso de pré-alpha)
FF.VERSAO = { fase: 'PRÉ-ALPHA', build: '0.0.1' };
// CAMPO DE VISÃO (Opções / pausa; FF.Save "fov"): multiplica o tamanho de tudo na batalha (lutadores, efeitos, raios,
// deslocamentos dos golpes) — menor = câmera mais longe. Muda na hora (Battle.mudarFov).
FF.FOV = {
  NIVEIS: { perto: 1, normal: 0.88, longe: 0.78, bemlonge: 0.7 },
  id() { const v = FF.Save && FF.Save.get && FF.Save.get().fov; return this.NIVEIS[v] ? v : 'normal'; },
  valor() { return this.NIVEIS[this.id()]; },
  ligar() {
    document.querySelectorAll('#fov, [data-p="fov"]').forEach(sel => {
      sel.value = this.id();
      sel.onchange = () => {
        if (FF.Save) FF.Save.set({ fov: sel.value });
        document.querySelectorAll('#fov, [data-p="fov"]').forEach(o => (o.value = sel.value));
        if (FF.battle && FF.battle.mudarFov) FF.battle.mudarFov(this.valor());   // luta em andamento: muda na hora
      };
    });
  },
};
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => FF.FOV.ligar());
// CENAS DE GOLPE (Opções / pausa; FF.Save "cenas"): golpes 💥 rush e 🔥 supremo viram uma cena só com quem ataca e o
// alvo, num palco fixo (o mesmo do palco do Estúdio). ligadas (todo golpe que acerta) | supremos (só o Supremo; os outros na formação)
FF.Cenas = {
  ids: ['ligadas', 'supremos'],   // ("desligadas" saiu: quem tinha escolhido volta para "ligadas")
  id() { const v = FF.Save && FF.Save.get && FF.Save.get().cenas; return this.ids.includes(v) ? v : 'ligadas'; },
  ligar() {
    document.querySelectorAll('#cenas, [data-p="cenas"]').forEach(sel => {
      sel.value = this.id();
      sel.onchange = () => {
        if (FF.Save) FF.Save.set({ cenas: sel.value });
        document.querySelectorAll('#cenas, [data-p="cenas"]').forEach(o => (o.value = sel.value));
      };
    });
  },
};
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => FF.Cenas.ligar());
// DIFICULDADE (Opções / pausa → Dificuldade; FF.Save "dificuldade"): quanto o inimigo defende, janela da guarda/crítico
// perfeitos e força dos inimigos. guarda = chance de defender um golpe; perfeita = parte das defesas que é perfeita
// (dano 0 + contra-ataque no corpo a corpo); contraPerf = chance de defender perfeito o SEU contra-ataque (→ PERCEPÇÃO)
FF.Dificuldade = {
  NIVEIS: {
    facil: { nome: 'Fácil', guarda: 0.10, perfeita: 0.25, contraPerf: 0.10, janelaPerf: 0.13, vida: 0.9, ataque: 0.85 },
    normal: { nome: 'Normal', guarda: 0.28, perfeita: 0.35, contraPerf: 0.25, janelaPerf: 0.10, vida: 1, ataque: 1 },
    dificil: { nome: 'Difícil', guarda: 0.36, perfeita: 0.40, contraPerf: 0.40, janelaPerf: 0.075, vida: 1.1, ataque: 1.1 },
  },
  id() { const v = FF.Save && FF.Save.get && FF.Save.get().dificuldade; return this.NIVEIS[v] ? v : 'normal'; },
  // 008: no Treinamento cada parte da dificuldade pode ser mudada sozinha (def.treino.dif: guarda, perfeita, contraPerf, janelaPerf)
  atual() {
    const base = this.NIVEIS[this.id()], o = FF.battle && FF.battle.def && FF.battle.def.treino && FF.battle.def.treino.dif;
    return o && Object.keys(o).length ? Object.assign({}, base, o) : base;
  },
  mudar(v) { if (this.NIVEIS[v] && FF.Save) FF.Save.set({ dificuldade: v }); },
  // liga os <select> de dificuldade (Opções do título e da pausa)
  ligar() {
    document.querySelectorAll('#dificuldade, [data-p="dificuldade"]').forEach(sel => {
      sel.value = this.id();
      sel.onchange = () => { this.mudar(sel.value); document.querySelectorAll('#dificuldade, [data-p="dificuldade"]').forEach(o => (o.value = sel.value)); };
    });
  },
};
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => FF.Dificuldade.ligar());
FF.H = 720;

FF.Battle = class {
  constructor(def, stage, ui, servicos) {
    this.def = def;
    // 067: serviços que a simulação usa, passados por quem cria a batalha (jogo, palco do Estúdio, testes):
    //   audio (play/voice/music), rndVisual (sorteio do que é só visual), entrada (false = não escuta o botão de ação).
    // O sorteio do combate é sempre b.rnd (semente própria). O tempo segue em FF.Clock (docs/TEMPO.md).
    servicos = servicos || {};
    this.audio = servicos.audio || FF.Audio;
    this.rndVisual = servicos.rndVisual || Math.random;
    this.stage = stage;
    this.ui = ui;
    // campo de visão (não vale no palco do Estúdio, que monta os golpes no tamanho original)
    this.fov = def.id === 'estudio' ? 1 : FF.FOV.valor();
    this.scale = (def.escala || 2.5) * this.fov;
    this.groundY = (stage.chaoY || 470) + (FF.H - 580);   // chaoY dos cenários é da tela antiga (580): mesma distância até a base
    // perspectiva diagonal (Opções → Perspectiva): lutadores em fileiras de profundidade, como no Attack of the Saiyans
    this.persp = true;   // sempre diagonal (a visão lateral foi tirada do jogo e do Estúdio)
    this.heroes = [];
    this.enemies = [];
    this.fxList = [];
    this.projectiles = [];
    this.texts = [];
    this.qtes = [];
    this.tweens = [];
    this.shakeAmt = 0;
    this.flashAmt = 0;
    // 068: sorteio do COMBATE (dano, IA, alvo, guarda da CPU) separado do visual (tremor, partículas, vozes):
    // semente registrada → a mesma rodada dá o mesmo resultado com efeitos ligados ou desligados (replays)
    this.semente = (this.def && this.def.semente != null) ? (this.def.semente >>> 0) : ((this.rndVisual() * 4294967296) >>> 0);
    { let s = this.semente; this.rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    this.bannerTxt = null;
    this.over = false;
    this.lockUntil = 0;
    this.turnLabel = '';
    this.fx = FF.Assets.sprites.fx;
    this.fx2 = FF.Assets.sprites.fx_extra || null;   // explosões, rochas, Genki Dama...
    this.objs = {};
    this.paralelos = [];                             // sub-roteiros de parceiros (Sparking Combo)                                  // objetos persistentes de golpes (ex.: Genki Dama crescendo)
    this.stageSprite = FF.Assets.sprites[stage.sprite];
    if (servicos.entrada !== false) this._tirarInput = FF.Input.onAction((e) => this.onPress(e));
    // 🔊 sons prontos antes de tocar (no site: baixados e decodificados uma vez — tocam na hora certa)
    try {
      FF.Audio.preload(FF.Audio.BASICOS);
      const ed = FF.Edicoes && FF.Edicoes.dados ? FF.Edicoes.dados() : {};
      [ed.entrada, ed.saida, ed.ko, ed.sparking && ed.sparking.entrada].forEach(x => FF.Audio.preloadDe(x));
    } catch (e) { /* sem som */ }
  }

  get all() { return this.heroes.concat(this.enemies); }

  static ofensivo(mv) {
    const j = JSON.stringify(mv.roteiro || []);
    return /"(acerto|projetil|lancarObjeto|atordoar)"/.test(j);
  }

  addFighter(charDef, lado, idx) {
    try { FF.Audio.preloadDe(charDef); } catch (e) { /* sem som */ }   // vozes e sons dos golpes dele
    if (FF.Cartao) FF.Cartao.preparar(charDef);   // 🪪 artes do cartão de ataque já carregando
    const pos = lado === 'heroi' ? this.def.posicoes.herois : this.def.posicoes.inimigos;
    // ajustes por batalha (ex.: Raditz com mais vida contra 3 heróis)
    // ajustes valem para o lado inimigo (na Batalha Livre o mesmo personagem pode estar nos dois lados)
    const aj = lado === 'inimigo' ? (this.def.ajustes || {})[charDef.id] : (this.def.ajustesHerois || {})[charDef.id];
    if (aj) charDef = Object.assign({}, charDef, { atributos: Object.assign({}, charDef.atributos, aj) });
    // dificuldade: vida e ataque dos inimigos
    if (lado === 'inimigo' && !this.semDesafios) {
      const D = FF.Dificuldade.atual(), at = charDef.atributos || {};
      if (D.vida !== 1 || D.ataque !== 1) charDef = Object.assign({}, charDef, { atributos: Object.assign({}, at, { hp: Math.round((at.hp || 1000) * D.vida), ataque: Math.round((at.ataque || 100) * D.ataque) }) });
    }
    // melhorias compradas com AP (só heróis)
    if (lado === 'heroi' && FF.Treino) charDef = Object.assign({}, charDef, { atributos: FF.Treino.aplicar(charDef.id, charDef.atributos) });
    // pergaminhos de técnica: golpes de nível II/III (cópia dos golpes, o personagem carregado não muda)
    if (lado === 'heroi' && FF.Treino && FF.Treino.aplicarTec) charDef = Object.assign({}, charDef, { golpes: FF.Treino.aplicarTec(charDef.id, charDef.golpes) });
    // posições do JSON são para a tela base de 1084 px; em telas mais largas, centraliza
    const offX = (FF.W - 1084) / 2;
    // cápsula Peso de Treino: −10% de velocidade (e +30% de AP no fim)
    const caps = lado === 'heroi' && FF.Capsulas ? FF.Capsulas.equipadas(charDef.id) : [];
    if (caps.includes('peso')) charDef = Object.assign({}, charDef, { atributos: Object.assign({}, charDef.atributos, { velocidade: Math.round((charDef.atributos.velocidade || 10) * 0.9) }) });
    const f = new FF.Fighter(charDef, lado, (pos[idx] != null ? pos[idx] : pos[0]) + offX, this.groundY, this.scale);
    f.audio = this.audio;   // 067: vozes pelo serviço de áudio da batalha
    const lista = lado === 'heroi' ? this.heroes : this.enemies;
    // forma escolhida na seleção (Batalha Livre / Treino): def.formas = {herois: [..], inimigos: [..]}
    const fEsc = ((this.def.formas || {})[lado === 'heroi' ? 'herois' : 'inimigos'] || [])[lista.length];
    if (fEsc && charDef.formas && charDef.formas[fEsc] && fEsc !== f.formId) f.setForm(fEsc);
    const iguais = lista.filter(x => x.id === f.id);
    if (iguais.length) {   // vários do mesmo (ex.: Saibamen): A, B, C...
      if (iguais.length === 1) iguais[0].sufixo = ' A';
      f.sufixo = ' ' + String.fromCharCode(65 + iguais.length);
    }
    // Pontos de Impulso: todo mundo começa com 0 (ganha 1 por turno, até 5; gasta até 3 num golpe)
    f.impulso = 0; f.boost = 0;
    // cápsulas equipadas no Treinamento (só heróis)
    f.capsulas = caps;
    if (f.capsulas.includes('kiplus')) f.ki = Math.min(f.kiMax, f.ki + 30);
    if (f.capsulas.includes('faixa')) f.impulso = 1;
    // escudos (Quebra de Guarda): só no time inimigo; fraquezas = tipos de golpe ("corpo", "energia")
    if (lado === 'inimigo') {
      const e = charDef.escudos || { n: 3, fraquezas: ['corpo'] };
      f.escudosMax = Math.max(1, e.n || 3); f.escudos = f.escudosMax;
      f.fraquezas = (e.fraquezas || ['corpo']).slice(); f.fraqVistas = new Set();
    }
    // fileira escolhida na aba Batalhas do Estúdio (def.fileiras = {herois: [0|0.5|1|null…], inimigos: […]}): fica nela
    const fil = ((this.def.fileiras || {})[lado === 'heroi' ? 'herois' : 'inimigos'] || [])[lista.length];
    if (fil === 0 || fil === 0.5 || fil === 1) f.profFixa = fil;
    lista.push(f);
    return f;
  }

  // efeito do golpe na ordem da próxima rodada (linha do tempo, como no FFX): "velocidade" no golpe (número) ou padrão
  static velGolpe(m) {
    if (!m) return 0;
    if (typeof m.velocidade === 'number') return m.velocidade;
    if (m.velocidade === 'rapido') return 25;
    if (m.velocidade === 'lento') return -25;
    if (m.supremo) return -40;
    if (m.tipo === 'transformacao' || FF.Battle.roteiroTransforma(m.roteiro)) return -25;
    if (/carregar/i.test(m.nome || '')) return -15;
    if (m.tipo === 'corpo') return 10;
    return 0;
  }

  // ⚡ 10/12: a ordem da rodada é prevista a cada quadro; transformar o roteiro inteiro em texto toda vez custava ~2% da CPU
  // parado. Guardado por roteiro (objeto novo ao salvar = conta de novo).
  static roteiroTransforma(r) {
    if (!r || typeof r !== 'object') return false;
    const W = FF.Battle._transfCache || (FF.Battle._transfCache = new WeakMap());
    let v = W.get(r);
    if (v === undefined) { v = /"transformar"/.test(JSON.stringify(r)); W.set(r, v); }
    return v;
  }

  // ícone da intenção do inimigo: 💥 supremo · ⚡ carregar ki · 👊 corpo a corpo · 🔥 energia · ✨ suporte/forma
  static iconeIntencao(m) {
    if (m.supremo) return '💥';
    if (/carregar/i.test(m.nome || '')) return '⚡';
    const t = FF.Battle.tipoGolpe(m);
    return t === 'corpo' ? '👊' : t === 'energia' ? '🔥' : '✨';
  }

  // ordem prevista da PRÓXIMA rodada (095/099): mesma regra do run(); quem ainda não agiu conta com o golpe planejado/pretendido
  previsaoOrdem(planos) {
    const ini = (f) => {
      let prox = f.iniciativaProx || 0;
      const p = planos && planos.get && planos.get(f);
      if (p && !(this.jaAgiu && this.jaAgiu.has(f))) prox = FF.Battle.velGolpe(f.def.golpes[p.moveId]);
      return f.stat('velocidade') + prox - (f.atordoado > 1 ? 1000 : 0);
    };
    return this.all.filter(f => !f.ko).sort((a, b) => (ini(b) - ini(a)) || ((b.isHero ? 1 : 0) - (a.isHero ? 1 : 0)));
  }

  // 003/093: prévia tática de um golpe contra um alvo (mesmas regras do applyHit, sem sorteio): faixa de dano,
  // % da vida, escudos tirados, fraqueza (só se já foi descoberta), contatos e efeito na próxima rodada
  static previaTatica(actor, target, move, boost) {
    if (!move || !actor) return null;
    boost = boost || 0;
    const num1 = (v) => v == null || v === '' || isNaN(+v) ? 1 : +v;
    let fr = 0, contatos = 0;
    const L = ((move.roteiro || []).find(p => p && p.linha) || {}).linha;
    if (L) (L.trilhas || []).forEach(tr => (tr.clipes || []).forEach(c => { if (c.tipo === 'acerto') { fr += num1(c.fracao); contatos += Math.max(1, Math.round(+c.hits || 1)); } else if (c.tipo === 'projetil') { fr += num1(c.acerto && c.acerto.fracao != null ? c.acerto.fracao : 0.3); contatos++; } }));
    else JSON.stringify(move.roteiro || []).replace(/"fracao":\s*([\d.]+)/g, (m, v) => { fr += +v; contatos++; return m; });
    if (!contatos && FF.Battle.ofensivo(move)) { fr = 1; contatos = 1; }
    const tipo = FF.Battle.tipoGolpe(move);
    const out = { tipo, contatos, iniciativa: FF.Battle.velGolpe(move), custo: move.custoKi || 0 };
    if (!target || !FF.Battle.ofensivo(move)) return out;
    const def = target;
    let base = num1(move.poder) * fr * actor.stat('ataque') * 100 / (100 + def.stat('defesa')) * (1 + 0.25 * boost);
    const visto = tipo && def.fraqVistas && def.fraqVistas.has(tipo);
    const fraca = tipo && (def.fraquezas || []).includes(tipo);
    if (def.quebrado) base *= 1.6;
    out.fraqueza = !def.escudosMax ? 'sem escudos' : visto ? (fraca ? 'sim' : 'não') : (def.fraqVistas && def.fraqVistas.size >= (def.fraquezas || []).length ? 'não' : '?');
    if (out.fraqueza === 'sim') base *= 1.15;
    out.dano = [Math.round(base * 0.9), Math.round(base * 1.1)];
    out.pctVida = Math.round(100 * base / Math.max(1, def.hpMax));
    out.derruba = base * 0.9 >= def.hp;
    out.escudos = out.fraqueza === 'sim' && !def.quebrado ? Math.min(def.escudos, 1 + boost + (move.supremo ? 1 : 0)) : 0;
    out.quebra = out.escudos > 0 && out.escudos >= def.escudos;
    return out;
  }
  static textoPrevia(p, alvoNome) {
    if (!p) return '';
    const l = [];
    if (p.dano) l.push('≈ ' + p.dano[0] + '–' + p.dano[1] + ' de dano (' + p.pctVida + '% da vida de ' + alvoNome + ')' + (p.derruba ? ' · derruba!' : ''));
    l.push((p.tipo === 'corpo' ? '👊 Corpo' : p.tipo === 'energia' ? '🔥 Energia' : '✨ Sem afinidade') + ' · ' + p.contatos + ' contato(s)');
    if (p.fraqueza) l.push(p.fraqueza === 'sim' ? '🛡 fraqueza: tira ' + p.escudos + ' escudo(s)' + (p.quebra ? ' → QUEBRA' : '') : p.fraqueza === '?' ? '🛡 fraqueza ainda desconhecida' : p.fraqueza === 'não' ? '🛡 não é a fraqueza' : '');
    if (p.iniciativa) l.push(p.iniciativa > 0 ? '▲ age antes na próxima rodada (+' + p.iniciativa + ')' : '▼ age depois na próxima rodada (' + p.iniciativa + ')');
    return l.filter(Boolean).join(' · ');
  }

  // janela perfeita de um anel (🧪 013: Kuririn tem janela de crítico 50% maior)
  janelaPerf(q) {
    const j = FF.Dificuldade.atual().janelaPerf;
    return q && q.mode === 'critico' && FF.Exp && FF.Exp.ligado('passivas') && this.atual && /^krillin/.test(this.atual.id || '') ? j * 1.5 : j;
  }

  // intenção escrita (002): além do ícone, uma palavra que diz o que vem
  static textoIntencao(m) {
    if (m.supremo) return 'Supremo';
    if (/carregar/i.test(m.nome || '')) return 'Carregar Ki';
    if (m.tipo === 'transformacao' || /"transformar"/.test(JSON.stringify(m.roteiro || []))) return 'Transformar';
    const t = FF.Battle.tipoGolpe(m);
    return t === 'corpo' ? 'Corpo' : t === 'energia' ? 'Energia' : 'Suporte';
  }

  // tipo de golpe para as fraquezas: "corpo" | "energia" | null (suporte)
  // o golpe leva quem ataca até o alvo? (passo "irAte" ou clipe mover/teleporte "até o alvo" na trilha de quem solta)
  static vaiAteAlvo(m) {
    for (const p of (m && m.roteiro) || []) {
      if (p.irAte === 'alvo') return true;
      const L = p.linha;
      if (!L) continue;
      for (const tr of L.trilhas || []) {
        if (tr.quem !== 'atacante') continue;
        if ((tr.clipes || []).some(c => (c.tipo === 'mover' || c.tipo === 'teleporte') && (!c.para || c.para === 'alvo'))) return true;
      }
    }
    return false;
  }
  // tipo do golpe para as cenas: 👊 normal (na formação) | 💥 rush | 🔥 supremo (com cena)
  // move.categoria manda; sem ela: supremo → 'supremo'; avança até o alvo → 'rush'; o resto → 'normal'
  static categoria(m) {
    if (!m) return 'normal';
    if (['normal', 'rush', 'supremo'].includes(m.categoria)) return m.categoria;
    if (m.supremo) return 'supremo';
    if (FF.Battle.ofensivo(m) && FF.Battle.vaiAteAlvo(m)) return 'rush';
    return 'normal';
  }
  static tipoGolpe(m) {
    if (!m) return null;
    if (m.tipo === 'corpo' || m.tipo === 'energia') return m.tipo;
    if (m.tipo === 'suporte' || m.tipo === 'transformacao') return null;
    // sem afinidade escrita: inferida do roteiro. Projétil/raio = Energia mesmo com movimento ou câmera de rush
    // (antes acrescentar um "mover" num golpe de projétil o transformava em Corpo). Para fixar: campo "tipo".
    const j = JSON.stringify(m.roteiro || []);
    if (/"projetil"|"tipo":"raio"|"disparo"/.test(j)) return 'energia';
    if (/"irAte"|"tipo":"mover"|"tipo":"caminho"/.test(j)) return 'corpo';
    if (/"acerto"/.test(j)) return 'energia';
    return null;
  }

  // perdeu a vez: atordoado (Taiyoken) ou guarda quebrada; ao fim da quebra os escudos voltam
  async perderVez(actor) {
    actor.atordoado--;
    if (this.jaAgiu) this.jaAgiu.add(actor);
    if (actor.quebrado) {
      this.popup(actor, 'QUEBRADO!', '#ff9a6a');
      this.banner(actor.nome + ' está sem guarda!', 1.2);
      await FF.Clock.wait(1.2);
      if (actor.atordoado <= 0) { actor.quebrado = false; actor.escudos = actor.escudosMax; this.popup(actor, '🛡 ESCUDOS DE VOLTA', '#9fd8ff', -40); }
    } else {
      this.popup(actor, 'ATORDOADO!', '#fff27a');
      this.banner(actor.nome + ' não consegue enxergar!', 1.2);
      await FF.Clock.wait(1.2);
    }
    await this.endTurn(actor);
  }

  // ---------- fluxo ----------
  async run() {
    this.montarPerspectiva();
    // estatísticas para a nota do fim da luta
    this.stats = { maiorCombo: 0, danoRecebido: 0, guardasPerfeitas: 0, criticos: 0, quebras: 0, contra: 0, embates: 0, supremoFinal: false, ataqueZ: false, rodadas: 0 };
    // Radar do Dragão: revela as fraquezas de todos os inimigos
    if (this.heroes.some(h => (h.capsulas || []).includes('radar'))) this.enemies.forEach(e => e.fraquezas && e.fraquezas.forEach(t => e.fraqVistas.add(t)));
    if (FF.Musica && this.audio === FF.Audio && this.def.id !== 'estudio') { FF.Musica.tela('batalha', { batalha: this.def.musica }); FF.Musica.luta.iniciar(this); }
    else this.audio.music(this.def.musica);
    await this.intro();
    while (!this.over) {
      // ordem de turno pela velocidade (empate: heróis primeiro)
      // iniciativa = velocidade + efeito do golpe da rodada anterior (rápido adianta, supremo atrasa); atordoado vai para o fim
      this.all.forEach(f => { f.iniciativa = f.iniciativaProx || 0; f.iniciativaProx = 0; });
      const ini = (f) => f.stat('velocidade') + (f.iniciativa || 0) - (f.atordoado > 0 ? 1000 : 0);
      const ordem = this.all.slice().sort((a, b) => (ini(b) - ini(a)) || ((b.isHero ? 1 : 0) - (a.isHero ? 1 : 0)));
      this.ordem = ordem;   // mostrada no HUD (linha do tempo)
      this.rodada = (this.rodada || 0) + 1;
      // 🧪 012: uma decisão por rodada nas primeiras rodadas (guarda → crítico → escudos e fraqueza → Impulso → Fúria)
      if (FF.Exp && FF.Exp.ligado('dicaTurno') && !this.def.treino) {
        const DICAS = ['🛡 Rodada 1 · Guarda: quando o inimigo atacar, aperte (Espaço/toque) quando o anel azul fechar.',
          '⭐ Rodada 2 · Crítico: no SEU golpe, aperte quando o anel dourado fechar — dano extra.',
          '🔷 Rodada 3 · Escudos: o número no inimigo são escudos. Golpe do tipo da fraqueza (👊/🔥) tira escudo; zerou = QUEBRA.',
          '⚡ Rodada 4 · Impulso: você ganha 1 por rodada. No menu, Q/E gasta Impulso para um golpe mais forte.',
          '🔥 Rodada 5 · Fúria: enche com dano dado e levado. Cheia, libera o Supremo.'];
        const d = DICAS[this.rodada - 1];
        if (d) { this.banner(d, 4.5); this.registrar('dica', { rodada: this.rodada }); }
      }
      if (this.stats) this.stats.rodadas = this.rodada;
      if (FF.Regras) await FF.Regras.evento(this, 'rodada', null, { rodada: this.rodada });   // ⚙ "começa a rodada"
      if (this.over) break;
      this.jaAgiu = new Set();
      // Opções → Modo de turno "Planejamento": escolhe as ações de todos primeiro, depois tudo acontece
      // modo Planejamento é o padrão do jogo (o clássico fica só com def.turnoClassico)
      if (!this.def.turnoClassico) { await this.rodadaPlanejada(ordem); continue; }
      for (const f of ordem) {
        if (this.over || f.ko) continue;
        await this.turn(f, f.isHero);
      }
    }
  }

  // ---------- modo Planejamento (como em Attack of the Saiyans) ----------
  // 1) o jogador escolhe golpe e alvo de cada herói vivo (Esc / ↩ volta ao anterior); os inimigos decidem escondido
  // 2) as ações acontecem na ordem de velocidade; quem cai antes perde a vez; alvo caído → outro de pé;
  //    sem ki na hora → carrega ki
  async rodadaPlanejada(ordem) {
    const plano = new Map();
    this.planoAtual = plano;   // para a previsão da próxima rodada no HUD
    const herois = ordem.filter(f => f.isHero && !f.ko && !(f.atordoado > 0));
    // inimigos decidem ANTES dos heróis e mostram a intenção (ícone e alvo sobre cada um)
    for (const e of ordem.filter(f => !f.isHero && !f.ko)) {
      if (e.atordoado > 0) { e.intencao = { icone: '💫', texto: 'Atordoado', alvo: null }; continue; }
      const alvo = this.alvoInimigo(e);
      if (!alvo) continue;
      const mid = this.escolhaCPU(e, alvo);
      if (!mid) { e.intencao = { icone: '💤', alvo: null }; continue; }   // treino: CPU parada
      // inimigo também usa Impulso: guarda pontos e solta num golpe de ataque
      const mv = e.def.golpes[mid] || {};
      const ofens = FF.Battle.ofensivo(mv);
      const imp = ofens && e.impulso >= 3 ? (e.impulso >= 5 ? 2 : 1) : 0;
      plano.set(e, { moveId: mid, alvo, impulso: imp });
      e.impulsoReservado = imp;   // a aura do Impulso aparece nele também (dá para ver que vem golpe forte)
      e.intencao = { icone: FF.Battle.iconeIntencao(mv) + (imp ? '×' + (imp + 1) : ''), texto: FF.Battle.textoIntencao(mv) + (imp ? ' forte' : ''), alvo: ofens ? alvo : null };
    }
    this.planejando = true;
    let editando = -1;   // 100: herói reaberto pela revisão do plano (os outros planos ficam)
    for (let i = 0; ; ) {
      if (i >= herois.length) {
        // 100: desligado a pedido do usuário (06/12) — FF.REVISAR_PLANO = true volta a tela "Plano do time"
        // 100: em times de 2+ heróis, revisar o plano do time antes de confirmar (1×1 continua curto)
        if (FF.REVISAR_PLANO && herois.length > 1 && this.ui.revisarPlano && !this.enemies.every(f => f.ko)) {
          const r = await this.ui.revisarPlano(this, herois, plano);
          if (typeof r === 'number' && r >= 0 && herois[r]) {
            const ant = herois[r]; plano.delete(ant); ant.impulsoReservado = 0; ant.planoIcone = null;
            editando = r; i = r; this.registrar('revisar', { ator: ant.nome });
            continue;
          }
        }
        break;
      }
      const h = herois[i];
      if (editando >= 0 && i !== editando && plano.has(h)) { i++; continue; }
      const foes = this.enemies.filter(f => !f.ko);
      if (!foes.length) break;
      this.turnLabel = 'Planejando ' + (i + 1) + '/' + herois.length + ': ' + h.nome;
      this.atual = h;
      // Ataque Z: todos os inimigos de pé quebrados → o time inteiro ataca junto (só antes de planejar alguém)
      const todosQuebrados = foes.every(f => f.quebrado);
      const moveId = await this.ui.chooseMove(h, this, { voltar: i > 0, plano: true, candidatos: editando < 0 ? herois.slice(i) : [], planejados: editando < 0 ? herois.slice(0, i) : [], ataqueZ: todosQuebrados && i === 0 && herois.length > 0 });
      if (moveId?.selecionarHeroi) {
        const x = moveId.selecionarHeroi, j = herois.indexOf(x);
        if (j > i) [herois[i], herois[j]] = [herois[j], h];
        else if (j >= 0 && j < i) {   // 🎯 clicou em quem já planejou: desfaz o plano dele e ele planeja de novo agora
          plano.delete(x); x.impulsoReservado = 0; x.impulsoPlan = 0; x.planoIcone = null; x.firmar = false;
          herois.splice(j, 1); herois.splice(i - 1, 0, x); i--;
          this.registrar('voltar', { ator: x.nome });
        }
        continue;
      }
      if (moveId === '__ataquez') {
        this.planejando = false; this.turnLabel = '';
        await this.ataqueZ(herois.filter(x => !x.ko));
        // os inimigos estavam quebrados: perdem a vez (e os escudos voltam)
        for (const f of ordem) {
          if (this.over || f.ko || f.isHero) continue;
          if (f.atordoado > 0) await this.perderVez(f);
          if (this.checkEnd()) return;
        }
        herois.forEach(x => { x.impulsoReservado = 0; x.planoIcone = null; });
        if (!this.over) for (const x of herois) if (!x.ko) await this.endTurn(x);
        return;
      }
      // ↩ Voltar: desfaz tudo o que o plano do herói anterior mostrava (ícone ✔, aura do Impulso reservado, plano de Impulso)
      if (moveId === '__voltar') { h.impulsoPlan = 0; i--; const ant = herois[i]; plano.delete(ant); ant.impulsoReservado = 0; ant.impulsoPlan = 0; ant.planoIcone = null; this.registrar('voltar', { ator: ant.nome }); continue; }
      if (moveId === '__firmar') {   // 🧪 004: firmar a guarda já vale desde o começo da rodada (antes dos golpes do inimigo)
        plano.set(h, { moveId: '__firmar', alvo: null, impulso: 0 }); h.firmar = true; h.planoIcone = '🛡'; h.impulsoReservado = 0; h.impulsoPlan = 0;
        if (editando === i) { editando = -1; i = herois.length; continue; }
        i++; continue;
      }
      if (!moveId) { i = editando === i ? herois.length : i + 1; continue; }
      const mv = h.def.golpes[moveId];
      let alvo = foes[0];
      if (foes.length > 1 && FF.Battle.ofensivo(mv)) alvo = await this.ui.chooseTarget(foes, this);
      if (alvo) this.heroiNoMenu = null;   // 🎯 escolheu o alvo: o lutador volta para o lugar
      if (!alvo) { h.reabrirEscolha = h.ultimoGolpe; h.impulsoPlan = 0; h.impulsoReservado = 0; h.planoIcone = null; continue; }   // "↩ Trocar golpe": volta ao menu do mesmo herói
      plano.set(h, { moveId, alvo, impulso: Math.min(h.impulsoPlan || 0, h.impulso), adiantar: !!(FF.Exp && FF.Exp.ligado('impulsoAdiantar') && h.adiantarPlan) });
      h.planoIcone = (FF.UI && FF.UI.icone ? FF.UI.icone(mv) : '✔') + (h.impulsoPlan ? ' ×' + (h.impulsoPlan + 1) : '');
      h.impulsoReservado = h.impulsoPlan || 0;
      h.impulsoPlan = 0;
      if (editando === i) { editando = -1; i = herois.length; continue; }   // reeditou um só: volta direto para a revisão
      i++;
    }
    this.planejando = false;
    // embate de raios: herói e inimigo planejaram golpes de energia um no outro
    // DESLIGADO a pedido do usuário (2026-11-15) — para religar: FF.EMBATE_RAIOS = true
    if (FF.EMBATE_RAIOS) for (const [h, ph] of plano) {
      if (!h.isHero || ph.embate) continue;
      const mh = h.def.golpes[ph.moveId], e = ph.alvo, pe = e && plano.get(e);
      if (!pe || pe.alvo !== h || pe.embate) continue;
      const me = e.def.golpes[pe.moveId];
      if (FF.Battle.tipoGolpe(mh) === 'energia' && FF.Battle.tipoGolpe(me) === 'energia' && !mh.supremo && !me.supremo && FF.Battle.ofensivo(mh) && FF.Battle.ofensivo(me)) {
        ph.embate = { heroi: h, inimigo: e, mh, me }; pe.embate = ph.embate;
      }
    }
    this.turnLabel = '';
    this.banner('AÇÃO!', 0.8);
    await FF.Clock.wait(0.6);
    for (const f of ordem) {
      if (this.over || f.ko) continue;
      await this.turnoPlanejado(f, plano.get(f));
      f.planoIcone = null; f.intencao = null;
      if (this.checkEnd()) return;
    }
    this.all.forEach(f => { f.planoIcone = null; f.intencao = null; f.firmar = false; f.adiantarPlan = false; });
  }

  // campo de visão em tempo real: tudo o que tem tamanho na batalha é multiplicado pela razão nova/antiga
  mudarFov(v) {
    if (this.def.id === 'estudio' || !v || v === this.fov) return;
    const k = v / this.fov;
    this.fov = v;
    this.scale *= k;
    for (const f of this.all) { f.scale *= k; if (f.homeS != null) f.homeS *= k; f.offX = (f.offX || 0) * k; f.offY = (f.offY || 0) * k; }
    for (const e of this.fxList) e.scale *= k;
    for (const p of this.projectiles) { if (p.scale) p.scale *= k; if (p.base) p.base *= k; }
  }

  // ---------- treino (def.treino, montado em js/ui/treinar.js) ----------
  get treino() { return this.def && this.def.treino; }
  vidaInfinita(f) { const t = this.treino; return !!t && (t.vida === 'ambos' || (t.vida === 'cpu' && !f.isHero)); }
  // golpe da CPU: supremo com a Fúria cheia, senão a IA; no treino: parada (null), só carrega ki, ou só ataques
  escolhaCPU(e, alvo) {
    const t = this.treino, acao = t ? t.cpuAcao : 'normal';
    if (acao === 'parado') return null;
    // ⚙ regra "a IA usa o golpe…" (js/battle/regras.js): vale uma vez, se o golpe aparece e dá para pagar agora
    const pedido = e._regraUsar;
    if (pedido) { e._regraUsar = null; const m = e.def.golpes[pedido]; if (m && FF.UI.visivel(e, m) && !FF.Battle.causaInvalida(e, pedido, m)) return pedido; }
    // 🥋 golpe fixo da CPU (084): sempre o mesmo, se der para usar agora (senão a escolha normal)
    const visivel = id => FF.UI.visivel(e, e.def.golpes[id]);
    if (t && t.cpuGolpe && visivel(t.cpuGolpe) && (e.form.golpes || []).includes(t.cpuGolpe) && !FF.Battle.causaInvalida(e, t.cpuGolpe, e.def.golpes[t.cpuGolpe])) return t.cpuGolpe;
    if (acao === 'carregar') {
      const c = (e.form.golpes || []).find(id => /carregar/i.test(id) && visivel(id));
      if (c) return c;
    }
    const sup = e.rageCheia && e.form.golpes.find(id => visivel(id) && e.def.golpes[id].supremo);
    if (sup && acao !== 'carregar') return sup;
    let mid = FF.AI.choose(e, alvo, this);
    if (acao === 'agressivo') for (let i = 0; i < 10 && !FF.Battle.ofensivo(e.def.golpes[mid] || {}); i++) mid = FF.AI.choose(e, alvo, this);
    return mid;
  }

  alvoInimigo(actor) {
    const foes = (actor.isHero ? this.enemies : this.heroes).filter(f => !f.ko);
    if (foes.length < 2) return foes[0] || null;
    const pesos = foes.map(f => 1 + 2 * (1 - f.hp / f.hpMax));
    let x = this.rnd() * pesos.reduce((a, b) => a + b, 0);
    return foes.find((f, i) => (x -= pesos[i]) <= 0) || foes[0];
  }

  async turnoPlanejado(actor, p) {
    if (actor.atordoado > 0) { await this.perderVez(actor); return; }
    if (p && p.moveId === '__firmar') {   // 🧪 004: não ataca; ganha 1 Impulso (a guarda firmada vale até o fim da rodada)
      this.atual = actor; this.popup(actor, '🛡 GUARDA FIRME', '#9fd8ff', -60); this.registrar('acao', { ator: actor, golpe: 'Firmar guarda' });
      actor.impulso = Math.min(5, (actor.impulso || 0) + 1);
      await FF.Clock.wait(0.5); this.atual = null; await this.endTurn(actor); return;
    }
    // embate de raios: acontece na vez do primeiro dos dois; o outro perde a ação (já foi gasta no embate)
    if (p && p.embate) {
      const em = p.embate;
      if (em.feito) { await this.endTurn(actor); return; }
      em.feito = true;
      const { heroi, inimigo, mh, me } = em;
      if (!heroi.ko && !inimigo.ko && (mh.custoKi || 0) <= heroi.ki && (me.custoKi || 0) <= inimigo.ki) {
        this.atual = actor; this.turnLabel = 'Embate de raios!';
        await this.embateRaios(heroi, inimigo, mh, me);
        if (this.jaAgiu) { this.jaAgiu.add(heroi); this.jaAgiu.add(inimigo); }
        this.atual = null;
        if (this.checkEnd()) return;
        await this.endTurn(actor);
        return;
      }
      p.embate = null;   // não deu (sem ki ou alguém caiu): segue o golpe normal
    }
    if (!p) { await this.endTurn(actor); return; }
    const foes = (actor.isHero ? this.enemies : this.heroes).filter(f => !f.ko);
    if (!foes.length) return;
    let { moveId, alvo } = p;
    let mv = actor.def.golpes[moveId];
    // o que foi escolhido pode não valer mais (gastou ki, a forma mudou, parceiro caiu...): troca pela ação certa para a
    // causa real e NÃO gasta o Impulso reservado (a reserva volta) — antes virava "Carregar Ki" com "SEM KI!" e gastava tudo
    const causa = FF.Battle.causaInvalida(actor, moveId, mv);
    let substituida = false;
    if (causa) {
      substituida = true;
      const g = actor.form.golpes || [];
      const valido = (id) => !FF.Battle.causaInvalida(actor, id, actor.def.golpes[id]);
      let novo = null;
      if (causa.tipo === 'ki') novo = g.find(id => /carregar/i.test(id) && valido(id));
      if (!novo && causa.tipo === 'forma' && valido(moveId)) novo = moveId;
      if (!novo) novo = actor.isHero ? (g.find(id => valido(id) && FF.Battle.ofensivo(actor.def.golpes[id]) && !actor.def.golpes[id].custoKi) || g.find(valido)) : (FF.AI.choose(actor, foes[0], this));
      if (novo && !valido(novo)) novo = null;
      this.popup(actor, causa.curto, '#7fd0ff');
      this.registrar('substituicao', { ator: actor, de: moveId, para: novo, causa: causa.texto });
      moveId = novo; mv = novo ? actor.def.golpes[novo] : null;
      if (!mv) { actor.impulsoReservado = 0; await this.endTurn(actor); return; }
    }
    if (!alvo || alvo.ko) alvo = actor.isHero ? foes[0] : this.alvoInimigo(actor);
    this.turnLabel = 'Vez de ' + actor.nome;
    this.atual = actor;
    await FF.Clock.wait(actor.isHero ? 0.15 : 0.35);
    // Impulso: gasta os pontos escolhidos (não ganha ponto no fim deste turno)
    const imp = substituida ? 0 : Math.min(p.impulso || 0, actor.impulso || 0);
    actor.impulsoReservado = 0;
    const adiantar = imp > 0 && p && p.adiantar;   // 🧪 102: Impulso gasto em tempo (age antes na próxima rodada) em vez de dano
    if (imp > 0) { actor.impulso -= imp; actor.boost = adiantar ? 0 : imp; actor._impulsou = true; }
    await this.execute(actor, alvo, mv);
    actor.boost = 0;
    actor.iniciativaProx = FF.Battle.velGolpe(mv) + (adiantar ? 30 * imp : 0);
    if (adiantar) this.popup(actor, '⏩ +' + (30 * imp) + ' iniciativa', '#9fd8ff', -70);
    if (this.jaAgiu) this.jaAgiu.add(actor);
    this.atual = null;
    if (this.checkEnd()) return;
    await this.endTurn(actor);
  }

  async intro() {
    this.turnLabel = '';
    this.banner(this.def.titulo, 2.2);
    for (const fala of (this.def.intro || [])) {
      const f = this.all.find(x => x.id === fala.quem);
      if (fala.voz) this.audio.voice(fala.voz);
      if (f && fala.anim) f.play(fala.anim, { loop: true });
      await FF.Clock.wait(fala.esperar || 1.5);
      if (f) f.idle();
    }
    // 💬 falas de abertura da batalha (aba Batalhas do Estúdio) e ⚙ regras "a luta começa"
    if (this.def.falas && this.def.falas.inicio && this.def.falas.inicio.length && FF.Falas) await FF.Falas.tocar(this, this.def.falas.inicio);
    if (FF.Regras) await FF.Regras.evento(this, 'inicio', null);
    this.audio.play('battlecall_fight01', 1);
    this.banner('LUTE!', 1.0);
    await FF.Clock.wait(1.0);
  }

  async turn(actor, isHero) {
    const foes = (isHero ? this.enemies : this.heroes).filter(f => !f.ko);
    if (!foes.length) return;
    // herói ataca o primeiro inimigo de pé; inimigo escolhe um herói (prefere quem está mais fraco)
    let target = foes[0];
    if (!isHero && foes.length > 1) {
      const pesos = foes.map(f => 1 + 2 * (1 - f.hp / f.hpMax));
      let x = this.rnd() * pesos.reduce((a, b) => a + b, 0);
      target = foes.find((f, i) => (x -= pesos[i]) <= 0) || foes[0];
    }
    // atordoado (ex.: Taiyoken do Kuririn): perde a vez
    if (actor.atordoado > 0) { await this.perderVez(actor); return; }
    this.turnLabel = 'Vez de ' + actor.nome;
    this.atual = actor;               // destacado no HUD (moldura no painel + seta sobre o lutador)
    let moveId;
    if (isHero) {
      for (;;) {
        moveId = await this.ui.chooseMove(actor, this);
        // vários inimigos de pé: o jogador escolhe o alvo (golpes que acertam alguém); "↩ Trocar golpe" volta ao menu
        const mv = actor.def.golpes[moveId];
        if (!(foes.length > 1 && FF.Battle.ofensivo(mv))) break;
        const t = await this.ui.chooseTarget(foes, this);
        if (t) { target = t; break; }
        actor.reabrirEscolha = actor.ultimoGolpe;
      }
      this.heroiNoMenu = null;
    }
    else {
      await FF.Clock.wait(0.6);
      moveId = this.escolhaCPU(actor, target);
      if (!moveId) { this.atual = null; await this.endTurn(actor); return; }   // treino: CPU parada
    }
    const move = actor.def.golpes[moveId];
    if (!move) { this.atual = null; await this.endTurn(actor); return; }
    await this.execute(actor, target, move);
    this.atual = null;
    if (this.checkEnd()) return;
    await this.endTurn(actor);
    this.checkEnd();
  }

  async execute(actor, target, move) {
    this.registrar('acao', { ator: actor, alvo: target, golpe: move.nome || '', golpeId: Object.keys((actor.def && actor.def.golpes) || {}).find(k => actor.def.golpes[k] === move), custoKi: move.custoKi || 0, impulso: actor.boost || 0 });
    actor.addKi(-(move.custoKi || 0));
    if (move.custoKi) this.popup(actor, '-' + move.custoKi + ' KI', '#7fd0ff');
    if (move.custoFuria) { actor.rage = Math.max(0, (actor.rage || 0) - move.custoFuria); this.popup(actor, '-' + move.custoFuria + '% FÚRIA', '#ff9a4a', -20); }
    const parc = move.requer && move.requer.parceiro;
    if (parc) {
      const pf = this.all.find(f => f.id === parc.id);
      if (pf && parc.ki) { pf.addKi(-parc.ki); this.popup(pf, '-' + parc.ki + ' KI', '#7fd0ff'); }
    }
    if (move.supremo) {
      actor.rage = 0;
      this.flash(0.5);
      this.audio.play('sprkngbrst_expl', 0.8);
    }
    actor.busy = true;
    this.acaoAtual = { actor, target };
    this.combo = null;   // cada ação começa um combo novo
    // 🎬 entrada da cena (por tipo e por quem solta, editável no Estúdio): o clipe "corte" troca a formação pela cena.
    // Sem cena (opção do jogador), o Supremo ainda toca a entrada dele (a antiga abertura), sem o corte
    const tipoCena = FF.Battle.categoria(move), vaiCena = this.querCena(actor, target, move);
    this._musSupremo = tipoCena === 'supremo' || move.supremo ? actor : null;   // (música da luta: estado Supremo enquanto ele age)
    let cena = null;
    this.cartaoAtk = null; this._entradaSemAnuncio = false; this._anuncioFeito = null;
    this._anuncioNoRoteiro = (move.roteiro || []).some(p => p.linha && FF.Linha.clipes(p.linha, target).some(({ c }) =>
      FF.Linha.ehAnuncio(c) && (c.t || 0) <= (p.linha.duracao || 1))) ? move : null;
    // 🎮 Testar controles do Estúdio (b.soGolpe): só o golpe, já na cena — sem entrada, anúncio nem saída
    if (this.soGolpe) { if (vaiCena) { this.entrarCena(actor, target, move, true); cena = this.cena; } }
    else if (vaiCena || move.supremo) {
      try { await FF.CenaGolpe.tocar(this, 'entrada', vaiCena ? tipoCena : 'supremo', actor, target, move, vaiCena ? () => { this.entrarCena(actor, target, move, true); } : null, (l) => { this._entradaSemAnuncio = !!l.semAnuncio; }); }
      catch (e) { console.error(e); if (vaiCena && !this.cena) this.entrarCena(actor, target, move, true); }
      cena = vaiCena ? this.cena : null;
      if (move.supremo) await FF.Clock.wait(0.15);
    }
    this._escudoMarcado = new Set();   // escudos: cada golpe tira escudo uma vez por alvo
    this._guardaIA = new Map();        // inimigo decide se defende uma vez por golpe (vale para todos os acertos)
    this.posGolpe = [];                // contra-ataques / Percepção que acontecem depois do golpe
    this._contraFeito = false;
    this._furou = false; this._guardaIAVista = new Set(); this._defForcadaVista = new Set();
    const n = actor.boost || 0;
    if (!this.soGolpe && !this._entradaSemAnuncio && this._anuncioFeito !== move && this._anuncioNoRoteiro !== move) {
      const ofensivo = target && target !== actor && FF.Battle.ofensivo(move);
      this.anunciarGolpe(actor, move, { preferirNome: !ofensivo && !move.habId && move.exibirCartao !== true, usarTempoLegado: true });
    }
    const cartao = this.cartaoAtk;
    if (cartao?.mv === move && (cartao.esperar ? cartao.esperar === 'sim' : move.esperarCartao !== false)) {
      const falta = cartao.until + cartao.saida - FF.Clock.t;
      if (falta > 0) await FF.Clock.wait(falta);
    }
    if (n) {   // Impulso: explosão de ki antes do golpe (mais forte a cada nível)
      // (a explosão azul que saía aqui foi tirada: a aura do Impulso já mostra a força)
      this.popup(actor, 'IMPULSO ×' + (n + 1) + '!', '#ffcf3a', -50);
      this.audio.play('carregamentodeki_start', 0.8);
      this.shake(2 + 2 * n);
      this.flash(0.12 * n);
      await FF.Clock.wait(0.35);
    }
    // perspectiva: antes de golpear alguém de outra fileira, quem ataca desliza até a fileira do alvo
    // (raios, rajadas e projéteis saem alinhados com ele; no fim volta para a sua)
    // golpe em alguém do outro time: corta para a cena (só quem ataca e o alvo, palco fixo)
    const alinhou = cena ? false : await this.alinharFileira(actor, target, move);
    // desafio de botão do golpe (só heróis): apertar rápido / 3 anéis / segurar e soltar → multiplica o dano
    actor.desafioMult = 1;
    if (actor.isHero && move.desafio && target && target !== actor && !this.semDesafios && !FF.Linha.temCarga(move)) actor.desafioMult = await this.desafio(actor, move.desafio);
    // 💀 quem zerar a vida durante o golpe só cai no fim dele (derrubar → resolverKOs)
    this._adiarKO = (this._adiarKO || 0) + 1;
    try {
      await FF.Script.run(this, actor, target, move);
      await Promise.all(this.paralelos);
      this.paralelos = [];
      for (const fn of (this.posGolpe || []).splice(0)) { if (!actor.ko && !target.ko && !actor.koPendente && !target.koPendente) await fn(); }
      await Promise.all(this.projectiles.map(p => p.done));
    } finally { this._adiarKO--; }
    this.resolverKOs();
    if (this.def.tutorial && this.anelParaRepetir) {
      const perdido = this.anelParaRepetir;
      this.anelParaRepetir = null;
      if (!actor.ko && !perdido.alvo.ko && target && !target.ko) {
        this.banner('Pratique o anel mais uma vez', 1.2);
        const pratica = this.addQte(perdido.mode, perdido.alvo, 1.2);
        await FF.Clock.wait(1.2);
        const acertou = this.resolveQte(pratica);
        this.popup(pratica.alvo, acertou ? 'Tempo certo!' : 'Tente no próximo golpe', '#ffd84a', -60);
        this.anelParaRepetir = null;
      }
    }
    await Promise.all(this.cenasKO || []);   // espera a cena de KO de quem caiu terminar
    this.cenasKO = [];
    // 🎬 saída da cena (editável como a entrada): o "corte" volta para a formação
    if (cena && !this.soGolpe) {
      try { await FF.CenaGolpe.tocar(this, 'saida', tipoCena, actor, target, move, () => { this.sairCena(cena, true); }); }
      catch (e) { console.error(e); }
      if (this.cena === cena) this.sairCena(cena, true);
    }
    // falas dos chefes (metade da vida)
    for (const f of (this.falasPendentes || []).splice(0)) {
      if (f.ko) continue;
      this.fala = { quem: f, texto: f.def.falas.metade, t0: FF.Clock.t, dur: 2.6 };
      if (f.voz) f.voz('dano');
      await FF.Clock.wait(2.6);
      this.fala = null;
    }
    await FF.Clock.wait(0.25);
    if (this.treino) this.all.forEach(f => { if (this.vidaInfinita(f) && !f.ko) f.hp = f.hpMax; });
    // ki ganho apanhando/defendendo neste golpe (um aviso só por lutador)
    this.all.forEach(f => { if (f._kiAcum >= 1 && !f.ko) this.popup(f, '+' + Math.round(f._kiAcum) + ' KI', '#7fd0ff', -20); f._kiAcum = 0; });
    actor.busy = false;
    actor.desafioMult = 1;
    actor.idle();
    await Promise.all([this.resetPositions(), alinhou ? this.voltarFileira(actor) : null]);
    await this.conferirSparking();
  }

  // ⚡ entrada no Sparking: quem ficou com a Fúria cheia neste golpe toca a cena dele (Estúdio → Golpes → Sparking)
  async conferirSparking() {
    for (const f of this.all) {
      if (f.ko || !f.rageCheia) { if (!f.rageCheia) f._spkVisto = false; continue; }
      if (f._spkVisto) continue;
      f._spkVisto = true;
      if (this.semSparking || !FF.Sparking) continue;
      const alvo = (f.isHero ? this.enemies : this.heroes).find(o => !o.ko) || null;
      const ocupado = f.busy;
      f.busy = true;
      try { await FF.Sparking.tocar(this, f, alvo); } catch (e) { console.error(e); }
      f.busy = ocupado;
      if (!f.ko) f.idle();
    }
  }

  // ---------- 🎬 cena do golpe (todo golpe que acerta alguém do outro time) ----------
  querCena(actor, target, move) {
    if (this.semCenas || !target || target === actor || actor.lado === target.lado || !FF.Battle.ofensivo(move)) return false;
    const cat = FF.Battle.categoria(move), op = FF.Cenas.id();
    return op === 'supremos' ? cat === 'supremo' : true;
  }
  // quem aparece na cena: quem ataca, o alvo e os parceiros das trilhas do golpe
  atoresCena(actor, target, move) {
    const l = [actor, target];
    for (const p of (move && move.roteiro) || []) for (const tr of (p.linha && p.linha.trilhas) || []) {
      if (tr.tipo !== 'lutador' || !tr.quem || tr.quem === 'atacante' || tr.quem === 'alvo') continue;
      const f = FF.Linha.lutadorDe(this, actor, target, tr.quem);
      if (f && !l.includes(f)) l.push(f);
    }
    return l;
  }
  // palco fixo da cena: escala da luta 1×1, sem campo de visão; quem ataca e o alvo na profundidade do 1×1,
  // parceiros nas outras fileiras do seu lado. instantaneo = sem o corte (palco do Estúdio)
  async entrarCena(actor, target, move, instantaneo) {
    if (this.cena) return this.cena;
    const atores = this.atoresCena(actor, target, move);
    const ESC = 2.5, offX = (FF.W - FF.BW) / 2;
    // 📱 tela larga: as posições se espalham na proporção da largura (FF.Linha.telaX), o tamanho dos desenhos não muda
    const kx = FF.W > FF.BW ? FF.W / FF.BW : 1, estica = (x) => Math.round(FF.W / 2 + (x - FF.W / 2) * kx);
    const salvo = { scale: this.scale, fov: this.fov, atores: atores.map(f => ({ f, x: f.x, y: f.y, groundY: f.groundY, scale: f.scale, homeX: f.homeX, homeG: f.homeG, homeS: f.homeS, prof: f.prof, base: f.base, faixa: f.faixa, latX: f.latX, latG: f.latG })) };
    // entrada: 👊 normal = corte seco; 💥 rush / 🔥 supremo = flash
    const comFlash = FF.Battle.categoria(move) !== 'normal';
    if (!instantaneo) { if (comFlash) { this.flash(0.9, 0.3); await FF.Clock.wait(0.12); } else await FF.Clock.wait(0.05); }
    this.scale = ESC; this.fov = 1;
    const outras = [0.15, 0.8, 0.95];
    const porLado = {};
    atores.forEach(f => {
      const lado = f.lado, i = porLado[lado] = (porLado[lado] || 0) + 1;
      const d = (f === actor || f === target) ? 0.45 : outras[(i - 2 + 3) % 3];
      const x = estica(offX + (f.isHero ? 210 + 290 * d : FF.BW - 210 - 290 * d));
      const g = Math.round(this.PERSP.frente - (this.PERSP.frente - this.PERSP.fundo) * d), sc = ESC * (1.14 - 0.36 * d);
      // referência "lateral" dos pontos de tela (Mover para x, Caminho, efeitos na tela) = a de uma luta 1×1,
      // senão o mesmo ponto cairia em lugares diferentes conforme o tamanho dos times
      const latX = estica((f.isHero ? (f === actor || f === target ? 170 : 250) : (f === actor || f === target ? 915 : 870)) + (FF.W - 1084) / 2);
      Object.assign(f, { homeX: x, homeG: g, homeS: sc, prof: d, x, groundY: g, y: g, scale: sc, base: null, faixa: null, latX, latG: this.groundY });
      f.naCena = true;
    });
    this.cena = { salvo, comFlash };
    if (!instantaneo) await FF.Clock.wait(comFlash ? 0.15 : 0.08);
    return this.cena;
  }
  async sairCena(cena, instantaneo) {
    if (!cena || this.cena !== cena) return;
    if (!instantaneo && cena.comFlash) { this.flash(0.8, 0.3); await FF.Clock.wait(0.1); }
    this.scale = cena.salvo.scale; this.fov = cena.salvo.fov;
    cena.salvo.atores.forEach(v => {
      const f = v.f;
      Object.assign(f, { homeX: v.homeX, homeG: v.homeG, homeS: v.homeS, prof: v.prof, base: null, faixa: null, latX: v.latX, latG: v.latG, groundY: v.homeG, scale: v.homeS, offX: 0, offY: 0, escExtra: 1, rotExtra: 0, flipExtra: false });
      if (!f.ko) { f.x = v.homeX; f.y = v.homeG; } else { f.x = v.homeX; f.y = v.homeG; }
      f.naCena = false;
    });
    this.cena = null;
    this.fxList.length = 0;
    if (!instantaneo) await FF.Clock.wait(0.1);
  }

  // ---------- mudança de fileira (perspectiva) ----------
  async alinharFileira(actor, target, move, instantaneo) {
    if (!target || target === actor || actor.lado === target.lado || actor.homeG == null || target.homeG == null) return false;
    if (Math.abs(target.homeG - actor.homeG) < 10 || !FF.Battle.ofensivo(move) || actor.ko) return false;
    // golpe que avança até o alvo: o próprio avanço já vai na diagonal até a fileira dele (sem passo para o lado)
    if (FF.Battle.vaiAteAlvo(move)) return false;
    // sai da formação: passo à frente de todos os companheiros (o poder não passa por dentro de ninguém) e,
    // ao mesmo tempo, vai para a fileira do alvo
    const dir = actor.dir, time = (actor.isHero ? this.heroes : this.enemies).filter(f => !f.ko);
    const frente = dir > 0 ? Math.max(...time.map(f => f.homeX)) : Math.min(...time.map(f => f.homeX));
    let destX = frente + dir * 45 * actor.homeS / this.scale * 2.2;
    if (dir * (destX - actor.x) < 40) destX = actor.x + dir * 40;
    const limite = target.x - dir * 170;   // não chega colado no alvo
    if (dir * (destX - limite) > 0) destX = limite;
    if (instantaneo) {   // palco do Estúdio: já começa onde o jogo vai pôr
      actor.faixa = { alvo: target, de: 1, para: 1, t0: -1e9, d: 0.3 };
      actor.x = destX; actor.base = { x: destX, g: target.homeG + 4 };
      this.atualizarPerspectiva();
      return true;
    }
    actor.faixa = { alvo: target, de: 0, para: 1, t0: FF.Clock.t, d: 0.3 };
    if (actor.sprite.has(actor.animName('avancar'))) actor.play('avancar', { loop: true });
    this.spawnFx('poeira', actor.x, actor.groundY, actor.dir < 0, 0.6);
    await this.tween(actor, destX, 0.3);
    if (!actor.ko) actor.idle();
    // nova "casa" durante o golpe: camadas e efeitos presos em quem solta partem daqui (FF.Cena.ancora, FF.Linha.mapaPersp)
    actor.base = { x: actor.x, g: target.homeG + 4 };
    return true;
  }
  async voltarFileira(actor) {
    const fx = actor.faixa;
    actor.base = null;
    if (!fx) return;
    actor.faixa = { alvo: fx.alvo, de: 1, para: 0, t0: FF.Clock.t, d: 0.3 };
    await FF.Clock.wait(0.3);
    if (actor.faixa && actor.faixa.para === 0) actor.faixa = null;
  }

  // ---------- desafios de botão (como no Super Mario RPG / Paper Mario) ----------
  // "apertar": aperte rápido para encher a barra (1,6 s) · "aneis": 3 anéis seguidos, aperte quando cada um fechar
  // "segurar": segure o botão, a barra sobe e desce; solte na faixa verde. Botão = Espaço/Z/J/Enter, clique ou toque.
  // Devolve o multiplicador de dano (0,85 a 1,45).
  // 🔋 golpe com "carregar segurando" (FF.Linha.vigiarCarga): só herói, contra alguém, no jogo ou no Testar na batalha
  cargaLiberada(actor, target, viva) {
    return !!(actor.isHero && target && target !== actor && !(viva && viva.ko) && (!this.semDesafios || this.testarCarga));
  }
  desafio(actor, tipo, cfg) {
    return new Promise(res => {
      const d = { tipo, actor, cfg: cfg || {}, t0: FF.Clock.t, valor: 0, acertos: 0, anel: 0, segurando: false, fim: null, txt: '' };
      if (tipo === 'carga') { const z = d.cfg.zona || [0.74, 0.92]; d.zona = [Math.min(z[0], z[1]), Math.max(z[0], z[1])]; }
      this.desafioAtual = d;
      const tela = document.getElementById('tela') || window;
      const apertou = () => {
        if (d.fim) return;
        const t = FF.Clock.t - d.t0;
        if (tipo === 'apertar') { d.valor = Math.min(1, d.valor + 0.085); this.audio.play('tap_sound', 0.35); }
        else if (tipo === 'aneis') {
          const alvoT = 0.55 + d.anel * 0.55, dif = Math.abs(t - alvoT);
          if (dif <= 0.13 && !d['ok' + d.anel]) { d['ok' + d.anel] = true; d.acertos++; this.popup(actor, 'BOA!', '#ffd84a', -60); this.audio.play('hit_small-a', 0.6); }
        } else if ((tipo === 'segurar' || tipo === 'carga') && !d.segurando) { d.segurando = true; d.tSeg = FF.Clock.t; this.audio.play('carregamentodeki_start', 0.5); }
      };
      const soltou = () => {
        if (d.fim || (tipo !== 'segurar' && tipo !== 'carga') || !d.segurando) return;
        terminar();
      };
      const teclas = ['Space', 'KeyZ', 'KeyJ', 'Enter'];
      const kd = (e) => { if (!teclas.includes(e.code)) return; e.preventDefault(); if (tipo === 'carga') e.stopPropagation(); if (!e.repeat || (tipo === 'carga' && !d.segurando)) apertou(); };
      const ku = (e) => { if (teclas.includes(e.code)) { if (tipo === 'carga') e.stopPropagation(); soltou(); } };
      const pd = (e) => { e.preventDefault(); apertou(); };
      const pu = () => soltou();
      window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
      tela.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu);
      const terminar = () => {
        if (d.fim) return;
        let m;
        if (tipo === 'apertar') m = 0.85 + 0.6 * d.valor;
        else if (tipo === 'aneis') m = 0.85 + 0.2 * d.acertos;
        else if (tipo === 'carga') {
          // não segurou = potência normal; na zona verde = máxima; perto dela = boa; fora = fraca
          const v = d.segurando ? this.valorSegurar(d) : -1, z = d.zona, max = d.cfg.max || 1.45;
          m = v < 0 ? 1 : v >= z[0] && v <= z[1] ? max : v >= z[0] - 0.14 && v <= Math.min(1, z[1] + 0.05) ? 1 + (max - 1) / 3 : 0.85;
        } else {
          const v = d.segurando ? this.valorSegurar(d) : 0;
          m = v >= 0.74 && v <= 0.92 ? 1.45 : v >= 0.6 && v <= 0.97 ? 1.15 : 0.85;
        }
        d.fim = FF.Clock.t; d.mult = m;
        const topo = tipo === 'carga' ? (d.cfg.max || 1.45) : 1.45;
        d.txt = m >= topo - 0.05 ? (tipo === 'carga' ? 'POTÊNCIA MÁXIMA!' : 'PERFEITO!') : m >= 1.1 ? 'BOM!' : m >= 1 ? 'NORMAL' : 'FRACO...';
        this.popup(actor, d.txt + ' ×' + m.toFixed(2).replace('.', ','), m >= 1.4 ? '#ffd84a' : m >= 1.1 ? '#a0e0ff' : '#bbbbbb', -70);
        if (m >= 1.4) { this.flash(0.2); this.audio.play('decide_charasel', 0.6); }
        window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true);
        tela.removeEventListener('pointerdown', pd); window.removeEventListener('pointerup', pu);
        FF.Clock.wait(0.45).then(() => { this.desafioAtual = null; res(m); });
      };
      d.terminar = terminar;
      // fim por tempo (vigiado a cada quadro em atualizarDesafio)
      d.limite = tipo === 'apertar' ? 1.6 : tipo === 'aneis' ? 0.55 + 2 * 0.55 + 0.25 : tipo === 'carga' ? (d.cfg.limite || 4) : 3.0;
    });
  }
  valorSegurar(d) { const t = FF.Clock.t - d.tSeg, k = d.tipo === 'carga' ? (d.cfg.vel || 0.75) : 0.9; return 1 - Math.abs(((t * k) % 2) - 1); }   // sobe e desce (0 → 1 → 0)
  atualizarDesafio() {
    const d = this.desafioAtual;
    if (!d || d.fim) return;
    const t = FF.Clock.t - d.t0;
    if (d.tipo === 'apertar') d.valor = Math.max(0, d.valor - 0.0035);
    if (d.tipo === 'aneis') d.anel = Math.min(2, Math.floor(Math.max(0, t - 0.28) / 0.55));
    if (d.tipo === 'carga' && !d.segurando && t >= (d.cfg.espera || 1.5)) { d.terminar(); return; }   // nem apertou: sai com a potência normal
    if (t >= d.limite) d.terminar();
  }
  desenharDesafio(ctx) {
    const d = this.desafioAtual;
    if (!d) return;
    const a = d.actor, p = a.peito(), t = FF.Clock.t - d.t0;
    const H = FF.HUD;
    ctx.save();
    if (d.tipo === 'apertar' || d.tipo === 'segurar' || d.tipo === 'carga') {
      const w = 170, h = 16, x = p.x - w / 2, y = p.y - 95;
      ctx.fillStyle = 'rgba(8,10,28,0.85)'; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      if (d.tipo === 'segurar') { ctx.fillStyle = 'rgba(80,255,120,0.45)'; ctx.fillRect(x + w * 0.74, y, w * 0.18, h); }
      if (d.tipo === 'carga') { ctx.fillStyle = 'rgba(80,255,120,0.5)'; ctx.fillRect(x + w * d.zona[0], y, w * (d.zona[1] - d.zona[0]), h); }
      const v = d.tipo === 'apertar' ? d.valor : (d.segurando && !d.fim ? this.valorSegurar(d) : 0);
      if (d.tipo === 'carga' && d.segurando && !d.fim && v >= d.zona[0] && v <= d.zona[1]) { ctx.shadowColor = '#7dff9a'; ctx.shadowBlur = 14; }
      const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#ffd84a'); g.addColorStop(1, '#ff6a00');
      ctx.fillStyle = g; ctx.fillRect(x, y, w * v, h);
      ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      if (!d.fim) H.text(ctx, d.tipo === 'apertar' ? 'APERTE RÁPIDO!' : (d.segurando ? 'SOLTE NO VERDE!' : (d.tipo === 'carga' ? 'SEGURE PARA CARREGAR!' : 'SEGURE O BOTÃO!')), p.x, y - 14, 16, '#fff27a', 'center');
    } else if (d.tipo === 'aneis') {
      for (let i = 0; i < 3; i++) {
        const alvoT = 0.55 + i * 0.55, k = (alvoT - t) / 0.55;
        const cx = p.x - 40 + i * 40, cy = p.y - 85;
        ctx.lineWidth = 3; ctx.strokeStyle = d['ok' + i] ? '#7dff9a' : '#ffd84a';
        ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
        if (!d['ok' + i] && k > -0.25 && k < 1) { ctx.globalAlpha = 0.9; ctx.strokeStyle = Math.abs(t - alvoT) <= 0.13 ? '#fff' : '#ffb24a'; ctx.beginPath(); ctx.arc(cx, cy, 13 + Math.max(0, k) * 30, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
        if (d['ok' + i]) H.text(ctx, '✓', cx, cy, 14, '#7dff9a', 'center');
      }
      if (!d.fim) H.text(ctx, 'APERTE QUANDO CADA ANEL FECHAR!', p.x, p.y - 118, 14, '#fff27a', 'center');
    }
    ctx.restore();
  }

  async endTurn(f) {
    f.addKi(f.def.atributos.kiPorTurno || 0);
    // cápsula Semente dos Deuses: uma vez por luta, com menos de 30% de vida recupera tudo
    if (!f.ko && (f.capsulas || []).includes('senzu') && !f._usouSenzu && f.hp < f.hpMax * 0.3) {
      f._usouSenzu = true; f.hp = f.hpMax; f.addKi(50);
      this.popup(f, '🌱 SEMENTE DOS DEUSES!', '#7dff9a', -60);
      this.spawnFx('genkidama_efeito', f.peito().x, f.peito().y, false, 2);
      this.audio.play('decide_charasel', 0.7);
      await FF.Clock.wait(0.8);
    }
    if (!f._impulsou && !f.ko) f.impulso = Math.min(5, (f.impulso || 0) + 1);
    f._impulsou = false;
    if (FF.Exp && FF.Exp.ligado('passivas') && /^piccolo/.test(f.id || '') && !f.ko && f.hp < f.hpMax) { const c = Math.round(f.hpMax * 0.04); f.hp = Math.min(f.hpMax, f.hp + c); this.popup(f, '+' + c, '#7dff9a', -60); }   // 🧪 013 Piccolo
    // buffs (ex.: Kaioken)
    for (const [id, bf] of Object.entries(f.buffs)) {
      if (bf.hpPorTurno) {
        const d = Math.round(f.hpMax * bf.hpPorTurno);
        f.hp = Math.max(1, f.hp - d);
        this.popup(f, '-' + d, '#ff8080');
      }
      // buff que gasta ki por turno (ex.: Kaioken); sem ki, o buff acaba
      if (bf.kiPorTurno) {
        f.addKi(-bf.kiPorTurno);
        this.popup(f, '-' + bf.kiPorTurno + ' KI', '#7fd0ff', -18);
        if (f.ki <= 0) bf.turnos = 0;
      }
      bf.turnos -= 1;
      if (bf.turnos <= 0) {
        delete f.buffs[id];
        const trocou = f.refazerSprite && f.refazerSprite();
        if (trocou || (!f.busy && !f.react)) f.idle();       // tira a pose do buff (ex.: postura do Kaioken)
        this.banner((bf.nome || id) + ' acabou', 1.0); await FF.Clock.wait(0.5);
      }
    }
    // formas que gastam ki por turno (ex.: Super Saiyajin)
    const form = f.form;
    if (f.transformouAgora) { f.transformouAgora = false; }
    else if (form.turnos && f.formId !== (f.def.formaInicial || 'base') && ++f.turnosNaForma >= form.turnos) {
      // 🧬 forma com duração em turnos: acabou o tempo, volta (roteiro "reverter" ou direto para a forma inicial)
      f.busy = true;
      if (form.reverter) await FF.Script.run(this, f, null, {}, form.reverter);
      else { f.setForm(FF.Fighter && FF.Fighter.formaInicial ? FF.Fighter.formaInicial(f.def) : f.def.formaInicial); this.flash(0.4); this.banner((form.nome || 'Forma') + ' acabou', 1.0); await FF.Clock.wait(0.5); }
      f.busy = false;
      f.idle();
    } else if (form.kiPorTurno) {
      f.addKi(-form.kiPorTurno);
      this.popup(f, '-' + form.kiPorTurno + ' KI', '#7fd0ff');
      if (f.ki <= 0 && form.reverter) {
        f.busy = true;
        await FF.Script.run(this, f, null, {}, form.reverter);
        f.busy = false;
        f.idle();
      }
    }
  }

  checkEnd() {
    if (this.over) return true;
    const heroesDown = this.heroes.every(h => h.ko);
    const enemiesDown = this.enemies.every(e => e.ko);
    if (!heroesDown && !enemiesDown) return false;
    this.over = true;
    if (this._tirarInput) { this._tirarInput(); this._tirarInput = null; }
    this.finish(enemiesDown);
    return true;
  }

  async finish(win) {
    this.turnLabel = '';
    await FF.Clock.wait(1.2);
    const winners = win ? this.heroes : this.enemies;
    this.audio.play('battlefinish', 1);
    this.banner(win ? 'VITÓRIA!' : 'DERROTA...', 3);
    const falasFim = this.def.falas && (win ? this.def.falas.vitoria : this.def.falas.derrota);   // 💬 aba Batalhas
    if (falasFim && falasFim.length && FF.Falas) { await FF.Clock.wait(1.4); await FF.Falas.tocar(this, falasFim); }
    if (FF.Musica && this.audio === FF.Audio && this.def.id !== 'estudio') {
      if (FF.Musica.luta.b === this && FF.Musica.luta.ativo) FF.Musica.luta.fim(win);
      else { FF.Musica.luta.parar(); FF.Musica.tela(win ? 'vitoria' : 'derrota'); }
    } else if (win) this.audio.music('results_victory_theme');
    else this.audio.music(null);
    for (const w of winners.filter(x => !x.ko)) {
      w.busy = true;
      w.x = w.homeX;
      const seq = w.form.vitoria || w.def.vitoria;
      // passos com animação de outro sprite (escolhida no seletor do Estúdio): carrega antes
      if (seq) for (const s of seq) if (s.sprite && !FF.Assets.sprites[s.sprite]) { try { await FF.Assets.loadSprite(s.sprite); } catch (e) { /* segue sem */ } }
      if (seq) FF.Script.run(this, w, null, { nome: '' }, seq.map(s => Object.assign({ final: true }, s)));
    }
    await FF.Clock.wait(2.5);
    this.ui.showEnd(win);
  }

  // ---------- combate ----------
  qteMode(actor, target) {
    if (!target) return null;
    if (target.isHero && !actor.isHero) return 'guarda';
    if (actor.isHero && !target.isHero) return 'critico';
    return null;
  }

  addQte(mode, alvo, inSec) {
    const q = { mode, alvo, start: FF.Clock.t, at: FF.Clock.t + inSec, press: null, result: undefined };
    this.qtes.push(q);
    this.registrar('anel', { alvo, modo: mode, ate: +(q.at).toFixed(3) });
    return q;
  }

  resolveQte(q) {
    if (!q) return null;
    if (q.result === undefined) {
      q.result = !q.press ? null : (q.at - q.press <= this.janelaPerf(q) ? 'perfeito' : 'bom');
      q.doneAt = FF.Clock.t;
      if (this.def.tutorial && !q.result) this.anelParaRepetir = q;
      if (!q.result && q.mode === 'guarda') this.popup(q.alvo, 'Sem guarda', '#bbbbbb', -40);
    }
    return q.result;
  }

  // ⏱ toque de guarda/crítico. Tolerância curta na borda (até 60 ms antes da janela conta como dentro) e o bloqueio por
  // "cedo demais" caiu de 350 para 150 ms: uma tentativa adiantada não impede mais a certa logo depois (antes uma entrada
  // 310 ms antes bloqueava a de 10 ms). Cada toque fica em this.tentativas (Treinamento mostra em milissegundos).
  onPress(e) {
    if (this.over || FF.Clock.pausado) return;
    // 066: instante em que o toque chegou (event.timeStamp), em tempo de jogo
    const now = FF.Clock.agora && e && e.timeStamp ? FF.Clock.agora(e.timeStamp) : FF.Clock.t;
    const pend = this.qtes.filter(q => q.result === undefined && !q.press).sort((a, b) => a.at - b.at)[0];
    const reg = (r, left) => {
      const tt = { t: +now.toFixed(3), ms: left == null ? null : Math.round(left * 1000), resultado: r, modo: pend && pend.mode, janela: Math.round((FF.janela || 0.30) * 1000), perfeito: Math.round(FF.Dificuldade.atual().janelaPerf * 1000) };
      (this.tentativas = this.tentativas || []).push(tt); if (this.tentativas.length > 40) this.tentativas.shift();
      if (pend) (pend.toques = pend.toques || []).push(tt);
      this.registrar('input', { ms: tt.ms, resultado: r, modo: tt.modo });
      // 🥋 Treinamento: mostra na hora em quantos ms antes do impacto foi o toque (010/085)
      if (this.treino && tt.ms != null && pend) {
        const cor = { perfeita: '#7dffb0', aceita: '#a0e0ff', adiantada: '#ffcf6b', atrasada: '#ff8a7a', bloqueada: '#bbbbbb' }[r];
        this.popup(pend.mode === 'guarda' ? pend.alvo : (pend.atacante || pend.alvo), (r === 'perfeita' ? '⭐ ' : '') + tt.ms + ' ms', cor, -78);
      }
      return tt;
    };
    if (now < this.lockUntil) { reg('bloqueada', pend ? pend.at - now : null); return; }
    if (!pend) return;
    const left = pend.at - now, jan = FF.janela || 0.30, borda = 0.06;
    if (left <= jan + borda && left >= -0.02) {
      pend.press = Math.max(now, pend.at - jan);   // na borda: conta como o começo da janela
      reg(pend.at - pend.press <= this.janelaPerf(pend) ? 'perfeita' : 'aceita', left);
    } else if (left > jan + borda) {
      this.lockUntil = now + 0.15;
      reg('adiantada', left);
      this.popup(pend.alvo, 'Cedo demais!', '#ffcf6b', -40);
    } else reg('atrasada', left);
  }

  // 💀 vida zerou. Fora de um golpe: cai na hora (cena de KO). No meio de um golpe (execute liga _adiarKO): a vida fica
  // zerada mas o alvo continua apanhando a animação do golpe até o fim; a queda (cena de KO) vem depois (resolverKOs).
  derrubar(att, def, move) {
    if (def.ko) return;
    if (this._adiarKO) {
      if (!def.koPendente) { def.koPendente = { att, move }; FF.Clock.hitstop(0.18); }
      return;
    }
    def.ko = true;
    def.koPendente = null;
    if (FF.Regras) FF.Regras.evento(this, 'ko', def);
    FF.Clock.hitstop(0.35);
    // cena de KO (js/battle/ko.js; editável no Estúdio): animação, efeitos, sons, tela
    (this.cenasKO = this.cenasKO || []).push(FF.KO.tocar(this, att, def, move));
  }
  // fim do golpe: quem ficou sem vida no meio dele cai agora
  resolverKOs() {
    this.all.forEach(f => {
      if (f.ko || !(f.koPendente || f.hp <= 0)) return;
      const p = f.koPendente || {}; f.koPendente = null;
      f.ko = true;
      if (FF.Regras) FF.Regras.evento(this, 'ko', f);
      (this.cenasKO = this.cenasKO || []).push(FF.KO.tocar(this, p.att || f, f, p.move || {}));
    });
  }

  static baseDano(poder, fracao, ataque, defesa) {
    const fator = v => v == null || v === '' || isNaN(+v) ? 1 : +v;
    return fator(poder) * fator(fracao) * ataque * 100 / (100 + defesa);
  }

  applyHit(att, def, move, spec, qte) {
    if (def.ko) return 0;
    const res = this.resolveQte(qte);
    const mode = qte ? qte.mode : null;
    const forca = spec.forca || 'leve';
    // poder/fração 0 valem zero (finta, pressão sem dano); vazio = 1 (antes 0 virava 1 e causava dano cheio)
    const semDano = FF.Battle.baseDano(move.poder, spec.fracao, 1, 0) === 0;
    let dmg = FF.Battle.baseDano(move.poder, spec.fracao, att.stat('ataque'), def.stat('defesa'));
    dmg *= 0.9 + this.rnd() * 0.2;
    if (att.boost) dmg *= 1 + 0.25 * att.boost;   // Impulso: +25% por nível (×1,75 com 3)
    if (att.desafioMult) dmg *= att.desafioMult;   // desafio de botão do golpe
    let guard = false;
    if (def.quebrado) dmg *= 1.6;   // sem guarda: leva bem mais dano
    if ((def.capsulas || []).includes('armadura')) dmg *= 0.9;   // cápsula Armadura Saiyajin
    if (FF.Exp && FF.Exp.ligado('firmarGuarda') && def.firmar) dmg *= 0.5;   // 🧪 004: guarda firmada contra golpe forte
    if (FF.Exp && FF.Exp.ligado('passivas') && def.quebrado && /raditz|nappa/.test(att.id || '')) dmg *= 1.10;   // 🧪 013: saiyajins brutos

    let guardaRes = null;   // resultado da defesa de quem leva o golpe (herói pelo botão, inimigo pela IA)
    const forcada = !!(this.forcarDefesa && spec && spec._defFinal);
    if (forcada) {   // Estúdio 🛡 "Último acerto defendido" (palco e Testar na batalha)
      guard = true; guardaRes = 'bom'; dmg *= 0.4;
      if (!this._defForcadaVista || !this._defForcadaVista.has(def)) { (this._defForcadaVista = this._defForcadaVista || new Set()).add(def); this.popup(def, 'GUARDA!', '#a0e0ff', -46); }
    }
    if (mode === 'guarda' && res && !forcada) {
      guard = true; guardaRes = res;
      dmg *= res === 'perfeito' ? 0 : 0.4;
      // guarda perfeita contra golpe de corpo a corpo: contra-ataque (uma vez por golpe). Se o inimigo também defender
      // perfeito o contra-ataque, os dois "se percebem": PERCEPÇÃO (depois do golpe dele)
      if (res === 'perfeito' && !this._contraFeito && FF.Battle.tipoGolpe(move) === 'corpo' && !att.ko && !def.koPendente) {
        this._contraFeito = true;
        if (this.iaDefendePerfeito(att)) (this.posGolpe = this.posGolpe || []).push(() => this.percepcao(def, att));
        else this.paralelos.push(this.contraAtaque(def, att));
      }
      if (!qte._shown) { this.popup(def, res === 'perfeito' ? 'GUARDA PERFEITA!' : 'GUARDA!', res === 'perfeito' ? '#7dffb0' : '#a0e0ff', -46); qte._shown = true;
        if (res === 'perfeito' && FF.Exp && FF.Exp.ligado('passivas') && /^goku/.test(def.id || '') && !qte._passiva) { qte._passiva = true; def.impulso = Math.min(5, (def.impulso || 0) + 1); this.popup(def, '+1 IMPULSO', '#9fd8ff', -70); }   // 🧪 013 Goku
      }
    }
    if (mode === 'critico' && res && !forcada) {
      dmg *= res === 'perfeito' ? 1.8 : 1.4;
      if (!qte._shown) { this.popup(def, res === 'perfeito' ? 'CRÍTICO!!' : 'CRÍTICO!', '#ffd84a', -46); qte._shown = true;
        if (res === 'perfeito' && FF.Exp && FF.Exp.ligado('passivas') && /^vegeta/.test(att.id || '')) { att.rage = Math.min(100, (att.rage || 0) + 6); }   // 🧪 013 Vegeta
      }
    }
    // INIMIGO DEFENDE (dificuldade): decide uma vez por golpe; o crítico perfeito fura a guarda; guarda perfeita no
    // corpo a corpo → contra-ataque dele, que você pode defender perfeito para entrar na PERCEPÇÃO
    if (att.isHero && !def.isHero && !guard) {
      const g = this.guardaDaIA(def, move);
      if (g && mode === 'critico' && res === 'perfeito') {
        if (!this._furou) { this._furou = true; this.popup(def, 'FUROU A GUARDA!', '#ffb24a', -64); }
      } else if (g) {
        guard = true; guardaRes = g;
        dmg *= g === 'perfeito' ? 0 : 0.4;
        if (!this._guardaIAVista || !this._guardaIAVista.has(def)) {
          (this._guardaIAVista = this._guardaIAVista || new Set()).add(def);
          this.popup(def, g === 'perfeito' ? 'GUARDA PERFEITA!' : 'GUARDA!', g === 'perfeito' ? '#7dffb0' : '#a0e0ff', -46);
          if (this.stats) this.stats.guardasIA = (this.stats.guardasIA || 0) + 1;
        }
        if (g === 'perfeito' && !this._contraFeito && FF.Battle.tipoGolpe(move) === 'corpo' && !att.ko && !def.koPendente) {
          this._contraFeito = true;
          (this.posGolpe = this.posGolpe || []).push(() => this.contraIA(def, att));
        }
      }
    }

    // escudos (depois da defesa): o golpe da fraqueza tira escudo (1 por golpe, +1 por nível de Impulso, +1 no supremo); zerou = QUEBRA
    if (def.escudosMax && att.lado !== def.lado && !def.ko) {
      const tipo = FF.Battle.tipoGolpe(move);
      if (tipo && def.fraquezas.includes(tipo)) {
        dmg *= 1.15;
        // 1 escudo por golpe e por alvo. Fora do execute() (palco do Estúdio) o conjunto não existia e CADA acerto tirava
        // um escudo — uma rajada de 10 hits zerava os escudos e soltava a Quebra de Guarda no palco
        if (!this._escudoMarcado) this._escudoMarcado = new Set();
        if (!this._escudoMarcado.has(def)) {
          this._escudoMarcado.add(def);
          def.fraqVistas.add(tipo);
          if (!def.quebrado && guardaRes !== 'perfeito') {   // 🛡 guarda perfeita protege o escudo também (precedência: defesa antes da quebra)
            const tira = 1 + (att.boost || 0) + (move.supremo ? 1 : 0);
            def.escudos = Math.max(0, def.escudos - tira);
            this.popup(def, '🛡 -' + tira, '#9fd8ff', -62);
            this.registrar('escudo', { alvo: def, tira, resta: def.escudos });
            if (def.escudos <= 0) this.quebrar(def);
          }
        }
      }
    }
    dmg = (guard && guardaRes === 'perfeito') || semDano ? 0 : Math.max(1, Math.round(dmg));
    this.ultimoAcerto = { def, guarda: guard, res: guardaRes };
    this.registrar('contato', { ator: att, alvo: def, golpe: move.nome, dano: dmg, guarda: guardaRes || (guard ? 'bom' : null), qte: mode ? mode + ':' + (res || 'nada') : null, escudos: def.escudosMax ? def.escudos : null, semDano: semDano || undefined });   // 🛡 regra da defesa no último acerto (linha.js)
    const hpAntes = def.hp;
    def.hp = Math.max(0, def.hp - dmg);
    if (def.hp <= 0 && this.vidaInfinita(def)) def.hp = 1;   // treino: vida infinita (enche de novo no fim do golpe)
    // KI ao apanhar (como no Budokai Tenkaichi): levar golpe dá mais ki, defender dá menos, guarda perfeita um pouco mais
    if (!def.ko && att.lado !== def.lado) {
      const kg = guard ? (guardaRes === 'perfeito' ? 2.5 : 1) : 2 + 60 * dmg / def.hpMax;
      def.addKi(kg);
      def._kiAcum = (def._kiAcum || 0) + kg;
    }
    if (dmg > 0 && att.lado !== def.lado && !guard) this.contarHit(att, dmg);   // defendido não conta no contador de hits
    const st = this.stats;
    if (st) {
      if (def.isHero) st.danoRecebido += dmg;
      if (guard && def.isHero && res === 'perfeito' && qte && !qte._contou) { st.guardasPerfeitas++; qte._contou = true; }
      if (mode === 'critico' && res && !qte._contouC) { st.criticos++; qte._contouC = true; }
      if (def.hp <= 0 && !def.isHero && move.supremo) st.supremoFinal = true;
    }
    // fala do chefe quando a vida passa da metade (mostrada no fim do golpe)
    if (!def.isHero && def.def.falas && def.def.falas.metade && !def._falouMetade && hpAntes > def.hpMax / 2 && def.hp <= def.hpMax / 2 && def.hp > 0) { def._falouMetade = true; (this.falasPendentes = this.falasPendentes || []).push(def); }
    // Rage Gauge: enche ao causar e (mais) ao receber dano; guarda perfeita também enche
    const fr = dmg / def.hpMax;
    if (!move.supremo) att.addRage(fr * (FF.RAGE_CAUSAR || 90));
    def.addRage(fr * (FF.RAGE_RECEBER || 120) * (move.supremo ? 0.4 : 1) + (guard && guardaRes === 'perfeito' ? 8 : 0));
    this.popup(def, String(dmg), guard ? '#cfe8ff' : '#ffffff');

    const p = def.peito();
    if (guard) {
      if (!spec.semFx) this.spawnFx('guarda', p.x + def.dir * 10, p.y, def.dir < 0, 0.3);
      if (!spec.semFx) this.audio.play(forca === 'forte' || forca === 'energia' ? 'guard_large' : ['guard_small-a', 'guard_small-b']);
      def.reagir('guarda', 0.25);
      // a defesa não salva quem já está sem vida: cai mesmo defendendo
      if (def.hp <= 0) this.derrubar(att, def, move);
    } else {
      const fxName = spec.fx || { leve: 'hit1', media: 'hit3', forte: 'hit_grande', energia: 'kiblast_hit' }[forca] || 'hit1';
      // posição da explosão do acerto: dx/dy a partir do peito do alvo (dx positivo = para longe de quem bateu)
      const ex = p.x + (spec.dx || 0) * att.dir, ey = p.y + (spec.dy || 0);
      if (!spec.semFx) this.spawnFx(fxName, ex, ey, att.dir < 0, spec.fxEscala || (forca === 'forte' ? 0.5 : 1), spec.sprite ? { sprite: spec.sprite } : undefined);
      // som do acerto: o escolhido no Estúdio ("som" do acerto) ou o automático pela força
      if (!spec.semFx) this.audio.play(spec.som ? FF.Script.pick(spec.som) : { leve: ['hit_small-a', 'hit_small-b'], media: 'hit_midle-a', forte: 'hit_large-a', energia: 'hit_kidan' }[forca], null, FF.Audio.pct(spec.volSom));
      // golpe final: impacto extra (corpo a corpo) ou explosão no alvo (energia) — só no automático: com uma explosão
      // escolhida no acerto (spec.fx) ou fxExtra: false, fica só a escolhida
      if ((spec.lanca || def.hp <= 0) && !spec.semFx && (spec.fxExtra === true || (!spec.fx && spec.fxExtra !== false))) {
        if (forca === 'forte') this.spawnFx('Extreme', ex, ey, att.dir < 0, 0.7);
        if (forca === 'energia') this.spawnFx('Explosao4', ex, ey, att.dir < 0, 0.8);
      }
      if (def.hp <= 0 && !this._adiarKO) this.derrubar(att, def, move);
      else if (spec.lanca) {
        if (def.hp <= 0) this.derrubar(att, def, move);   // vida zerou no meio do golpe: apanha até o fim, cai depois
        def.lancar(spec.empurrao || 520);
        def.voz('lancado');
      } else if (def.hp <= 0) {
        this.derrubar(att, def, move);
        def.reagir('dano', 0.24);
        if (spec.empurrao) def.vx = -def.dir * spec.empurrao;
      } else {
        def.reagir('dano', 0.24);
        if (this.rndVisual() < 0.4 || forca === 'forte') def.voz('dano');
        if (spec.empurrao) def.vx = -def.dir * spec.empurrao;
      }
    }
    // ✸ hits do meio de uma rajada: parada e tremor curtinhos (10 paradas inteiras travavam o golpe)
    if (spec.rajada) { FF.Clock.hitstop(0.012); this.shake(2); }
    else { FF.Clock.hitstop(forca === 'forte' || forca === 'energia' ? 0.08 : 0.045); this.shake({ leve: 3, media: 5, forte: 9, energia: 7 }[forca] || 3); }
    return dmg;
  }

  // ATAQUE Z (como o "All-Out Attack" de Persona): cada herói avança e golpeia, todos voltam, explosão final
  // acerta todos os inimigos de pé (que estão quebrados = +60% de dano)
  async ataqueZ(herois) {
    if (this.stats) this.stats.ataqueZ = true;
    this.combo = null;
    const foes = () => this.enemies.filter(f => !f.ko);
    this.banner('ATAQUE Z!', 1.4);
    this.flash(0.6); this.shake(8);
    this.audio.play('sprkngbrst_expl', 0.8);
    herois.forEach(h => h.voz && h.voz('ataque'));
    await FF.Clock.wait(0.6);
    const anims = ['Attack_Light_1', 'Attack_Light_2', 'Attack_Light_3', 'Attack_Medium', 'Attack_Heavy'];
    for (let r = 0; r < 2; r++) {
      for (const h of herois) {
        const alvos = foes(); if (!alvos.length || h.ko) break;
        const alvo = alvos[Math.floor(this.rnd() * alvos.length)];
        h.busy = true;
        h.x = alvo.x - h.dir * 40 * h.scale;   // aparece colado (teletransporte rápido)
        this.spawnFx('poeira', h.x, h.groundY, h.dir < 0, 0.8);
        const a = anims.filter(n => h.sprite.has(n));
        if (a.length) h.anim.play(a[(r * 2 + herois.indexOf(h)) % a.length]);
        await FF.Clock.wait(0.12);
        const p = alvo.peito();
        this.spawnFx(r ? 'hit_grande' : 'hit3', p.x, p.y, h.dir < 0, r ? 0.5 : 1);
        this.audio.play(['hit_small-a', 'hit_midle-a', 'hit_large-a'][r + (this.rndVisual() < 0.5 ? 0 : 1)]);
        alvo.reagir('dano', 0.2);
        this.contarHit(h, 0);
        this.shake(4);
        await FF.Clock.wait(0.16);
      }
    }
    // todos de volta e a explosão final
    herois.forEach(h => { h.x = h.homeX; h.idle(); });
    await FF.Clock.wait(0.3);
    const al = foes();
    if (al.length) {
      const cx = al.reduce((s, f) => s + f.x, 0) / al.length, cy = al.reduce((s, f) => s + f.peito().y, 0) / al.length;
      this.spawnFx('Explosao15', cx, cy, false, 1.1);
      this.flash(0.7); this.shake(14);
      this.audio.play('goku_s_gnkdm_expl', 0.9);
      await FF.Clock.wait(0.25);
      this.cenasKO = [];
      for (const f of al) for (const h of herois) if (!h.ko && !f.ko) this.applyHit(h, f, { nome: 'Ataque Z', tipo: 'suporte', poder: 1.3 }, { fracao: 1, forca: 'forte', lanca: h === herois[herois.length - 1] }, null);
      await Promise.all(this.cenasKO || []); this.cenasKO = [];
    }
    await FF.Clock.wait(0.6);
    herois.forEach(h => { h.busy = false; if (!h.ko) h.idle(); });
    await this.resetPositions();
    this.checkEnd();
  }

  // EMBATE DE RAIOS: os dois raios se chocam no meio; aperte rápido (Espaço/Z/J/Enter, clique/toque) para empurrar o
  // choque até o inimigo. Quem vence acerta o próprio golpe com +40%; quem perde não acerta nada.
  embateRaios(h, e, mh, me) {
    return new Promise(res => {
      h.addKi(-(mh.custoKi || 0)); e.addKi(-(me.custoKi || 0));
      h.busy = e.busy = true;
      const pose = (f) => { const a = ['Special_Kamehameha_Chao_Frente', 'Special_GalickGun_Final', 'Special_Final', 'Special'].find(n => f.sprite.has(n)); if (a) f.anim.play(a, { hold: 99 }); };
      pose(h); pose(e);
      this.banner('EMBATE DE RAIOS!', 1.2);
      this.audio.play('kamehameha_charge', 0.8);
      const forca = (f) => f.stat('ataque') * ((f === h ? mh : me).poder || 1);
      const ritmoInimigo = 0.55 * forca(e) / Math.max(1, forca(h));   // quanto o inimigo empurra por segundo
      const em = { h, e, k: 0, t0: FF.Clock.t, dur: 3.2, fim: false };
      this.embateAtual = em;
      const tela = document.getElementById('tela') || window;
      const apertou = () => { if (em.fim) return; em.k = Math.min(1, em.k + 0.075); this.audio.play('tap_sound', 0.3); this.shake(2); };
      const kd = (ev) => { if (ev.repeat) return; if (['Space', 'KeyZ', 'KeyJ', 'Enter'].includes(ev.code)) { ev.preventDefault(); apertou(); } };
      const pd = (ev) => { ev.preventDefault(); apertou(); };
      window.addEventListener('keydown', kd, true); tela.addEventListener('pointerdown', pd);
      em.tick = (dt) => {
        if (em.fim) return;
        em.k = Math.max(-1, em.k - ritmoInimigo * dt);
        const t = FF.Clock.t - em.t0;
        if (em.k >= 1 || em.k <= -1 || t >= em.dur) acabar(em.k > 0);
      };
      const acabar = async (heroiVenceu) => {
        em.fim = true; em.venceu = heroiVenceu;
        if (heroiVenceu && this.stats) this.stats.embates++;
        window.removeEventListener('keydown', kd, true); tela.removeEventListener('pointerdown', pd);
        const [v, p, mv] = heroiVenceu ? [h, e, mh] : [e, h, me];
        this.banner((v.nome || '') + ' venceu o embate!', 1.2);
        this.flash(0.6); this.shake(14);
        const pp = p.peito();
        this.spawnFx('Explosao15', pp.x, pp.y, false, 0.8);
        this.audio.play('goku_s_gnkdm_expl', 0.8);
        await FF.Clock.wait(0.15);
        this.cenasKO = [];
        this.applyHit(v, p, Object.assign({}, mv, { poder: (mv.poder || 1) * 1.4 }), { fracao: 1, forca: 'energia', lanca: true, empurrao: 600 }, null);
        await Promise.all(this.cenasKO || []); this.cenasKO = [];
        await FF.Clock.wait(0.8);
        this.embateAtual = null;
        h.busy = e.busy = false;
        if (!h.ko) h.idle(); if (!e.ko) e.idle();
        await this.resetPositions();
        res();
      };
    });
  }
  desenharEmbate(ctx) {
    const em = this.embateAtual;
    if (!em) return;
    const a = em.h.pontoDisparo ? em.h.pontoDisparo() : em.h.peito(), b = em.e.pontoDisparo ? em.e.pontoDisparo() : em.e.peito();
    const u = 0.5 + 0.45 * em.k, cx = a.x + (b.x - a.x) * u, cy = a.y + (b.y - a.y) * u, t = FF.Clock.t;
    const raio = (p0, cor1, cor2) => {
      const larg = 16 + 3 * Math.sin(t * 30);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = cor1; ctx.lineWidth = larg; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.strokeStyle = cor2; ctx.lineWidth = larg * 0.45; ctx.stroke();
      ctx.restore();
    };
    raio(a, 'rgba(60,170,255,0.8)', 'rgba(230,250,255,0.95)');
    raio(b, 'rgba(255,120,40,0.8)', 'rgba(255,240,200,0.95)');
    // choque no meio
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const r = 26 + 8 * Math.sin(t * 25);
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.8);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,230,120,0.9)'); g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (!em.fim) {
      const w = 220, x = FF.W / 2 - w / 2, y = FF.H - 130;
      ctx.fillStyle = 'rgba(8,10,28,0.85)'; ctx.fillRect(x - 4, y - 4, w + 8, 22);
      ctx.fillStyle = '#ff7a2a'; ctx.fillRect(x, y, w, 14);
      ctx.fillStyle = '#3fb0ff'; ctx.fillRect(x, y, w * (0.5 + 0.5 * em.k), 14);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + w / 2 - 1, y - 2, 2, 18);
      FF.HUD.text(ctx, 'APERTE RÁPIDO!', FF.W / 2, y - 16, 20, '#fff27a', 'center');
    }
  }

  // clipes "linhas" e "faixa" (o "escurecer" é desenhado antes, junto dos lutadores)
  desenharDrama(ctx) {
    const ef = this.efTela;
    if (!ef) return;
    const t = FF.Clock.t;
    const fase = (o) => { if (!o) return 0; const u = t - o.t0; if (u < 0 || u > o.d) return 0; return Math.min(1, u / 0.2, (o.d - u) / 0.2); };
    ctx.save();
    const kl = fase(ef.linhas);
    if (kl > 0) {
      ctx.globalAlpha = 0.5 * kl; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const a = i * 0.2417 * Math.PI * 2 + t * 0.6, r0 = 260 + ((i * 37 + t * 900) % 120);
        ctx.beginPath(); ctx.moveTo(FF.W / 2 + Math.cos(a) * r0, FF.H / 2 + Math.sin(a) * r0); ctx.lineTo(FF.W / 2 + Math.cos(a) * 900, FF.H / 2 + Math.sin(a) * 900); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // 🖼 retrato: a arte do personagem entra pelo lado dele, para no meio e sai pelo outro lado
    const rt = ef.retrato;
    if (rt && t >= rt.t0 && t <= rt.t0 + rt.d && rt.f && rt.f.def) {
      const u = (t - rt.t0) / rt.d, ent = Math.min(1, u / 0.2), sai = Math.max(0, (u - 0.8) / 0.2);
      const daEsq = rt.de !== 'direita', w = 360, h = 440, y = FF.H / 2 - h / 2 - 40;
      const meio = FF.W / 2 - w / 2, longe = daEsq ? -w - 40 : FF.W + 40;
      const ease = (k) => 1 - Math.pow(1 - k, 3);
      const xs = sai > 0 ? meio + (daEsq ? 1 : -1) * FF.W * ease(sai) : longe + (meio - longe) * ease(ent);
      ctx.globalAlpha = Math.min(1, ent * 2) * (1 - sai);
      ctx.fillStyle = rt.cor || 'rgba(0,0,0,0.55)'; ctx.fillRect(0, y + h * 0.25, FF.W, h * 0.5);
      ctx.globalAlpha = 1 - sai;
      try { FF.Retrato.desenhar(ctx, rt.f.def, rt.f.formId, 'banner', xs, y, w, h, { fundo: false, espelhar: !daEsq }); } catch (e) { /* sem arte */ }
      ctx.globalAlpha = 1;
    }
    const kf = fase(ef.faixa);
    if (kf > 0 && ef.faixa.texto) {
      const y = FF.H * 0.72, entra = Math.min(1, (t - ef.faixa.t0) / 0.2);
      const im = FF.Cartao?.img(ef.faixa.recorte);
      const x = FF.W / 2 + (1 - entra) * 200;
      if (im) {
        ctx.globalAlpha = kf;
        FF.Cartao.desenharRecorte(ctx, im, x, y + 28, FF.W * 0.51, FF.H * 0.62);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,' + 0.65 * kf + ')'; ctx.fillRect(0, y - 40, FF.W, 80);
        ctx.fillStyle = 'rgba(255,180,0,' + 0.9 * kf + ')'; ctx.fillRect(0, y - 42, FF.W, 3); ctx.fillRect(0, y + 39, FF.W, 3);
      }
      const g = ctx.createLinearGradient(0, y - 30, 0, y + 30); g.addColorStop(0, '#fffbb0'); g.addColorStop(0.5, '#ffd21a'); g.addColorStop(1, '#ff7a00');
      ctx.globalAlpha = kf;
      FF.HUD.textoHud(ctx, ef.faixa.texto, x, y, 52, g, 'center', FF.W - 60);
    }
    ctx.restore();
  }
  // CONTADOR DE HITS: cada acerto que causa dano soma no combo do lado de quem bate (o time inteiro, no Ataque Z);
  // aparece desde o 1º hit, embaixo do HUD de quem bate, e some 1,6 s depois do último acerto
  contarHit(att, dmg) {
    const lado = att.isHero ? 'heroi' : 'inimigo';
    const agora = FF.Clock.t;
    if (!this.combo || this.combo.lado !== lado || agora - this.combo.t > 2.5) this.combo = { lado, n: 0, dano: 0, t: agora, t0: agora };
    this.combo.n++; this.combo.dano += dmg || 0; this.combo.t = agora;
    if (this.stats && att.isHero) this.stats.maiorCombo = Math.max(this.stats.maiorCombo || 0, this.combo.n);
  }
  desenharCombo(ctx) {
    const c = this.combo;
    if (!c || c.n < 1) return;
    const u = FF.Clock.t - c.t, VIDA = 1.6;
    if (u > VIDA + 0.35) return;
    const alpha = u < VIDA ? 1 : 1 - (u - VIDA) / 0.35;
    const esq = c.lado === 'heroi';
    const x = esq ? 46 : FF.W - 46, y = FF.H * 0.36;
    const pop = 1 + 0.35 * Math.max(0, 1 - u / 0.12);   // o número "pula" a cada hit
    const al = esq ? 'left' : 'right';
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    const n = String(c.n);
    const tam = Math.round((c.n >= 10 ? 76 : 70) * pop);
    const g = ctx.createLinearGradient(0, y - tam / 2, 0, y + tam / 2);
    if (c.n >= 10) { g.addColorStop(0, '#fff3f0'); g.addColorStop(0.5, '#ff6a3a'); g.addColorStop(1, '#c4001a'); }
    else { g.addColorStop(0, '#fffbb0'); g.addColorStop(0.5, '#ffd21a'); g.addColorStop(1, '#ff7a00'); }
    FF.HUD.textoHud(ctx, n, x, y, tam, g, al);
    ctx.font = 'italic 900 ' + tam + 'px "Trebuchet MS", "Arial Black", sans-serif';
    const wn = ctx.measureText(n).width;
    FF.HUD.textoHud(ctx, c.n === 1 ? 'HIT' : 'HITS', esq ? x + wn + 10 : x - wn - 10, y + tam * 0.18, 30, '#fff', al);
    if (c.dano > 0) FF.HUD.textoHud(ctx, c.dano + ' de dano', x, y + tam * 0.62, 18, '#ffe9a8', al);
    ctx.restore();
  }

  desenharFala(ctx) {
    const fl = this.fala;
    if (!fl) return;
    const w = Math.min(760, FF.W - 80), x = FF.W / 2 - w / 2, y = FF.H - 150, h = 74;
    ctx.save();
    ctx.fillStyle = 'rgba(14,10,40,0.92)'; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
    FF.Retrato.desenhar(ctx, fl.quem.def, fl.quem.formId, 'retrato', x + 10, y + 8, 42, 58, { espelhar: true });
    FF.HUD.text(ctx, fl.quem.nome, x + 64, y + 18, 16, '#ffd84a', 'left');
    // quebra o texto em até 2 linhas
    ctx.font = 'bold 15px sans-serif';
    const pal = fl.texto.split(' '), linhas = ['']; for (const p of pal) { const t = (linhas[linhas.length - 1] + ' ' + p).trim(); if (ctx.measureText(t).width > w - 80 && linhas[linhas.length - 1]) linhas.push(p); else linhas[linhas.length - 1] = t; }
    const n = Math.floor(((FF.Clock.t - fl.t0) / 0.025));   // efeito de máquina de escrever
    let resto = n;
    linhas.slice(0, 2).forEach((l, i) => { const parte = l.slice(0, Math.max(0, resto)); resto -= l.length; FF.HUD.text(ctx, parte, x + 64, y + 42 + i * 20, 15, '#fff', 'left'); });
    ctx.restore();
  }

  // QUEBRA DE GUARDA (escudos zerados): perde a próxima vez e leva +60% de dano até ela passar
  quebrar(def) {
    def.quebrado = true;
    this.registrar('quebra', { alvo: def });
    if (this.stats) this.stats.quebras++;
    def.atordoado = Math.max(def.atordoado || 0, 1);
    const p = def.peito();
    this.spawnFx('Explosao14', p.x, p.y, false, 0.9);
    this.popup(def, 'QUEBRA!', '#ff6a3a', -80);
    this.banner('QUEBRA DE GUARDA!', 1.0);
    this.audio.play('guard_large'); this.audio.play('hit_large-a', 0.7);
    this.flash(0.35); this.shake(10);
  }

  // contra-ataque depois de uma guarda perfeita: quem defendeu golpeia de volta
  // ---------- defesa da IA (dificuldade) ----------
  // null | 'bom' | 'perfeito' para este golpe neste alvo (sorteado no 1º acerto)
  guardaDaIA(def, move) {
    if (this.semDesafios || !this._guardaIA) return null;
    if (this._guardaIA.has(def)) return this._guardaIA.get(def);
    let g = null;
    const pode = !def.ko && !def.quebrado && !(def.atordoado > 0) && !move.supremo && move.tipo !== 'suporte' && !move.contra;
    const tg = this.treino && this.treino.cpuGuarda;
    if (pode && tg !== 'nunca') {
      const D = FF.Dificuldade.atual(), jeito = def.def.guardaIA != null ? def.def.guardaIA : 1;   // "guardaIA" no JSON: 1,5 = defende mais
      if (tg === 'sempre' || this.rnd() < D.guarda * jeito) g = this.rnd() < D.perfeita ? 'perfeito' : 'bom';
    }
    this._guardaIA.set(def, g);
    return g;
  }
  iaDefendePerfeito(f) {
    if (this.semDesafios || !f || f.isHero || f.ko || f.quebrado || f.atordoado > 0) return false;
    if (this.treino && this.treino.cpuGuarda === 'nunca') return false;
    const jeito = f.def.guardaIA != null ? f.def.guardaIA : 1;
    return this.rnd() < FF.Dificuldade.atual().contraPerf * jeito;
  }
  // contra-ataque do inimigo depois de defender perfeito o seu golpe: aparece o anel azul — defenda perfeito = PERCEPÇÃO
  async contraIA(quem, alvo) {
    if (quem.ko || alvo.ko) return;
    this.popup(quem, 'CONTRA-ATAQUE!', '#ff8a6a', -70);
    const q = this.addQte('guarda', alvo, 0.55);
    const anim = ['Attack_Heavy', 'Attack_Medium', 'Attack_Light_3', 'Attack_Light_1'].find(a => quem.sprite.has(a));
    const x0 = quem.x;
    quem.x = alvo.x + alvo.dir * 46 * alvo.scale;   // aparece colado (teletransporte)
    this.spawnFx('poeira', quem.x, quem.groundY, quem.dir < 0, 0.6);
    if (anim) quem.anim.play(anim);
    await FF.Clock.wait(0.55);
    const r = this.resolveQte(q);
    if (r === 'perfeito') { await this.percepcao(alvo, quem); return; }
    if (!alvo.ko && !quem.ko) this.applyHit(quem, alvo, { nome: 'Contra-ataque', poder: 0.9, contra: true }, { fracao: 1, forca: 'media' }, q);
    await FF.Clock.wait(0.35);
    if (!quem.ko) { quem.x = x0; quem.idle(); }
  }

  // ---------- PERCEPÇÃO (como no Sparking Zero) ----------
  // os dois defendem perfeito ao mesmo tempo: somem e reaparecem trocando golpes em alta velocidade pelo campo,
  // ninguém leva dano; herói ganha +15 de Fúria e os dois +10 de ki
  async percepcao(heroi, inimigo) {
    if (heroi.ko || inimigo.ko) return;
    if (this.stats) this.stats.percepcoes = (this.stats.percepcoes || 0) + 1;
    const lut = [heroi, inimigo];
    const guarda = lut.map(f => ({ f, x: f.x, y: f.y, busy: f.busy, offY: f.offY || 0 }));
    lut.forEach(f => { f.busy = true; });
    this.percep = { t0: FF.Clock.t, dur: 2.4, ondas: [] };
    this.audio.play('sprkngbrst_expl', 0.7);
    this.flash(0.6); this.shake(6);
    this.cam = this.cam || { zoom: 1, x: 0, y: 0 };
    const mx = (heroi.x + inimigo.x) / 2, my = (heroi.groundY + inimigo.groundY) / 2 - 60;
    this.camAlvo = { zoom: 1.18, x: mx - FF.W / 2, y: my - FF.H / 2 + 20, d: 0.25, t: 0, de: Object.assign({}, this.cam) };
    await FF.Clock.wait(0.35);
    const animsAtq = ['Attack_Light_1', 'Attack_Light_2', 'Attack_Medium', 'Attack_Heavy', 'Attack_Light_3'];
    const defesa = (f) => ['Defesa_Ar', 'Defesa_Chao', 'Defesa', 'Guarda'].find(a => f.sprite.has(a));
    for (let i = 0; i < 5; i++) {
      // somem...
      lut.forEach(f => { f.alpha = 0; });
      this.audio.play('movimento_basa', 0.4);
      await FF.Clock.wait(0.07);
      // ...e reaparecem num ponto qualquer, um de frente para o outro (no ar)
      const px = mx + (this.rndVisual() * 2 - 1) * 150, alto = 30 + this.rndVisual() * 70, gap = 34 * heroi.scale;
      const quemBate = i % 2 ? inimigo : heroi, quemDefende = quemBate === heroi ? inimigo : heroi;
      heroi.x = px - gap; inimigo.x = px + gap;
      lut.forEach(f => { f.alpha = 1; f.offY = -alto; });
      const a = animsAtq.filter(n => quemBate.sprite.has(n));
      if (a.length) quemBate.anim.play(a[i % a.length]);
      const dfs = defesa(quemDefende);
      if (dfs) quemDefende.anim.play(dfs);
      const pc = { x: px, y: (heroi.groundY + inimigo.groundY) / 2 - alto - 40 * heroi.scale };
      this.spawnFx('guarda', pc.x, pc.y, quemBate.dir < 0, 0.45);
      this.spawnFx(i === 4 ? 'hit_grande' : 'hit3', pc.x, pc.y, quemBate.dir < 0, i === 4 ? 0.5 : 0.8);
      this.percep.ondas.push({ x: pc.x, y: pc.y, t0: FF.Clock.t });
      this.audio.play(i === 4 ? 'guard_large' : ['guard_small-a', 'guard_small-b']);
      this.shake(i === 4 ? 10 : 5); this.flash(i === 4 ? 0.35 : 0.12);
      FF.Clock.hitstop(0.05);
      await FF.Clock.wait(i === 4 ? 0.4 : 0.26);
    }
    // empurrados para trás, cada um de volta para o seu lugar
    lut.forEach(f => { f.alpha = 0; });
    await FF.Clock.wait(0.08);
    guarda.forEach(g => { g.f.x = g.x; g.f.y = g.y; g.f.offY = g.offY; g.f.alpha = 1; g.f.busy = g.busy; if (!g.f.ko) g.f.idle(); });
    this.camAlvo = { zoom: 1, x: 0, y: 0, d: 0.3, t: 0, de: Object.assign({}, this.cam) };
    heroi.addRage(15); heroi.addKi(10); inimigo.addKi(10);
    this.popup(heroi, '+15 FÚRIA', '#ffcf3a', -60);
    await FF.Clock.wait(0.35);
    this.percep = null;
  }
  desenharPercepcao(ctx) {
    const P = this.percep;
    if (!P) return;
    const u = FF.Clock.t - P.t0, k = Math.max(0, Math.min(1, u / 0.15, (P.dur - u) / 0.25));
    if (k <= 0) return;
    ctx.save();
    // tela azulada com linhas de velocidade
    ctx.fillStyle = 'rgba(10,30,80,' + (0.35 * k).toFixed(3) + ')'; ctx.fillRect(0, 0, FF.W, FF.H);
    ctx.globalAlpha = 0.45 * k; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      const a = i * 0.2094 + FF.Clock.t * 0.9, r0 = 230 + ((i * 53 + FF.Clock.t * 1100) % 140);
      ctx.beginPath(); ctx.moveTo(FF.W / 2 + Math.cos(a) * r0, FF.H / 2 + Math.sin(a) * r0); ctx.lineTo(FF.W / 2 + Math.cos(a) * 900, FF.H / 2 + Math.sin(a) * 900); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // título
    const entra = Math.min(1, u / 0.18), y = FF.H * 0.2;
    const g = ctx.createLinearGradient(0, y - 30, 0, y + 30); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9fe3ff'); g.addColorStop(1, '#2a8cff');
    ctx.globalAlpha = k;
    FF.HUD.textoHud(ctx, 'PERCEPÇÃO!', FF.W / 2, y, Math.round(64 * (1.4 - 0.4 * entra)), g, 'center');
    ctx.restore();
  }
  // ondas de choque dos golpes da Percepção (no espaço do mundo, junto dos lutadores)
  desenharOndas(ctx) {
    const P = this.percep;
    if (!P) return;
    for (const o of P.ondas) {
      const u = FF.Clock.t - o.t0;
      if (u > 0.4) continue;
      ctx.save();
      ctx.globalAlpha = 1 - u / 0.4; ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 4 * (1 - u / 0.4) + 1;
      ctx.beginPath(); ctx.ellipse(o.x, o.y, 20 + u * 260, (20 + u * 260) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  async contraAtaque(quem, alvo) {
    if (this.stats) this.stats.contra++;
    this.popup(quem, 'CONTRA-ATAQUE!', '#7dffb0', -70);
    await FF.Clock.wait(0.1);
    if (quem.ko || alvo.ko) return;
    const anim = ['Attack_Heavy', 'Attack_Medium', 'Attack_Light_3', 'Attack_Light_1'].find(a => quem.sprite.has(a));
    if (anim) quem.anim.play(anim);
    await FF.Clock.wait(0.12);
    if (!alvo.ko && !quem.ko) this.applyHit(quem, alvo, { nome: 'Contra-ataque', poder: 0.9, contra: true }, { fracao: 1, forca: 'media' }, null);
    await FF.Clock.wait(0.3);
    if (!quem.ko) quem.idle();
  }

  // sprite: id de um sprite qualquer (ex.: importado no Estúdio) que tenha a animação "name"
  fxSet(name, sprite) {
    if (sprite && FF.Assets.sprites[sprite] && FF.Assets.sprites[sprite].has(name)) return FF.Assets.sprites[sprite];
    if (this.fx.has(name)) return this.fx;
    if (this.fx2 && this.fx2.has(name)) return this.fx2;
    // efeitos que vêm no sprite do próprio lutador (ex.: Bills_Esfera no sprite "bills")
    for (const s of Object.values(FF.Assets.sprites)) if (s && s.has && s.has(name)) return s;
    return null;
  }

  spawnFx(name, x, y, flip, scale, opts) {
    let set = this.fxSet(name, opts && opts.sprite);
    if (!set && opts && opts.sprite) {
      name = 'hit3';
      set = this.fxSet(name);
    }
    if (!set) { console.log('[FF] efeito inexistente:', name); return null; }
    const a = new FF.Animator(set);
    const dur = opts && opts.duracao;   // anima em loop por "duracao" s (efeitos curtos que repetem)
    a.play(name, { loop: !!dur, fps: opts && opts.fps });
    const e = { a, set, x, y, flip, scale: (scale || 1) * this.scale * (set.def.escala || 1), alpha: opts && opts.alpha, ate: dur ? FF.Clock.t + dur : null, atras: !!(opts && opts.atras), ordem: (opts && opts.ordem) || '', prof: (opts && opts.prof) || null,
      pint: FF.Pintura.de(opts, set.anim(name)) };   // 🎨 cor do clipe ou a padrão da animação
    this.fxList.push(e);
    return e;
  }

  // Objeto persistente preso ao golpe (ex.: Genki Dama): cresce de escala[0] a escala[1] em "tempo" s.
  criarObjeto(actor, o) {
    const set = this.fxSet(o.fx);
    if (!set) return;
    const a = new FF.Animator(set);
    a.play(o.fx, { loop: true });
    const esc = o.escala || [1, 1];
    const base = { x: actor.x, y: actor.y - 60 * actor.scale };
    this.objs[o.id] = { a, set, x: base.x + (o.dx || 0) * actor.dir, y: base.y + (o.dy || 0), s0: esc[0], s1: esc[1],
      t: 0, dur: o.tempo || 1, flip: actor.dir < 0, particulas: o.particulas, pt: 0 };
  }

  // Arremessa o objeto no alvo; ao chegar, solta efeitos e uma série de acertos.
  lancarObjeto(att, def, move, o) {
    const ob = this.objs[o.id];
    if (!ob || !def) return;
    delete this.objs[o.id];
    const to = def.peito();
    const travel = o.tempo || 1;
    const qteMode = this.qteMode(att, def);
    const qte = qteMode && !def.ko ? this.addQte(qteMode, def, travel) : null;
    if (o.som) this.audio.play(o.som, null, FF.Audio.pct(o.volSom));
    let res;
    const sc = ob.s1 * this.scale;
    const p = { a: ob.a, set: ob.set, scale: sc, x: ob.x, y: ob.y, vx: (to.x - ob.x) / travel, vy: (to.y + (o.alvoDy || 0) - ob.y) / travel,
      flip: ob.flip, left: travel, done: new Promise(r => (res = r)) };
    p.hit = async () => {
      for (const ef of (o.impacto || [])) this.spawnFx(ef.fx, to.x + (ef.dx || 0), (ef.chao ? def.groundY : to.y) + (ef.dy || 0), false, ef.escala || 1, ef);
      for (const s of [].concat(o.somImpacto || [])) this.audio.play(s);
      this.flash(o.flash || 0.8);
      this.shake(o.tremer || 16);
      const hits = o.acertos || [{ fracao: 1, forca: 'energia', lanca: true }];
      for (let i = 0; i < hits.length; i++) {
        this.applyHit(att, def, move, hits[i], qte);
        if (i < hits.length - 1) { this.shake(o.tremer || 16); await FF.Clock.wait(o.intervalo || 0.18); }
      }
      res();
    };
    this.projectiles.push(p);
  }

  // Projétil que atravessa a tela até o alvo. Campos opcionais do "projetil" no JSON:
  //  velocidade, escala, som, impacto, impactoEscala, somImpacto, tremerImpacto,
  //  disparo (efeito na mão ao soltar), rastro (padrão: sim), crescer (padrão: sim),
  //  curva (altura do arco em px), ondular (amplitude em px), girar (graus/s),
  //  atravessar (depois de acertar, segue até sair da tela), deCima (cai do alto).
  spawnProjectile(att, def, move, spec, aoAcertar) {   // aoAcertar: depois do dano (regra da defesa no último acerto, linha.js)
    const peito = def.peito();
    const to = { x: peito.x, y: peito.y };
    // alvoDx/alvoDy e deDx/deDy: ajuste da chegada e da saída (Estúdio); dx positivo = para a frente de quem solta
    if (spec.alvoDx || spec.alvoDy) { to.x += (spec.alvoDx || 0) * att.dir; to.y += spec.alvoDy || 0; }
    // deAlvo: a saída (deDx/deDy) conta a partir do peito do alvo, não da mão (ex.: chuva que nasce no céu acima dele)
    const from = spec.deCima
      ? { x: to.x - att.dir * (20 + this.rndVisual() * 110) * this.scale, y: to.y - (230 + this.rndVisual() * 60) * this.scale }
      : spec.deAlvo ? { x: peito.x, y: peito.y } : att.pontoDisparo();
    if (spec.deDx || spec.deDy) { from.x += (spec.deDx || 0) * att.dir; from.y += spec.deDy || 0; }
    const vel = spec.velocidade || 650;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    // espera: fica parado no ponto de saída (carregando no ar) antes de voar; d: tempo total do clipe (espera + voo),
    // que manda no lugar da velocidade
    const espera = Math.max(0, +spec.espera || 0);
    const travel = spec.d > 0 ? Math.max(0.05, spec.d - espera) : Math.max(0.05, dist / vel);
    const qteMode = this.qteMode(att, def);
    // semAcerto: só visual (vai até o ponto, solta o impacto e some, sem dano nem anel)
    const qte = qteMode && !def.ko && !spec.semAcerto ? this.addQte(qteMode, def, travel + espera) : null;
    const fxName = spec.fx || 'kiblast_amarelo';
    const set = this.fxSet(fxName, spec.sprite) || this.fx;
    const a = new FF.Animator(set);
    a.play(fxName, { loop: true });
    if (spec.som) this.audio.play(spec.som, null, FF.Audio.pct(spec.vol));
    if (spec.disparo) this.spawnFx(spec.disparo, from.x, from.y, att.dir < 0, spec.disparoEscala || 0.6, spec.disparoSprite ? { sprite: spec.disparoSprite } : undefined);
    let res;
    const p = {
      a, set, base: (spec.escala || 1) * this.scale * (set.def.escala || 1) * (1 + 0.18 * (att.boost || 0)) * (1 + 0.12 * ((move.nivelTec || 1) - 1)), scale: (spec.escala || 1) * this.scale * (set.def.escala || 1) * (1 + 0.18 * (att.boost || 0)) * (1 + 0.12 * ((move.nivelTec || 1) - 1)),
      x0: from.x, y0: from.y, x1: to.x, y1: to.y, x: from.x, y: from.y, t: 0, travel, espera, tEsp: 0,
      vx: (to.x - from.x) / travel, vy: (to.y - from.y) / travel,
      flip: att.dir < 0, dir: att.dir, rastroOn: spec.rastro !== false, rastro: [],
      crescer: spec.crescer !== false, curva: spec.curva || 0, ondular: spec.ondular || 0,
      girar: spec.girar || 0, ang: 0, atravessar: !!spec.atravessar, acertou: false,
      atras: !!spec.atras, ordem: spec.ordem || '', prof: !spec.atras && spec.prof ? (spec.prof === 'alvo' ? def : att) : null, centro: !!spec.centro, ajX: (spec.spriteDx || 0) * att.dir, ajY: spec.spriteDy || 0, clipe: spec.id,
      rot: spec.rot ? spec.rot * att.dir * Math.PI / 180 : 0, pint: FF.Pintura.de(spec, set.anim(fxName)),
      done: new Promise(r => (res = r)),
    };
    p.hit = () => {
      if (spec.impacto) this.spawnFx(spec.impacto, to.x + (spec.impactoDx || 0) * att.dir, to.y + (spec.impactoDy || 0), att.dir < 0, spec.impactoEscala || 1, spec.impactoSprite ? { sprite: spec.impactoSprite } : undefined);
      if (spec.somImpacto) this.audio.play(spec.somImpacto, null, FF.Audio.pct(spec.volImpacto));
      if (spec.tremerImpacto) this.shake(spec.tremerImpacto);
      if (!spec.semAcerto) this.applyHit(att, def, move, spec.acerto || { fracao: 0.3, forca: 'energia' }, qte);
      if (aoAcertar) aoAcertar();
      res();
    };
    // perspectiva: o projétil reto aponta para o alvo (fileiras em alturas diferentes)
    if (!p.curva && !p.girar && !p.rot && Math.abs(to.x - from.x) > 20) p.ang = Math.atan2(to.y - from.y, Math.abs(to.x - from.x)) * p.dir;
    this.projectiles.push(p);
  }

  atualizarProjetil(p, dt) {
    if (p.left != null) {   // objeto arremessado (ex.: Genki Dama): movimento reto simples
      p.a.update(dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.left -= dt;
      if (p.left <= 0) { p.dead = true; p.hit(); }
      return;
    }
    p.a.update(dt);
    if (p.espera && p.tEsp < p.espera) {   // carregando no ar: anima e cresce no ponto de saída, sem andar
      p.tEsp += dt;
      p.scale = p.base * (p.crescer ? Math.min(1, 0.55 + p.tEsp * 4) : 1);
      p.ang += (p.girar * Math.PI / 180) * dt;
      if (p.tEsp < p.espera) return;
      dt = p.tEsp - p.espera;   // a sobra deste quadro já conta como voo
    }
    p.t += dt;
    const k = p.t / p.travel;                       // 0 → 1 até o alvo; > 1 se atravessar
    let x = p.x0 + p.vx * p.t, y = p.y0 + p.vy * p.t;
    if (p.curva && k <= 1) y -= Math.sin(Math.PI * k) * p.curva;
    if (p.ondular) y += Math.sin(p.t * 18) * p.ondular * (k <= 1 ? 1 - k * 0.5 : 0.5);
    if (p.rastroOn) { p.rastro.unshift({ x: p.x, y: p.y, f: p.a.frame(), ang: p.ang }); if (p.rastro.length > 7) p.rastro.pop(); }
    // em arco (sem giro), o projétil aponta para onde está indo
    if (p.curva && !p.girar && (x !== p.x || y !== p.y)) p.ang = Math.atan2(y - p.y, Math.abs(x - p.x)) * p.dir;
    p.x = x; p.y = y;
    p.ang += (p.girar * Math.PI / 180) * dt;
    p.scale = p.base * (p.crescer ? Math.min(1, 0.55 + (p.t + (p.espera || 0)) * 4) : 1);
    if (k >= 1 && !p.acertou) {
      p.acertou = true;
      p.hit();
      if (!p.atravessar) p.dead = true;
    }
    if (p.acertou && p.atravessar && (p.x < -150 || p.x > FF.W + 150)) p.dead = true;
  }

  // deslocamento do desenho em relação ao caminho: "centro" (meio do quadro no caminho) + ajuste livre (Estúdio)
  // cor (círculo cromático do Estúdio): pinta o sprite com o matiz "cor" (0–359°) mantendo o claro/escuro
  // por que uma ação planejada não vale mais (null = vale): forma, Ki, Fúria, requisito
  static causaInvalida(actor, id, m) {
    if (!m) return { tipo: 'inexistente', curto: 'SEM AÇÃO', texto: 'o golpe não existe' };
    if (!(actor.form.golpes || []).includes(id)) return { tipo: 'forma', curto: 'FORMA MUDOU', texto: 'o golpe não existe na forma ' + (actor.form.nome || actor.formId) };
    // golpe escondido no estado atual (ex.: Sequência Kaioken sem o Kaioken; parceiro fora do time) não serve
    if (FF.UI && FF.UI.visivel && !FF.UI.visivel(actor, m)) return { tipo: 'forma', curto: 'NÃO DÁ', texto: 'o golpe não aparece agora (forma/buff)' };
    if (m.supremo && !actor.rageCheia) return { tipo: 'furia', curto: 'SEM FÚRIA', texto: 'Fúria em ' + Math.round(actor.rage || 0) + '%' };
    if ((m.custoKi || 0) > actor.ki) return { tipo: 'ki', curto: 'SEM KI!', texto: 'faltam ' + Math.ceil((m.custoKi || 0) - actor.ki) + ' Ki' };
    if ((m.custoFuria || 0) > (actor.rage || 0)) return { tipo: 'furia', curto: 'SEM FÚRIA', texto: 'Fúria em ' + Math.round(actor.rage || 0) + '%' };
    if (m.requer && FF.UI && FF.UI.meets && !FF.UI.meets(actor, m.requer)) return { tipo: 'requisito', curto: 'NÃO DÁ', texto: (FF.UI.motivo && FF.UI.motivo(actor, m)) || 'requisito não cumprido' };
    return null;
  }
  // ⚡ buff ativo trava o Supremo e os golpes em conjunto (Sparking com parceiro): devolve o nome do buff que trava, ou null.
  // Não trava: buff com "liberaEspeciais: true" (Estúdio → Buffs) ou golpe feito só para esse buff (mostrar.buff).
  static travadoPorBuff(m, buffs, def) {
    if (!m || !(m.supremo || (m.requer && m.requer.parceiro)) || !buffs) return null;
    for (const id in buffs) {
      if (!buffs[id]) continue;
      const b = (def && def.buffs && def.buffs[id]) || {};
      if (b.liberaEspeciais || (m.mostrar && m.mostrar.buff === id)) continue;
      return b.nome || id;
    }
    return null;
  }
  // 🧬 forma para onde o golpe transforma (passo {"transformar": id} no roteiro/linha/cena), ou null
  static formaDestino(m) {
    if (!m) return null;
    if (m._destF === undefined) {
      const r = /"transformar"\s*:\s*"([^"]+)"/.exec(JSON.stringify([m.roteiro || null, m.linha || null, m.cena || null]));
      try { Object.defineProperty(m, '_destF', { value: r ? r[1] : null, configurable: true, writable: true }); } catch (e) { return r ? r[1] : null; }
    }
    return m._destF;
  }
  static filtroCor(cor, forca) {
    if (cor == null || cor === '') return null;
    const f = forca != null ? forca : 1;
    return 'grayscale(1) sepia(1) saturate(' + (1 + 4 * f).toFixed(2) + ') hue-rotate(' + Math.round(cor - 38) + 'deg)';
  }
  desvioProjetil(p, f, sc) {
    let x = p.ajX || 0, y = p.ajY || 0;
    if (p.centro && f) { x += (p.flip ? -1 : 1) * (f[5] - f[3] / 2) * sc; y += (f[6] - f[4] / 2) * sc; }
    return { x, y };
  }
  // caixa do desenho atual na tela (Estúdio: clicar e arrastar o projétil)
  caixaProjetil(p) {
    const f = p.a.frame(); if (!f) return null;
    const sc = p.scale || this.scale, d = this.desvioProjetil(p, f, sc);
    const x = p.x + d.x, y = p.y + d.y;
    const x0 = p.flip ? x - (f[3] - f[5]) * sc : x - f[5] * sc, y0 = y - f[6] * sc;
    return { x: x0, y: y0, w: f[3] * sc, h: f[4] * sc, cx: x0 + f[3] * sc / 2, cy: y0 + f[4] * sc / 2 };
  }

  desenharProjetil(ctx, p) {
    const draw = (f, x, y, sc, ang, alpha) => {
      if (!f) return;
      const d = this.desvioProjetil(p, f, sc), o = Object.assign(alpha != null ? { alpha } : {}, p.pint || {});   // 🎨 cor escolhida no Estúdio (FF.Pintura), pelo cache
      ctx.save();
      ctx.translate(x, y);
      if (ang) ctx.rotate(ang);
      if (p.rot) {   // giro fixo do desenho (Estúdio), em volta do meio do quadro
        const cxo = (p.flip ? -1 : 1) * (f[3] / 2 - f[5]) * sc, cyo = (f[4] / 2 - f[6]) * sc;
        ctx.translate(d.x + cxo, d.y + cyo); ctx.rotate(p.rot);
        FF.drawFrame(ctx, p.set || this.fx, f, -cxo, -cyo, sc, p.flip, o);
      } else FF.drawFrame(ctx, p.set || this.fx, f, d.x, d.y, sc, p.flip, o);
      ctx.restore();
    };
    if (!p.rastro) return draw(p.a.frame(), p.x, p.y, p.scale || this.scale, 0);
    p.rastro.forEach((r, i) => draw(r.f, r.x, r.y, p.scale * (1 - i * 0.08), r.ang, 0.35 * (1 - i / p.rastro.length)));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    draw(p.a.frame(), p.x, p.y, p.scale * 1.08, p.ang, 0.25);  // brilho
    ctx.restore();
    draw(p.a.frame(), p.x, p.y, p.scale, p.ang);
  }

  // ---------- perspectiva diagonal ----------
  // Cada lado vira uma diagonal de fileiras: quem está no fundo fica mais alto, menor, mais perto do meio e
  // um pouco apagado (névoa); na frente, mais baixo e maior. Sombras em elipse no chão, como no DS.
  // Quem ataca "anda em profundidade" até a fileira do alvo e volta para a sua no retorno.
  get PERSP() { return { horizonte: 330, fundo: 455, frente: 660 }; }   // tela de 720 (antes 292/388/536 em 580)
  // anel no chão sob quem está escolhendo a ação (dourado, pulsando) ou sob quem está com o mouse em cima (claro)
  anelComando(ctx, f, dx, a, ouro) {
    const s = (f.scale || 2.5) * (f.escExtra || 1), x = f.x + (f.offX || 0) + dx, y = f.y + (f.offY || 0);
    const t = performance.now() / 1000, rx = 26 * s * (ouro ? 1 + 0.04 * Math.sin(t * 5) : 1), ry = rx * 0.3;
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, rx * 0.2, x, y, rx);
    g.addColorStop(0, ouro ? 'rgba(255,214,90,0.45)' : 'rgba(220,235,255,0.28)'); g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = ouro ? 'rgba(255,206,74,0.95)' : 'rgba(230,240,255,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  profundidades(n) { return n === 1 ? [0.45] : n === 2 ? [0.2, 0.85] : [0.5, 1, 0]; }
  montarPerspectiva() {
    const offX = (FF.W - FF.BW) / 2;
    const lado = (lista, heroi) => {
      // fileiras do time; quem tem profFixa (Estúdio: "Fileira de quem solta/do alvo") fica nela e os outros
      // pegam as fileiras que sobram (com 1 ou 2 lutadores, a forçada pode ser uma que o time nem usaria)
      const base = this.profundidades(lista.length), livres = [0, 0.5, 1].filter(v => !lista.some(f => f.profFixa === v));
      const ds = lista.map((f, i) => f.profFixa != null ? f.profFixa : null);
      let k = 0;
      lista.forEach((f, i) => {
        if (ds[i] != null) return;
        const queria = base[i] != null ? base[i] : 0.5;
        if (!lista.some(g => g.profFixa != null)) { ds[i] = queria; return; }
        // pega a fileira livre mais perto da que teria (sem repetir)
        let melhor = null;
        livres.forEach(v => { if (!ds.includes(v) && (melhor == null || Math.abs(v - queria) < Math.abs(melhor - queria))) melhor = v; });
        ds[i] = melhor != null ? melhor : queria; k++;
      });
      lista.forEach((f, i) => {
        const d = ds[i] != null ? ds[i] : 0.5;
        f.prof = d;
        f.latX = f.homeX; f.latG = f.groundY;   // posição na visão lateral (os golpes foram montados nela)
        f.homeX = Math.round(offX + (heroi ? 210 + 290 * d : FF.BW - 210 - 290 * d));   // cada time ocupa ~290 px (antes 175)
        f.homeG = Math.round(this.PERSP.frente - (this.PERSP.frente - this.PERSP.fundo) * d);
        f.homeS = this.scale * (1.14 - 0.36 * d);
        f.x = f.homeX; f.groundY = f.homeG; f.y = f.homeG; f.scale = f.homeS;
        f.semSombra = true;
      });
    };
    lado(this.heroes, true);
    lado(this.enemies, false);
  }
  // a cada quadro: quem é do time de quem age e saiu de casa vai para a fileira do alvo (posição, tamanho)
  atualizarPerspectiva() {
    const at = this.acaoAtual;
    for (const f of this.all) {
      if (f.homeG == null) continue;
      let g = f.homeG, s = f.homeS;
      let t = at && at.target, e = 0;
      if (t && t.homeG != null && at.actor && f.lado === at.actor.lado && f !== t) {
        const longe = Math.max(40, Math.abs(t.homeX - f.homeX) - 60);
        const k = Math.max(0, Math.min(1, Math.abs(f.x - f.homeX) / longe));
        e = k * k * (3 - 2 * k);
      } else t = null;
      // mudança de fileira antes do golpe (alinharFileira / voltarFileira)
      if (f.faixa && f.faixa.alvo && f.faixa.alvo.homeG != null) {
        const fx = f.faixa, u = Math.max(0, Math.min(1, (FF.Clock.t - fx.t0) / fx.d)), uu = u * u * (3 - 2 * u);
        const kf = fx.de + (fx.para - fx.de) * uu;
        if (kf >= e) { e = kf; t = fx.alvo; }
      }
      if (t && e > 0) {
        g = f.homeG + (t.homeG + 4 - f.homeG) * e;
        s = f.homeS + (t.homeS - f.homeS) * e;
      }
      const dy = g - f.groundY;
      if (Math.abs(dy) > 0.01) { f.groundY = g; f.y += dy; }
      f.scale = s;
    }
  }
  // escudos sobre cada inimigo: número + fraquezas (👊 corpo, 🔥 energia; "?" até descobrir acertando)
  desenharEscudos(ctx) {
    for (const f of this.enemies) {
      if (!f.escudosMax || f.ko || !(f.alpha > 0.1) || (this.cena && !f.naCena)) continue;
      const fr = f.anim.frame(), alto = fr ? fr[6] * f.scale * (f.escExtra || 1) : 60 * f.scale;
      const x = f.x + (f.offX || 0), y = f.y + (f.offY || 0) - alto - 16;
      ctx.save();
      const s = 12;
      ctx.beginPath();
      ctx.moveTo(x - 30, y - s); ctx.lineTo(x - 30 + s * 1.6, y - s); ctx.lineTo(x - 30 + s * 1.6, y + 1); ctx.quadraticCurveTo(x - 30 + s * 1.6, y + s * 0.8, x - 30 + s * 0.8, y + s * 1.15); ctx.quadraticCurveTo(x - 30, y + s * 0.8, x - 30, y + 1); ctx.closePath();
      const q = f.quebrado;
      ctx.fillStyle = q ? (Math.sin(FF.Clock.t * 14) > 0 ? '#c0281a' : '#7a1208') : '#1f5fd0';
      ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = q ? '#ffb08a' : '#cfe8ff'; ctx.stroke();
      if (q) { ctx.strokeStyle = '#2a0400'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 24, y - s + 2); ctx.lineTo(x - 21, y - 2); ctx.lineTo(x - 25, y + 3); ctx.lineTo(x - 22, y + s); ctx.stroke(); }
      FF.HUD.text(ctx, q ? '✕' : String(f.escudos), x - 30 + s * 0.8, y + 2, 14, '#fff', 'center');
      // intenção (Planejamento): o que vai fazer e em quem
      if (f.intencao && FF.MOSTRAR_INTENCAO) {   // desligado a pedido do usuário (06/12); FF.MOSTRAR_INTENCAO = true volta
        const it = f.intencao, txt = it.icone + (it.texto ? ' ' + it.texto : '') + (it.alvo ? ' → ' + it.alvo.nome + (it.alvo.sufixo || '') : '');
        ctx.font = 'bold 13px sans-serif';
        const tw = ctx.measureText(txt).width + 14, iy = y - s - 16;
        const perigo = FF.Exp && FF.Exp.ligado('sinais') && (it.icone.startsWith('💥') || /×/.test(it.icone));   // 🧪 022: golpe forte/Supremo pisca vermelho
        ctx.fillStyle = perigo && Math.sin(FF.Clock.t * 10) > 0 ? 'rgba(120,10,10,0.9)' : 'rgba(10,8,24,0.82)'; ctx.strokeStyle = perigo ? '#ff3a3a' : it.icone.startsWith('💥') ? '#ff7a3a' : '#ffcf3a'; ctx.lineWidth = perigo ? 3 : 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - tw / 2, iy - 10, tw, 20, 10); else ctx.rect(x - tw / 2, iy - 10, tw, 20); ctx.fill(); ctx.stroke();
        FF.HUD.text(ctx, txt, x, iy + 1, 13, '#fff', 'center');
      }
      // fraquezas
      f.fraquezas.forEach((t, i) => {
        const cx = x - 2 + i * 22, cy = y + 1;
        ctx.beginPath(); ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(10,12,24,0.8)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = t === 'corpo' ? '#ffb24a' : '#6fe0ff'; ctx.stroke();
        const vista = f.fraqVistas.has(t);
        ctx.font = (vista ? '11px' : 'bold 12px') + ' sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
        ctx.fillText(vista ? (t === 'corpo' ? '👊' : '🔥') : '?', cx, cy + 1);
      });
      ctx.restore();
    }
  }

  // ⚡ a sombra é uma imagem pronta (gradiente desenhado uma vez), esticada para cada lutador
  static sombraPronta() {
    if (FF._sombra) return FF._sombra;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(10,20,10,0.55)'); g.addColorStop(0.7, 'rgba(10,20,10,0.35)'); g.addColorStop(1, 'rgba(10,20,10,0)');
    x.fillStyle = g; x.beginPath(); x.arc(32, 32, 32, 0, Math.PI * 2); x.fill();
    return (FF._sombra = c);
  }
  // passo à frente do lutador escolhido no seletor de ações (o desenho e a sombra andam juntos)
  deslocPasso(f) { return f.passoMenu ? (FF.Comando && FF.Comando.ligado() ? FF.Comando.deslocamento(f) : 18 * f.dir * f.passoMenu) : 0; }
  desenharSombras(ctx) {
    if (typeof document !== 'undefined' && !FF.sombraGradiente) {
      const img = FF.Battle.sombraPronta(), a0 = ctx.globalAlpha;
      for (const f of this.all) {
        if (!(f.alpha > 0.05) || f.vaporizado || (this.cena && !f.naCena)) continue;
        const alto = Math.max(0, f.groundY - (f.y + (f.offY || 0)));
        const k = Math.max(0.35, 1 - alto / 160);
        const rx = 21 * f.scale * k, ry = 5.5 * f.scale * k;
        const x = f.x + (f.offX || 0) + this.deslocPasso(f), y = f.groundY + 1;
        ctx.globalAlpha = a0 * Math.min(1, f.alpha * k);
        ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
      }
      ctx.globalAlpha = a0;
      return;
    }
    for (const f of this.all) {
      if (!(f.alpha > 0.05) || f.vaporizado || (this.cena && !f.naCena)) continue;
      const alto = Math.max(0, f.groundY - (f.y + (f.offY || 0)));
      const k = Math.max(0.35, 1 - alto / 160);
      const rx = 21 * f.scale * k, ry = 5.5 * f.scale * k;
      const x = f.x + (f.offX || 0) + this.deslocPasso(f), y = f.groundY + 1;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, 'rgba(10,20,10,' + (0.55 * f.alpha * k).toFixed(3) + ')');
      g.addColorStop(0.7, 'rgba(10,20,10,' + (0.35 * f.alpha * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(10,20,10,0)');
      ctx.save();
      ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  tween(f, toX, dur) {
    return new Promise(res => this.tweens.push({ f, x0: f.x, x1: toX, t: 0, dur, res }));
  }

  async resetPositions() {
    const moving = this.all.filter(f => Math.abs(f.x - f.homeX) > 2);
    await Promise.all(moving.map(f => {
      if (!f.ko) f.play(f.x * f.dir > f.homeX * f.dir ? 'recuar' : 'avancar', { loop: true });
      return this.tween(f, f.homeX, 0.3).then(() => { f.idle(); });
    }));
  }

  // ---------- feedback ----------
  // 📜 registro de eventos compartilhado (treino, Estúdio e testes): {t, tipo, ator, alvo, ...}
  registrar(tipo, dados) {
    const ev = Object.assign({ t: +((FF.Clock && FF.Clock.t) || 0).toFixed(3), tipo }, dados || {});
    for (const k of ['ator', 'alvo']) if (ev[k] && typeof ev[k] === 'object') ev[k] = ev[k].nome || ev[k].id;
    (this.eventos = this.eventos || []).push(ev);
    if (this.eventos.length > 600) this.eventos.splice(0, 100);
    if (this.aoEvento) try { this.aoEvento(ev); } catch (e) { /* nada */ }
    // ⚙ regras "quando/então" (js/battle/regras.js): contatos e golpes viram eventos das regras
    if (FF.Regras && !this.semRegras && tipo !== 'regra') {
      if (tipo === 'contato') FF.Regras.contato(this, dados);
      else if (tipo === 'acao') { this._regrasNoGolpe = null; if (dados && dados.ator && typeof dados.ator === 'object') FF.Regras.evento(this, 'golpe', dados.ator, { id: dados.golpeId, nome: dados.golpe }); }
      else if (tipo === 'quebra' && dados && dados.alvo && typeof dados.alvo === 'object') FF.Regras.evento(this, 'quebra', dados.alvo);
    }
    return ev;
  }

  popup(f, text, color, dy) {
    const p = f.peito();
    this.texts.push({ text, color: color || '#fff', x: p.x + (this.rndVisual() * 16 - 8), y: p.y - 40 + (dy || 0), t: 0, life: 1.0 });
  }
  textoGolpe(f, move) { if (move && move._cenaDoc) return move.nomeFaixa || 'Nome do golpe'; const n = (f && f.boost) || 0; return ((move && move.nome) || '') + (n ? '  ×' + (n + 1) : ''); }
  recorteDoGolpe(f, move) {
    if (!f || !move || (!move.supremo && FF.Battle.categoria(move) !== 'supremo')) return null;
    return FF.Cartao?.recorte(f.def, f.formId, move) || null;
  }
  faixaGolpe(texto, d, recorte) {
    FF.Cartao?.img(recorte);
    (this.efTela = this.efTela || {}).faixa = { t0: FF.Clock.t, d, texto: texto.toUpperCase(), recorte };
  }
  anunciarGolpe(f, move, c) {
    const original = move?._origem || move;
    if (move?._origem && this._anuncioNoRoteiro === original) return;
    if (original && this._anuncioFeito === original) return;
    this._anuncioFeito = original;
    if (!f || !FF.Cartao || c.modo === 'nenhum') return;
    const recorte = this.recorteDoGolpe(f, move);
    const automatico = !c.modo || c.modo === 'auto';
    const modo = automatico
      ? (FF.Cartao.exibir(move) && (!c.preferirNome || (!c.usarTempoLegado && move?.exibirCartao === true)) ? 'cartao' : recorte ? 'recorte' : 'nome')
      : c.modo;
    if (automatico && move?.anuncio === false && modo !== 'cartao') return;
    const texto = String(c.texto ?? '{golpe}').replace(/\{golpe\}/g, () => this.textoGolpe(f, move));
    if (move?.somCartao) this.audio.play(FF.Script.pick(move.somCartao), null, FF.Audio.pct(move.volSomCartao));
    if (modo === 'cartao') {
      const titulo = automatico && move?.anuncio === false ? '' : texto;
      this.cartao(f, move, titulo, c.d || (c.usarTempoLegado ? undefined : 1.5), { ...c, total: !c.usarTempoLegado, unificado: true });
    } else {
      const duracao = c.d || (c.usarTempoLegado ? (move?.supremo ? 2 : 1.2) : 1.5);
      if (c.usarTempoLegado && modo === 'nome') this.banner(texto, duracao);
      else this.faixaGolpe(texto, duracao, modo === 'recorte' ? recorte : null);
    }
  }
  // 🪪 mostra o cartão de ataque. o: {lado: 'esquerda'|'direita', y, estilo: 'deslizar'|'zoom'} (clipe da entrada)
  cartao(f, move, texto, dur, o) {
    o = o || {};
    if (!o.unificado && !FF.Cartao.exibir(move)) return;
    if (!o.unificado && move?.anuncio === false) texto = '';
    if (!dur) dur = move && move.tempoCartao > 0 ? move.tempoCartao : (move && move.supremo ? 2.0 : 1.3);
    if (!o.unificado && move && move.somCartao) this.audio.play(FF.Script.pick(move.somCartao), null, FF.Audio.pct(move.volSomCartao));
    const esp = o.lado === 'direita' ? true : o.lado === 'esquerda' ? false : !f.isHero;
    const animacao = FF.Cartao.ENTRADA + FF.Cartao.SAIDA;
    const escala = o.total ? Math.min(1, dur / animacao) : 1;
    const entrada = FF.Cartao.ENTRADA * escala, saida = FF.Cartao.SAIDA * escala;
    const tempo = o.total ? Math.max(0, dur - animacao * escala) : dur;
    this.cartaoAtk = { entrada, saida, esperar: o.esperar, f, mv: (move && move._origem) || move, def: f.def, formId: f.formId, arte: FF.Cartao.arte(f.def, f.formId, move), texto, start: FF.Clock.t, until: FF.Clock.t + (o.total ? entrada : 0) + tempo, esp, y: o.y != null ? o.y : 250, estilo: o.estilo || 'deslizar' };
  }
  // 🧪 026 (música abaixa com o anel aberto) e 110 (virada: herói com pouca vida ou Fúria cheia → música acelera + aviso)
  ajustarMusica() {
    const m = FF.Audio && FF.Audio.musica; if (!m || !FF.Exp || this.def.id === 'estudio') return;
    if (FF.Exp.ligado('audioFuncao')) {
      const anel = this.qtes.some(q => q.result === undefined);
      if (FF.Musica) FF.Musica.anel += ((anel ? 0.35 : 1) - FF.Musica.anel) * 0.25;
      else {
        const alvo = FF.Audio.nivel(FF.Audio.musicaNome, FF.Audio.volMusica, (anel ? 0.35 : 1) * (FF.Audio.mix ? FF.Audio.mix('musica') : 1));
        if (Math.abs(m.volume - alvo) > 0.01) m.volume = Math.max(0, Math.min(1, m.volume + (alvo - m.volume) * 0.25));
      }
    }
    if (FF.Exp.ligado('musicaVirada') && !(FF.Musica && FF.Musica.luta.b === this && FF.Musica.luta.ativo)) {   // (a Música que reage na luta já faz isso)
      const virada = this.heroes.some(h => !h.ko && (h.hp < h.hpMax * 0.25 || h.rageCheia));
      if (virada !== !!this._virada) {
        this._virada = virada;
        const fx = FF.Musica && FF.Musica.atual(); if (fx) fx.taxa = virada ? 1.08 : 1;
        else try { m.preservesPitch = true; m.playbackRate = virada ? 1.08 : 1; } catch (e) { /* nada */ }
        if (virada) this.audio.play('battle_ready', 0.6);
      }
    }
  }
  banner(text, dur) { this.bannerTxt = { text, until: FF.Clock.t + (dur || 1.2), start: FF.Clock.t }; }
  // d (s): tremor/flash com duração (clipe esticado no Estúdio) — segura a força até o fim e some nos últimos instantes
  shake(n, d) { n *= FF.Conforto ? FF.Conforto.tremor() : 1; if (!n) return; this.shakeAmt = Math.max(this.shakeAmt, n); if (d > 0) (this.telaDur = this.telaDur || []).push({ k: 'shakeAmt', n, ate: FF.Clock.t + d, sai: Math.min(0.15, d / 2) }); }
  flash(n, d, cor) { n *= FF.Conforto ? FF.Conforto.flash() : 1; if (!n) return; this.flashCor = cor || null; this.flashAmt = Math.max(this.flashAmt, n); if (d > 0) (this.telaDur = this.telaDur || []).push({ k: 'flashAmt', n, ate: FF.Clock.t + d, sai: Math.min(0.2, d / 2) }); }

  // ---------- loop ----------
  update(dt) {
    this.all.forEach(f => f.update(dt));
    this.ajustarMusica();
    if (FF.Musica && FF.Musica.luta.b === this) FF.Musica.luta.avaliar(this, dt);
    const tr = this.treino;
    if (tr) for (const f of this.heroes) {   // treino: ki infinito / fúria sempre cheia (seu lutador); vida infinita não deixa cair
      if (tr.kiInf) f.ki = f.kiMax;
      if (tr.furia) f.rage = 100;
      if (this.vidaInfinita(f) && f.hp <= 0) f.hp = 1;
    }
    this.atualizarPerspectiva();
    this.atualizarDesafio();
    if (this.embateAtual && this.embateAtual.tick) this.embateAtual.tick(dt);
    this.fxList.forEach(e => {
      e.a.update(dt);
      if (e.segue) { const s = e.segue; e.x = s.ex + (s.f.x - s.x0); e.y = s.ey + (s.f.y - s.y0); }
    });
    this.fxList = this.fxList.filter(e => !e.a.done && !(e.ate && FF.Clock.t > e.ate));
    for (const ob of Object.values(this.objs)) {
      ob.a.update(dt);
      ob.t += dt;
      const k = Math.min(1, ob.t / ob.dur);
      ob.scale = (ob.s0 + (ob.s1 - ob.s0) * (1 - Math.pow(1 - k, 2))) * this.scale;
      if (ob.particulas && k < 1) {
        ob.pt -= dt;
        if (ob.pt <= 0) {
          ob.pt = 0.12;
          const ang = this.rndVisual() * Math.PI * 2, r = 120 + this.rndVisual() * 160;
          this.spawnFx(ob.particulas, ob.x + Math.cos(ang) * r, ob.y + Math.sin(ang) * r * 0.6, false, 0.5);
        }
      }
    }
    // quem foi lançado e parou: poeira e rochas no chão
    for (const f of this.all) if (f.pousou) {
      f.pousou = false;
      this.spawnFx('Poeira_De_Colisao_Com_O_Solo_Frente', f.x, f.groundY + 4, f.dir > 0, 0.55);
      this.spawnFx('Rochas', f.x + f.dir * 10, f.groundY, f.dir > 0, 0.9);
      this.shake(5);
    }
    for (const tw of this.tweens) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.f.x = tw.x0 + (tw.x1 - tw.x0) * (1 - Math.pow(1 - k, 2));
      if (k >= 1) tw.res();
    }
    this.tweens = this.tweens.filter(tw => tw.t < tw.dur);
    for (const p of this.projectiles) if (!p.dead) this.atualizarProjetil(p, dt);
    (this.cenasVivas || []).slice().forEach(v => v.tick && v.tick(dt));   // cenas livres em andamento
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.texts.forEach(t => { t.t += dt; t.y -= 40 * dt; });
    this.texts = this.texts.filter(t => t.t < t.life);
    // QTEs vencidos sem acerto (ex.: alvo nocauteado antes)
    this.qtes = this.qtes.filter(q => !(q.result !== undefined && FF.Clock.t - q.doneAt > 0.4) && FF.Clock.t - q.at < 1.5);
    // câmera (linha do tempo do Estúdio): vai suavemente até o alvo
    if (this.camAlvo) {
      const c = this.camAlvo, de = c.de;
      c.t += dt;
      const k = c.d > 0 ? Math.min(1, c.t / c.d) : 1, e = FF.Curvas ? FF.Curvas.aplicar(c.curva || 'suave', k) : k * k * (3 - 2 * k);   // 📈 curva da câmera (Estúdio)
      this.cam = { zoom: de.zoom + (c.zoom - de.zoom) * e, x: de.x + (c.x - de.x) * e, y: de.y + (c.y - de.y) * e };
      if (k >= 1) this.camAlvo = null;
    }
    this.shakeAmt *= Math.pow(0.001, dt);
    this.flashAmt = Math.max(0, this.flashAmt - dt * 2.5);
    if (this.telaDur && this.telaDur.length) {
      const t = FF.Clock.t;
      this.telaDur = this.telaDur.filter(e => { if (t < e.ate) return true; this[e.k] = Math.min(this[e.k], e.n * 0.04); return false; });   // acabou: não fica rabo
      for (const e of this.telaDur) this[e.k] = Math.max(this[e.k], e.n * Math.min(1, (e.ate - t) / e.sai));
    }
  }

  draw(ctx) {
    ctx.save();
    const vista = this.vista || {};   // Estúdio (038): partes da cena isoladas
    if (this.shakeAmt > 0.3 && !vista.semCamera) ctx.translate((this.rndVisual() - 0.5) * this.shakeAmt * 2, (this.rndVisual() - 0.5) * this.shakeAmt * 2);
    const cam = vista.semCamera ? null : this.cam;
    if (cam && (cam.zoom !== 1 || cam.x || cam.y)) {   // zoom/foco da câmera (padrão: sem efeito)
      // a câmera não sai do cenário (com zoom perto da borda sobrava um pedaço da tela sem desenho = "fantasma")
      const z = cam.zoom, mx = Math.max(0, FF.W / 2 - FF.W / (2 * z)), my = Math.max(0, FF.H / 2 - FF.H / (2 * z));
      const cx = Math.max(-mx, Math.min(mx, cam.x)), cy = Math.max(-my, Math.min(my, cam.y));
      if (z < 1) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FF.W, FF.H); }
      ctx.translate(FF.W / 2, FF.H / 2);
      ctx.scale(z, z);
      ctx.translate(-FF.W / 2 - cx, -FF.H / 2 - cy);
    }
    if (vista.semCenario) { ctx.fillStyle = '#5a5866'; ctx.fillRect(-FF.W, -FF.H, FF.W * 3, FF.H * 3); } else this.drawStage(ctx);
    // camada de cada coisa (Estúdio: "Atrás dos lutadores"): primeiro o que fica atrás, depois os lutadores, depois a frente
    const desenharFx = (e) => {
      // ➕ mistura aditiva (soma luz: raios, auras, brilhos) — por clipe, Estúdio "Somar luz"
      if (e.mistura === 'aditivo' && !e._somando) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; e._somando = true; try { desenharFx(e); } finally { e._somando = false; ctx.restore(); } return; }
      if (e.desenhar) return e.desenhar(ctx);   // ⚡ raio de energia (FF.Raio), ✨ partículas
      const o = Object.assign(e.alpha != null ? { alpha: e.alpha } : {}, e.pint || {});
      const K = e.chaves ? FF.Chaves.agora(e) : null;   // 📈 pontos-chave do clipe
      if (K) {
        o.alpha = Math.max(0, Math.min(1, (e.alpha != null ? e.alpha : 1) * K.alpha));
        if (o.alpha <= 0) return;
        const d = e.kdir || 1, sc = e.scale * K.escala, rot = (e.rot || 0) + K.rot * d;
        ctx.save(); ctx.translate(e.x + K.dx * d * (this.scale || 1) / 2.5, e.y + K.dy * (this.scale || 1) / 2.5); if (rot) ctx.rotate(rot * Math.PI / 180);
        if (e.corte != null) { ctx.beginPath(); if (e.flip) ctx.rect(-e.corte, -5000, e.corte + 5000, 10000); else ctx.rect(-5000, -5000, 5000 + e.corte, 10000); ctx.clip(); }
        if (e.kx) { const b0 = (e.kxBase || 0) * (e.flip ? 1 : -1); ctx.translate(b0, 0); ctx.scale(e.kx, 1); ctx.translate(-b0, 0); }
        FF.drawFrame(ctx, e.set, e.a.frame(), 0, 0, sc, e.flip, o);
        ctx.restore();
        return;
      }
      if (!e.rot && !e.kx && e.corte == null) return FF.drawFrame(ctx, e.set, e.a.frame(), e.x, e.y, e.scale, e.flip, o);
      ctx.save(); ctx.translate(e.x, e.y); if (e.rot) ctx.rotate(e.rot * Math.PI / 180);
      // até o alvo: corte (esconde o que passa do peito do alvo) ou esticar (comprimento até ele), no eixo do efeito
      if (e.corte != null) { ctx.beginPath(); if (e.flip) ctx.rect(-e.corte, -5000, e.corte + 5000, 10000); else ctx.rect(-5000, -5000, 5000 + e.corte, 10000); ctx.clip(); }
      if (e.kx) { const b0 = (e.kxBase || 0) * (e.flip ? 1 : -1); ctx.translate(b0, 0); ctx.scale(e.kx, 1); ctx.translate(-b0, 0); }   // estica a partir da ponta de trás
      FF.drawFrame(ctx, e.set, e.a.frame(), 0, 0, e.scale, e.flip, o);
      ctx.restore();
    };
    // dentro de cada faixa (atrás/na frente dos lutadores), "ordem" do clipe (Estúdio): por baixo → normal → por cima;
    // em cada uma: camadas, projéteis e efeitos (entre efeitos, o que começou depois fica por cima)
    // "Na profundidade de quem solta / do alvo" (Estúdio, só com perspectiva): o efeito entra entre os lutadores,
    // na altura de chão dele — quem está mais embaixo (na frente) cobre, quem está mais em cima (no fundo) fica coberto
    const persp = true;   // sempre diagonal
    const naProf = (x) => x.prof && !x.atras;
    const camada = (atras) => {
      if (vista.semEfeitos) return;
      ['baixo', '', 'cima'].forEach(ord => {
        (this.cenasVivas || []).forEach(v => FF.Cena.desenhar(ctx, this, v.actor, v.target, v.cena, v.t, atras, ord, persp));
        this.projectiles.forEach(p => { if (!!p.atras === atras && (p.ordem || '') === ord && !naProf(p)) this.desenharProjetil(ctx, p); });
        this.fxList.forEach(e => { if (!!e.atras === atras && (e.ordem || '') === ord && !naProf(e)) desenharFx(e); });
      });
    };
    camada(true);
    // quem está agindo fica na frente; "naFrente"/"atras" do clipe de animação (Estúdio) mandam mais
    const prio = (f) => (f.camadaExtra || 0) * 10000 + f.groundY + (f.busy ? 0.5 : 0);   // o que está mais embaixo fica na frente
    const order = this.all.filter(f => !this.cena || f.naCena).sort((a, b) => prio(a) - prio(b));
    // itens na profundidade: logo acima de quem é a referência (por cima dele, por baixo de quem está mais à frente)
    const profs = [];
    {
      const ORD = { baixo: 0, '': 1, cima: 2 };
      const add = (ref, ord, fn) => { if (ref && ref.groundY != null) profs.push({ k: prio(ref) + 0.75, o: ORD[ord || ''] || 1, i: profs.length, fn }); };
      (this.cenasVivas || []).forEach(v => (v.cena.camadas || []).forEach(c => { if (!c.oculta && !c.atras && c.prof) add(c.prof === 'alvo' ? v.target : v.actor, c.ordem, () => FF.Cena.desenharCamada(ctx, FF.Cena.naTela(this, v.actor, v.target, c, v.t))); }));
      this.projectiles.forEach(p => { if (naProf(p)) add(p.prof, p.ordem, () => this.desenharProjetil(ctx, p)); });
      this.fxList.forEach(e => { if (naProf(e)) add(e.prof, e.ordem, () => desenharFx(e)); });
      profs.sort((a, b) => a.k - b.k || a.o - b.o || a.i - b.i);
      if (vista.semEfeitos) profs.length = 0;
    }
    let ip = 0;
    const profAte = (k) => { while (ip < profs.length && profs[ip].k < k) profs[ip++].fn(); };
    {
      this.desenharSombras(ctx);
      order.forEach(f => {
        profAte(prio(f));
        // névoa: o fundo fica um pouco mais claro e menos saturado (some quando ele vem para a frente)
        const d = f.homeG != null ? Math.max(0, Math.min(1, (this.PERSP.frente - f.groundY) / (this.PERSP.frente - this.PERSP.fundo))) : 0;
        // (um véu claro por cima do desenho, pelo tint do quadro: ctx.filter na tela era o que mais pesava)
        f.nevoa = d > 0.05 && !f.busy ? d : 0;
        const destaque = this.heroiNoMenu === f;
        if (destaque || f.passoMenu > 0) {
          const agora = performance.now();
          const dt = Math.min(1, (agora - (f.tempoPassoMenu || agora)) / (FF.Comando && FF.Comando.ligado() ? 230 : 140));
          f.tempoPassoMenu = agora;
          f.passoMenu = Math.max(0, Math.min(1, (f.passoMenu || 0) + (destaque ? dt : -dt)));
          if (!f.passoMenu && !destaque) f.tempoPassoMenu = 0;
        }
        // 🎯 seletor estilo Octopath: quem escolhe dá um passo à frente com um anel dourado no chão; quem está sob o mouse ganha um anel claro
        const passoX = this.deslocPasso(f);
        if (destaque || this.heroiSobre === f) this.anelComando(ctx, f, passoX, destaque ? Math.max(0.25, f.passoMenu || 0) : 0.45, destaque);
        if (f.passoMenu) { ctx.save(); ctx.translate(passoX, 0); }
        if (vista.silhueta) { ctx.save(); ctx.filter = 'brightness(0)'; f.draw(ctx, this.fx); ctx.restore(); }   // 019: só a silhueta
        else f.draw(ctx, this.fx);
        if (f.passoMenu) ctx.restore();
      });
      profAte(Infinity);
    }
    // supremo: escurece tudo e redesenha só quem solta, aceso
    const esc = this.efTela && this.efTela.escuro;
    if (esc) {
      const u = FF.Clock.t - esc.t0, k = u < 0 || u > esc.d ? 0 : Math.min(1, u / 0.2, (esc.d - u) / 0.2);
      if (k > 0) { ctx.fillStyle = 'rgba(0,0,10,' + (esc.forca * k).toFixed(3) + ')'; ctx.fillRect(-FF.W, -FF.H, FF.W * 3, FF.H * 3); if (esc.actor) esc.actor.draw(ctx, this.fx); }
    }
    this.desenharEmbate(ctx);
    this.desenharOndas(ctx);
    this.desenharEscudos(ctx);
    // modo Planejamento: o que cada herói já tem marcado aparece em cima dele
    this.all.forEach(f => { if (f.planoIcone && !f.ko && !(this.cena && !f.naCena)) FF.HUD.text(ctx, f.planoIcone + ' ✔', f.x, f.y - 70 * f.scale, 16, '#ffe25a', 'center'); });
    Object.values(this.objs).forEach(o => FF.drawFrame(ctx, o.set, o.a.frame(), o.x, o.y, o.scale || 0.01, o.flip));
    camada(false);
    ctx.restore();
    this.cutsceneVisivel = FF.Linha.desenharCutscene(ctx, this);
    this.drawQtes(ctx);
    if (!this.cutsceneVisivel) FF.HUD.draw(ctx, this);
    if (this.falaAtual && FF.Falas) FF.Falas.desenhar(ctx, this);   // 💬 balão de fala (aba Batalhas / regras)
    this.desenharDesafio(ctx);
    this.desenharCombo(ctx);
    this.desenharPercepcao(ctx);
    this.desenharDrama(ctx);
    this.desenharFala(ctx);
    if (this.flashAmt > 0) {
      ctx.fillStyle = this.flashCor || '#ffffff'; ctx.globalAlpha = Math.min(1, this.flashAmt);
      ctx.fillRect(0, 0, FF.W, FF.H);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- cenário da perspectiva diagonal ----------
  // "Planície em perspectiva": céu e arbustos do Campo sobem até o horizonte; o campo de grama ("chao" do ZL3)
  // vira um chão fundo, com as linhas mais apertadas lá atrás; por cima, em pixel art gerada por código:
  // trilha de terra que afina até o horizonte, tufos de grama, pedras e uma névoa clara no fundo.
  // Desenhado uma vez numa imagem guardada (só refaz se a tela mudar de tamanho).
  drawStagePersp(ctx) {
    // ⚡ guardado entre batalhas (o palco do Estúdio cria uma batalha nova a cada salto no tempo)
    const R = FF.RES || 1, chave = FF.W + 'x' + R + '|' + (this.stage && (this.stage.id || this.stage.sprite)) + '|' + JSON.stringify(this.PERSP) + '|' + !!this.stageSprite;
    const G = FF._palcosPersp || (FF._palcosPersp = new Map());
    if (!this._palcoPersp || this._palcoPersp.chave !== chave) {
      let c = G.get(chave);
      if (!c) { c = this.gerarPalcoPersp(R); G.set(chave, c); if (G.size > 6) G.delete(G.keys().next().value); }
      this._palcoPersp = { chave, c };
    }
    ctx.drawImage(this._palcoPersp.c, 0, 0, FF.W, FF.H);
  }
  gerarPalcoPersp(R) {
    const W = FF.W, H = FF.H, P = this.PERSP, hz = P.horizonte;
    const c = document.createElement('canvas'); c.width = Math.round(W * R); c.height = Math.round(H * R);
    const g = c.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); g.imageSmoothingEnabled = false;
    const set = this.stageSprite, st = this.stage;
    if (st?.panorama && set?.has(st.panorama)) {
      // Separa o piso do fundo e o projeta da linha do horizonte até a frente.
      // (15/12) Arte pintada, não pixel art: desenha suavizado e linha a linha na resolução real da tela,
      // com a linha de origem fracionada — antes cada linha da arte virava um degrau de ~3 px (chão quadriculado).
      const [i, x, y, w, h] = set.anim(st.panorama).frames[0], img = set.images[i];
      const piso = h * st.inicioPiso, fim = h * (st.fimPiso || 1);
      const borda = Math.round(st.horizonte * H) || hz;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(img, x, y, w, piso, 0, 0, W, borda);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const b0 = Math.round(borda * R), H1 = c.height, W1 = c.width;
      for (let r = b0; r < H1; r++) {
        const v = (r - b0) / Math.max(1, H1 - b0), largura = w / (1 + .18 * v * v);
        const linha = piso + (fim - piso - 1) * Math.pow(v, 1.12);
        g.drawImage(img, x + (w - largura) / 2, y + linha, largura, 1, 0, r, W1, 1.5);
      }
      g.setTransform(R, 0, 0, R, 0, 0);
      return c;
    }
    // céu: a base dos arbustos (linha 400 da imagem) no horizonte
    try {
      const ceu = set.anim(st.ceu || 'ceu').frames[0];
      const sc = Math.max(W / ceu[3], (hz + 10) / 400);
      g.drawImage(set.images[ceu[0]], ceu[1], ceu[2], ceu[3], ceu[4], (W - ceu[3] * sc) / 2, hz + 6 - 400 * sc, ceu[3] * sc, ceu[4] * sc);
    } catch (e) { g.fillStyle = '#7fa8ff'; g.fillRect(0, 0, W, hz); }
    g.fillStyle = '#4f9a2c'; g.fillRect(0, hz - 2, W, H - hz + 2);
    // campo de grama em perspectiva: cada linha da imagem vira uma faixa (as de cima bem finas)
    let chao = null;
    try { chao = set.has('chao') ? set.anim('chao').frames[0] : null; } catch (e) { chao = null; }
    const yDe = (v) => hz - 6 + (H - hz + 6) * Math.pow(v, 1.55);
    if (chao) {
      const n = chao[4];
      for (let r = 0; r < n; r++) {
        const y0 = yDe(r / n), y1 = yDe((r + 1) / n);
        g.drawImage(set.images[chao[0]], chao[1], chao[2] + r, chao[3], 1, -20, y0, W + 40, Math.max(1, y1 - y0 + 0.6));
      }
    }
    // detalhes em pixel art (desenhados em baixa resolução e ampliados sem suavizar)
    const PX = 3, w = Math.ceil(W / PX), h = Math.ceil(H / PX);
    const d = document.createElement('canvas'); d.width = w; d.height = h;
    const q = d.getContext('2d');
    let semente = 7;
    const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
    const hzP = hz / PX;
    const yP = (v) => yDe(v) / PX;
    // faixas de grama cortada (alternam claro/escuro, mais largas perto da tela)
    for (let k = 0; k < 9; k++) {
      if (k % 2) continue;
      const a = yP(k / 9), b = yP((k + 1) / 9);
      q.fillStyle = 'rgba(255,255,190,0.07)'; q.fillRect(0, a, w, b - a);
    }
    // trilha de terra: sai do horizonte (um pouco à esquerda) e abre até a frente
    const trilha = (lado) => { const pts = []; for (let i = 0; i <= 24; i++) { const v = i / 24, y = yP(v), cx = w * (0.47 + 0.06 * Math.sin(v * 2.4)), lg = (4 + 70 * Math.pow(v, 1.4)) / PX * 1.6; pts.push([cx + lado * lg, y]); } return pts; };
    const esq = trilha(-1), dir = trilha(1);
    const caminho = () => { q.beginPath(); esq.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); dir.slice().reverse().forEach(([x, y]) => q.lineTo(x, y)); q.closePath(); };
    q.fillStyle = '#b58f52'; caminho(); q.fill();
    q.save(); caminho(); q.clip();
    q.fillStyle = '#d9bd7c'; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const v = Math.pow(rnd(), 0.8), y = yP(v), x = w * (0.3 + rnd() * 0.4), t = Math.max(1, Math.round(v * 2)); q.fillStyle = rnd() < 0.5 ? '#c4a364' : '#ead39a'; q.fillRect(Math.round(x), Math.round(y), t, Math.max(1, t - 1)); }
    q.restore();
    // borda da trilha (grama invadindo)
    q.fillStyle = '#3f8a24';
    [esq, dir].forEach(l => l.forEach(([x, y], i) => { if (i % 2) return; const v = i / 24, t = Math.max(1, Math.round(v * 3)); q.fillRect(Math.round(x - t / 2), Math.round(y - t), t, t); }));
    // tufos de grama: pequenos lá atrás, grandes na frente
    for (let i = 0; i < 340; i++) {
      const v = Math.pow(rnd(), 0.7), y = Math.round(yP(v)), x = Math.round(rnd() * w);
      const cx = w * (0.47 + 0.06 * Math.sin(v * 2.4)), lg = (4 + 70 * Math.pow(v, 1.4)) / PX * 1.6;
      if (Math.abs(x - cx) < lg + 1) continue;
      const t = 1 + Math.round(v * 3);
      q.fillStyle = '#2f7a1c'; q.fillRect(x, y - t, 1, t); q.fillRect(x - 1, y - Math.max(1, t - 1), 1, Math.max(1, t - 1)); q.fillRect(x + 1, y - Math.max(1, t - 1), 1, Math.max(1, t - 1));
      if (t > 2) { q.fillStyle = '#8fd651'; q.fillRect(x, y - t, 1, 1); }
    }
    // pedras (só nas laterais, para não ficar embaixo dos lutadores)
    [[0.06, 0.92, 9], [0.95, 0.85, 7], [0.18, 0.35, 3], [0.83, 0.3, 3], [0.97, 0.55, 4]].forEach(([u, v, t]) => {
      const x = Math.round(u * w), y = Math.round(yP(v));
      q.fillStyle = 'rgba(20,40,10,0.35)'; q.fillRect(x - t, y, t * 2 + 1, Math.max(1, Math.round(t / 3)));
      q.fillStyle = '#6f6a62'; q.fillRect(x - t + 1, y - t, t * 2 - 1, t);
      q.fillStyle = '#9b958a'; q.fillRect(x - t + 2, y - t, t, Math.max(1, Math.round(t / 2)));
      q.fillStyle = '#4c4842'; q.fillRect(x - t + 1, y - 1, t * 2 - 1, 1);
    });
    // névoa no horizonte
    const nv = q.createLinearGradient(0, hzP - 6, 0, hzP + 30);
    nv.addColorStop(0, 'rgba(225,245,255,0.55)'); nv.addColorStop(1, 'rgba(225,245,255,0)');
    q.fillStyle = nv; q.fillRect(0, hzP - 6, w, 36);
    // escurece um pouco a frente (dá profundidade)
    const fr = q.createLinearGradient(0, yP(0.75), 0, h);
    fr.addColorStop(0, 'rgba(0,30,0,0)'); fr.addColorStop(1, 'rgba(0,30,0,0.22)');
    q.fillStyle = fr; q.fillRect(0, yP(0.75), w, h);
    g.drawImage(d, 0, 0, w * PX, h * PX);
    return c;
  }

  drawStage(ctx) { return this.drawStagePersp(ctx); }

  drawQtes(ctx) {
    const now = FF.Clock.t;
    for (const q of this.qtes) {
      if (q.result !== undefined) continue;
      const p = q.alvo.peito();
      const span = Math.max(0.05, q.at - q.start);
      const k = Math.max(0, (q.at - now) / span);
      const inWin = q.at - now <= (FF.janela || 0.30);
      const col = q.mode === 'guarda' ? '120,220,255' : '255,210,70';
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(' + col + ',0.9)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = inWin ? 6 : 3;
      ctx.strokeStyle = inWin ? 'rgba(255,255,255,0.95)' : 'rgba(' + col + ',0.7)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 26 + 90 * k, 0, Math.PI * 2); ctx.stroke();
      if (q.press) { ctx.fillStyle = 'rgba(' + col + ',0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill(); }
      // 🧪 022: forma diz a função (guarda = escudo, crítico = estrela), além da cor
      if (FF.Exp && FF.Exp.ligado('sinais')) {
        ctx.fillStyle = 'rgba(' + col + ',0.95)'; ctx.beginPath();
        if (q.mode === 'guarda') { ctx.moveTo(p.x - 11, p.y - 12); ctx.lineTo(p.x + 11, p.y - 12); ctx.lineTo(p.x + 11, p.y + 1); ctx.quadraticCurveTo(p.x + 11, p.y + 11, p.x, p.y + 15); ctx.quadraticCurveTo(p.x - 11, p.y + 11, p.x - 11, p.y + 1); }
        else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; ctx[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      }
      // o anel do crítico não tem texto: "CRÍTICO!" só aparece quando o jogador acerta (popup em applyHit)
      if (q.mode === 'guarda') FF.HUD.text(ctx, 'GUARDA', p.x, p.y - 38 - 90 * k * 0.3, 14, '#fff', 'center');
      ctx.restore();
    }
  }
};
