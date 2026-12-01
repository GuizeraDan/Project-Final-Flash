// Estúdio Final Flash — 📋 Ficha do golpe (melhorias 003, 036, 087, 093, 096, 099, 104) e 🩺 Diagnóstico (107).
// Tudo calculado da linha do tempo atual e das regras do motor (FF.Battle), sem simular: valores autorados x estimados.
(function () {
  'use strict';
  const E = FF.Estudio;
  const LEAD = (FF.Linha && FF.Linha.LEAD) || 0.55;
  const fmt = (n, c = 2) => (+n).toFixed(c).replace('.', ',');
  const num1 = (v) => v == null || v === '' || isNaN(+v) ? 1 : +v;

  // lê a linha: acertos, grupos de anel (uma janela de input por grupo), projéteis, primeiro aviso/contato
  function ler(linha) {
    const cl = [];
    (linha.trilhas || []).forEach(tr => (tr.clipes || []).forEach(c => cl.push(Object.assign({ _tr: tr }, c))));
    cl.sort((a, b) => (a.t || 0) - (b.t || 0));
    // ✸ rajadas viram os hits delas (mesma conta do motor)
    const atk = FF.Estudio && FF.Estudio.Golpes && FF.Estudio.Golpes.palco && FF.Estudio.Golpes.palco._b ? FF.Estudio.Golpes.palco._b.atk : null;
    const acertos = FF.Linha.expandirRajadas(cl.filter(c => c.tipo === 'acerto'), linha, atk);
    const grupos = []; let ult = -9;
    acertos.forEach(h => {
      const novo = !grupos.length || h.anel === true || (h.anel !== false && h.t - ult > 0.6);
      if (novo) grupos.push([h]); else grupos[grupos.length - 1].push(h);
      ult = h.t;
    });
    const projeteis = cl.filter(c => c.tipo === 'projetil');
    const raios = cl.filter(c => c.tipo === 'raio');
    const primeiro = acertos[0] ? acertos[0].t : (projeteis[0] ? (projeteis[0].t || 0) + (projeteis[0].d || 0.6) : null);
    const somaFr = acertos.reduce((s, h) => s + num1(h.fracao), 0) + projeteis.reduce((s, p) => s + num1((p.acerto || {}).fracao != null ? p.acerto.fracao : 0.3), 0);
    const zeros = acertos.filter(h => num1(h.fracao) === 0).length;
    return { cl, acertos, grupos, projeteis, raios, primeiro, somaFr, zeros, duracao: linha.duracao || 0 };
  }

  const FF_E = FF.EstudioFicha = {
    ler,
    grupo(g, host) {
      const caixa = host._grupoFechado ? host._grupoFechado('ficha', '📋 Ficha do golpe (calculada)') : E.grupo('📋 Ficha do golpe (calculada)', false);
      const L = ler(host.doc.linha);
      const tipo = FF.Battle.tipoGolpe(Object.assign({}, g, { roteiro: [{ linha: host.doc.linha }] }));
      const ini = FF.Battle.velGolpe(Object.assign({}, g, { roteiro: [{ linha: host.doc.linha }] }));
      const alvo = host.defs && host.cfg && host.defs[host.cfg.alvo];
      const fraq = alvo && alvo.escudos ? (alvo.fraquezas || []) : [];
      const pegaFraq = tipo && fraq.includes(tipo);
      const linhas = [];
      const add = (rot, val, dica) => { const r = E.el('div', 'es-ficha-linha'); r.title = dica || ''; r.append(E.el('span', 'es-ficha-rot', rot), E.el('b', null, val)); linhas.push(r); };
      add('Afinidade', ({ corpo: '👊 Corpo', energia: '🔥 Energia' }[tipo] || '—') + (g.tipo ? ' (fixa)' : ' (automática)'), 'Fraqueza e escudo usam isto');
      add('Custo', (g.custoKi || 0) + ' Ki' + (g.supremo ? ' + Fúria cheia' : ''));
      add('Contatos', L.acertos.length + (L.projeteis.length ? ' + ' + L.projeteis.length + ' projétil(eis)' : '') + (L.zeros ? ' (' + L.zeros + ' sem dano)' : ''), 'Acertos autorados na linha do tempo');
      add('Janelas de input', String(L.grupos.length), 'Cada grupo de acertos próximos (≤0,6 s) divide um anel de guarda/crítico');
      add('1º aviso / 1º contato', L.primeiro == null ? '—' : fmt(Math.max(0, L.primeiro - LEAD)) + ' s / ' + fmt(L.primeiro) + ' s', 'O anel abre ' + fmt(LEAD) + ' s antes do primeiro acerto do grupo');
      add('Duração total', fmt(L.duracao) + ' s');
      add('Iniciativa', (ini > 0 ? '+' : '') + ini, 'Soma à velocidade na próxima rodada (rápido +25, lento −25, supremo −40)');
      add('Pressão de escudo', tipo ? '1 por ação (+1 por Impulso' + (g.supremo ? ', +1 supremo' : '') + ')' : 'não tira escudo', 'A fraqueza tira escudo uma vez por ação e por alvo — vários contatos não tiram vários escudos');
      if (alvo) add('Contra ' + (alvo.nome || host.cfg.alvo), pegaFraq ? 'atinge a fraqueza (×1,15)' : (fraq.length ? 'não é a fraqueza' : 'sem escudos'), 'Fraquezas: ' + (fraq.join(', ') || 'nenhuma'));
      // tabela com Impulso 0–3: dano relativo (poder × soma das frações × Impulso) e escudos tirados
      const tab = E.el('table', 'es-ficha-tab');
      tab.innerHTML = '<tr><th>Impulso</th><th>Dano (rel.)</th><th>Escudos</th></tr>' + [0, 1, 2, 3].map(i => {
        const d = num1(g.poder) * L.somaFr * (1 + 0.25 * i) * (pegaFraq ? 1.15 : 1);
        const esc = pegaFraq ? 1 + i + (g.supremo ? 1 : 0) : 0;
        return '<tr><td>' + i + '</td><td>' + fmt(d) + '×</td><td>' + (pegaFraq ? '−' + esc : '—') + '</td></tr>';
      }).join('');
      linhas.forEach(r => caixa.appendChild(r));
      caixa.appendChild(tab);
      caixa.appendChild(E.el('p', 'es-dica', 'Dano relativo = poder × soma das frações dos contatos × Impulso (+25% por ponto) × fraqueza. É estimativa autorada; o real depende de ataque/defesa, guarda e sorteio. Gastar Impulso impede o ganho normal de Impulso no turno.'));
      return caixa;
    },

    // 🩺 problemas verificáveis (erro) e escolhas que merecem um olhar (aviso); clicar seleciona o clipe
    diagnostico(g, host) {
      const L = ler(host.doc.linha), itens = [];
      const ids = new Set(Object.keys((host.defs && host.defs[host.cfg.atacante] && host.defs[host.cfg.atacante].golpes) || {}));
      L.acertos.forEach(h => { if ((h.t || 0) > L.duracao + 0.001) itens.push(['erro', 'Acerto depois do fim do golpe (' + fmt(h.t) + ' s > ' + fmt(L.duracao) + ' s)', h]); });
      L.acertos.forEach(h => { if (num1(h.fracao) === 0) itens.push(['aviso', 'Acerto com fração 0: não causa dano (finta/pressão)', h]); });
      if (L.primeiro != null && L.primeiro < LEAD) itens.push(['aviso', 'Primeiro contato em ' + fmt(L.primeiro) + ' s: o anel precisa de ' + fmt(LEAD) + ' s — o golpe espera antes de começar', L.acertos[0]]);
      // dois clipes de animação no mesmo ator ao mesmo tempo
      (host.doc.linha.trilhas || []).forEach(tr => {
        const an = (tr.clipes || []).filter(c => c.tipo === 'anim' && c.d).sort((a, b) => a.t - b.t);
        for (let i = 1; i < an.length; i++) if (an[i].t < an[i - 1].t + an[i - 1].d - 0.01 && (an[i].camada || 0) === (an[i - 1].camada || 0)) itens.push(['aviso', 'Duas animações disputam "' + (tr.nome || tr.quem || 'ator') + '" em ' + fmt(an[i].t) + ' s', an[i]]);
      });
      // sprites/animações inexistentes
      L.cl.forEach(c => {
        const spr = c.sprite && FF.Assets.sprites[c.sprite];
        if (c.tipo === 'anim' && c.sprite && spr && c.anim && !spr.has(c.anim)) itens.push(['erro', 'Animação "' + c.anim + '" não existe em ' + c.sprite, c]);
        if ((c.tipo === 'efeito') && c.sprite && !FF.Assets.doAcervo(c.sprite) && !FF.Assets.sprites[c.sprite] && !FF.Assets.listaSprites().includes(c.sprite)) itens.push(['erro', 'Sprite "' + c.sprite + '" não existe', c]);
      });
      const tipoAuto = FF.Battle.tipoGolpe(Object.assign({}, g, { tipo: null, roteiro: [{ linha: host.doc.linha }] }));
      if (!g.tipo && L.acertos.length && tipoAuto === 'corpo' && L.projeteis.length === 0 && /kame|ha\b|onda|raio|beam|blast|ki/i.test(g.nome || '')) itens.push(['aviso', 'Nome de golpe de energia, mas a afinidade automática deu Corpo: fixe a afinidade se for Energia', null]);
      const caixa = host._grupoFechado ? host._grupoFechado('diag', '🩺 Diagnóstico (' + itens.length + ')') : E.grupo('🩺 Diagnóstico (' + itens.length + ')', false);
      // 023: enquadramento sob demanda (simula cada contato com a câmera)
      if (host.conferirEnquadramento) {
        const res = E.el('div');
        caixa.appendChild(E.botao('🎥 Conferir enquadramento', () => {
          const av = host.conferirEnquadramento(); res.innerHTML = '';
          if (!av.length) res.appendChild(E.el('div', 'es-diag', '✓ Em todos os contatos o alvo e o anel ficam na tela.'));
          av.forEach(a => { const r = E.el('div', 'es-diag es-diag-' + (a.leve ? 'aviso' : 'erro'), (a.leve ? '⚠ ' : '⛔ ') + a.txt); r.style.cursor = 'pointer'; r.onclick = () => { host.irPara(a.t); if (a.c && a.c.id) host.selecionar(a.c.id); }; res.appendChild(r); });
        }, 'Simula cada contato e a abertura do anel com a câmera do golpe e avisa se o alvo sai da tela'));
        caixa.appendChild(res);
      }
      if (!itens.length) { caixa.appendChild(E.el('p', 'es-dica', '✓ Nenhum problema encontrado.')); return caixa; }
      itens.forEach(([niv, txt, c]) => {
        const r = E.el('div', 'es-diag es-diag-' + niv, (niv === 'erro' ? '⛔ ' : '⚠ ') + txt);
        if (c && c.id) { r.style.cursor = 'pointer'; r.title = 'Selecionar o clipe'; r.onclick = () => { host.irPara && host.irPara(c.t || 0); host.selecionar && host.selecionar(c.id); }; }
        caixa.appendChild(r);
      });
      return caixa;
    },
  };
})();
