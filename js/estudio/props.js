// Estúdio — painel de propriedades da aba Golpes: golpe (sem clipe escolhido), trilha e clipe.
// host: { doc, clipe(), trilha(), mudou(rotulo, juntar), animsDe(quem) → [nomes], spriteDe(quem), personagens(),
//         gravarChave(), autoDuracao(), remover(), duplicar() }
window.FF = window.FF || {};

FF.EstudioProps = {
  FORCAS: [['leve', 'leve'], ['media', 'média'], ['forte', 'forte'], ['energia', 'energia']],
  EM: [['atacante', 'pés de quem solta'], ['peito', 'peito de quem solta'], ['disparo', 'mão de quem solta (ponto de disparo)'], ['boca', 'boca de quem solta'], ['alvo', 'peito do alvo'], ['alvoPes', 'pés do alvo'], ['tela', 'tela (fixo)']],
  BASICAS: ['parado', 'dano1', 'dano2', 'guarda', 'lancado', 'caido', 'avancar', 'recuar', 'teleporte'],

  // campos fáceis para as ações mais usadas (o JSON continua logo abaixo para o resto)
  acaoAmigavel(g, c, host) {
    const E = FF.Estudio, p = c.passo || (c.passo = {});
    const def = host.defs && host.cfg && host.defs[host.cfg.atacante];
    const n = (obj, k, rot, o = {}) => E.campo('numero', rot, obj[k], (v, j) => { if (v === undefined || isNaN(v)) delete obj[k]; else obj[k] = v; host.mudou(rot, j); }, Object.assign({ passo: 'any' }, o));
    if ('ki' in p) g.appendChild(n(p, 'ki', 'Ki (+/−)', { passo: 1, dica: 'Quanto de ki ganha (negativo = perde)' }));
    if ('aplicar' in p && def) g.appendChild(E.campo('select', 'Buff', p.aplicar, (v) => { p.aplicar = v; host.mudou('Buff'); }, { lista: Object.keys(def.buffs || {}).map(k => [k, (def.buffs[k].nome || k)]).concat(p.aplicar && !(def.buffs || {})[p.aplicar] ? [[p.aplicar, p.aplicar + ' (não existe)']] : []) }));
    if ('removerBuff' in p && def) g.appendChild(E.campo('select', 'Tirar buff', p.removerBuff, (v) => { p.removerBuff = v; host.mudou('Tirar buff'); }, { lista: Object.keys(def.buffs || {}) }));
    if ('transformar' in p && def) g.appendChild(E.campo('select', 'Forma', p.transformar, (v) => { p.transformar = v; host.mudou('Transformar'); }, { lista: Object.entries(def.formas).map(([k, f]) => [k, f.nome || k]) }));
    if ('atordoar' in p) g.appendChild(n(p, 'atordoar', 'Turnos atordoado', { passo: 1, min: 1 }));
    if (p.curar && typeof p.curar === 'object') {
      g.appendChild(n(p.curar, 'fracao', 'Cura (fração da vida)', { passo: 0.05, min: 0 }));
      g.appendChild(E.campo('check', 'Cura o time todo', !!p.curar.todos, (v) => { if (v) p.curar.todos = true; else delete p.curar.todos; host.mudou('Curar'); }));
    }
    if (p.objeto && typeof p.objeto === 'object') {
      const o = p.objeto;
      const fxs = [];
      Object.values(FF.Assets.sprites).forEach(s => { if (s && s.def && /^(fx|fx_extra)$/.test(s.def.id || '')) fxs.push(...Object.keys(s.def.anims)); });
      const sa = host.spriteDe && host.spriteDe('atacante');
      if (sa) Object.keys(sa.def.anims).filter(a => /esfera|bola|ball|efeito|fx|_/i.test(a)).forEach(a => fxs.push(a));
      g.appendChild(E.el('div', 'es-sub', '🟠 Objeto preso ao golpe (cresce e depois é lançado)'));
      g.appendChild(E.campo('texto', 'Nome (id)', o.id, (v) => { o.id = v || 'objeto'; host.mudou('Objeto'); }, { dica: 'O mesmo nome vai no "Lançar objeto"' }));
      g.appendChild(E.campo('texto', 'Desenho', o.fx, (v) => { o.fx = v; host.mudou('Objeto: desenho'); }, { sugestoes: [...new Set(fxs)], dica: 'Animação de efeito (fx, fx_extra ou do sprite do lutador)' }));
      o.escala = Array.isArray(o.escala) ? o.escala : [o.escala || 1, o.escala || 1];
      g.appendChild(E.campo('numero', 'Tamanho inicial', o.escala[0], (v, j) => { if (v >= 0) { o.escala[0] = v; host.mudou('Objeto: tamanho', j); } }, { passo: 0.05, min: 0 }));
      g.appendChild(E.campo('numero', 'Tamanho final', o.escala[1], (v, j) => { if (v >= 0) { o.escala[1] = v; host.mudou('Objeto: tamanho', j); } }, { passo: 0.05, min: 0 }));
      g.appendChild(n(o, 'tempo', 'Tempo crescendo (s)', { passo: 0.1, min: 0 }));
      g.appendChild(n(o, 'dx', 'Posição X', { passo: 1, dica: 'Para a frente de quem solta (px)' }));
      g.appendChild(n(o, 'dy', 'Posição Y', { passo: 1, dica: 'Negativo = para cima (px)' }));
    }
    if (p.lancarObjeto && typeof p.lancarObjeto === 'object') {
      const o = p.lancarObjeto;
      g.appendChild(E.el('div', 'es-sub', '🚀 Lançar o objeto no alvo'));
      g.appendChild(E.campo('texto', 'Objeto (id)', o.id, (v) => { o.id = v; host.mudou('Lançar objeto'); }));
      g.appendChild(n(o, 'tempo', 'Tempo até chegar (s)', { passo: 0.1, min: 0.05 }));
      g.appendChild(n(o, 'tremer', 'Tremor no impacto', { passo: 1, min: 0 }));
      g.appendChild(n(o, 'flash', 'Flash no impacto', { passo: 0.1, min: 0 }));
      g.appendChild(E.campo('som', 'Som ao lançar', o.som, (v) => { if (v) o.som = v; else delete o.som; host.mudou('Lançar: som'); }));
      g.appendChild(E.campo('volume', 'Volume ao lançar', o.volSom, (v) => { if (v == null) delete o.volSom; else o.volSom = v; host.mudou('Lançar: volume', true); }, { ouvir: () => o.som }));
      const ac = o.acertos || [];
      g.appendChild(E.el('p', 'es-dica', ac.length + ' acerto(s) no impacto · dano total ' + ac.reduce((s, a) => s + (a.fracao || 0), 0).toFixed(2).replace('.', ',') + ' do poder (edite no JSON abaixo).'));
      // explosões do impacto: clipes na trilha Efeitos presos a este lançamento
      const presos = [];
      (host.doc && host.doc.linha.trilhas || []).forEach(tr => tr.clipes.forEach(x => { if (x.prende === c.id) presos.push(x); }));
      g.appendChild(E.el('div', 'es-sub', '💥 Explosões no impacto (trilha Efeitos)'));
      presos.forEach(x => {
        const r = E.el('div', 'es-preso-item');
        const cv = document.createElement('canvas'); cv.width = 28; cv.height = 28; cv.className = 'es-mini-anim';
        E.miniAnim(cv, () => ({ set: E.setDoEfeito(x.fx, x.sprite), anim: x.fx }));
        const n = E.el('span'); n.textContent = x.fx + (x.escala ? ' ×' + x.escala : '') + (x.extra ? ' (' + (x.extra > 0 ? '+' : '') + x.extra + ' s)' : '');
        r.append(cv, n, E.botao('Editar', () => host.selecionar(x.id), 'Abre este efeito (posição, tamanho, tempo…)'));
        g.appendChild(r);
      });
      if (!presos.length && !(o.impacto && o.impacto.length)) g.appendChild(E.el('p', 'es-dica', 'Nenhuma explosão no impacto.'));
      if (host.explosaoNoImpacto) g.appendChild(E.botao('＋ Explosão no impacto', () => host.explosaoNoImpacto(c), 'Cria um efeito na trilha Efeitos no momento em que o objeto chega (preso a este lançamento)', 'es-bt-ouro'));
    }
  },

  render(box, host) {
    const E = FF.Estudio;
    box.innerHTML = '';
    const c = host.clipe(), tr = host.trilha();
    // 035: seleção múltipla = um trecho: mostra quais clipes andam juntos
    const grp = host.grupoSel && host.grupoSel();
    if (grp) {
      const g0 = E.grupo('▣ ' + grp.l.length + ' clipes selecionados (andam juntos)');
      g0.appendChild(E.el('p', 'es-dica', 'Trecho de ' + (Math.round(grp.t0 * 1000) / 1000).toString().replace('.', ',') + ' s a ' + (Math.round(grp.t1 * 1000) / 1000).toString().replace('.', ',') + ' s. Arrastar um leva todos, mantendo os intervalos; Ctrl+D duplica o trecho logo depois; Ctrl+C / Ctrl+V cola no cursor; Del apaga. Um Ctrl+Z desfaz a operação inteira.'));
      const ul = E.el('ul', 'es-grupo-lista');
      grp.l.slice().sort((a, b) => a.c.t - b.c.t).forEach(a => { const li = E.el('li'); li.textContent = (Math.round(a.c.t * 1000) / 1000).toString().replace('.', ',') + ' s · ' + ((host.tl && host.tl.nomeTrilha(a.tr)) || a.tr.tipo) + ' · ' + ((host.tl && host.tl.rotulo(a.c)) || a.c.tipo); ul.appendChild(li); });
      g0.appendChild(ul);
      if (host.salvarComoTrecho && host.doc && host.doc.origem.tipo !== 'trecho') g0.appendChild(E.botao('🧩 Salvar como pedaço reutilizável', () => host.salvarComoTrecho(), 'Guarda estes clipes como um pedaço (ex.: "impacto padrão") para usar em vários golpes; mudar o pedaço muda em todos', 'es-bt-ouro'));
      box.appendChild(g0);
    }
    const set = (obj, k, rot) => (v, juntar) => {
      if (v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) delete obj[k]; else obj[k] = v;
      host.mudou(rot || ('Mudar ' + k), juntar);
    };
    // 🧩 fase 4: campos do próprio clipe ganham data-k (o organizador do esquema põe cada um no grupo fixo dele)
    const tag = (el, obj, k) => { if (el && obj === c && c) el.dataset.k = k; return el; };
    const vol = (obj, k, rot, ouvir, voz) => tag(E.campo('volume', rot, obj[k], set(obj, k, rot), { ouvir, voz, dica: '100% = normal · 0% = mudo · até 200%. Clique no número para voltar a 100%.' }), obj, k);
    const num = (obj, k, rot, dica, o = {}) => tag(E.campo('numero', rot, obj[k], set(obj, k, rot), Object.assign({ dica, passo: o.passo || 'any' }, o)), obj, k);
    const chk = (obj, k, rot, dica) => tag(E.campo('check', rot, obj[k], (v) => { if (v) obj[k] = true; else delete obj[k]; host.mudou(rot); }, { dica }), obj, k);
    const txt = (obj, k, rot, dica, o = {}) => tag(E.campo('texto', rot, obj[k], set(obj, k, rot), Object.assign({ dica }, o)), obj, k);
    // camada em relação aos lutadores: atrás de todos / na profundidade de quem solta ou do alvo / na frente de todos
    const camadaLut = (obj) => tag(E.campo('select', 'Camada', obj.atras ? 'atras' : obj.prof ? 'prof_' + obj.prof : '', (v) => {
      delete obj.atras; delete obj.prof;
      if (v === 'atras') obj.atras = true; else if (v) obj.prof = v.slice(5);
      host.mudou('Camada');
    }, { lista: [['', 'Na frente de todos os lutadores'], ['prof_quem', 'Na profundidade de quem solta'], ['prof_alvo', 'Na profundidade do alvo'], ['atras', 'Atrás de todos os lutadores']],
      dica: 'Profundidade (lutas em perspectiva): o efeito fica entre os lutadores, na altura de chão de quem solta (ou do alvo) — quem está mais embaixo, na frente, cobre o efeito; quem está no fundo fica coberto. Sem perspectiva, vale como "na frente".' }), obj, 'camada');
    const sel = (obj, k, rot, lista, dica, padrao) => tag(E.campo('select', rot, obj[k] != null ? obj[k] : padrao, (v) => { if (v === '' || v === padrao && padrao === '') delete obj[k]; else obj[k] = v; host.mudou(rot); }, { lista, dica }), obj, k);
    // ➕ 11/12: "Somar luz" (mistura aditiva: o desenho soma luz — raios, auras, brilhos)
    const somarLuz = (obj, padrao) => tag(E.campo('check', '➕ Somar luz (brilho aditivo)', padrao ? obj.aditivo !== false && (obj.mistura || 'aditivo') === 'aditivo' : obj.mistura === 'aditivo', (v) => {
      if (padrao) { if (v) { delete obj.aditivo; obj.mistura = 'aditivo'; } else { obj.aditivo = false; delete obj.mistura; } }
      else if (v) obj.mistura = 'aditivo'; else delete obj.mistura;
      host.mudou('Somar luz');
    }, { dica: 'O desenho SOMA luz com o que está atrás (como nos jogos de luta): raios, auras e brilhos ficam vivos; o preto some. Bom para energia; ruim para fumaça e pedras.' }), obj, 'mistura');
    const curvaSel = (obj, rot) => tag(E.campo('select', rot || '📈 Curva', obj.curva || 'suave', (v) => { if (v === 'suave') delete obj.curva; else obj.curva = v; host.mudou('Curva'); host.renderProps(); },
      { lista: FF.Curvas.NOMES, dica: 'Como o valor vai de um ponto ao outro: linear = constante; entrar = começa devagar e acelera; sair = começa rápido e freia; elástico/quique = passa do ponto e volta' }), obj, 'curva');

    if (!c) {
      if (tr) box.appendChild(this.trilha(tr, host, txt));
      box.appendChild(this.golpe(host, num, chk, txt, sel));
      return;
    }
    const g = E.grupo(this.titulo(c));
    // 🛡 regra da defesa: se o último acerto do golpe for defendido, este clipe (depois dele) toca ou não
    if (c.tipo !== 'acerto' && host.doc && ['golpe', 'habilidade', 'novo'].includes(host.doc.origem.tipo)) {
      const auto = FF.Linha.pulaSeDefender(Object.assign({}, c, { seDefender: undefined, _tr: tr }));
      g.appendChild(E.campo('select', '🛡 Se o último golpe for defendido', c.seDefender || '', (v) => { if (v) c.seDefender = v; else delete c.seDefender; host.mudou('Se for defendido'); },
        { lista: [['', 'automático: ' + (auto ? 'não toca' : 'toca')], ['tocar', 'toca mesmo assim'], ['pular', 'não toca']],
          dica: 'Vale para clipes depois do último acerto (ou do único). Automático: a trilha do Alvo e os efeitos presos no alvo não tocam (o alvo fica na guarda e recua); o resto toca. Veja no palco com 🛡 Defendido.' }));
    }
    // ↔ fixo na tela: quando quem solta ataca da direita, espelha no meio da tela (FF.Linha.ladoTela); aqui dá para desligar
    const naTela = (c.tipo === 'efeito' && c.em === 'tela') || (c.tipo === 'camada' && c.ancora === 'tela') || ((c.tipo === 'mover' || c.tipo === 'teleporte') && c.para === 'x') || c.tipo === 'caminho';
    if (naTela) g.appendChild(E.campo('check', '↔ Não espelhar do outro lado', !!c.naoEspelhar, (v) => { if (v) c.naoEspelhar = true; else delete c.naoEspelhar; host.mudou('Não espelhar'); },
      { dica: 'Posições fixas na tela são montadas com quem solta à esquerda e espelham sozinhas quando ele ataca da direita. Marque para ficar igual dos dois lados (texto, clarão no meio, fundo). Confira no palco com o lado "inimigo".' }));
    if (host.podeTrazer && host.podeTrazer(c)) g.appendChild(E.botao('⌖ Trazer para a tela', () => host.trazerParaTela(), 'Sumiu da tela? Põe este clipe de volta num lugar visível (perto de quem solta ou no meio da tela)', 'es-trazer-tela'));
    g.appendChild(num(c, 't', 'Início (s)', 'Quando o clipe começa na linha do tempo', { passo: 0.01, min: 0 }));
    box.appendChild(g);
    const quem = tr && tr.quem;
    switch (c.tipo) {
      case 'anim': {
        const lista = this.BASICAS.concat(host.animsDe(quem));
        g.appendChild(this.comEscolha(E.campo('anim', 'Animação', c.anim, set(c, 'anim', 'Animação'), { sugestoes: lista }), () => {
          const prop = host.spriteDe(quem), pid = prop && (prop.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === prop));
          FF.Estudio.escolherSprite({ titulo: '🎬 Animação (de qualquer sprite)', atual: { anim: c.anim, sprite: c.sprite || pid }, inicio: c.sprite || pid,
            aoEscolher: (a, id) => { c.anim = a; if (id && id !== pid) c.sprite = id; else delete c.sprite; host.mudou('Animação'); } });
        }, this.fonteAnim(host, quem, c)));
        if (c.sprite) {
          const d = E.el('p', 'es-dica'); d.textContent = '🖼 Animação emprestada do sprite "' + c.sprite + '". ';
          d.appendChild(E.botao('Voltar às do lutador', () => { delete c.sprite; host.mudou('Animação'); }));
          g.appendChild(d);
        }
        g.appendChild(num(c, 'de', 'Do quadro', 'Trecho: primeiro quadro (0 = início; vazio = todos)', { min: 0, passo: 1 }));
        g.appendChild(num(c, 'ate', 'Até o quadro', 'Trecho: último quadro (inclusive; vazio = até o fim)', { min: 0, passo: 1 }));
        g.appendChild(num(c, 'fps', 'fps (quadros de arte/s)', 'Velocidade da animação em quadros de arte por segundo (vazio = a da própria animação)', { min: 0 }));
        g.appendChild(num(c, 'd', 'Duração fixa (s)', 'Vazio = o tamanho natural da animação. Com duração, a animação repete até o fim.', { min: 0, passo: 0.01 }));
        g.appendChild(chk(c, 'loop', 'Repetir', 'Fica repetindo (até o próximo clipe ou o fim)'));
        g.appendChild(num(c, 'segurar', 'Segurar 1º quadro (s)', 'Fica parado no 1º quadro antes de animar (tempo para o anel de guarda/crítico)', { min: 0, passo: 0.01 }));
        const p = E.grupo('Posição e aparência', true);
        p.appendChild(E.el('p', 'es-dica', 'Arraste o lutador no palco para mudar a posição deste clipe.'));
        p.appendChild(num(c, 'dx', 'X (px)', 'Deslocamento para a frente (+) ou para trás (−)'));
        p.appendChild(num(c, 'dy', 'Y (px)', 'Para baixo (+) ou para cima (−)'));
        p.appendChild(num(c, 'escala', 'Tamanho (×)', '1 = normal', { passo: 0.05, min: 0.05 }));
        p.appendChild(num(c, 'rot', 'Giro (°)', 'Gira o lutador em volta do meio do corpo (no palco: alça azul)'));
        p.appendChild(num(c, 'alpha', 'Opacidade', '0 a 1 (vazio = não muda)', { passo: 0.05, min: 0, max: 1 }));
        p.appendChild(chk(c, 'flip', 'Espelhar'));
        p.appendChild(sel(c, 'camada', 'Camada', [['', 'normal'], ['frente', 'na frente dos outros lutadores'], ['atras', 'atrás dos outros lutadores']], 'Quem fica por cima quando os lutadores se cruzam', ''));
        box.appendChild(p);
        box.appendChild(this.grupoContorno(c, host));
        if (quem === 'atacante') box.appendChild(this.grupoCarga(c, host));
        if (quem !== 'alvo') {
          const fim = E.grupo('No fim do clipe', true);
          fim.appendChild(chk(c, 'voltarNormal', 'Voltar ao normal no fim', 'Quando o clipe acaba, o lutador volta para a pose parada'));
          fim.appendChild(chk(c, 'segurarFim', 'Segurar a pose (se for o último)', 'O último clipe de animação volta ao normal sozinho quando acaba; marque para ele continuar na tela até o fim da cena'));
          box.appendChild(fim);
        }
        if (quem === 'alvo' || c.empurrao) {
          const a = E.grupo('Reação do alvo', true);
          a.appendChild(num(c, 'empurrao', 'Empurrão', 'Desliza para trás com essa força (ex.: 400)', { min: 0 }));
          a.appendChild(chk(c, 'voltarNormal', 'Voltar ao normal no fim'));
          box.appendChild(a);
        }
        break;
      }
      case 'caminho': {
        g.appendChild(num(c, 'd', 'Duração (s)', 'Tempo para percorrer o caminho todo', { min: 0.05, passo: 0.05 }));
        g.appendChild(E.el('p', 'es-dica', 'O lutador sai de onde está e passa por uma curva suave em todos os pontos, sem parar. No palco: arraste as bolinhas verdes numeradas (a última é a chegada, com a silhueta).'));
        c.pontos = c.pontos || [];
        // jeito antigo (giro/tamanho só na chegada): passa para o último ponto
        const ultP = c.pontos[c.pontos.length - 1];
        if (ultP && c.rot != null && !c.pontos.some(q => q.rot != null)) { ultP.rot = c.rot; delete c.rot; }
        if (ultP && c.escala != null && !c.pontos.some(q => q.esc != null)) { ultP.esc = c.escala; delete c.escala; }
        const lp = E.el('div', 'es-caminho-pontos');
        // saída: pose com que o lutador sai (vazio = como a animação anterior deixou)
        {
          const ln = E.el('div', 'es-caminho-pt es-caminho-saida');
          ln.appendChild(E.el('b', null, '▶'));
          const ent0 = (k, rot, dica) => {
            const l = E.el('label', 'es-caminho-in'); l.title = dica;
            const inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.placeholder = 'herda'; inp.value = c[k] != null ? c[k] : '';
            inp.onchange = () => { const v = parseFloat(inp.value); if (isNaN(v)) delete c[k]; else c[k] = k === 'esc0' ? Math.max(0.05, Math.round(v * 100) / 100) : Math.round(v); host.mudou('Pose da saída'); };
            l.append(E.el('span', null, rot), inp);
            return l;
          };
          ln.appendChild(ent0('rot0', '↻', 'Giro na saída (°). Vazio = sai como a animação anterior deixou. No palco: alça azul em cima do lutador ("saída").'));
          ln.appendChild(ent0('esc0', '⤢', 'Tamanho na saída (×). Vazio = como estava. No palco: alça amarela em cima do lutador.'));
          ln.appendChild(E.el('span'));
          lp.appendChild(ln);
        }
        c.pontos.forEach((q, i) => {
          const ln = E.el('div', 'es-caminho-pt');
          ln.appendChild(E.el('b', null, String(i + 1)));
          const ent = (k, rot, dica, ph) => {
            const l = E.el('label', 'es-caminho-in'); l.title = dica;
            const inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.value = q[k] != null ? q[k] : (k === 'y' ? 0 : '');
            if (ph) inp.placeholder = ph;
            inp.onchange = () => { const v = parseFloat(inp.value); if (isNaN(v) || (k === 'y' && v === 0)) delete q[k]; else q[k] = k === 'esc' ? Math.max(0.05, Math.round(v * 100) / 100) : Math.round(v); host.mudou('Ponto ' + (i + 1)); };
            l.append(E.el('span', null, rot), inp);
            return l;
          };
          ln.appendChild(ent('x', 'X', '-98 (borda esquerda) a 1182 (borda direita); 542 = meio; passa da borda para sair da tela'));
          ln.appendChild(ent('y', 'Alt.', 'Altura: 0 = no chão; negativo = no ar'));
          ln.appendChild(c.pontos.length > 1 ? E.botao('✕', () => { c.pontos.splice(i, 1); host.mudou('Tirar ponto'); host.renderProps(); }, 'Tirar este ponto') : E.el('span'));
          ln.appendChild(ent('rot', '↻', 'Giro neste ponto (°). Vazio = mantém o do ponto anterior. No palco: alça azul da silhueta deste ponto.' + (c.girarCaminho ? ' Com "girar seguindo o caminho", soma à inclinação.' : ''), '—'));
          ln.appendChild(ent('esc', '⤢', 'Tamanho neste ponto (×). Vazio = mantém o do ponto anterior. No palco: alça amarela da silhueta deste ponto.', '—'));
          lp.appendChild(ln);
        });
        g.appendChild(lp);
        if (c.pontos.length < 8) g.appendChild(E.botao('＋ Ponto', () => {
          const u = c.pontos[c.pontos.length - 1] || { x: 542, y: 0 }, a0 = c.pontos[c.pontos.length - 2];
          const vx = a0 ? (u.x - a0.x) : 150;
          c.pontos.push({ x: Math.round((u.x || 0) + (Math.abs(vx) < 40 ? 150 : vx)), y: u.y || 0 });
          host.mudou('Novo ponto'); host.renderProps();
        }, 'Acrescenta um ponto depois do último (arraste no palco)'));
        g.appendChild(sel(c, 'ritmo', 'Ritmo', [['', 'Velocidade constante'], ['suave', 'Acelera e freia'], ['freia', 'Só freia no fim']], null, ''));
        g.appendChild(this.comEscolha(
          E.campo('anim', 'Animação', c.animMov, set(c, 'animMov', 'Animação do caminho'), { sugestoes: this.BASICAS.concat(host.animsDe(quem)), dica: 'Vazio = avançar' }),
          () => this.escolherAnimMov(host, quem, c),
          this.fonteAnim(host, quem, { anim: c.animMov || 'avancar', sprite: c.spriteMov })));
        g.appendChild(E.el('p', 'es-dica', '↻ giro e ⤢ tamanho de cada ponto: o boneco vai mudando suavemente de um ponto para o outro (vazio = mantém o anterior).'));
        g.appendChild(E.campo('check', '↗ Girar seguindo o caminho', !!c.girarCaminho, (v) => { if (v) c.girarCaminho = true; else delete c.girarCaminho; host.mudou('Girar seguindo o caminho'); host.renderProps(); }, { dica: 'Inclina para onde está indo; o ↻ de cada ponto vira um ajuste em cima disso' }));
        g.appendChild(num(c, 'girar', 'Girar (voltas)', 'Piruetas durante o caminho (ex.: 1.5); negativo = ao contrário', { passo: 0.25 }));
        g.appendChild(chk(c, 'virar', '⇄ Virar sozinho (olha para o lado em que está indo)'));
        g.appendChild(E.campo('check', '↥ Começar reto', !!c.reto, (v) => { if (v) c.reto = true; else delete c.reto; host.mudou('Começar reto'); }, { dica: 'Desfaz no começo o giro, o tamanho e o espelhar que vieram da animação anterior' }));
        g.appendChild(E.campo('check', '⇋ Espelhar', !!c.flip, (v) => { if (v) c.flip = true; else delete c.flip; host.mudou('Espelhar'); }, { dica: 'Vira o lutador para o outro lado no caminho (até a próxima animação dele)' }));
        if (c.girarCaminho || c.girar) g.appendChild(chk(c, 'manterGiro', 'Ficar girado no fim'));
        break;
      }
      case 'mover': case 'teleporte': {
        if (c.tipo === 'mover') g.appendChild(num(c, 'd', 'Duração (s)', 'Tempo do movimento', { min: 0.01, passo: 0.01 }));
        g.appendChild(sel(c, 'para', 'Para onde', [['alvo', 'até o alvo'], ['casa', 'para a posição inicial'], ['frente', 'para a frente'], ['tras', 'para trás'], ['x', 'qualquer lugar da tela (arraste no palco)']], null, 'alvo'));
        g.appendChild(num(c, 'dist', 'Distância', 'Alvo: quanto para antes dele. Frente/trás: quanto anda (em px do sprite × escala)'));
        if (c.para === 'x') {
          g.appendChild(E.el('p', 'es-dica', 'Arraste a bolinha verde (e a silhueta) no palco para escolher o ponto. Vale para cima também: o lutador fica no ar até o próximo movimento.'));
          g.appendChild(num(c, 'x', 'X na tela', '-98 (borda esquerda) a 1182 (borda direita); 542 = meio; passa da borda para sair da tela'));
          g.appendChild(num(c, 'y', 'Altura (Y)', '0 = no chão; negativo = no ar (ex.: -120); positivo = desce um pouco (para encostar um desenho deitado ou girado no chão)'));
          g.appendChild(num(c, 'escala', 'Tamanho na chegada (×)', 'No palco: alça amarela da silhueta (1 = normal)', { passo: 0.05, min: 0.05 }));
          g.appendChild(num(c, 'rot', 'Giro na chegada (°)', 'No palco: alça azul da silhueta'));
        }
        if (c.tipo === 'mover') g.appendChild(E.campo('check', '↥ Começar reto', !!c.reto, (v) => { if (v) c.reto = true; else delete c.reto; host.mudou('Começar reto'); },
          { dica: 'Desfaz no começo do movimento o giro, o tamanho e o espelhar que vieram da animação anterior (sem isso, ele sai como a animação anterior deixou)' }));
        g.appendChild(E.campo('check', '⇋ Espelhar', !!c.flip, (v) => { if (v) c.flip = true; else delete c.flip; host.mudou('Espelhar'); },
          { dica: c.tipo === 'mover' ? 'Vira o lutador para o outro lado durante o movimento e na chegada (até a próxima animação dele)' : 'Reaparece virado para o outro lado (até a próxima animação dele)' }));
        // animação do movimento: campo + 🖼 escolher vendo as miniaturas (animações do próprio lutador)
        g.appendChild(this.comEscolha(
          E.campo('anim', 'Animação', c.animMov, set(c, 'animMov', 'Animação do movimento'), { sugestoes: this.BASICAS.concat(host.animsDe(quem)), dica: c.tipo === 'mover' ? 'Vazio = avançar/recuar' : 'Vazio = teleporte' }),
          () => this.escolherAnimMov(host, quem, c),
          this.fonteAnim(host, quem, { anim: c.animMov || (c.tipo === 'mover' ? 'avancar' : 'teleporte'), sprite: c.spriteMov })));
        if (c.tipo === 'mover') {
          g.appendChild(E.campo('check', 'Suave', c.suave !== false, (v) => { if (v) delete c.suave; else c.suave = false; host.mudou('Suave'); }));
          g.appendChild(num(c, 'arco', 'Arco (px)', 'Curva do caminho: positivo = sobe no meio (arremesso), negativo = desce'));
          g.appendChild(num(c, 'girar', 'Girar (voltas)', 'Quantas voltas dá no caminho (ex.: 1.5); negativo = ao contrário', { passo: 0.25 }));
          g.appendChild(chk(c, 'manterGiro', 'Ficar girado no fim'));
        }
        break;
      }
      case 'visivel': g.appendChild(num(c, 'alpha', 'Opacidade', '0 = some, 1 = aparece', { passo: 0.1, min: 0, max: 1 })); break;
      case 'vaporizar': g.appendChild(num(c, 'd', 'Duração (s)', 'Tempo para se desfazer em faíscas (depois fica sumido até o fim da luta)', { passo: 0.1, min: 0.2, max: 5 })); break;
      case 'efeito': {
        if (c.prende) {
          const base = host.baseDoPreso ? host.baseDoPreso(c) : null;
          const av = E.el('div', 'es-preso');
          av.appendChild(E.el('span', null, '🔗 Preso ao impacto do objeto lançado' + (base != null ? ' (chega em ' + base.toFixed(2).replace('.', ',') + ' s' + (c.extra ? ', ajuste ' + (c.extra > 0 ? '+' : '') + c.extra.toFixed(2).replace('.', ',') + ' s' : '') + ')' : '') + '. Mudando o lançamento, ele acompanha; arrastar este clipe muda só o ajuste.'));
          av.appendChild(E.botao('Ir para o lançamento', () => host.selecionar(c.prende), 'Seleciona o clipe que lança o objeto'));
          av.appendChild(E.botao('Soltar', () => { delete c.prende; delete c.extra; host.mudou('Soltar do impacto'); host.renderProps(); }, 'Deixa este efeito com tempo fixo'));
          g.appendChild(av);
        }
        g.appendChild(this.campoEfeito(c, 'fx', 'Efeito', host));
        g.appendChild(E.campo('select', 'Preso em', c.em || 'atacante', (v) => { if (host.trocarAncora) host.trocarAncora(c, v); else { c.em = v; host.mudou('Preso em'); } },
          { lista: this.EM, dica: 'Em quem o efeito fica preso. Trocar aqui não tira o efeito do lugar: X/Y são recalculados. Poeira e linhas atrás de quem solta: use "pés/peito de quem solta" (a distância até o alvo muda de uma luta para outra).' }));
        // ⚓ aviso de âncora suspeita (10/12): desenhado em cima de um ponto de outro lutador → um clique prende lá
        const ap = host.apoioEfeito ? host.apoioEfeito(c) : null;
        if (ap && ap.sugere) {
          const av = E.el('div', 'es-aviso-apoio');
          av.appendChild(E.el('p', null, '⚠ Este efeito está desenhado em cima da ' + ap.nomeSugere + ', mas preso em ' + ap.nome + '. Nesta formação coincide; com o alvo mais longe, do outro lado ou em tela larga ele sai do lugar.'));
          av.appendChild(E.botao('⚓ Prender na ' + ap.nomeSugere + ' (fica no mesmo lugar)', () => host.trocarAncora(c, ap.sugere), 'Troca o ponto de apoio sem mover o efeito', 'es-bt-ouro'));
          g.appendChild(av);
        }
        g.appendChild(chk(c, 'fixar', '📌 Fixar no começo do golpe (não muda de lugar ao mover o clipe na trilha)'));
        g.appendChild(chk(c, 'seguir', 'Acompanha o lutador (anda junto quando ele se move)'));
        if (c.em !== 'tela') g.appendChild(E.campo('check', '📍 Ficar junto do lutador (sem diagonal)', FF.Linha.efeitoJunto(c), (v) => { c.junto = !!v; if (c.junto === !!c.seguir) delete c.junto; host.mudou('Ficar junto do lutador'); },
          { dica: 'Na luta em diagonal, o efeito fica sempre no mesmo lugar em relação ao boneco (só o tamanho acompanha a fileira) e não inclina sozinho. Desmarcado: vai pela diagonal até o alvo (bom para raios). Padrão: marcado quando "Acompanha o lutador" está marcado.' }));
        g.appendChild(sel(c, 'ateAlvo', 'Até o alvo', [['', 'Não (tamanho normal)'], ['cortar', '✂ Cortar no alvo'], ['esticar', '↔ Esticar/encolher até o alvo']],
          'Para raios e rajadas (ex.: Kamehameha): o desenho termina no peito do alvo em vez de passar dele e sair da tela', ''));
        g.appendChild(E.campo('select', '📱 Na tela larga', c.largaEsticar === true ? 'sim' : c.largaEsticar === false ? 'nao' : '', (v) => { if (v === 'sim') c.largaEsticar = true; else if (v === 'nao') c.largaEsticar = false; else delete c.largaEsticar; host.mudou('Tela larga'); },
          { lista: [['', 'Automático (estica se cobrir a tela)'], ['sim', '↔ Esticar na largura'], ['nao', 'Tamanho normal']], dica: 'Em telas mais largas que o palco (celular deitado, monitor largo) a cena se espalha para os lados. Efeitos grandes (fundos, linhas de velocidade, raios — 60% da tela ou mais) esticam na horizontal para continuar cobrindo. Confira com "📱 Tela larga" no palco.' }));
        g.appendChild(E.el('p', 'es-dica', 'Arraste no palco para posicionar; alça amarela = tamanho, alça azul = giro.'));
        g.appendChild(num(c, 'dx', 'X (px)', 'Para a frente de quem solta (+)'));
        g.appendChild(num(c, 'dy', 'Y (px)'));
        g.appendChild(num(c, 'escala', 'Tamanho (×)', null, { passo: 0.05, min: 0.05 }));
        g.appendChild(num(c, 'rot', 'Giro (°)'));
        g.appendChild(num(c, 'alpha', 'Opacidade', null, { passo: 0.05, min: 0, max: 1 }));
        g.appendChild(chk(c, 'flip', 'Espelhar'));
        g.appendChild(camadaLut(c));
        g.appendChild(sel(c, 'ordem', 'Ordem', [['', 'Normal'], ['cima', '⬆ Por cima dos outros efeitos'], ['baixo', '⬇ Por baixo dos outros efeitos']], 'Quem fica por cima entre efeitos, camadas e projéteis da mesma camada', ''));
        g.appendChild(num(c, 'fps', 'fps', 'Vazio = o do efeito'));
        g.appendChild(num(c, 'd', 'Repetir por (s)', 'Vazio = toca uma vez', { min: 0, passo: 0.05 }));
        g.appendChild(somarLuz(c));
        box.appendChild(this.grupoChaves(c, tr, host));
        if (!g.querySelector('[data-k="mistura"]')) g.appendChild(somarLuz(c));
        if (c.tipo === 'camada' && c.chaves && c.chaves.length > 1) g.appendChild(curvaSel(c, '📈 Curva entre os pontos-chave'));
        box.appendChild(this.rodaCores(c, host)); box.appendChild(this.grupoContorno(c, host));
        break;
      }
      // 🧩 11/12: pedaço reutilizável (os clipes vêm de edicoes.trechos; o motor expande)
      case 'trecho': {
        const T = FF.Linha.pedaco(c.trecho);
        const ids = Object.keys((FF.Edicoes.dados().trechos) || {});
        g.appendChild(sel(c, 'trecho', 'Pedaço', ids.map(id => [id, '🧩 ' + (((FF.Edicoes.dados().trechos || {})[id] || {}).nome || id)]), null, ids[0]));
        if (!T) { g.appendChild(E.el('p', 'es-aviso-apoio', '⚠ Este pedaço não existe mais (apagado?). Escolha outro ou apague o clipe.')); break; }
        const nClip = (T.trilhas || []).reduce((n, x) => n + (x.clipes || []).length, 0);
        g.appendChild(E.el('p', 'es-dica', nClip + ' clipe(s) · ' + (T.duracao || 0).toFixed(2).replace('.', ',') + ' s · usado em ' + (host.usosTrecho ? host.usosTrecho(c.trecho) : '?') + ' golpe(s). Mudar o pedaço muda em todos.'));
        g.appendChild(E.botao('✎ Editar o pedaço', () => host.confirmarTroca(() => host.abrirTrecho(c.trecho)), 'Abre o pedaço como uma cena; ao salvar, vale em todos os golpes', 'es-bt-ouro'));
        g.appendChild(E.botao('⤵ Desmontar aqui', () => host.desmontarTrecho(c), 'Troca o pedaço por cópias dos clipes só neste golpe (para mudar só aqui)'));
        break;
      }
      // ✨ 11/12: emissor de partículas (FF.Particulas, js/battle/efeitos_extra.js)
      case 'particulas': {
        const P0 = FF.Particulas.PADRAO, v0 = (k) => c[k] != null ? c[k] : P0[k];
        const modelos = { faiscas: { forma: 'faisca', qtd: 0, rajada: 26, vida: 0.45, vel: 520, velVar: 0.5, dir: 90, abertura: 360, gravidade: 900, tam: 4, tamFim: 1, cor: 45, corLuz: 65, d: 0.1 },
          poeira: { forma: 'ponto', qtd: 30, vida: 0.9, vel: 120, velVar: 0.6, dir: 170, abertura: 40, gravidade: -40, tam: 10, tamFim: 22, cor: 35, corLuz: 72, corSat: 25, alpha: 0.45, aditivo: false, mistura: undefined, d: 0.6 },
          aura: { forma: 'estrela', qtd: 22, vida: 0.8, vel: 140, velVar: 0.5, dir: 90, abertura: 70, gravidade: -120, tam: 5, tamFim: 0, cor: 50, corLuz: 70, area: 22, d: 1.5 },
          pedras: { forma: 'quadrado', qtd: 0, rajada: 14, vida: 0.9, vel: 420, velVar: 0.5, dir: 70, abertura: 80, gravidade: 1400, tam: 7, tamFim: 5, cor: 30, corLuz: 32, corSat: 30, aditivo: false, mistura: undefined, d: 0.1 },
          energia: { forma: 'ponto', qtd: 60, vida: 0.4, vel: 60, velVar: 0.8, dir: 90, abertura: 360, gravidade: 0, tam: 4, tamFim: 0, cor: 200, corLuz: 70, area: 30, d: 1 } };
        const lm = E.el('div', 'es-part-modelos');
        lm.appendChild(E.el('span', 'es-dica', 'Modelos:'));
        [['faiscas', '✦ Faíscas'], ['poeira', '☁ Poeira'], ['aura', '✨ Brilho de aura'], ['pedras', '🪨 Pedrinhas'], ['energia', '🔵 Energia juntando']].forEach(([k, n]) => lm.appendChild(E.botao(n, () => {
          Object.entries(modelos[k]).forEach(([kk, vv]) => { if (vv === undefined) delete c[kk]; else c[kk] = vv; });
          host.mudou('Modelo de partículas'); host.renderProps();
        })));
        g.appendChild(lm);
        g.appendChild(E.campo('select', 'Preso em', c.em || 'atacante', (v) => { if (host.trocarAncora) host.trocarAncora(c, v); else { c.em = v; host.mudou('Preso em'); } }, { lista: this.EM }));
        g.lastChild.dataset.k = 'em';
        g.appendChild(num(c, 'dx', 'X (px)')); g.appendChild(num(c, 'dy', 'Y (px)'));
        g.appendChild(num(c, 'area', 'Área de nascimento (px)', 'Espalha onde as partículas nascem', { min: 0 }));
        g.appendChild(chk(c, 'seguir', 'Acompanha o lutador'));
        g.appendChild(chk(c, 'levarJunto', 'As que já saíram andam junto'));
        g.appendChild(num(c, 'd', 'Soltando por (s)', null, { min: 0.05, passo: 0.05 }));
        g.appendChild(num(c, 'qtd', 'Quantidade por segundo', null, { min: 0 }));
        g.appendChild(num(c, 'rajada', 'De uma vez no começo', 'Explosão de partículas logo que o clipe começa', { min: 0 }));
        g.appendChild(num(c, 'vida', 'Vida de cada uma (s)', null, { min: 0.05, passo: 0.05 }));
        g.appendChild(num(c, 'vel', 'Velocidade', null, { passo: 10 }));
        g.appendChild(num(c, 'velVar', 'Variação da velocidade (0–1)', null, { min: 0, max: 1, passo: 0.05 }));
        g.appendChild(num(c, 'dir', 'Direção (°)', '90 = para cima · 0 = para a frente de quem solta · 180 = para trás · 270 = para baixo', { passo: 5 }));
        g.appendChild(num(c, 'abertura', 'Abertura (°)', '0 = todas na mesma direção · 360 = para todo lado', { min: 0, max: 360, passo: 5 }));
        g.appendChild(num(c, 'gravidade', 'Gravidade', 'Positivo = caem · negativo = sobem', { passo: 20 }));
        g.appendChild(sel(c, 'forma', 'Forma', FF.Particulas.FORMAS, null, P0.forma));
        if (v0('forma') === 'sprite') g.appendChild(this.campoEfeito(c, 'fx', 'Animação', host));
        g.appendChild(num(c, 'tam', 'Tamanho no começo', null, { min: 0.5, passo: 0.5 }));
        g.appendChild(num(c, 'tamFim', 'Tamanho no fim', null, { min: 0, passo: 0.5 }));
        const cor = E.campo('numero', 'Cor (matiz 0–359)', v0('cor'), set(c, 'cor', 'Cor'), { min: 0, max: 359, passo: 1, dica: '0 vermelho · 45 amarelo · 120 verde · 200 azul · 280 roxo' });
        cor.dataset.k = 'cor'; g.appendChild(cor);
        const amostra = E.el('span', 'es-part-cor'); amostra.style.background = 'hsl(' + v0('cor') + ',' + v0('corSat') + '%,' + v0('corLuz') + '%)'; cor.appendChild(amostra);
        g.appendChild(num(c, 'corLuz', 'Claro/escuro (0–100)', null, { min: 0, max: 100 }));
        g.appendChild(num(c, 'corSat', 'Saturação (0–100)', null, { min: 0, max: 100 }));
        g.appendChild(num(c, 'alpha', 'Opacidade', null, { min: 0, max: 1, passo: 0.05 }));
        g.appendChild(somarLuz(c, true));
        g.appendChild(camadaLut(c));
        g.appendChild(E.el('p', 'es-dica', 'As partículas usam sorteio com semente: o palco mostra sempre as mesmas (voltar no tempo repete igual).'));
        break;
      }
      case 'raio': {
        ['base', 'corpo', 'ponta'].forEach(k => { if (!c[k]) c[k] = {}; });
        g.appendChild(E.el('p', 'es-dica', '⚡ O raio se monta sozinho: a base fica na mão, o corpo vai até o fim e a ponta fica na frente. Escolha as três peças (a base e a ponta são opcionais).'));
        g.appendChild(this.campoEfeito(c.base, 'fx', 'Base (na mão)', host, true));
        g.appendChild(this.campoEfeito(c.corpo, 'fx', 'Corpo (feixe)', host, true));
        g.appendChild(this.campoEfeito(c.ponta, 'fx', 'Ponta', host, true));
        g.appendChild(sel(c, 'corpoModo', 'Corpo', [['repetir', '▭▭ Repetir o pedaço (nítido)'], ['esticar', '↔ Esticar o pedaço (liso)']], 'Repetir mantém o desenho nítido; esticar não tem emenda', 'repetir'));
        g.appendChild(sel(c, 'alcance', 'Até onde vai', [['atravessar', '➡ Atravessa até a borda da tela'], ['alvo', '🎯 Até o alvo'], ['dist', '📏 Distância fixa']], 'Se o último acerto for defendido, ele para no alvo', 'atravessar'));
        if (c.alcance === 'dist') g.appendChild(num(c, 'dist', 'Distância (px)', 'Comprimento do raio', { min: 10 }));
        if (c.modo === 'nenhum') break;
        g.appendChild(num(c, 'd', 'Duração total (s)', 'Também dá para esticar a borda do clipe', { min: 0.05, passo: 0.05 }));
        g.appendChild(num(c, 'crescer', 'Crescer (s)', 'Tempo da mão até o fim (padrão 0,25)', { min: 0, passo: 0.05 }));
        g.appendChild(num(c, 'sumir', 'Sumir (s)', 'No fim, afina até sumir (padrão 0,2; 0 = some de uma vez)', { min: 0, passo: 0.05 }));
        g.appendChild(num(c, 'escala', 'Tamanho (×)', null, { passo: 0.05, min: 0.05 }));
        g.appendChild(num(c, 'espessura', 'Espessura (×)', 'Só a grossura do feixe (1 = normal)', { passo: 0.05, min: 0.05 }));
        g.appendChild(chk(c, 'pulsar', '〰 Pulsar (tremido do feixe)'));
        g.appendChild(num(c, 'alpha', 'Opacidade', null, { passo: 0.05, min: 0, max: 1 }));
        g.appendChild(E.el('p', 'es-dica', 'Saída: o ponto de disparo da mão de quem solta. Ajuste fino abaixo ou arrastando a bolinha branca no palco.'));
        g.appendChild(num(c, 'dx', 'Saída X (px)', 'Para a frente de quem solta (+)'));
        g.appendChild(num(c, 'dy', 'Saída Y (px)'));
        g.appendChild(camadaLut(c));
        g.appendChild(sel(c, 'ordem', 'Ordem', [['', 'Normal'], ['cima', '⬆ Por cima dos outros efeitos'], ['baixo', '⬇ Por baixo dos outros efeitos']], 'Quem fica por cima entre efeitos, camadas e projéteis da mesma camada', ''));
        if (!g.querySelector('[data-k="mistura"]')) g.appendChild(somarLuz(c));
        if (c.tipo === 'camada' && c.chaves && c.chaves.length > 1) g.appendChild(curvaSel(c, '📈 Curva entre os pontos-chave'));
        box.appendChild(this.rodaCores(c, host)); box.appendChild(this.grupoContorno(c, host));
        break;
      }
      case 'projetil': {
        g.appendChild(this.campoEfeito(c, 'fx', 'Projétil', host));
        g.appendChild(num(c, 'espera', 'Espera no ar (s)', 'Fica parado no ponto de saída (carregando) antes de ir para o alvo', { min: 0, passo: 0.05 }));
        if (c.modo === 'nenhum') break;
        g.appendChild(num(c, 'd', 'Duração total (s)', 'Da hora que aparece até acertar (espera + voo). Vazio = a velocidade decide. Dá para esticar a borda do clipe.', { min: 0.05, passo: 0.05 }));
        g.appendChild(num(c, 'velocidade', 'Velocidade (px/s)', 'px/s (padrão 650; não vale se a duração total estiver preenchida)'));
        // 036: diz qual campo manda na chegada (mexer no outro não muda nada)
        g.appendChild(E.el('p', 'es-dica es-quem-manda', c.d ? '⏱ Quem manda na chegada: a <b>Duração total</b> (' + String(c.d).replace('.', ',') + ' s). A velocidade está sendo ignorada.' : '➶ Quem manda na chegada: a <b>velocidade</b> (' + (c.velocidade || 650) + ' px/s) — a hora do impacto muda com a distância até o alvo.'));
        g.appendChild(num(c, 'escala', 'Tamanho (×)', null, { passo: 0.05 }));
        g.appendChild(num(c, 'rot', 'Giro do desenho (°)', 'Gira só a imagem (no palco: alça azul)'));
        g.appendChild(E.el('p', 'es-dica', 'No palco, com o projétil voando: alça branca = mover o desenho, amarela = tamanho, azul = giro (igual aos efeitos). Roda do mouse = tamanho.'));
        if (!g.querySelector('[data-k="mistura"]')) g.appendChild(somarLuz(c));
        if (c.tipo === 'camada' && c.chaves && c.chaves.length > 1) g.appendChild(curvaSel(c, '📈 Curva entre os pontos-chave'));
        box.appendChild(this.rodaCores(c, host)); box.appendChild(this.grupoContorno(c, host));
        g.appendChild(E.campo('check', 'Rastro', c.rastro !== false, (v) => { if (v) delete c.rastro; else c.rastro = false; host.mudou('Rastro'); }));
        g.appendChild(E.campo('check', 'Cresce ao sair', c.crescer !== false, (v) => { if (v) delete c.crescer; else c.crescer = false; host.mudou('Crescer'); }));
        g.appendChild(chk(c, 'atravessar', 'Atravessa o alvo'));
        g.appendChild(camadaLut(c));
        g.appendChild(sel(c, 'ordem', 'Ordem', [['', 'Normal'], ['cima', '⬆ Por cima dos outros efeitos'], ['baixo', '⬇ Por baixo dos outros efeitos']], 'Quem fica por cima entre efeitos, camadas e projéteis da mesma camada', ''));
        g.appendChild(chk(c, 'deCima', 'Cai do alto'));
        g.appendChild(num(c, 'curva', 'Arco (px)', 'Altura do arco'));
        g.appendChild(num(c, 'ondular', 'Ondular (px)'));
        g.appendChild(num(c, 'girar', 'Girar (°/s)'));
        const pos = E.grupo('Saída e chegada', true);
        pos.appendChild(E.el('p', 'es-dica', 'No palco: arraste a alça verde (saída) e a vermelha (chegada); elas encaixam na mesma linha uma da outra e da mão/peito/pés dos lutadores (guia ciano). Shift = só para os lados ou só para cima/baixo; Alt = sem encaixe. Para mexer só no desenho, clique e arraste o próprio projétil enquanto ele voa (alça roxa). Com "Espera no ar", pare o cursor na parte escura do clipe e arraste o projétil parado: muda o ponto onde ele carrega.'));
        pos.appendChild(chk(c, 'centro', 'Centralizar o desenho no caminho'));
        pos.appendChild(num(c, 'spriteDx', 'Desenho X', 'Desloca só a imagem (o caminho e o acerto continuam iguais)'));
        pos.appendChild(num(c, 'spriteDy', 'Desenho Y'));
        pos.appendChild(num(c, 'deDx', 'Saída X', 'A partir do ponto de disparo'));
        pos.appendChild(num(c, 'deDy', 'Saída Y'));
        pos.appendChild(num(c, 'alvoDx', 'Chegada X', 'A partir do peito do alvo'));
        pos.appendChild(num(c, 'alvoDy', 'Chegada Y'));
        box.appendChild(pos);
        const ef = E.grupo('Efeitos e sons', false);
        ef.appendChild(E.campo('som', 'Som ao soltar', c.som, set(c, 'som', 'Som')));
        ef.appendChild(vol(c, 'vol', 'Volume ao soltar', () => c.som));
        ef.appendChild(this.campoEfeito(c, 'disparo', 'Efeito na mão', host, true));
        ef.appendChild(num(c, 'disparoEscala', 'Tamanho na mão', null, { passo: 0.05 }));
        ef.appendChild(this.campoEfeito(c, 'impacto', 'Explosão', host, true));
        ef.appendChild(num(c, 'impactoEscala', 'Tamanho explosão', null, { passo: 0.05 }));
        ef.appendChild(num(c, 'impactoDx', 'Explosão X'));
        ef.appendChild(num(c, 'impactoDy', 'Explosão Y'));
        ef.appendChild(E.campo('som', 'Som do impacto', c.somImpacto, set(c, 'somImpacto', 'Som do impacto')));
        ef.appendChild(vol(c, 'volImpacto', 'Volume do impacto', () => c.somImpacto));
        ef.appendChild(num(c, 'tremerImpacto', 'Tremor no impacto'));
        box.appendChild(ef);
        const ac = E.grupo('Acerto ao chegar', true);
        ac.appendChild(E.campo('check', '💨 Só visual (sem dano nem anel)', !!c.semAcerto, (v) => { if (v) c.semAcerto = true; else delete c.semAcerto; host.mudou('Só visual'); host.renderProps(); },
          { dica: 'O projétil vai até o ponto, solta a explosão e some, sem tirar vida nem abrir anel de defesa' }));
        if (!c.semAcerto) {
          // sem acerto salvo, o motor usa 30% de energia: mostra esse padrão e só grava no clipe quando algo muda
          const ac0 = c.acerto || { fracao: 0.3, forca: 'energia' };
          const host2 = Object.assign(Object.create(host), { mudou: (...a) => { if (!c.acerto) c.acerto = ac0; return host.mudou(...a); } });
          const set2 = (obj, k, rot) => (v, juntar) => { if (v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) delete obj[k]; else obj[k] = v; host2.mudou(rot || ('Mudar ' + k), juntar); };
          const num2 = (obj, k, rot, dica, o = {}) => E.campo('numero', rot, obj[k], set2(obj, k, rot), Object.assign({ dica, passo: o.passo || 'any' }, o));
          const chk2 = (obj, k, rot, dica) => E.campo('check', rot, obj[k], (v) => { if (v) obj[k] = true; else delete obj[k]; host2.mudou(rot); }, { dica });
          const sel2 = (obj, k, rot, lista, dica, padrao) => E.campo('select', rot, obj[k] != null ? obj[k] : padrao, (v) => { if (v === '' || v === padrao && padrao === '') delete obj[k]; else obj[k] = v; host2.mudou(rot); }, { lista, dica });
          this.camposAcerto(ac, ac0, num2, chk2, sel2, host2);
        }
        box.appendChild(ac);
        break;
      }
      case 'cutscene': {
        const nome = E.el('p', 'es-dica');
        nome.textContent = c.anim ? c.anim + ' · ' + FF.Assets.nomeSprite(c.sprite) : 'Escolha uma animação do acervo.';
        g.append(nome, E.botao('🎞 Escolher animação', () => host.trocarConteudo(c, tr)));
        g.appendChild(num(c, 'd', 'Duração (s)', null, { min: 0.05, passo: 0.05 }));
        g.appendChild(sel(c, 'ajuste', 'Enquadramento', [['', 'Preencher tela'], ['ajustar', 'Mostrar quadro inteiro']], null, ''));
        g.appendChild(num(c, 'fps', 'FPS', 'Vazio usa a velocidade da animação', { min: 1, passo: 1 }));
        g.appendChild(chk(c, 'loop', 'Repetir'));
        break;
      }
      case 'camada': {
        g.appendChild(E.campo('select', 'Sprite', c.sprite, async (v) => { c.sprite = v; await FF.Assets.loadSprite(v).catch(() => null); const s = FF.Assets.sprites[v]; if (s && !s.has(c.anim)) c.anim = Object.keys(s.def.anims)[0]; host.mudou('Sprite da camada'); }, { lista: FF.Assets.listaSprites().map(s => [s, FF.Assets.doAcervo(s) ? FF.Assets.nomeSprite(s) + ' · ' + s : s]) }));
        const s = FF.Assets.sprites[c.sprite];
        g.appendChild(this.comEscolha(E.campo('anim', 'Animação', c.anim, set(c, 'anim', 'Animação'), { sugestoes: s ? Object.keys(s.def.anims) : [] }), () => FF.Estudio.escolherSprite({ titulo: '▣ Sprite da camada', atual: { anim: c.anim, sprite: c.sprite }, inicio: c.sprite, aoEscolher: (a, id) => { c.sprite = id; c.anim = a; host.mudou('Sprite da camada'); } }), () => ({ set: FF.Assets.sprites[c.sprite], anim: c.anim })));
        g.appendChild(num(c, 'd', 'Duração (s)', null, { min: 0.02, passo: 0.05 }));
        g.appendChild(sel(c, 'ancora', 'Âncora', [['atacante', 'quem solta (pés)'], ['alvo', 'alvo (peito)'], ['tela', 'tela']], null, 'atacante'));
        g.appendChild(camadaLut(c));
        g.appendChild(sel(c, 'ordem', 'Ordem', [['', 'Normal'], ['cima', '⬆ Por cima dos outros efeitos'], ['baixo', '⬇ Por baixo dos outros efeitos']], 'Quem fica por cima entre efeitos, camadas e projéteis da mesma camada', ''));
        g.appendChild(num(c, 'x', 'X')); g.appendChild(num(c, 'y', 'Y'));
        g.appendChild(sel(c, 'px', 'Unidade X/Y', [['', 'pixels da tela'], ['sprite', 'pixels do sprite (segue a escala da luta)']], 'Pixels do sprite: a camada fica no mesmo lugar em lutas 1×1 e 3×3', ''));
        g.appendChild(num(c, 'escala', 'Tamanho (×)', null, { passo: 0.05 }));
        g.appendChild(num(c, 'rot', 'Giro (°)'));
        g.appendChild(num(c, 'alpha', 'Opacidade', null, { passo: 0.05, min: 0, max: 1 }));
        g.appendChild(chk(c, 'flip', 'Espelhar'));
        g.appendChild(num(c, 'fps', 'fps'));
        g.appendChild(E.campo('check', 'Repetir', c.loop !== false, (v) => { if (v) delete c.loop; else c.loop = false; host.mudou('Repetir'); }));
        const k = E.grupo('Quadros-chave (movimento)', true);
        k.appendChild(E.el('p', 'es-dica', 'Posição/tamanho/giro/opacidade mudam suavemente entre as chaves. Mova o cursor, arraste a camada no palco com "Gravar chave" ligado.'));
        k.appendChild(E.botao('🔑 Gravar chave no cursor', () => host.gravarChave(), 'Grava a posição atual da camada no tempo do cursor'));
        k.appendChild(E.campo('check', 'Arrastar grava chave', host.autoChave, (v) => { host.autoChave = v; }));
        k.appendChild(E.campo('json', 'Chaves', c.chaves, set(c, 'chaves', 'Chaves'), { linhas: 4 }));
        box.appendChild(k);
        if (!g.querySelector('[data-k="mistura"]')) g.appendChild(somarLuz(c));
        if (c.tipo === 'camada' && c.chaves && c.chaves.length > 1) g.appendChild(curvaSel(c, '📈 Curva entre os pontos-chave'));
        box.appendChild(this.rodaCores(c, host)); box.appendChild(this.grupoContorno(c, host));
        break;
      }
      case 'som': g.appendChild(E.campo('som', 'Som', c.som, set(c, 'som', 'Som'), { dica: 'Vários separados por vírgula = sorteia um' }));
        g.appendChild(vol(c, 'vol', 'Volume', () => c.som)); break;
      case 'voz':
        g.appendChild(E.campo('select', 'Voz do personagem', c.vozTipo || '', (v) => { if (v) c.vozTipo = v; else delete c.vozTipo; host.mudou('Voz do personagem'); },
          { lista: [['', '— arquivo escolhido abaixo —'], ['dano', 'dano'], ['lancado', 'lançado']], dica: 'Usa a voz cadastrada no personagem (aba Personagens), seja ele quem for' }));
        if (c.vozTipo) g.appendChild(E.campo('select', 'De quem', c.quem || 'atacante', (v) => { c.quem = v; host.mudou('De quem'); }, { lista: [['atacante', 'quem solta'], ['alvo', 'alvo']] }));
        else g.appendChild(E.campo('som', 'Voz', c.voz, set(c, 'voz', 'Voz'), { dica: 'Vários separados por vírgula = sorteia um', vozes: host.prefixoVoz() }));
        g.appendChild(vol(c, 'vol', 'Volume', () => c.vozTipo ? null : c.voz, true));
        break;
      case 'acerto': this.camposAcerto(g, c, num, chk, sel, host, true); break;
      case 'escurecer': g.appendChild(num(c, 'd', 'Duração (s)', null, { passo: 0.1, min: 0.1 })); g.appendChild(num(c, 'forca', 'Escuridão', '0 = nada, 1 = preto (quem solta continua aceso)', { passo: 0.05, min: 0, max: 1 })); break;
      case 'linhas': g.appendChild(num(c, 'd', 'Duração (s)', null, { passo: 0.1, min: 0.1 })); break;
      case 'anuncio': {
        const camera = FF.Linha.primeiraCamera(host.doc.linha);
        if (camera) g.appendChild(E.botao('Alinhar à câmera', () => {
          c.t = camera.t || 0;
          host.mudou('Alinhar anúncio à câmera');
          host.irPara(c.t + Math.min(0.15, (c.d || 1.5) / 2));
          host.renderProps();
        }, 'Move o anúncio para o início do primeiro clipe de câmera.'));
        g.appendChild(E.campo('select', 'Visual', c.modo || 'auto', (v) => {
          c.modo = v; delete c.preferirNome; host.mudou('Visual do anúncio'); host.renderProps();
        }, { lista: [['auto', 'Automático'], ['cartao', 'Cartão'], ['recorte', 'Recorte + nome'], ['nome', 'Só nome'], ['nenhum', 'Desativado']],
          dica: 'O clipe usa a arte e o som da ficha do golpe. Automático respeita as preferências salvas em golpes antigos.' }));
        if (c.modo === 'nenhum') break;
        g.appendChild(num(c, 'd', 'Duração total (s)', 'Inclui a entrada e a saída do anúncio.', { passo: 0.05, min: 0.05, placeholder: '1,5' }));
        g.appendChild(txt(c, 'texto', 'Texto', '{golpe} insere o nome do golpe'));
        if (!c.modo || c.modo === 'auto' || c.modo === 'cartao') {
          g.appendChild(sel(c, 'lado', 'Cartão entra pelo', [['', 'lado de quem solta'], ['esquerda', 'lado esquerdo'], ['direita', 'lado direito']], null, ''));
          g.appendChild(sel(c, 'estilo', 'Entrada do cartão', [['', 'Deslizar'], ['zoom', 'Zoom']], null, ''));
          g.appendChild(num(c, 'y', 'Altura do cartão (px)', null, { passo: 5, min: 0, max: 600, placeholder: '250' }));
          g.appendChild(sel(c, 'esperar', 'Início do golpe', [['', 'Padrão'], ['sim', 'Após o cartão sair'], ['nao', 'Segue com a cena']], null, ''));
        }
        break;
      }
      case 'faixa': g.appendChild(txt(c, 'texto', 'Texto', '{golpe} = nome do golpe')); g.appendChild(num(c, 'd', 'Duração (s)', null, { passo: 0.1, min: 0.1 })); break;
      case 'tremer': case 'flash':
        g.appendChild(num(c, 'forca', 'Força', c.tipo === 'tremer' ? 'Ex.: 6 (fraco) a 20 (forte)' : '0 a 1', { passo: c.tipo === 'flash' ? 0.05 : 1 }));
        g.appendChild(num(c, 'd', 'Duração (s)', 'Vazio = só o impacto (some sozinho). Com duração, segura a força até o fim (dá para esticar a borda do clipe)', { passo: 0.05, min: 0.05 }));
        if (c.tipo === 'flash') g.appendChild(E.campo('cor', 'Cor', c.cor || '#ffffff', (v) => { if (v && v.toLowerCase() !== '#ffffff') c.cor = v; else delete c.cor; host.mudou('Cor do clarão'); }));
        break;
      case 'cartao':
        g.appendChild(E.el('p', 'es-dica', 'O cartão com a arte de quem solta (a do golpe, senão a do personagem) e o nome do golpe. Ponha sons, clarão e efeitos junto dele nas outras trilhas. Sem este clipe na entrada = sem cartão.'));
        g.appendChild(num(c, 'd', 'Tempo parado na tela (s)', 'O golpe pode trocar com "Tempo do cartão" nas propriedades dele', { passo: 0.1, min: 0.2 }));
        g.appendChild(sel(c, 'lado', 'Entra pela', [['', 'lado de quem solta'], ['esquerda', 'esquerda'], ['direita', 'direita']], null, ''));
        g.appendChild(sel(c, 'estilo', 'Jeito de entrar', [['', 'deslizando'], ['zoom', 'surgindo com zoom']], null, ''));
        g.appendChild(num(c, 'y', 'Altura na tela (px)', '250 = logo abaixo das barras; 720 = embaixo', { passo: 5, min: 0, max: 600, placeholder: '250' }));
        break;
      case 'corte': g.appendChild(E.el('p', 'es-dica', 'Neste instante a formação vira a cena do golpe (na entrada) ou a cena volta para a formação (na saída). Sem este clipe, o corte acontece no fim da linha. Num golpe comum ele não faz nada.')); break;
      case 'retrato':
        g.appendChild(num(c, 'd', 'Duração (s)', null, { passo: 0.1, min: 0.2 }));
        g.appendChild(sel(c, 'quem', 'De quem', [['', 'quem solta'], ['alvo', 'alvo']], null, ''));
        g.appendChild(sel(c, 'de', 'Entra pela', [['', 'lado do personagem'], ['esquerda', 'esquerda'], ['direita', 'direita']], null, ''));
        g.appendChild(E.campo('cor', 'Cor da faixa', c.cor || '#000000', (v) => { if (v && v !== '#000000') c.cor = v; else delete c.cor; host.mudou('Cor da faixa'); }, { dica: 'Faixa atrás da arte (preta = padrão, meio transparente)' }));
        break;
      case 'mensagem': g.appendChild(txt(c, 'texto', 'Texto')); g.appendChild(num(c, 'd', 'Duração (s)', null, { passo: 0.1 })); break;
      case 'camera': {
        g.appendChild(num(c, 'd', 'Tempo até chegar (s)', '0 = corte seco', { min: 0, passo: 0.05 }));
        g.appendChild(curvaSel(c, '📈 Curva do movimento'));
        g.appendChild(num(c, 'zoom', 'Zoom (×)', '1 = normal', { passo: 0.05, min: 0.5, max: 4 }));
        g.appendChild(sel(c, 'foco', 'Foco', [['centro', 'centro da tela'], ['atacante', 'quem solta'], ['alvo', 'alvo'], ['entre', 'entre os dois']], null, 'centro'));
        g.appendChild(num(c, 'dx', 'Ajuste X')); g.appendChild(num(c, 'dy', 'Ajuste Y'));
        g.appendChild(E.el('p', 'es-dica', 'A câmera volta ao normal sozinha no fim do golpe. Para voltar antes, ponha outro clipe de câmera com zoom 1.'));
        break;
      }
      case 'acao': {
        const prontos = [['', 'modelos…'], ['{"ki": 20}', 'Ganhar ki'], ['{"aplicar": "kaioken"}', 'Ativar buff'], ['{"removerBuff": "kaioken"}', 'Tirar buff'], ['{"transformar": "ssj"}', 'Transformar'], ['{"curar": {"fracao": 0.3}}', 'Curar'], ['{"atordoar": 1}', 'Atordoar alvo'], ['{"vozTipo": "dano"}', 'Voz do tipo'], ['{"objeto": {"id": "esfera", "fx": "genkidama", "escala": [0.2, 1.5], "tempo": 1, "dy": -40}}', 'Criar objeto'], ['{"lancarObjeto": {"id": "esfera", "tempo": 0.8, "acertos": [{"fracao": 1, "forca": "energia", "lanca": true}]}}', 'Lançar objeto']];
        g.appendChild(E.campo('select', 'Modelo', '', (v) => { if (v) { c.passo = JSON.parse(v); host.mudou('Ação'); } }, { lista: prontos }));
        this.acaoAmigavel(g, c, host);
        g.appendChild(E.campo('json', 'Passo (JSON)', c.passo, set(c, 'passo', 'Ação'), { linhas: 6 }));
        g.appendChild(E.el('p', 'es-dica', 'Qualquer passo de roteiro do motor: transformar, aplicar, removerBuff, ki, curar, atordoar, objeto, lancarObjeto, autoNocaute, vozTipo…'));
        break;
      }
    }
    if ((c.tipo === 'projetil' && !c.semAcerto) || (c.tipo === 'acao' && c.passo?.lancarObjeto)) this.previaDano(g, host, num);
    this.organizar(box, g, c, tr, host);
    const bts = E.el('div', 'es-props-bts');
    bts.append(E.botao('⧉ Duplicar', () => host.duplicar(), 'Ctrl+D'), E.botao('🗑 Apagar', () => host.remover(), 'Delete', 'es-bt-perigo'));
    box.appendChild(bts);
    const j = E.grupo('JSON do clipe', false);
    const limpo = Object.assign({}, c); delete limpo.id;
    j.appendChild(E.campo('json', 'Clipe', limpo, (v) => { if (v && typeof v === 'object') { Object.keys(c).forEach(k => { if (k !== 'id') delete c[k]; }); Object.assign(c, v); host.mudou('Editar JSON'); } }, { linhas: 6 }));
    box.appendChild(j);
  },

  previaDano(g, host, num) {
    g.appendChild(num(host.doc.golpe, 'poder', 'Potência do golpe', 'Vazio usa 1.', { passo: 0.1, min: 0, placeholder: '1' }));
    g.appendChild(FF.Estudio.el('p', 'es-dica', 'Vale para todos os clipes de dano deste golpe.'));
    const painel = FF.Estudio.el('div', 'es-dano-golpe');
    painel.dataset.danoGolpe = '';
    g.appendChild(painel);
    FF.EstudioFicha?.preencherDano(painel, host);
  },

  // 🎬 fase 5 (10/12): as cenas ligadas ao golpe aberto — entrada e saída do tipo dele (com quem solta) e o KO do alvo do
  // palco. Cada uma diz se usa a padrão ou uma própria e abre direto; "＋ Própria" começa pela padrão e, ao salvar, vira
  // a dele (antes era preciso achar a seção certa na lista, por tipo e por personagem).
  grupoCenas(g, host) {
    const E = FF.Estudio, k = E.grupo('🎬 Cenas deste golpe', false);
    const pid = host.cfg.atacante, nAtk = (host.defs[pid] || {}).nome || pid;
    const tipo = FF.Battle.categoria(Object.assign({}, g, { roteiro: [{ linha: host.doc.linha }] }));
    const NT = { normal: '👊 Normal', rush: '💥 Rush', supremo: '🔥 Supremo' };
    k.appendChild(E.el('p', 'es-dica', 'Tipo de cena deste golpe: ' + NT[tipo] + '. Toda luta toca a entrada antes do golpe e a saída depois; o KO toca quando o alvo cai.'));
    const linha = (rot, propria, abrir, criar, nomeProp) => {
      const ln = E.el('div', 'es-cena-ligada' + (propria ? ' propria' : ''));
      ln.appendChild(E.el('span', 'es-cena-rot', rot));
      ln.appendChild(E.el('span', 'es-cena-estado', propria ? '✎ própria de ' + nomeProp : 'usa a padrão'));
      ln.appendChild(E.botao('Abrir', () => host.confirmarTroca ? host.confirmarTroca(abrir) : abrir(), propria ? 'Abre a cena própria' : 'Abre a cena padrão (vale para todos)'));
      if (!propria && criar) ln.appendChild(E.botao('＋ Própria', () => host.confirmarTroca ? host.confirmarTroca(criar) : criar(), 'Começa pela padrão; ao salvar, vira a cena só de ' + nomeProp));
      return ln;
    };
    ['entrada', 'saida'].forEach(qual => {
      const prop = FF.CenaGolpe.temPropria(qual, tipo, pid);
      k.appendChild(linha((qual === 'entrada' ? 'Entrada' : 'Saída') + ' · ' + NT[tipo], prop,
        () => host.abrirCena(qual, tipo, prop ? pid : 'padrao'), () => host.abrirCena(qual, tipo, pid), nAtk));
    });
    const alvo = host.cfg.alvo, nAlvo = (host.defs[alvo] || {}).nome || alvo;
    if (alvo && FF.KO) {
      const prop = FF.KO.temPropria(alvo);
      k.appendChild(linha('💀 KO de ' + nAlvo, prop, () => host.abrirKO(prop ? alvo : 'padrao'), () => host.abrirKO(alvo), nAlvo));
    }
    return k;
  },

  // 🧩 fase 4 (10/12): o inspetor montado pelo esquema (js/estudio/esquema.js). Cada campo do clipe vai para o grupo fixo
  // dele (⏱ Tempo, 📍 Onde, ◐ Aparência, ⚖ Regras; o conteúdo fica no topo); no modo simples os avançados se escondem e
  // o topo conta os que estão personalizados. Em cima: a família, o "jeito" (outro tipo da mesma família, só os que a
  // trilha aceita) e, nos Marcos, a frase do que acontece na luta.
  ROTULO_K: { 'Preso em': 'em', '🛡 Se o último golpe for defendido': 'seDefender', '↔ Não espelhar do outro lado': 'naoEspelhar',
    '↥ Começar reto': 'reto', '⇋ Espelhar': 'flip', '↗ Girar seguindo o caminho': 'girarCaminho', '📍 Ficar junto do lutador (sem diagonal)': 'junto',
    '📱 Na tela larga': 'largaEsticar', 'Suave': 'suave' },
  modoInspetor() { return (FF.Estudio.rascunho && FF.Estudio.rascunho.ler('inspetor_modo')) || 'simples'; },
  organizar(box, g, c, tr, host) {
    const E = FF.Estudio, S = FF.EsquemaClipes;
    if (!S || !g) return;
    // campos criados direto (sem os atalhos num/chk/sel): reconhece pelo rótulo
    g.parentNode && box.querySelectorAll('label.es-campo:not([data-k])').forEach(el => {
      const r = el.querySelector('.es-rot'), k = r && this.ROTULO_K[r.textContent.trim()];
      if (k && !el.closest('.es-grupo-acerto-chegar')) el.dataset.k = k;
    });
    const simples = this.modoInspetor() === 'simples';
    const secoes = {};
    const secao = (id) => secoes[id] || (secoes[id] = E.grupo(S.NOMES_GRUPO[id], true));
    let escondidos = 0, personalizados = 0;
    const vistos = new Set(), esvaziados = new Set();
    [...box.querySelectorAll('[data-k]')].forEach(el => {
      const k = el.dataset.k;
      if (vistos.has(el)) return; vistos.add(el);
      const dono = el.closest('details'); if (dono && dono !== g) esvaziados.add(dono);
      const info = S.campo(c.tipo, k);
      if (info.grupo) secao(info.grupo).appendChild(el);
      if (simples && !info.simples) { el.classList.add('es-avancado'); el.hidden = true; escondidos++; if (S.personalizado(c, k)) personalizados++; }
    });
    // subgrupos antigos que ficaram vazios saem
    [...esvaziados].forEach(d => {
      if (d === g || Object.values(secoes).includes(d)) return;
      const CTL = 'input,select,button,canvas,textarea';
      const temAlgo = [...d.children].some(ch => ch.tagName !== 'SUMMARY' && (ch.matches(CTL) || !!ch.querySelector(CTL)));
      if (!temAlgo) d.remove();
    });
    // ordem: conteúdo, Tempo, Onde, Aparência (+ 🎨 Cor e 🖊 Contorno), Regras, o resto
    let depois = g;
    const poe = (el) => { if (!el) return; depois.after(el); depois = el; };
    S.ORDEM_GRUPO.forEach(id => {
      if (!secoes[id]) return;
      poe(secoes[id]);
      if (id === 'aparencia') [...box.children].filter(d => d.tagName === 'DETAILS' && /^(🎨|🖊)/.test((d.querySelector('summary') || {}).textContent || '')).forEach(poe);
    });
    // seção só com campos escondidos: some (no modo simples)
    Object.values(secoes).forEach(sx => { if (![...sx.querySelectorAll('[data-k]')].some(el => !el.hidden)) sx.hidden = true; });
    // topo: família + jeito + modo simples/completo + ajustes escondidos
    const fam = S.familiaDe[c.tipo];
    const topo = E.el('div', 'es-insp-topo');
    if (fam) {
      const ch = E.el('span', 'es-insp-familia', fam.ic + ' ' + fam.nome);
      ch.title = 'Família do clipe: ' + Object.values(fam.tipos).join(', ');
      topo.appendChild(ch);
      const jj = S.jeitos(c, tr && tr.tipo);
      if (jj.length > 1) {
        const selJ = document.createElement('select'); selJ.className = 'es-insp-jeito'; selJ.title = 'Jeito: troca por outro tipo da mesma família, guardando tempo e o que servir';
        jj.forEach(([t, nome]) => { const o = document.createElement('option'); o.value = t; o.textContent = nome; if (t === c.tipo) o.selected = true; selJ.appendChild(o); });
        selJ.onchange = () => { S.trocarJeito(c, selJ.value); host.mudou('Jeito: ' + selJ.options[selJ.selectedIndex].textContent); host.renderProps(); host.tl && host.tl.render && host.tl.render(); };
        topo.appendChild(selJ);
      } else topo.appendChild(E.el('span', 'es-insp-jeito-fixo', (fam.tipos[c.tipo] || c.tipo)));
    }
    const modo = E.el('div', 'es-insp-modo');
    [['simples', 'Simples'], ['completo', 'Completo']].forEach(([v, rot]) => {
      const b = E.botao(rot, () => { E.rascunho.gravar('inspetor_modo', v); host.renderProps(); }, v === 'simples' ? 'Mostra só os campos de sempre (animação, tempo, onde, tamanho)' : 'Mostra todos os campos');
      if ((simples ? 'simples' : 'completo') === v) b.classList.add('on');
      modo.appendChild(b);
    });
    topo.appendChild(modo);
    g.insertBefore(topo, g.querySelector('summary') ? g.querySelector('summary').nextSibling : g.firstChild);
    if (simples && escondidos) {
      const aj = E.el('button', 'es-insp-ajustes');
      aj.type = 'button';
      aj.textContent = personalizados ? '⚙ ' + personalizados + (personalizados === 1 ? ' ajuste personalizado' : ' ajustes personalizados') + ' escondido' + (personalizados === 1 ? '' : 's') + ' · mostrar'
        : '⚙ ' + escondidos + (escondidos === 1 ? ' campo avançado' : ' campos avançados') + ' · mostrar';
      aj.title = 'Campos fora do modo simples' + (personalizados ? ' — ' + personalizados + ' com valor mudado' : '');
      if (personalizados) aj.classList.add('com-ajustes');
      aj.onclick = () => { E.rascunho.gravar('inspetor_modo', 'completo'); host.renderProps(); };
      topo.after(aj);
    }
    // ◆ Marcos: a regra da luta em português
    const fr = S.frase(c, host);
    if (fr) { const p = E.el('p', 'es-frase-marco', fr); (g.querySelector('.es-insp-ajustes') || topo).after(p); }
  },

  // ✸ rajada de hits: vários hits num clipe só (FF.Linha.temposRajada); defendida = nenhum hit no contador
  camposRajada(g, c, num, chk, sel, host) {
    const E = FF.Estudio, raj = +c.hits > 1 || c.ritmo === 'animacao';
    const caixa = E.el('div', 'es-rajada');
    caixa.appendChild(E.campo('numero', 'Hits', c.hits || 1, (v, vivo) => {
      const n = Math.max(1, Math.round(+v || 1));
      if (n > 1) { c.hits = n; if (!(c.d > 0)) c.d = Math.round(0.08 * (n - 1) * 1000) / 1000; } else { delete c.hits; if (c.ritmo !== 'animacao') delete c.d; }
      host.mudou('Hits', vivo); if (!vivo) host.renderProps();
    }, { min: 1, max: 99, passo: 1, dica: 'Quantos hits este acerto dá (1 = normal). Os hits caem dentro da barra na trilha — estique a borda direita para mudar o tempo.' }));
    if (raj) {
      caixa.appendChild(num(c, 'd', 'Duração dos hits (s)', 'Do 1º ao último hit (a barra na trilha)', { passo: 0.05, min: 0 }));
      caixa.appendChild(E.campo('select', 'Ritmo', c.ritmo || 'igual', (v) => { if (v === 'animacao') { c.ritmo = 'animacao'; if (!(c.d > 0)) c.d = 0.6; } else delete c.ritmo; host.mudou('Ritmo dos hits'); host.renderProps(); },
        { lista: [['igual', '⏱ Espaçados por igual'], ['animacao', '🎬 No ritmo da animação']], dica: 'No ritmo da animação: um hit cada vez que a animação de quem solta (debaixo da barra) chega no quadro do golpe — os socos e os hits batem juntos' }));
      if (c.ritmo === 'animacao') {
        const R = FF.Linha.animDaRajada(c, host.doc.linha, host.palco._b ? host.palco._b.atk : null);
        if (R) {
          const auto = FF.Linha.quadroDoGolpe(R.a);
          caixa.appendChild(E.campo('numero', 'Quadro do golpe', c.quadroHit != null ? c.quadroHit + 1 : '', (v, vivo) => { if (v == null || v === '') delete c.quadroHit; else c.quadroHit = Math.max(0, Math.min(R.a.frames.length - 1, Math.round(+v) - 1)); host.mudou('Quadro do golpe', vivo); },
            { min: 1, max: R.a.frames.length, passo: 1, dica: 'Em qual quadro da animação "' + R.nome + '" o golpe encosta (1 a ' + R.a.frames.length + '). Vazio = automático (quadro ' + (auto + 1) + ', o que vai mais para a frente).' }));
        } else caixa.appendChild(E.el('p', 'es-dica', '⚠ Nenhuma animação de quem solta debaixo desta barra — ponha um clipe de animação (ex.: socos rápidos) na trilha "Quem solta" no mesmo tempo, ou use "Espaçados por igual".'));
      }
      caixa.appendChild(E.campo('check', 'Explosão e som em todo hit', c.fxTodos !== false, (v) => { if (v) delete c.fxTodos; else c.fxTodos = false; host.mudou('Explosão em todo hit'); }, { dica: 'Desmarcado: só o último hit solta a explosão e o som' }));

    }
    g.appendChild(caixa);
  },

  camposAcerto(g, c, num, chk, sel, host, completo) {
    const E = FF.Estudio;
    if (completo) this.camposRajada(g, c, num, chk, sel, host);
    g.appendChild(num(c, 'fracao', 'Fração deste clipe', +c.hits > 1 || c.ritmo === 'animacao' ? 'A fração total deste clipe se divide entre os hits da rajada.' : 'Parcela da potência do golpe usada neste clipe.', { passo: 0.05, min: 0 }));
    if (completo) this.previaDano(g, host, num);
    g.appendChild(sel(c, 'forca', 'Força', this.FORCAS, 'Muda o impacto, o som e o tremor', 'leve'));
    g.appendChild(chk(c, 'lanca', 'Lança o alvo'));
    g.appendChild(num(c, 'empurrao', 'Empurrão', 'Força do empurrão (ex.: 300)'));
    // Os campos caros (sons, miniaturas) só existem ao expandir o grupo.
    const detalhes = (nome, montar) => {
      const estados = host.secoesAcerto || (host.secoesAcerto = new Set());
      const secao = E.grupoPreguica(nome, estados.has(nome), montar);
      secao.addEventListener('toggle', () => {
        if (secao.isConnected) { if (secao.open) estados.add(nome); else estados.delete(nome); }
      });
      g.appendChild(secao);
    };
    detalhes('Explosão e posição', grupo => {
      grupo.appendChild(this.campoEfeito(c, 'fx', 'Explosão', host, true));
      if (c.lanca && (c.forca === 'forte' || c.forca === 'energia')) grupo.appendChild(E.campo('check', 'Explosão extra no golpe final', c.fxExtra != null ? !!c.fxExtra : !c.fx, (v) => { if (v === !c.fx) delete c.fxExtra; else c.fxExtra = !!v; host.mudou('Explosão extra'); },
        { dica: 'A explosão automática a mais quando o golpe lança o alvo (laranja na energia, impacto grande no forte). Já vem desligada quando você escolhe uma explosão no acerto.' }));
      grupo.appendChild(num(c, 'dx', 'Explosão X', 'A partir do peito do alvo; + = para longe de quem bate'));
      grupo.appendChild(num(c, 'dy', 'Explosão Y'));
      grupo.appendChild(num(c, 'fxEscala', 'Tamanho explosão', null, { passo: 0.05 }));
    });
    detalhes('Som e volume', grupo => {
      grupo.appendChild(E.campo('som', 'Som do acerto', c.som, (v) => { if (v) c.som = v; else delete c.som; host.mudou('Som do acerto'); }, { dica: 'Vazio = som automático pela força. Vários separados por vírgula = sorteia um.' }));
      grupo.appendChild(E.campo('volume', 'Volume do acerto', c.volSom, (v) => { if (v == null) delete c.volSom; else c.volSom = v; host.mudou('Volume do acerto', true); }, { ouvir: () => c.som || { leve: 'hit_small-a', media: 'hit_midle-a', forte: 'hit_large-a', energia: 'hit_kidan' }[c.forca || 'leve'], dica: '100% = normal · 0% = mudo · até 200%' }));
    });
    if (completo) g.appendChild(E.campo('select', 'Anel', c.anel === true ? 'novo' : c.anel === false ? 'mesmo' : '', (v) => { if (v === 'novo') c.anel = true; else if (v === 'mesmo') c.anel = false; else delete c.anel; host.mudou('Anel'); },
      { lista: [['', 'automático'], ['novo', 'abre um anel novo'], ['mesmo', 'usa o anel anterior']], dica: 'Anel de guarda (inimigo atacando) ou crítico (herói atacando)' }));
  },

  titulo(c) {
    return { anim: '🎬 Animação', mover: '➡ Movimento', caminho: '〰 Caminho', teleporte: '⚡ Teleporte', visivel: '👁 Aparecer/sumir', vaporizar: '💨 Vaporizar', escurecer: '🌑 Escurecer', linhas: '💨 Linhas de velocidade', anuncio: '🎌 Anúncio do golpe', faixa: '🎌 Faixa com o nome', efeito: '✺ Efeito visual', projetil: '➶ Projétil', camada: '▣ Camada livre', cutscene: '🎞 Cutscene', som: '♪ Som', voz: '🗣 Voz', acerto: '✸ Acerto', tremer: '〰 Tremor', flash: '✦ Flash / clarão', corte: '✂ Corte para a cena', cartao: '🪪 Cartão de ataque', retrato: '🖼 Retrato', mensagem: '💬 Mensagem', camera: '🎥 Câmera', acao: '⚙ Ação' }[c.tipo] || c.tipo;
  },

  trilha(tr, host, txt) {
    const E = FF.Estudio;
    const g = E.grupo('Trilha: ' + (tr.nome || tr.tipo));
    g.appendChild(txt(tr, 'nome', 'Nome'));
    if (tr.tipo === 'lutador') {
      const lista = [['atacante', 'quem solta'], ['alvo', 'alvo']].concat(host.personagens().map(p => [p, ((host.cfg && (host.cfg.aliadosAlvo || []).includes(p)) ? 'aliado do alvo: ' : 'parceiro: ') + p]));
      g.appendChild(E.campo('select', 'Lutador', tr.quem || 'atacante', (v) => { tr.quem = v; host.mudou('Lutador da trilha'); }, { lista, dica: 'Parceiro = Sparking Combo (o parceiro precisa estar no time; escolha em "Parceiro" no painel da esquerda)' }));
    }
    g.appendChild(E.campo('check', 'Desligada', tr.oculta, (v) => { if (v) tr.oculta = true; else delete tr.oculta; host.mudou('Desligar trilha'); }));
    if (!['atacante', 'alvo'].includes(tr.id)) g.appendChild(E.botao('🗑 Apagar trilha', () => host.removerTrilha(tr.id), null, 'es-bt-perigo'));
    return g;
  },

  golpe(host, num, chk, txt, sel) {
    // os grupos do golpe começam sempre fechados (pedido do usuário); o que ele abrir fica aberto até recarregar
    const fechado = (chave, titulo) => {
      const abertos = host.gruposGolpe || (host.gruposGolpe = new Set());
      const d = E.grupo(titulo, abertos.has(chave));
      d.addEventListener('toggle', () => { if (d.isConnected) { if (d.open) abertos.add(chave); else abertos.delete(chave); } });
      return d;
    };
    host._grupoFechado = fechado;
    const E = FF.Estudio;
    const g = host.doc.golpe;
    const box = E.el('div');
    const oc = host.doc.origem;
    if (oc.tipo === 'cena') {   // 🎬 entrada / saída da cena do golpe
      const nomesT = { normal: '👊 Normal', rush: '💥 Rush', supremo: '🔥 Supremo' };
      const k = E.grupo(oc.qual === 'saida' ? '🎬 Saída da cena' : '🎬 Entrada da cena');
      k.appendChild(E.el('p', 'es-dica', (oc.qual === 'saida'
        ? 'Toca no fim de todo golpe <b>' + nomesT[oc.tipoCena] + '</b>, quando a cena volta para a formação.'
        : 'Toca no começo de todo golpe <b>' + nomesT[oc.tipoCena] + '</b>, antes do golpe em si.') +
        ' Trilha <b>Tela</b>: ✂ <b>Corte para a cena</b> (o instante da troca; sem ele, a troca é no fim), ✦ Clarão (com cor), 🖼 Retrato, 🌑 Escurecer, 💨 Linhas, 🎌 Anúncio do golpe (Cartão, Recorte + nome ou Só nome), 🎥 Câmera. ' +
        (oc.id === 'padrao' ? 'Esta é a padrão: vale para todos que não têm uma própria.' : 'Esta é a própria deste personagem.') + ' Sem nenhum clipe = corte seco.'));
      box.appendChild(k);
    } else if (oc.tipo === 'sparking') {   // ⚡ entrada no Sparking
      const k = E.grupo('⚡ Entrada no Sparking');
      k.appendChild(E.el('p', 'es-dica', 'Toca quando a Fúria de alguém enche, logo depois do golpe que encheu. Trilha <b>Quem solta</b> = quem entrou no Sparking (power-up, pose, voz…). ' +
        (oc.id === 'padrao' ? 'Esta é a padrão: vale para todos que não têm uma própria.' : 'Esta é a própria deste personagem.') +
        ' A aura e a pose enquanto dura ficam em Personagens → ⚡ Sparking. Sem nenhum clipe = sem cena.'));
      box.appendChild(k);
    } else if (host.doc.origem.tipo === 'trecho') {   // 🧩 pedaço reutilizável
      const k = E.grupo('🧩 Pedaço reutilizável');
      k.appendChild(E.campo('texto', 'Nome', host.doc.golpe.nome, (v) => { host.doc.golpe.nome = v || 'Pedaço'; host.mudou('Nome do pedaço'); }));
      k.appendChild(E.el('p', 'es-dica', 'Os clipes daqui entram nos golpes que usam este pedaço, a partir do instante do clipe 🧩. Usado em ' + (host.usosTrecho ? host.usosTrecho(host.doc.origem.id) : '?') + ' golpe(s). O palco mostra o pedaço sozinho, com o personagem do palco.'));
      box.appendChild(k);
    } else if (host.doc.origem.tipo === 'ko') {   // cena de KO: não tem nome, custo nem poder
      const k = E.grupo('💀 Cena de KO');
      k.appendChild(E.el('p', 'es-dica', 'Toca quando a vida de alguém chega a zero, junto com o golpe que derrubou. Trilha <b>Alvo</b> = quem caiu (use as animações "lancado" e "caido", empurrão, efeitos "peito/pés do alvo"); trilha <b>Quem solta</b> = quem deu o golpe final. ' +
        (host.doc.origem.id === 'padrao' ? 'Esta é a padrão: vale para todo mundo que não tem cena própria.' : 'Esta é a cena própria deste personagem; os outros continuam com a padrão.') +
        ' Acertos não valem aqui. O "congelamento" do golpe final continua automático.'));
      box.appendChild(k);
    } else {
    const a = fechado('golpe', '⚔ Golpe');
    a.appendChild(txt(g, 'nome', 'Nome'));
    a.appendChild(E.campo('area', 'Descrição', g.descricao, (v) => { if (v) g.descricao = v; else delete g.descricao; host.mudou('Descrição'); }, { linhas: 2 }));
    {
      // afinidade explícita (fraqueza/escudo) separada da coreografia: sem valor, mostra o tipo inferido do roteiro
      const inf = FF.Battle.tipoGolpe(Object.assign({}, g, { tipo: null, roteiro: [{ linha: host.doc.linha }] }));
      const nInf = { corpo: '👊 corpo', energia: '🔥 energia' }[inf] || 'nenhuma (não tira escudo)';
      a.appendChild(sel(g, 'tipo', 'Afinidade', [['', 'Automática — agora: ' + nInf], ['corpo', '👊 Corpo (fixa)'], ['energia', '🔥 Energia (fixa)'], ['suporte', '✨ Suporte'], ['transformacao', '⚡ Transformação']],
        'Decide fraqueza e escudo (e o ícone do menu). "Automática" é inferida do roteiro: projétil/raio = Energia, avanço = Corpo. Fixe aqui para que mexer na coreografia não mude a regra de combate.', ''));
    }
    a.appendChild(num(g, 'custoKi', 'Custo de ki', null, { min: 0, passo: 1 }));
    {
      // 082: iniciativa explícita (regra de combate) — sem valor, a automática (supremo, transformação, carregar, corpo)
      const auto = FF.Battle.velGolpe(Object.assign({}, g, { velocidade: undefined, roteiro: [{ linha: host.doc.linha }] }));
      const v = typeof g.velocidade === 'number' ? String(g.velocidade) : (g.velocidade || '');
      a.appendChild(E.campo('select', 'Iniciativa', v, (x) => { if (x === '') delete g.velocidade; else if (x === 'rapido' || x === 'lento') g.velocidade = x; else g.velocidade = +x; host.mudou('Iniciativa'); host.renderProps(); },
        { lista: [['', 'Automática — agora ' + (auto > 0 ? '+' : '') + auto], ['rapido', '▲ Rápido (+25)'], ['10', '▲ Um pouco (+10)'], ['0', 'Neutra (0)'], ['-15', '▼ Um pouco (−15)'], ['lento', '▼ Lento (−25)'], ['-40', '▼ Muito (−40)']],
          dica: 'Quanto o golpe adianta ou atrasa quem o usou na PRÓXIMA rodada. "Automática" vem do tipo do golpe; fixe aqui para que mudar a coreografia ou o nome não mude a regra.' }));
    }
    a.appendChild(E.campo('check', 'Supremo (Fúria cheia)', !!g.supremo, (v) => {
      if (v) g.supremo = true; else delete g.supremo;
      host.mudou('Supremo'); host.renderProps();
    }));
    {
      const auto = FF.Battle.categoria(Object.assign({}, g, { categoria: null, roteiro: [{ linha: host.doc.linha }] }));
      const nomes = { normal: '👊 Normal', rush: '💥 Rush', supremo: '🔥 Supremo' };
      a.appendChild(E.campo('select', 'Tipo de cena', g.categoria || '', (v) => { if (v) g.categoria = v; else delete g.categoria; host.mudou('Tipo de cena'); host.renderProps(); },
        { lista: [['', 'Automático: ' + nomes[auto]], ['normal', '👊 Normal — corte rápido'], ['rush', '💥 Rush — corte com flash'], ['supremo', '🔥 Supremo — corte com flash']],
          dica: 'Todo golpe que acerta alguém corta para uma cena só com quem ataca e o alvo, sempre no mesmo palco (o que você vê aqui) — o que você monta é o que aparece na luta, em qualquer fileira. O tipo muda só a entrada (Normal = corte seco; Rush e Supremo = flash) e a opção "Só supremos" do jogador.' }));
    }
    box.appendChild(a);
    if (['golpe', 'habilidade', 'novo'].includes(host.doc.origem.tipo)) box.appendChild(this.grupoCenas(g, host));
    if (FF.EstudioFicha) { box.appendChild(FF.EstudioFicha.grupo(g, host)); box.appendChild(FF.EstudioFicha.diagnostico(g, host)); }
    // 🪪 cartão de ataque: arte própria deste golpe (sem ela: a da forma / do personagem / a do Z Legends 3)
    if (FF.EstudioArte && FF.Cartao) {
      const k = fechado('cartao', '🎌 Arte e som do anúncio');
      const pid = host.cfg.atacante, def = host.defs[pid], fid = host.cfg.forma;
      const her = FF.Cartao.arte(def, fid, null);
      k.appendChild(E.botao('Editar anúncio na entrada', () => host.editarAnuncioDaEntrada()));
      k.appendChild(E.el('div', 'es-sub', 'Arte para o estilo Cartão'));
      k.appendChild(FF.EstudioArte.painel({ def, formId: fid, texto: g.nome, atual: g.arte || null, herdadaArte: her, chave: pid + '_' + (host.doc.origem.id || 'golpe'),
        titulo: '🪪 Arte do cartão — ' + (g.nome || 'golpe'),
        herdada: her ? 'Sem arte própria: usa a arte padrão do personagem (aba Personagens).' : 'Sem arte própria: usa a arte do Z Legends 3. Importe uma para este golpe, ou uma padrão do personagem na aba Personagens.',
        aoSalvar: (arte) => { if (arte) g.arte = arte; else delete g.arte; host.mudou('Arte do cartão'); host.renderProps(); } }));
      k.appendChild(E.campo('som', '♪ Som do anúncio', g.somCartao || '', (v) => { if (v) g.somCartao = v; else delete g.somCartao; host.mudou('Som do anúncio'); },
        { dica: 'Toca junto do clipe Anúncio do golpe. Separe vários sons por vírgula para sortear.' }));
      if (g.supremo || g.categoria === 'supremo') {
        k.appendChild(E.el('div', 'es-sub', 'Imagem junto ao nome do supremo'));
        k.appendChild(E.el('p', 'es-dica', 'A imagem aparece no estilo Recorte + nome. Sem imagem própria, usa a da aba Personagens.'));
        k.appendChild(FF.EstudioArte.painelSupremo({
          atual: g.recorteSupremo,
          herdada: FF.Cartao.recorte(def, fid),
          chave: pid + '_' + (host.doc.origem.id || 'golpe'),
          texto: g.nome, palco: host.cv,
          aoSalvar: (arte) => {
            if (arte) g.recorteSupremo = arte; else delete g.recorteSupremo;
            host.mudou('Imagem do supremo'); host.renderProps();
          },
        }));
      }
      box.appendChild(k);
    }
    }
    const L = host.doc.linha;
    const d = fechado('duracao', '⏱ Duração');
    const row = E.campo('numero', 'Fim da linha (s)', L.duracao, (v) => { if (v > 0) { L.duracao = v; L.duracaoManual = true; host.mudou('Duração'); } }, { passo: 0.05, min: 0.1 });
    d.appendChild(row);
    d.appendChild(E.campo('check', 'Automática', !L.duracaoManual, (v) => { if (v) { delete L.duracaoManual; host.autoDuracao(); } else L.duracaoManual = true; host.mudou('Duração automática'); }, { dica: 'Termina 0,1 s depois do último clipe' }));
    box.appendChild(d);
    const r = fechado('regras', '🔒 Regras');
    if (['ko', 'cena', 'sparking'].includes(host.doc.origem.tipo)) r.style.display = 'none';
    r.appendChild(E.el('p', 'es-dica', 'mostrar/esconder: {"buff": "kaioken"} ou {"forma": "ssj"}. requer: {"parceiro": {"id": "piccolo", "ki": 30}} para Sparking Combo, {"semBuff": "kaioken"}.'));
    ['mostrar', 'esconder', 'requer'].forEach(k => r.appendChild(E.campo('json', k, g[k], (v) => { if (v === undefined) delete g[k]; else g[k] = v; host.mudou('Regra ' + k); }, { linhas: 2 })));
    box.appendChild(r);
    const dicas = fechado('dicas', '💡 Dicas');
    dicas.appendChild(E.el('div', 'es-dica', '<p>Espaço: tocar/pausar · ← →: quadro a quadro (Shift = 10) · Home/End · Del: apagar clipe · Ctrl+D: duplicar · Ctrl+C/V: copiar/colar · Ctrl+Z/Y: desfazer/refazer · Ctrl+S: salvar.</p><p>Escolha um clipe para ver e mudar tudo dele. Clique no palco para escolher o que está lá.</p>'));
    box.appendChild(dicas);
    return box;
  },

  // ---------- cor: círculo cromático com o NOME de cada cor (pedido do usuário, que é daltônico) ----------
  CORES: [[0, 'Vermelho'], [15, 'Vermelho-alaranjado'], [28, 'Laranja'], [42, 'Amarelo-ouro'], [54, 'Amarelo'], [70, 'Verde-limão'], [95, 'Verde'],
    [140, 'Verde-esmeralda'], [165, 'Verde-água'], [180, 'Ciano'], [198, 'Azul-claro'], [218, 'Azul'], [240, 'Anil'], [262, 'Roxo'],
    [282, 'Violeta'], [300, 'Magenta'], [320, 'Rosa'], [342, 'Vermelho-rosado']],
  PRINCIPAIS: [[0, 'Vermelho'], [28, 'Laranja'], [54, 'Amarelo'], [110, 'Verde'], [180, 'Ciano'], [218, 'Azul'], [265, 'Roxo'], [320, 'Rosa']],
  nomeCor(h) { h = ((h % 360) + 360) % 360; let n = this.CORES[0][1]; for (const [a, nome] of this.CORES) if (h >= a) n = nome; return n; },
  rodaCores(c, host) {
    const E = FF.Estudio;
    const g = E.grupo('🎨 Cor', true);
    const NOMES = { efeito: 'o efeito', projetil: 'o projétil', raio: 'o raio', camada: 'a camada' }, oQue = NOMES[c.tipo] || 'o desenho';
    // modo: brilho (centro branco, borda na cor — energia), tingir (pinta por igual), matiz (o antigo: só gira as cores;
    // não pinta efeito cinza). Clipe antigo com cor e sem modo = matiz (FF.Pintura).
    const modoAtual = () => c.corModo || (c.cor != null ? 'matiz' : 'brilho');
    g.appendChild(E.campo('select', 'Jeito de pintar', modoAtual(), (v) => { c.corModo = v; host.mudou('Jeito de pintar'); },
      { lista: [['brilho', '✨ Brilho (miolo branco, borda na cor) — energia'], ['tingir', '🖌 Tingir por igual — fumaça, poeira, faísca'], ['matiz', '🔄 Trocar o matiz (só sprites já coloridos)']],
        dica: 'Os efeitos do Beyond Jump vêm em cinza: use Brilho ou Tingir. "Trocar o matiz" gira as cores de um sprite colorido (era o único jeito antes).' }));
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 260; cv.className = 'es-roda-cor';
    const info = E.el('div', 'es-roda-info');
    const R0 = 62, R1 = 92, C = 130;
    const desenhar = () => {
      const x = cv.getContext('2d');
      x.clearRect(0, 0, 260, 260);
      for (let a = 0; a < 360; a += 1) {   // anel (vermelho no topo, sentido horário)
        const r0 = (a - 90 - 0.6) * Math.PI / 180, r1 = (a - 90 + 0.6) * Math.PI / 180;
        x.beginPath(); x.arc(C, C, R1, r0, r1); x.arc(C, C, R0, r1, r0, true); x.closePath();
        x.fillStyle = 'hsl(' + a + ',90%,55%)'; x.fill();
      }
      // nomes das cores principais em volta, com um tracinho
      x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const [a, nome] of this.PRINCIPAIS) {
        const r = (a - 90) * Math.PI / 180;
        x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(C + Math.cos(r) * (R1 + 1), C + Math.sin(r) * (R1 + 1)); x.lineTo(C + Math.cos(r) * (R1 + 7), C + Math.sin(r) * (R1 + 7)); x.stroke();
        x.fillStyle = '#e8e0ff'; x.fillText(nome, C + Math.cos(r) * (R1 + 22), C + Math.sin(r) * (R1 + 16));
      }
      if (c.cor != null) {
        const r = (c.cor - 90) * Math.PI / 180, mx = C + Math.cos(r) * (R0 + R1) / 2, my = C + Math.sin(r) * (R0 + R1) / 2;
        x.lineWidth = 3; x.strokeStyle = '#000'; x.beginPath(); x.arc(mx, my, 11, 0, Math.PI * 2); x.stroke();
        x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.arc(mx, my, 8, 0, Math.PI * 2); x.stroke();
        x.fillStyle = 'hsl(' + c.cor + ',' + (c.corSat != null ? c.corSat : 90) + '%,' + (c.corLuz != null ? c.corLuz : 55) + '%)'; x.beginPath(); x.arc(C, C, R0 - 14, 0, Math.PI * 2); x.fill();
        x.fillStyle = (c.corLuz != null && c.corLuz < 40) ? '#fff' : '#000'; x.font = 'bold 12px sans-serif'; x.fillText(this.nomeCor(c.cor), C, C - 6); x.font = '11px monospace'; x.fillText(Math.round(c.cor) + '°', C, C + 10);
      } else { x.fillStyle = '#e8e0ff'; x.font = '12px sans-serif'; x.fillText('cor original', C, C); }
      info.textContent = c.cor != null ? 'Cor escolhida: ' + this.nomeCor(c.cor) + ' (' + Math.round(c.cor) + '°)' : 'Sem cor: ' + oQue + ' fica com as cores do sprite (ou a cor padrão da animação, se ela tiver).';
    };
    const aplicar = (h, juntar) => { if (c.cor == null && !c.corModo) c.corModo = 'brilho'; c.cor = Math.round(((h % 360) + 360) % 360); desenhar(); host.mudou('Cor', juntar); };
    const peloMouse = (e, juntar) => {
      const r = cv.getBoundingClientRect(), k = cv.width / r.width;
      const x = (e.clientX - r.left) * k - C, y = (e.clientY - r.top) * k - C;
      if (Math.hypot(x, y) < R0 - 18 || Math.hypot(x, y) > R1 + 30) return false;
      aplicar(Math.atan2(y, x) * 180 / Math.PI + 90, juntar); return true;
    };
    let arrastando = false;
    cv.addEventListener('pointerdown', (e) => { if (peloMouse(e, false)) { arrastando = true; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', (e) => {
      if (arrastando) return peloMouse(e, true);
      const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = (e.clientX - r.left) * k - C, y = (e.clientY - r.top) * k - C, d = Math.hypot(x, y);
      cv.title = d >= R0 - 18 && d <= R1 + 30 ? this.nomeCor(Math.atan2(y, x) * 180 / Math.PI + 90) : '';
    });
    const soltar = () => { arrastando = false; };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    g.appendChild(cv);
    g.appendChild(info);
    // botões com o nome escrito (não depende de enxergar a cor)
    const bts = E.el('div', 'es-cores-nomes');
    this.PRINCIPAIS.forEach(([h, nome]) => {
      const b = E.botao(nome, () => aplicar(h), 'Pintar de ' + nome.toLowerCase());
      const am = document.createElement('span'); am.className = 'es-cor-amostra'; am.style.background = 'hsl(' + h + ',90%,55%)';
      b.prepend(am); bts.appendChild(b);
    });
    const fx = [];
    // marrons (laranja escuro e menos saturado)
    [['Marrom', 26, 32, 70], ['Marrom-escuro', 20, 20, 60], ['Bege', 34, 62, 55]].forEach(([nome, h, luz, sat]) => {
      const b = E.botao(nome, () => { c.corLuz = luz; c.corSat = sat; aplicar(h); fx.forEach(f => f()); }, 'Pintar de ' + nome.toLowerCase() + ' (cor + claro/escuro + saturação)');
      const am = document.createElement('span'); am.className = 'es-cor-amostra'; am.style.background = 'hsl(' + h + ',' + sat + '%,' + luz + '%)';
      b.prepend(am); bts.appendChild(b);
    });
    g.appendChild(bts);
    // controles deslizantes: intensidade, claro/escuro, saturação, mais sólido (FF.Pintura)
    const faixa = (campo, rotulo, min, max, passo, padrao, dica, fmt) => {
      const row = E.el('label', 'es-campo es-cor-faixa'); row.title = dica;
      const nome = E.el('span', null, rotulo), inp = document.createElement('input'), val = E.el('small', 'es-cor-val');
      inp.type = 'range'; inp.min = min; inp.max = max; inp.step = passo;
      const ler = () => { const v = c[campo] != null ? c[campo] : padrao; inp.value = v; val.textContent = fmt ? fmt(v) : v; };
      inp.addEventListener('input', () => { const v = +inp.value; if (v === padrao) delete c[campo]; else c[campo] = v; if (c.cor == null) { c.cor = 0; c.corModo = c.corModo || 'brilho'; } val.textContent = fmt ? fmt(v) : v; desenhar(); host.mudou(rotulo, true); });
      const zera = E.botao('↺', (ev) => { ev.preventDefault(); delete c[campo]; ler(); desenhar(); host.mudou(rotulo); }, 'Voltar ao padrão');
      row.append(nome, inp, val, zera); ler(); fx.push(ler);
      return row;
    };
    g.appendChild(faixa('corForca', 'Intensidade da cor', 0, 3, 0.05, 1, 'Brilho: quanto da cor cobre o miolo branco (3 = tudo na cor). Tingir: força da cor.', v => (+v).toFixed(2).replace('.', ',')));
    g.appendChild(faixa('corLuz', 'Claro / escuro', 5, 95, 1, 50, 'Abaixo de 50 escurece (laranja escuro = marrom), acima clareia (pastel)', v => v < 50 ? 'escuro ' + v : v > 50 ? 'claro ' + v : 'normal'));
    g.appendChild(faixa('corSat', 'Saturação', 0, 100, 1, 100, '100 = cor viva; menos = mais acinzentada (bom para fumaça e terra)', v => v + '%'));
    g.appendChild(faixa('corDetalhe', 'Detalhes internos', 0, 1, 0.05, 0, 'Devolve o claro/escuro do desenho original por cima da cor nova (os traços e manchas de dentro do efeito voltam). 0 = cor lisa, 1 = todos os detalhes.', v => Math.round(v * 100) + '%'));
    g.appendChild(faixa('corSolido', 'Mais sólido', 1, 6, 0.25, 1, 'Deixa a parte meio transparente do efeito mais opaca (fumaça e explosões mais cheias). Para deixar mais transparente use "Opacidade".', v => (+v).toFixed(2).replace('.', ',') + '×'));
    g.appendChild(E.campo('numero', 'Ajuste fino (°)', c.cor, (v, j) => { if (v === undefined || isNaN(v)) delete c.cor; else { if (c.cor == null && !c.corModo) c.corModo = 'brilho'; c.cor = ((Math.round(v) % 360) + 360) % 360; } desenhar(); host.mudou('Cor', j); }, { passo: 1, min: 0, max: 359, dica: '0 vermelho · 54 amarelo · 110 verde · 180 ciano · 218 azul · 265 roxo · 320 rosa' }));
    g.appendChild(E.botao('↺ Cor original', () => { ['cor', 'corForca', 'corModo', 'corLuz', 'corSat', 'corSolido', 'corDetalhe'].forEach(k => delete c[k]); desenhar(); fx.forEach(f => f()); host.mudou('Cor'); }, 'Tira a cor e volta às cores do sprite'));
    desenhar();
    return g;
  },

  // ---------- 🖊 contorno (FF.Pintura.contorno): efeito, projétil, camada, raio e animação de lutador ----------
  // 🔋 Carregar segurando (estilo Sparking/BT3, FF.Linha.vigiarCarga): o trecho de..ate repete enquanto o jogador segura
  grupoCarga(c, host) {
    const E = FF.Estudio;
    const g = E.grupo('🔋 Carregar segurando', !!c.carga);
    const corpo = E.el('div');
    const mostrar = () => { corpo.style.display = c.carga ? '' : 'none'; };
    g.appendChild(E.campo('check', 'Carregar segurando o botão', !!c.carga, (v) => {
      if (v) c.carga = { zona: [0.74, 0.92] }; else delete c.carga;
      mostrar(); host.mudou('Carregar segurando');
    }, { dica: 'Quando a animação chega no quadro "Repetir até", a cena para e o trecho repete enquanto o jogador segura Espaço/clique. Ao soltar, o golpe sai; soltar com a barra na faixa verde = potência máxima. No palco toca direto; teste em Simular → Testar na batalha.' }));
    const cg = () => c.carga || {};
    const num = (k, rot, dica, o, ler, gravar) => corpo.appendChild(E.campo('numero', rot, ler ? ler() : cg()[k], (v, j) => {
      if (!c.carga) return;
      if (gravar) gravar(v); else if (v === undefined || isNaN(v)) delete c.carga[k]; else c.carga[k] = v;
      host.mudou(rot, j);
    }, Object.assign({ dica, passo: 'any' }, o)));
    num('de', 'Repetir do quadro', 'Primeiro quadro do trecho que repete (da animação inteira, 0 = o primeiro)', { min: 0, passo: 1 });
    num('ate', 'Repetir até o quadro', 'Último quadro do trecho; a cena para quando a animação chega nele', { min: 0, passo: 1 });
    const efeitos = host.doc.linha.trilhas.flatMap(tr => tr.clipes || []).filter(x => x.tipo === 'efeito');
    corpo.appendChild(E.campo('select', 'Energia durante a carga', cg().efeito || '', v => {
      if (v) c.carga.efeito = v; else delete c.carga.efeito;
      host.mudou('Energia durante a carga');
    }, { lista: [['', 'Automático'], ['nenhum', 'Sem efeito']].concat(efeitos.filter(x => x.t >= c.t &&
      !(host.doc.linha.trilhas.find(tr => tr.clipes?.includes(c))?.clipes || []).some(p => p.tipo === 'anim' && p.t > c.t && p.t <= x.t))
      .map(x => [x.id, x.fx + ' · ' + x.t + ' s'])) }));
    corpo.appendChild(E.el('p', 'es-dica', 'Deixe os quadros vazios para segurar a última pose. Automático usa o efeito entre esta pose e a próxima quando há um só. Teste segurando Espaço em Testar na batalha.'));
    const z = () => cg().zona || [0.74, 0.92];
    num('', 'Faixa verde: começo (%)', 'Onde começa a potência máxima na barra (0–100)', { min: 0, max: 100, passo: 1 }, () => Math.round(z()[0] * 100), (v) => { if (v >= 0) c.carga.zona = [Math.min(100, v) / 100, z()[1]]; });
    num('', 'Faixa verde: fim (%)', 'Onde termina a potência máxima (0–100)', { min: 0, max: 100, passo: 1 }, () => Math.round(z()[1] * 100), (v) => { if (v >= 0) c.carga.zona = [z()[0], Math.min(100, v) / 100]; });
    num('vel', 'Velocidade da barra', 'Quantas vezes por segundo a barra vai de 0 a 100% (vazio = 0,75; ela sobe e desce)', { min: 0.1, passo: 0.05 });
    num('max', 'Potência máxima (× dano)', 'Multiplicador na faixa verde (vazio = 1,45). Perto dela ≈ 1/3 do bônus; fora dela 0,85; sem segurar 1', { min: 1, passo: 0.05 });
    num('limite', 'Tempo máximo (s)', 'Segurando mais que isso, o golpe sai sozinho (vazio = 4)', { min: 0.5, passo: 0.1 });
    g.appendChild(corpo); mostrar();
    return g;
  },

  grupoContorno(c, host) {
    const E = FF.Estudio;
    const g = E.grupo('🖊 Contorno', !!c.contorno);
    const CAMPOS = ['contorno', 'contornoCor', 'contornoLuz', 'contornoSat', 'contornoEsp', 'contornoAlpha', 'contornoPulsar'];
    const corpo = E.el('div', 'es-contorno-corpo');
    const fx = [];
    const mostrar = () => { corpo.style.display = c.contorno ? '' : 'none'; };
    g.appendChild(E.campo('select', 'Estilo', c.contorno || '', (v) => {
      if (v) { c.contorno = v; if (v === 'duplo' && c.contornoCor == null) { c.contornoCor = 54; c.contornoLuz = 55; } } else CAMPOS.forEach(k => delete c[k]);
      mostrar(); fx.forEach(f => f()); host.mudou('Contorno');
    }, { lista: [['', 'Sem contorno'], ['solido', '▭ Sólido — borda dura (pixel art)'], ['brilho', '✨ Brilho — borda borrada (energia, aura)'], ['duplo', '◎ Duplo — traço fino escuro + brilho colorido']],
      dica: 'Contorno em volta do desenho, por baixo dele. ' + (c.tipo === 'anim' ? 'No lutador, vale até a próxima animação dele.' : 'Funciona junto com a 🎨 Cor.') }));
    // cores com o nome escrito
    const nomeAtual = E.el('div', 'es-roda-info');
    const lerNome = () => {
      const luz = c.contornoLuz != null ? c.contornoLuz : (c.contornoCor == null ? 0 : 50);
      nomeAtual.textContent = 'Cor do contorno: ' + (luz <= 8 ? 'Preto' : luz >= 95 ? 'Branco' : this.nomeCor(c.contornoCor || 0) + ' (' + Math.round(c.contornoCor || 0) + '°)');
    };
    fx.push(lerNome);
    const bts = E.el('div', 'es-cores-nomes');
    const botaoCor = (nome, h, luz, sat, fundo) => {
      const b = E.botao(nome, () => { c.contornoCor = h; c.contornoLuz = luz; if (sat === 100) delete c.contornoSat; else c.contornoSat = sat; if (!c.contorno) c.contorno = 'solido'; mostrar(); fx.forEach(f => f()); host.mudou('Cor do contorno'); }, 'Contorno ' + nome.toLowerCase());
      const am = document.createElement('span'); am.className = 'es-cor-amostra'; am.style.background = fundo || 'hsl(' + h + ',' + sat + '%,' + luz + '%)';
      b.prepend(am); bts.appendChild(b);
    };
    botaoCor('Preto', 0, 0, 0, '#000'); botaoCor('Branco', 0, 100, 0, '#fff');
    this.PRINCIPAIS.forEach(([h, nome]) => botaoCor(nome, h, 55, 100));
    corpo.append(nomeAtual, bts);
    const faixa = (campo, rotulo, min, max, passo, padrao, dica, fmt) => {
      const row = E.el('label', 'es-campo es-cor-faixa'); row.title = dica;
      const nome = E.el('span', null, rotulo), inp = document.createElement('input'), val = E.el('small', 'es-cor-val');
      inp.type = 'range'; inp.min = min; inp.max = max; inp.step = passo;
      const pad = () => typeof padrao === 'function' ? padrao() : padrao;
      const ler = () => { const v = c[campo] != null ? c[campo] : pad(); inp.value = v; val.textContent = fmt ? fmt(v) : v; };
      inp.addEventListener('input', () => { const v = +inp.value; c[campo] = v; val.textContent = fmt ? fmt(v) : v; lerNome(); host.mudou(rotulo, true); });
      const zera = E.botao('↺', (ev) => { ev.preventDefault(); delete c[campo]; ler(); lerNome(); host.mudou(rotulo); }, 'Voltar ao padrão');
      row.append(nome, inp, val, zera); ler(); fx.push(ler);
      return row;
    };
    corpo.appendChild(faixa('contornoEsp', 'Espessura', 1, 8, 1, 2, 'Em pixels do desenho (cresce junto com o tamanho do efeito/lutador)', v => v + ' px'));
    corpo.appendChild(faixa('contornoLuz', 'Claro / escuro', 0, 100, 1, () => c.contornoCor == null ? 0 : 50, '0 = preto, 50 = cor pura, 100 = branco', v => v <= 8 ? 'preto' : v >= 95 ? 'branco' : v < 50 ? 'escuro ' + v : v > 50 ? 'claro ' + v : 'normal'));
    corpo.appendChild(faixa('contornoSat', 'Saturação', 0, 100, 1, 100, '100 = cor viva; menos = acinzentada', v => v + '%'));
    corpo.appendChild(faixa('contornoAlpha', 'Opacidade', 0, 1, 0.05, 1, '0 = invisível, 1 = cheio', v => Math.round(v * 100) + '%'));
    corpo.appendChild(faixa('contornoPulsar', 'Pulsar', 0, 6, 0.5, 0, 'O contorno fica mais forte e mais fraco, tantas vezes por segundo (0 = parado)', v => +v ? (+v).toString().replace('.', ',') + '×/s' : 'parado'));
    g.appendChild(corpo);
    lerNome(); mostrar();
    return g;
  },

  comEscolha(row, fn, fonte) {
    if (fonte) {
      const cv = document.createElement('canvas'); cv.width = 34; cv.height = 34; cv.className = 'es-mini-anim';
      cv.onclick = (e) => { e.preventDefault(); fn(); };
      FF.Estudio.miniAnim(cv, fonte);
      row.appendChild(cv);
    }
    row.appendChild(FF.Estudio.botao('🖼', (e) => { e.preventDefault(); fn(); }, 'Escolher vendo as miniaturas'));
    return row;
  },
  // animação de um lutador pelo nome (nomes básicos como "parado" passam pelo mapa da forma)
  fonteAnim(host, quem, c) {
    return () => {
      if (c.sprite && FF.Assets.sprites[c.sprite]) return { set: FF.Assets.sprites[c.sprite], anim: c.anim };
      const s = host.spriteDe(quem), f = host.formaDe && host.formaDe(quem);
      const nome = c.anim && f && FF.Fighter.nomeAnimacao(f, s, c.anim);
      return { set: s, anim: nome };
    };
  },

  // efeito: lista dos efeitos do jogo + sprites importados (grava "sprite" junto quando é importado)
  campoEfeito(c, k, rot, host, opcional) {
    const ks = k === 'fx' ? 'sprite' : k + 'Sprite';   // sprite de onde vem o efeito (fx: 'sprite'; disparo: 'disparoSprite'; impacto: 'impactoSprite')
    const E = FF.Estudio;
    const extras = this.efeitosDoLutador(host);
    const row = E.campo('anim', rot, c[k], (v) => { if (v === undefined) delete c[k]; else c[k] = v; if (v && E.efeitos().includes(v)) delete c[ks]; host.mudou(rot); }, { sugestoes: E.efeitos().concat(extras) });
    return this.comEscolha(row, () => this.escolherEfeito(c[k], (fx, sprite) => {
      c[k] = fx;
      if (sprite) c[ks] = sprite; else delete c[ks];
      host.mudou(rot);
    }, opcional && (() => { delete c[k]; delete c[ks]; host.mudou(rot); }), host, c[ks]), () => ({ set: E.setDoEfeito(c[k], c[ks]), anim: c[k] }));
  },
  // efeitos que vêm no sprite de quem solta (ex.: Bills_Esfera)
  efeitosDoLutador(host) {
    const s = host && host.spriteDe && host.spriteDe('atacante');
    const id = s && s.def.id;
    if (!s || !id) return [];
    const pre = id.charAt(0).toUpperCase() + id.slice(1) + '_';
    return Object.keys(s.def.anims).filter(a => a.startsWith(pre));
  },

  // 📈 11/12: pontos-chave de um efeito (escala, transparência, giro e deslocamento ao longo do clipe) + curva + prévia
  grupoChaves(c, tr, host) {
    const E = FF.Estudio;
    const g = E.grupo('📈 Animar ao longo do clipe (pontos-chave)' + (c.chaves && c.chaves.length ? ' · ' + c.chaves.length : ''), false);
    g.classList.add('es-chaves');
    const dur = Math.max(0.05, host.dur ? host.dur(c, tr) : (c.d || 1));
    const mud = (rot) => { if (c.chaves && !c.chaves.length) delete c.chaves; host.mudou(rot); desenhar(); };
    const corpo = E.el('div', 'es-chaves-corpo');
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 70; cv.className = 'es-chaves-curva';
    const desenharCurva = () => {
      const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#11131a'; ctx.fillRect(0, 0, cv.width, cv.height);
      const l = (c.chaves || []).slice().sort((a, b) => a.t - b.t);
      const campos = [['escala', '#f2c14e', 0, 2], ['alpha', '#7fd8ff', 0, 1], ['rot', '#ff8a8a', -180, 180]];
      campos.forEach(([k, cor, lo, hi]) => {
        if (!l.some(x => x[k] != null)) return;
        ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 60; i++) { const tt = dur * i / 60, v = FF.Chaves.valor(l, c.curva, tt)[k]; const y = cv.height - 6 - (v - lo) / (hi - lo) * (cv.height - 12); if (i) ctx.lineTo(i / 60 * cv.width, y); else ctx.moveTo(0, y); }
        ctx.stroke();
      });
      ctx.fillStyle = '#fff'; l.forEach(k => { ctx.fillRect(Math.min(cv.width - 3, k.t / dur * cv.width) - 2, 2, 4, cv.height - 4); });
      const ag = (host.t || 0) - (c.t || 0);
      if (ag >= 0 && ag <= dur) { ctx.fillStyle = '#ff4a6a'; ctx.fillRect(ag / dur * cv.width, 0, 1, cv.height); }
    };
    const desenhar = () => {
      corpo.innerHTML = '';
      corpo.appendChild(E.el('p', 'es-dica', 'Cada ponto diz como o efeito está naquele instante (contado do começo do clipe). Entre um ponto e outro o motor faz a transição pela curva. Tamanho e opacidade multiplicam os do clipe; giro e X/Y somam.'));
      const cs = E.campo('select', '📈 Curva', c.curva || 'suave', (v) => { if (v === 'suave') delete c.curva; else c.curva = v; mud('Curva'); }, { lista: FF.Curvas.NOMES });
      cs.dataset.k = 'curva';
      corpo.append(cs, cv);
      const tab = E.el('div', 'es-chaves-tab');
      tab.appendChild(E.el('div', 'es-chaves-cab', '<span>s</span><span>Tamanho ×</span><span>Opac.</span><span>Giro °</span><span>X</span><span>Y</span><span></span>'));
      (c.chaves || []).slice().sort((a, b) => a.t - b.t).forEach(k => {
        const row = E.el('div', 'es-chaves-lin');
        [['t', 0.01], ['escala', 0.05], ['alpha', 0.05], ['rot', 5], ['dx', 1], ['dy', 1]].forEach(([n, passo]) => {
          const i = document.createElement('input'); i.type = 'number'; i.step = passo; i.value = k[n] == null ? '' : k[n]; i.placeholder = n === 't' ? '' : '=';
          i.onchange = () => { if (i.value === '' && n !== 't') delete k[n]; else k[n] = Math.max(n === 't' ? 0 : -1e6, +i.value || 0); mud('Ponto-chave'); };
          row.appendChild(i);
        });
        row.appendChild(E.botao('✕', () => { c.chaves = c.chaves.filter(x => x !== k); mud('Tirar ponto'); }, 'Tirar ponto'));
        tab.appendChild(row);
      });
      corpo.appendChild(tab);
      const bts = E.el('div', 'es-chaves-bts');
      bts.append(
        E.botao('＋ Ponto na agulha', () => {
          const tt = Math.max(0, Math.min(dur, Math.round(((host.t || 0) - (c.t || 0)) * 100) / 100));
          const v = FF.Chaves.valor(c.chaves || [], c.curva, tt);
          c.chaves = (c.chaves || []).filter(k => Math.abs(k.t - tt) > 0.005);
          c.chaves.push({ t: tt, escala: +v.escala.toFixed(2), alpha: +v.alpha.toFixed(2) });
          mud('Ponto na agulha');
        }, 'Novo ponto no instante da agulha vermelha da linha do tempo', 'es-bt-ouro'),
        E.botao('Crescer e sumir', () => { c.chaves = [{ t: 0, escala: 0.3, alpha: 0 }, { t: +(dur * 0.25).toFixed(2), escala: 1, alpha: 1 }, { t: +dur.toFixed(2), escala: 1.4, alpha: 0 }]; c.curva = 'sair'; mud('Modelo: crescer e sumir'); }),
        E.botao('Pulsar', () => { const p = []; for (let i = 0; i <= 4; i++) p.push({ t: +(dur * i / 4).toFixed(2), escala: i % 2 ? 1.25 : 1 }); c.chaves = p; delete c.curva; mud('Modelo: pulsar'); }),
        E.botao('Girar 360°', () => { c.chaves = [{ t: 0, rot: 0 }, { t: +dur.toFixed(2), rot: 360 }]; c.curva = 'linear'; mud('Modelo: girar'); }),
        E.botao('Limpar', () => { delete c.chaves; delete c.curva; mud('Tirar pontos-chave'); }));
      corpo.appendChild(bts);
      desenharCurva();
    };
    g.appendChild(corpo);
    desenhar();
    return g;
  },

  // efeito: seletor com TODOS os sprites (fx, fx_extra, lutadores, importados); devolve (anim, sprite|null)
  // varios (opcional): recebe [[anim, sprite|null], ...] quando o usuário marca vários e usa "Pôr na trilha"
  escolherEfeito(atual, cb, limpar, host, spriteAtual, varios) {
    const spr = (id) => (id === 'fx' || id === 'fx_extra' ? null : id);
    FF.Estudio.escolherSprite({ titulo: '✺ Escolher efeito', atual: { anim: atual, sprite: spriteAtual }, inicio: spriteAtual || undefined, efeitosPrimeiro: true,
      aoEscolher: (a, id) => cb(a, spr(id)), limpar,
      aoEscolherVarios: varios ? (l) => varios(l.map(([a, id]) => [a, spr(id)])) : null });
  },

  // cartão dos seletores: anima enquanto o mouse está em cima (todos animando ao mesmo tempo pesaria)
  animarNoMouse(k, cv, set, anim) {
    let ligado = false, registrado = false;
    k.addEventListener('mouseenter', () => { ligado = true; if (!registrado) { registrado = true; FF.Estudio.miniAnim(cv, () => (ligado ? { set, anim } : null)); } });
    k.addEventListener('mouseleave', () => { ligado = false; FF.Estudio.miniatura(cv, set, anim, Math.floor(set.anim(anim).frames.length / 2)); });
  },

  // animação de Mover/Teleporte/Caminho: o seletor completo (qualquer animação de qualquer sprite, com pastas e
  // favoritos); começa no sprite de quem está na trilha. Outra sprite = c.spriteMov (o motor empresta o desenho)
  escolherAnimMov(host, quem, c, aoMudar) {
    const set = host.spriteDe(quem), pid = set && (set.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === set));
    const nome = (((host.formaDe && host.formaDe(quem)) || {}).anims || {})[c.animMov] || c.animMov;
    FF.Estudio.escolherSprite({ titulo: '🎬 Animação do movimento (de qualquer sprite)', atual: { anim: nome, sprite: c.spriteMov || pid }, inicio: c.spriteMov || pid,
      aoEscolher: (a, id) => { c.animMov = a; if (id && id !== pid) c.spriteMov = id; else delete c.spriteMov; host.mudou('Animação'); if (aoMudar) aoMudar(); else host.renderProps(); } });
  },
  escolherAnim(set, atual, cb) {
    const E = FF.Estudio;
    if (!set) return E.aviso('Sprite não carregado.', 'erro');
    const c = E.el('div');
    const busca = document.createElement('input'); busca.type = 'search'; busca.placeholder = 'Filtrar animações';
    const grade = E.el('div', 'es-grade');
    c.append(busca, grade);
    const m = E.modal('🎬 Animações de ' + (set.def.id || ''), c, { larga: true });
    const render = () => {
      grade.innerHTML = '';
      const f = busca.value.toLowerCase();
      Object.keys(set.def.anims).filter(a => !f || a.toLowerCase().includes(f)).forEach(a => {
        const k = E.el('div', 'es-cartao' + (a === atual ? ' sel' : ''));
        const cv = document.createElement('canvas'); cv.width = 96; cv.height = 72;
        const sp = E.el('span'); sp.textContent = a + ' (' + set.anim(a).frames.length + ')';
        k.title = a; k.append(cv, sp);
        E.miniatura(cv, set, a, Math.floor(set.anim(a).frames.length / 2));
        this.animarNoMouse(k, cv, set, a);
        k.onclick = () => { cb(a); m.fechar(); };
        grade.appendChild(k);
      });
    };
    busca.oninput = render;
    render();
    setTimeout(() => busca.focus(), 30);
  },
};
