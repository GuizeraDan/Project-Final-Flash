// Estúdio — ⚙ editor de regras "QUANDO ___ , SE ___ , ENTÃO ___" (11/12), no estilo das folhas de eventos do Construct.
// Usado em Personagens → ⚙ Regras (passivas, falas, IA especial — "este personagem") e na aba Batalhas (regras da luta).
// FF.EstudioRegras.editor(caixa, regras, {dono: bool, personagens: [[id, nome]], golpes: [[id, nome]], buffs: [[id, nome]], aoMudar})
// Formato das regras e o que cada evento/ação faz: js/battle/regras.js.
window.FF = window.FF || {};

FF.EstudioRegras = {
  MODELOS: [
    { nome: '💬 Fala no começo da luta', regra: { quando: { evento: 'inicio' }, entao: [{ acao: 'fala', texto: 'Vamos lá!' }] } },
    { nome: '⚡ Passiva: crítico dá ki', regra: { quando: { evento: 'critico', quem: 'eu' }, entao: [{ acao: 'ki', valor: 10 }], uma: false } },
    { nome: '🔥 Vida baixa: IA usa o golpe mais forte', regra: { quando: { evento: 'vida', quem: 'eu', valor: 30 }, entao: [{ acao: 'fala', texto: 'Agora eu fiquei sério!' }, { acao: 'furia', valor: 100 }] } },
    { nome: '💚 Guarda perfeita cura um pouco', regra: { quando: { evento: 'defendeu', quem: 'eu', valor: 'perfeito' }, entao: [{ acao: 'curar', valor: 3 }], uma: false } },
    { nome: '😡 Aliado caiu: ganha Fúria', regra: { quando: { evento: 'ko', quem: 'aliado' }, entao: [{ acao: 'furia', valor: 40 }, { acao: 'fala', texto: 'Você vai pagar por isso!' }] } },
    { nome: '📢 Rodada 3: mensagem', regra: { quando: { evento: 'rodada', valor: 3 }, entao: [{ acao: 'mensagem', texto: 'Ele está ficando mais forte!' }] } },
  ],
  novoId() { return 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); },
  // frase legível de uma regra (para a lista e para o "Por que…")
  frase(r, o) {
    const E = FF.Regras, nm = (l, v) => ((l || []).find(x => x[0] === v) || [v, v])[1];
    const q = r.quando || {};
    let t = 'Quando ' + (q.evento === 'inicio' ? 'a luta começa' : q.evento === 'rodada' ? 'começa a rodada' + (q.valor ? ' ' + q.valor : '') : nm(E.QUEM.concat(o && o.personagens || []), q.quem || 'qualquer') + ' · ' + nm(E.EVENTOS, q.evento).toLowerCase() + (q.evento === 'vida' ? ' ' + (q.valor || 50) + '%' : ''));
    t += ' → ' + (r.entao || []).map(a => nm(E.ACOES, a.acao).replace(/^\S+\s/, '') + (a.texto ? ' "' + String(a.texto).slice(0, 24) + '"' : a.valor != null && a.valor !== '' ? ' ' + a.valor : a.golpe ? ' ' + a.golpe : a.buff ? ' ' + a.buff : '')).join(', ');
    return t;
  },
  editor(caixa, regras, o) {
    const E = FF.Estudio, R = FF.Regras;
    o = o || {};
    const lista = regras;
    const mudou = (rot) => { if (o.aoMudar) o.aoMudar(rot); };
    const sel = (opcoes, valor, aoMudar, cls) => {
      const s = document.createElement('select'); if (cls) s.className = cls;
      opcoes.forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; s.appendChild(op); });
      if (valor != null && !opcoes.some(x => x[0] === String(valor))) { const op = document.createElement('option'); op.value = valor; op.textContent = valor + ' (?)'; s.appendChild(op); }
      s.value = valor == null ? opcoes[0][0] : String(valor);
      s.onchange = () => aoMudar(s.value);
      return s;
    };
    const inp = (valor, aoMudar, ph, tipo, cls) => {
      const i = document.createElement('input'); i.type = tipo || 'text'; i.value = valor == null ? '' : valor; if (ph) i.placeholder = ph; if (cls) i.className = cls;
      i.onchange = () => aoMudar(tipo === 'number' ? (i.value === '' ? null : +i.value) : i.value);
      return i;
    };
    const quemOpcoes = () => (o.dono ? R.QUEM : R.QUEM.filter(x => x[0] !== 'eu' && x[0] !== 'aliado' && x[0] !== 'inimigo')).concat((o.personagens || []).map(([id, n]) => [id, '👤 ' + n]));
    const desenhar = () => {
      caixa.innerHTML = '';
      const topo = E.el('div', 'es-regras-topo');
      topo.appendChild(E.el('p', 'es-dica', o.dono ? 'Regras deste personagem: <b>passivas</b> (ex.: crítico dá ki), <b>falas</b> e <b>IA especial</b>. "Este personagem" é quem tem a regra.' : 'Regras desta batalha: falas, mensagens e acontecimentos da luta. Escolha de quem é o evento pelo lado ou pelo personagem.'));
      const add = E.botao('＋ Regra', () => menuNova(add), 'Nova regra (em branco ou a partir de um modelo)', 'es-bt-ouro');
      topo.appendChild(add);
      caixa.appendChild(topo);
      if (!lista.length) caixa.appendChild(E.el('p', 'es-vazio', 'Nenhuma regra ainda.'));
      lista.forEach((r, i) => caixa.appendChild(cartao(r, i)));
    };
    const menuNova = (bt) => {
      const c = E.el('div', 'es-regras-modelos');
      const m = E.modal('＋ Nova regra', c);
      const usar = (base) => { const r = JSON.parse(JSON.stringify(base)); r.id = this.novoId(); if (!o.dono && r.quando.quem === 'eu') r.quando.quem = 'heroi'; lista.push(r); m.fechar(); mudou('Nova regra'); desenhar(); };
      c.appendChild(E.botao('✚ Em branco', () => usar({ quando: { evento: 'acertou', quem: o.dono ? 'eu' : 'heroi' }, entao: [{ acao: 'fala', texto: '' }] }), null, 'es-bt-ouro'));
      this.MODELOS.forEach(md => c.appendChild(E.botao(md.nome, () => usar(md.regra))));
      void bt;
    };
    const cartao = (r, i) => {
      let k = E.el('div', 'es-regra' + (r.desligada ? ' desligada' : ''));
      const cab = E.el('div', 'es-regra-cab');
      const nome = inp(r.nome, (v) => { r.nome = v || undefined; mudou('Nome da regra'); }, 'Nome (opcional)', 'text', 'es-regra-nome');
      const liga = E.botao(r.desligada ? '○ Desligada' : '● Ligada', () => { r.desligada = !r.desligada || undefined; mudou('Ligar regra'); desenhar(); }, 'Ligar/desligar sem apagar');
      const sobe = E.botao('↑', () => { if (i > 0) { lista.splice(i - 1, 0, lista.splice(i, 1)[0]); mudou('Ordem'); desenhar(); } }, 'Subir');
      const desce = E.botao('↓', () => { if (i < lista.length - 1) { lista.splice(i + 1, 0, lista.splice(i, 1)[0]); mudou('Ordem'); desenhar(); } }, 'Descer');
      const dup = E.botao('⧉', () => { const n = JSON.parse(JSON.stringify(r)); n.id = this.novoId(); lista.splice(i + 1, 0, n); mudou('Duplicar regra'); desenhar(); }, 'Duplicar');
      const del = E.botao('🗑', () => { lista.splice(i, 1); mudou('Apagar regra'); desenhar(); }, 'Apagar regra', 'es-bt-perigo');
      cab.append(nome, liga, sobe, desce, dup, del);
      k.appendChild(cab);
      // na folha de eventos (aba Batalhas) as condições ficam à esquerda e as ações à direita, como no Construct
      const corpoR = E.el('div', 'es-regra-corpo'), colC = E.el('div', 'es-regra-cond'), colA = E.el('div', 'es-regra-acoes');
      corpoR.append(colC, colA); k.appendChild(corpoR);
      const kk = k; k = { appendChild: (x) => (x._acao ? colA : x.classList && x.classList.contains('es-regra-linha') ? colC : kk).appendChild(x) };
      // QUANDO
      const q = r.quando = r.quando || { evento: 'acertou' };
      const lq = E.el('div', 'es-regra-linha'); lq.appendChild(E.el('b', 'es-regra-rot', 'QUANDO'));
      const temQuem = !['inicio', 'rodada'].includes(q.evento);
      if (temQuem) lq.appendChild(sel(quemOpcoes(), q.quem || (o.dono ? 'eu' : 'qualquer'), (v) => { q.quem = v; mudou('Quem'); }));
      lq.appendChild(sel(R.EVENTOS, q.evento, (v) => { q.evento = v; if (v === 'vida' && q.valor == null) q.valor = 30; mudou('Evento'); desenhar(); }));
      if (q.evento === 'vida') { lq.appendChild(inp(q.valor, (v) => { q.valor = v; mudou('Valor'); }, '%', 'number', 'es-regra-num')); lq.appendChild(E.el('span', '', '%')); }
      if (q.evento === 'rodada') lq.appendChild(inp(q.valor, (v) => { q.valor = v; mudou('Rodada'); }, 'toda', 'number', 'es-regra-num'));
      if (q.evento === 'defendeu') lq.appendChild(sel([['', 'qualquer defesa'], ['perfeito', 'só guarda perfeita']], q.valor || '', (v) => { q.valor = v || undefined; mudou('Defesa'); }));
      if (q.evento === 'golpe') lq.appendChild(sel([['', 'qualquer golpe']].concat(o.golpes || []), q.valor || '', (v) => { q.valor = v || undefined; mudou('Golpe'); }));
      k.appendChild(lq);
      // SE (condições extras)
      (r.se = r.se || []).forEach((t, j) => {
        const ls = E.el('div', 'es-regra-linha'); ls.appendChild(E.el('b', 'es-regra-rot', j ? 'E' : 'SE'));
        ls.appendChild(sel([['dono', o.dono ? 'este personagem' : 'quem tem a regra'], ['sujeito', 'quem fez o evento']], t.quem || 'dono', (v) => { t.quem = v; mudou('Condição'); }));
        ls.appendChild(sel(R.TESTES, t.teste, (v) => { t.teste = v; mudou('Condição'); desenhar(); }));
        if (t.teste !== 'sozinho') ls.appendChild(inp(t.valor, (v) => { t.valor = v; mudou('Condição'); }, '', 'number', 'es-regra-num'));
        ls.appendChild(E.botao('✕', () => { r.se.splice(j, 1); mudou('Tirar condição'); desenhar(); }, 'Tirar condição'));
        k.appendChild(ls);
      });
      if (!r.se.length) delete r.se;
      // ENTÃO
      (r.entao = r.entao || []).forEach((a, j) => {
        const la = E.el('div', 'es-regra-linha'); la._acao = true; la.appendChild(E.el('b', 'es-regra-rot', j ? 'E' : 'ENTÃO'));
        la.appendChild(sel(R.ACOES, a.acao, (v) => { r.entao[j] = { acao: v }; mudou('Ação'); desenhar(); }));
        const emSel = () => la.appendChild(sel([['eu', o.dono ? 'nele mesmo' : 'em quem fez o evento'], ['sujeito', 'em quem fez o evento'], ['time', 'no time dele'], ['inimigos', 'nos inimigos dele']].filter((x, n) => o.dono || n), a.em || (o.dono ? 'eu' : 'sujeito'), (v) => { a.em = v; mudou('Em quem'); }));
        switch (a.acao) {
          case 'fala':
            la.appendChild(sel([['eu', o.dono ? 'ele mesmo fala' : 'quem fez o evento fala'], ['sujeito', 'quem fez o evento fala']].filter((x, n) => o.dono || n).concat((o.personagens || []).map(([id, n]) => [id, '👤 ' + n])), a.quem || (o.dono ? 'eu' : 'sujeito'), (v) => { a.quem = v; mudou('Quem fala'); }));
            la.appendChild(inp(a.texto, (v) => { a.texto = v; mudou('Fala'); }, 'O que ele fala…', 'text', 'es-regra-texto'));
            break;
          case 'mensagem': la.appendChild(inp(a.texto, (v) => { a.texto = v; mudou('Mensagem'); }, 'Texto da faixa', 'text', 'es-regra-texto')); break;
          case 'ki': case 'furia': case 'curar': case 'dano': case 'tremer':
            la.appendChild(inp(a.valor, (v) => { a.valor = v; mudou('Valor'); }, a.acao === 'curar' || a.acao === 'dano' ? '%' : '', 'number', 'es-regra-num'));
            if (a.acao !== 'tremer') emSel();
            break;
          case 'buff': la.appendChild(sel([['', '— escolha —']].concat(o.buffs || []), a.buff || '', (v) => { a.buff = v || undefined; mudou('Buff'); })); emSel(); break;
          case 'usar': la.appendChild(sel([['', '— escolha o golpe —']].concat(o.golpes || []), a.golpe || '', (v) => { a.golpe = v || undefined; mudou('Golpe'); })); emSel(); break;
          case 'transformar':
            la.appendChild((o.formas && o.formas.length) ? sel([['', '— escolha a forma —']].concat(o.formas), a.forma || '', (v) => { a.forma = v || undefined; mudou('Forma'); }) : inp(a.forma, (v) => { a.forma = v; mudou('Forma'); }, 'id da forma', 'text'));
            emSel(); break;
          case 'musica': {
            const b = E.botao(a.som ? '🎵 ' + a.som.split('/').pop() : '🎵 Escolher música (vazio = para)', () => E.escolherSom(a.som || '', (v) => { a.som = v; mudou('Música'); desenhar(); }));
            la.appendChild(b); break;
          }
          case 'vencer': case 'perder': la.appendChild(E.el('span', 'es-dica', 'a luta acaba aqui')); break;
          case 'som': {
            const b = E.botao(a.som ? '🎧 ' + a.som.split('/').pop() : '🎧 Escolher som', () => E.escolherSom(a.som || '', (v) => { a.som = v; mudou('Som'); desenhar(); }));
            la.appendChild(b); break;
          }
        }
        la.appendChild(E.botao('✕', () => { r.entao.splice(j, 1); mudou('Tirar ação'); desenhar(); }, 'Tirar ação'));
        k.appendChild(la);
      });
      const pe = E.el('div', 'es-regra-pe');
      pe.appendChild(E.botao('＋ E então…', () => { r.entao.push({ acao: 'fala', texto: '' }); mudou('Nova ação'); desenhar(); }, 'Mais uma ação'));
      pe.appendChild(E.botao('＋ Condição (SE)', () => { (r.se = r.se || []).push({ teste: 'vida_abaixo', valor: 50, quem: 'dono' }); mudou('Nova condição'); desenhar(); }, 'Só vale se…'));
      const uma = r.uma != null ? r.uma : ['inicio', 'vida', 'furia'].includes(q.evento);
      const ck = document.createElement('label'); ck.className = 'es-regra-uma';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!uma; cb.onchange = () => { r.uma = cb.checked; mudou('Uma vez'); };
      ck.append(cb, document.createTextNode(' só uma vez por luta'));
      pe.appendChild(ck);
      const ch = inp(r.chance, (v) => { r.chance = v == null || v >= 100 ? undefined : v; mudou('Chance'); }, '100', 'number', 'es-regra-num');
      ch.title = 'Chance de acontecer (%)';
      pe.append(E.el('span', 'es-dica', 'chance'), ch, E.el('span', 'es-dica', '%'));
      kk.appendChild(pe);
      kk.appendChild(E.el('div', 'es-regra-frase', this.frase(r, o)));
      return kk;
    };
    desenhar();
    return { desenhar };
  },
};
