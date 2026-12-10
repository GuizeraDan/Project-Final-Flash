// Estúdio Final Flash — 📋 Ficha do golpe (melhorias 003, 036, 087, 093, 096, 099, 104) e 🩺 Diagnóstico (107).
// Tudo calculado da linha do tempo atual e das regras do motor (FF.Battle), sem simular golpes adicionais a cada edição.
(function () {
  'use strict';
  const E = FF.Estudio;
  const LEAD = (FF.Linha && FF.Linha.LEAD) || 0.55;
  const fmt = (n, c = 2) => (+n).toFixed(c).replace('.', ',');
  const num1 = (v) => v == null || v === '' || isNaN(+v) ? 1 : +v;

  // lê a linha: acertos, grupos de anel (uma janela de input por grupo), projéteis, primeiro aviso/contato
  function ler(linha, estado = FF.Estudio.Golpes?.palco?.estadoParaFicha) {
    const cl = FF.Linha.clipes(linha, estado?.alvo).map(({ c, tr }) => ({ ...c, _tr: tr }));
    cl.sort((a, b) => (a.t || 0) - (b.t || 0));
    // ✸ rajadas viram os hits delas (mesma conta do motor)
    const acertos = FF.Linha.expandirRajadas(cl.filter(c => c.tipo === 'acerto'), linha, estado?.atk);
    const grupos = []; let ult = -9;
    acertos.forEach(h => {
      const novo = !grupos.length || h.anel === true || (h.anel !== false && h.t - ult > 0.6);
      if (novo) grupos.push([h]); else grupos[grupos.length - 1].push(h);
      ult = h.t;
    });
    const projeteis = cl.filter(c => c.tipo === 'projetil');
    const raios = cl.filter(c => c.tipo === 'raio');
    const primeiro = acertos[0] ? acertos[0].t : (projeteis[0] ? (projeteis[0].t || 0) + (projeteis[0].d || 0.6) : null);
    const danos = acertos.map(c => ({ t: c.t || 0, fracao: num1(c.fracao), id: c.id }));
    const distancia = estado ? Math.abs(estado.atk.homeX - estado.alvo.homeX) : 0;
    for (const p of projeteis) {
      if (p.semAcerto) continue;
      const espera = p.espera || 0;
      const voo = p.deAlvo ? Math.hypot(p.deDx || 0, p.deDy || 0) : distancia;
      const chega = p.d > 0 ? Math.max(espera + 0.05, p.d) : espera + Math.max(0.05, voo / (p.velocidade || 650));
      danos.push({ t: (p.t || 0) + chega, fracao: p.acerto ? num1(p.acerto.fracao) : 0.3, id: p.id });
    }
    for (const c of cl) {
      const objeto = c.passo?.lancarObjeto;
      if (!objeto || !cl.some(s => s.passo?.objeto?.id === objeto.id && (s.t || 0) <= (c.t || 0))) continue;
      (objeto.acertos || [{ fracao: 1 }]).forEach((h, i) => danos.push({
        t: (c.t || 0) + (objeto.tempo || 1) + i * (objeto.intervalo || 0.18), fracao: num1(h.fracao), id: c.id,
      }));
    }
    danos.sort((a, b) => a.t - b.t);
    const zeros = acertos.filter(h => num1(h.fracao) === 0).length;
    return { cl, acertos, grupos, projeteis, raios, primeiro, danos, zeros, duracao: linha.duracao || 0 };
  }

  function prever(g, host, clipe) {
    const estado = host.palco?.estadoParaFicha;
    const linha = host.doc.linha;
    const L = ler(linha, estado);
    const tipo = FF.Battle.tipoGolpe({ ...g, roteiro: [{ linha }] });
    const pegaFraq = !!(estado?.escudos && estado.fraquezas.includes(tipo));
    if (!estado || !L.danos.some(hit => hit.id === clipe.id)) return null;
    const porImpulso = [0, 1, 2, 3].map(impulso => {
      const escudos = pegaFraq ? Math.min(estado.escudos, 1 + impulso + (g.supremo ? 1 : 0)) : 0;
      const limites = [0.9, 1.1].map(sorteio => {
        let total = 0, parcial = 0;
        for (const [i, hit] of L.danos.entries()) {
          if (!num1(g.poder) || !hit.fracao) continue;
          let dano = FF.Battle.baseDano(g.poder, hit.fracao, estado.ataque, estado.defesa) * sorteio * (1 + 0.25 * impulso);
          if (estado.armadura) dano *= 0.9;
          if (pegaFraq) {
            dano *= 1.15;
            if (i > 0 && escudos === estado.escudos) dano *= 1.6;
          }
          const pontos = Math.max(1, Math.round(dano));
          total += pontos;
          if (hit.id === clipe.id) parcial += pontos;
        }
        return { parcial, total };
      });
      return { impulso, parcial: limites.map(v => v.parcial), total: limites.map(v => v.total), escudos };
    });
    // 🧩 fase 4: dano de cada contato (Impulso 0), na ordem da linha do tempo — a mesma conta da tabela
    const escudos0 = pegaFraq ? Math.min(estado.escudos, 1 + (g.supremo ? 1 : 0)) : 0;
    const contatos = L.danos.map((hit, i) => {
      const faixa = [0.9, 1.1].map(sorteio => {
        if (!num1(g.poder) || !hit.fracao) return 0;
        let dano = FF.Battle.baseDano(g.poder, hit.fracao, estado.ataque, estado.defesa) * sorteio;
        if (estado.armadura) dano *= 0.9;
        if (pegaFraq) { dano *= 1.15; if (i > 0 && escudos0 === estado.escudos) dano *= 1.6; }
        return Math.max(1, Math.round(dano));
      });
      return { t: hit.t, faixa, este: hit.id === clipe.id };
    });
    return { estado, porImpulso, contatos };
  }

  const pv = faixa => faixa ? (faixa[0] === faixa[1] ? String(faixa[0]) : faixa[0] + '–' + faixa[1]) + ' PV' : '—';

  const FF_E = FF.EstudioFicha = {
    ler,
    grupo(g, host) {
      const caixa = host._grupoFechado ? host._grupoFechado('ficha', '📋 Ficha do golpe (calculada)') : E.grupo('📋 Ficha do golpe (calculada)', false);
      caixa.dataset.fichaGolpe = '';
      this.preencher(caixa, g, host);
      return caixa;
    },
    preencher(caixa, g, host) {
      const L = ler(host.doc.linha, host.palco?.estadoParaFicha);
      const tipo = FF.Battle.tipoGolpe({ ...g, roteiro: [{ linha: host.doc.linha }] });
      const ini = FF.Battle.velGolpe(Object.assign({}, g, { roteiro: [{ linha: host.doc.linha }] }));
      const linhas = [];
      const add = (rot, val, dica) => {
        const r = E.el('div', 'es-ficha-linha');
        r.title = dica || '';
        const rotulo = E.el('span', 'es-ficha-rot');
        const valor = E.el('b');
        rotulo.textContent = rot;
        valor.textContent = val;
        r.append(rotulo, valor);
        linhas.push(r);
      };
      add('Afinidade', ({ corpo: '👊 Corpo', energia: '🔥 Energia' }[tipo] || '—') + (g.tipo ? ' (fixa)' : ' (automática)'), 'Fraqueza e escudo usam isto');
      add('Custo', (g.custoKi || 0) + ' Ki' + (g.supremo ? ' + Fúria cheia' : ''));
      add('Contatos', L.acertos.length + (L.projeteis.length ? ' + ' + L.projeteis.length + ' projétil(eis)' : '') + (L.zeros ? ' (' + L.zeros + ' sem dano)' : ''), 'Acertos autorados na linha do tempo');
      add('Janelas de input', String(L.grupos.length), 'Cada grupo de acertos próximos (≤0,6 s) divide um anel de guarda/crítico');
      add('1º aviso / 1º contato', L.primeiro == null ? '—' : fmt(Math.max(0, L.primeiro - LEAD)) + ' s / ' + fmt(L.primeiro) + ' s', 'O anel abre ' + fmt(LEAD) + ' s antes do primeiro acerto do grupo');
      add('Duração total', fmt(L.duracao) + ' s');
      add('Iniciativa', (ini > 0 ? '+' : '') + ini, 'Soma à velocidade na próxima rodada (rápido +25, lento −25, supremo −40)');
      add('Pressão de escudo', tipo ? '1 por ação (+1 por Impulso' + (g.supremo ? ', +1 supremo' : '') + ')' : 'não tira escudo', 'A fraqueza tira escudo uma vez por ação e por alvo — vários contatos não tiram vários escudos');
      caixa.replaceChildren(caixa.querySelector('summary'), ...linhas);
    },
    preencherDano(painel, host) {
      const clipe = host.clipe();
      const g = host.doc.golpe;
      const previa = clipe && prever(g, host, clipe);
      painel.hidden = !previa;
      if (!previa) return;
      const { estado, porImpulso } = previa;
      const titulo = E.el('strong');
      titulo.textContent = 'Dano estimado em ' + estado.nome;
      const tab = E.el('table', 'es-ficha-tab');
      const comEscudos = porImpulso.some(v => v.escudos);
      tab.innerHTML = '<tr><th>Impulso</th><th>Este clipe</th><th>Golpe inteiro</th>' +
        (comEscudos ? '<th title="Escudos tirados pelo golpe inteiro">Escudos</th>' : '') +
        '</tr>' + porImpulso.map(({ impulso, parcial, total, escudos }) =>
          '<tr><td>' + impulso + '</td><td>' + pv(parcial) + '</td><td>' + pv(total) + '</td>' +
          (comEscudos ? '<td>−' + escudos + '</td>' : '') + '</tr>').join('');
      const dica = E.el('p', 'es-dica');
      dica.textContent = 'Ataque ' + fmt(estado.ataque, 0) + ' · Defesa ' + fmt(estado.defesa, 0) +
        '. A faixa usa os atributos iniciais do palco, sem guarda nem crítico.';
      const extra = [];
      if (previa.contatos && previa.contatos.length > 1) {
        const lc = E.el('ol', 'es-dano-contatos');
        lc.title = 'Dano de cada contato do golpe (Impulso 0, sem guarda nem crítico)';
        previa.contatos.forEach(k => {
          const li = E.el('li', k.este ? 'este' : null);
          li.textContent = (k.t != null ? fmt(k.t) + ' s · ' : '') + pv(k.faixa) + (k.este ? '  ◀ este clipe' : '');
          lc.appendChild(li);
        });
        const st = E.el('div', 'es-sub', 'Por contato (' + previa.contatos.length + ')');
        extra.push(st, lc);
      }
      painel.replaceChildren(titulo, tab, ...extra, dica);
    },
    atualizar(host) {
      const caixa = host.props?.querySelector('[data-ficha-golpe]');
      if (caixa) this.preencher(caixa, host.doc.golpe, host);
      const painel = host.props?.querySelector('[data-dano-golpe]');
      if (painel) this.preencherDano(painel, host);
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
