// Menu de golpes novo (Opções → Menu de golpes): categorias em círculos (Ataques / Formas / Buffs) e os golpes
// da categoria escolhida em quatro estilos — "radial" (leque em arco), "trilho" (painel ao lado), "dock"
// (barra embaixo) e "mini" (minimalista: só círculos embaixo, um deles o Carregar Ki, e pílulas em cima do escolhido). O menu clássico continua em FF.UI.chooseMove (estilo "lista").
// Teclado: ↑↓ golpes · ←→ categorias (no dock é ao contrário) · Enter escolhe · 1-9 atalho · Esc volta (Planejamento).
window.FF = window.FF || {};

FF.MenuGolpes = {
  CATS: [
    { id: 'ataques', nome: 'Ataques', ic: '👊' },
    { id: 'formas', nome: 'Formas', ic: '⚡' },
    { id: 'buffs', nome: 'Buffs', ic: '🔥' },
  ],
  estilo() { return 'mini'; },
  TEMPLATE: true,   // 🎨 pele com as artes do usuário (assets/img/menu/, CSS .mg-tpl); false = o visual anterior dos círculos   // o jogo usa só o Minimalista (os outros estilos ficam no código)

  // categoria de um golpe: transformação → Formas; ofensivo → Ataques; o resto (ki, buff, cura…) → Buffs
  categoria(m) {
    const txt = JSON.stringify(m.roteiro || []);
    if (m.tipo === 'transformacao' || /"transformar"/.test(txt)) return 'formas';
    if (m.tipo === 'suporte') return 'buffs';
    if (m.tipo === 'corpo' || m.tipo === 'energia' || m.supremo || (m.requer && m.requer.parceiro)) return 'ataques';
    return FF.Battle.ofensivo(m) ? 'ataques' : 'buffs';
  },

  categoriaDoLutador(m, hero) {
    const passos = (m.roteiro || []).flatMap(p => [p, ...(p.linha?.trilhas || [])
      .flatMap(tr => (tr.clipes || []).filter(c => c.tipo === 'acao').map(c => c.passo || {}))]);
    if (m.supremo) return 'supremo';
    if (FF.Battle.formaDestino(m)) return 'formas';
    const afinidade = FF.Battle.tipoGolpe(m);
    if (afinidade) return afinidade;
    const aplica = passos.filter(p => typeof p.aplicar === 'string');
    if (aplica.length) return aplica.some(p => hero.def.buffs?.[p.aplicar]) ? 'buffs' : null;
    if (passos.some(p => p.ki > 0) && !FF.Battle.ofensivo(m)) return 'ki';
    return FF.Battle.ofensivo(m) ? 'corpo' : 'tecnicas';
  },

  escolher(hero, battle, opts = {}) {
    if (FF.Comando && FF.Comando.ligado() && this.estilo() === 'mini') return FF.Comando.escolher(hero, battle, opts);   // 🎯 seletor estilo Octopath (js/ui/comando.js)
    const UI = FF.UI, estilo = this.estilo();
    return new Promise(resolve => {
      const box = document.getElementById('menu');
      box.innerHTML = '';
      box.className = 'mg mg-' + estilo + (estilo === 'mini' ? ' mg-arco' : '');
      const ids = hero.form.golpes.filter(id => hero.def.golpes[id] && UI.visivel(hero, hero.def.golpes[id]));
      const mini = estilo === 'mini';
      const info = ids.map((id, i) => {
        const m = hero.def.golpes[id];
        // minimalista: "Carregar Ki" tem um círculo só dele
        const cat = mini ? this.categoriaDoLutador(m, hero) : this.categoria(m);
        return { id, i, m, cat, pode: !UI.motivo(hero, m) && !(m.requer && !UI.meets(hero, m.requer)) };
      }).filter(x => x.cat);
      if (!opts.ataqueZ && !info.some(x => x.pode)) { resolve(null); return; }
      // Pontos de Impulso (Minimalista): Q/E ou os botões −/+ concentram 0 a 3 níveis antes de soltar o golpe
      const anterior = hero.reabrirEscolha;
      delete hero.reabrirEscolha;
      let boost = Math.min(anterior?.boost || 0, hero.impulso || 0, 3);
      hero.impulsoMostra = boost;
      const maxB = () => Math.min(3, hero.impulso || 0);
      let cat = (info.find(x => x.pode && x.cat === 'ataques') || info.find(x => x.pode) || info[0] || {}).cat || 'ataques';
      const anteriorVisivel = info.find(x => x.id === anterior?.id);
      if (anteriorVisivel) cat = anteriorVisivel.cat;
      let sel = anteriorVisivel ? info.filter(x => x.cat === cat).indexOf(anteriorVisivel) : 0;

      // cabeçalho: herói, ki e fúria
      const topo = document.createElement('div'); topo.className = 'mg-topo';
      topo.innerHTML = '<b></b><span></span>';
      topo.querySelector('b').textContent = hero.nome;
      // 006: o que importa para a decisão do turno, num lugar só: recursos do herói e o estado do inimigo provável
      {
        const foes = battle ? (hero.isHero ? battle.enemies : battle.heroes).filter(f => !f.ko) : [];
        const f0 = foes[0];
        const fq = f0 && f0.escudosMax ? ' · ' + f0.nome + ' 🛡' + (f0.quebrado ? 'QUEBRADO' : f0.escudos) + ' fraqueza ' + ((f0.fraquezas || []).map(t => f0.fraqVistas && f0.fraqVistas.has(t) ? (t === 'corpo' ? '👊' : '🔥') : '?').join('') || '—') : '';
        topo.querySelector('span').textContent = 'KI ' + Math.floor(hero.ki) + '/' + hero.kiMax + ' · Impulso ' + (hero.impulso || 0) + ' · Fúria ' + Math.floor(hero.rage) + '%' + fq;
      }
      const cats = document.createElement('div'); cats.className = 'mg-cats';
      const lista = document.createElement('div'); lista.className = 'mg-golpes';
      const desc = document.createElement('div'); desc.className = 'mg-desc';
      // botões de todos os golpes na ordem clássica (escondidos): atalhos 1-9 e testes automáticos
      const todos = document.createElement('div'); todos.className = 'mg-todos'; todos.hidden = true;
      info.forEach(x => { const b = document.createElement('button'); b.dataset.golpe = x.id; if (!x.pode) b.classList.add('bloq'); b.onclick = () => (x.pode ? done(x.id) : null); todos.appendChild(b); });
      box.append(topo, cats, lista, desc, todos);
      // Ataque Z (todos os inimigos quebrados): botão dourado à direita das esferas (tecla Z)
      // 🧪 004: contra intenção de golpe forte/Supremo, firmar a guarda em vez de atacar
      if (mini && opts.plano && FF.Exp && FF.Exp.ligado('firmarGuarda') && battle && battle.enemies.some(e => !e.ko && e.intencao && (e.intencao.icone.startsWith('💥') || e.intencao.icone.includes('×')))) {
        const bf = document.createElement('button'); bf.className = 'mg-firmar'; bf.textContent = '🛡 Firmar guarda (F)';
        bf.title = 'Não ataca nesta rodada: leva metade do dano do golpe forte e ganha 1 Impulso';
        bf.onclick = () => done('__firmar'); box.appendChild(bf); opts._firmar = bf;
      }
      if (mini && opts.ataqueZ) {
        const bz = document.createElement('button'); bz.className = 'mg-ataquez'; bz.innerHTML = '⚡ ATAQUE Z <small>todos atacam juntos</small>';
        // 101: custo de oportunidade à vista: usa a rodada do time inteiro; quem participa e quem é atingido
        if (battle) {
          const quem = battle.heroes.filter(f => !f.ko).map(f => f.nome), alvos = battle.enemies.filter(f => !f.ko).map(f => f.nome);
          bz.querySelector('small').textContent = quem.join(', ') + ' → ' + alvos.join(', ') + ' · usa a rodada do time';
          bz.title = 'Ataque Z: ' + quem.join(', ') + ' atacam ' + alvos.join(', ') + ' juntos. Usa a rodada do time inteiro (ninguém planeja golpe próprio nem carrega Ki nesta rodada); os inimigos quebrados perdem a vez. Tecla Z.';
        }
        bz.onclick = () => done('__ataquez');
        box.appendChild(bz);
      }
      // 🔁 Treinamento (083): repete o último golpe (e o Impulso) do herói com um toque ou a tecla R
      const ult = battle && battle.treino && hero.ultimoGolpe && info.find(x => x.id === hero.ultimoGolpe.id && x.pode);
      if (ult) {
        const br = document.createElement('button'); br.className = 'mg-repetir'; br.textContent = '🔁 Repetir: ' + ult.m.nome + ' (R)';
        br.onclick = () => { boost = Math.min(hero.ultimoGolpe.boost || 0, maxB()); done(ult.id); };
        box.appendChild(br);
        opts._repetir = br;
      }
      const imp = document.createElement('div'); imp.className = 'mg-imp';
      if (mini) box.appendChild(imp);
      const desenharImp = () => {
        imp.innerHTML = '';
        const menos = document.createElement('button'); menos.className = 'mg-imp-bt'; menos.textContent = '−'; menos.title = 'Menos impulso (Q)';
        const mais = document.createElement('button'); mais.className = 'mg-imp-bt'; mais.textContent = '+'; mais.title = 'Mais impulso (E)';
        menos.onclick = () => mudarBoost(-1); mais.onclick = () => mudarBoost(1);
        const orbs = document.createElement('div'); orbs.className = 'mg-imp-orbs';
        for (let i = 0; i < 5; i++) { const o = document.createElement('i'); o.className = i < boost ? 'usar' : i < (hero.impulso || 0) ? 'tem' : ''; orbs.appendChild(o); }
        const t = document.createElement('span'); t.className = 'mg-imp-txt'; t.textContent = boost ? 'IMPULSO +' + boost : 'IMPULSO';
        // efeito real (mesmas regras do motor: +25% de dano por nível, +1 escudo na fraqueza, efeitos maiores; não ganha Impulso no turno)
        t.title = boost ? '+' + (25 * boost) + '% de dano · tira ' + (1 + boost) + ' escudo(s) se acertar a fraqueza · efeitos maiores · não ganha Impulso neste turno'
          : 'Q/E: gaste Impulso para +25% de dano por nível e +1 escudo na fraqueza';
        if (boost) { const ef = document.createElement('small'); ef.className = 'mg-imp-ef'; ef.textContent = '+' + (25 * boost) + '% dano · ' + (1 + boost) + ' escudo' + (boost ? 's' : ''); t.appendChild(document.createElement('br')); t.appendChild(ef); }
        imp.append(t, menos, orbs, mais);
        if (FF.Exp && FF.Exp.ligado('impulsoAdiantar')) {   // 🧪 102: Impulso em dano ou em tempo
          const ad = document.createElement('button'); ad.className = 'mg-imp-bt' + (hero.adiantarPlan ? ' on' : ''); ad.textContent = '⏩'; ad.title = hero.adiantarPlan ? 'Impulso vai ADIANTAR você na próxima rodada (+30 por ponto). Clique para voltar a dar dano.' : 'Usar o Impulso para agir antes na próxima rodada em vez de dano';
          ad.onclick = () => { hero.adiantarPlan = !hero.adiantarPlan; desenharImp(); };
          imp.appendChild(ad);
          if (hero.adiantarPlan && boost) t.textContent = '⏩ ADIANTAR ×' + boost;
        }
        menos.disabled = boost <= 0; mais.disabled = boost >= maxB();
      };
      const mudarBoost = (d) => {
        const n = Math.max(0, Math.min(maxB(), boost + d));
        if (n === boost) return;
        boost = n; FF.Audio.play(d > 0 ? 'carregamentodeki_start' : 'tap_sound', d > 0 ? 0.35 : 0.5);
        hero.impulsoMostra = boost;   // aura no lutador enquanto escolhe (Fighter.desenharImpulso)
        desenharImp(); render();
      };
      if (opts.voltar) {
        const bv = document.createElement('button'); bv.className = 'cmd-voltar mg-voltar'; bv.textContent = '↩ Voltar (herói anterior)';
        bv.onclick = () => done('__voltar');
        box.appendChild(bv);
      }

      const doCat = () => info.filter(x => x.cat === cat);
      // Minimalista: a lista de golpes só aparece com o mouse na esfera (ou pelo teclado)
      let fecharT = null, porHover = false, fixo = false;   // fixo = aberto por clique/toque: tirar o mouse não fecha
      let renderCat = null;
      const abrir = () => { const ja = box.classList.contains('mg-aberto'); if (!ja) box.classList.add('mg-aberto'); if (!ja || renderCat !== cat) render(); };
      const fechar = () => { box.classList.remove('mg-aberto'); desc.innerHTML = ''; porHover = false; fixo = false; };
      const CATS = mini ? [
        ['corpo', 'Corpo a corpo'], ['energia', 'Golpes de Ki'], ['ki', 'Carregar Ki'],
        ['supremo', 'Supremo'], ['formas', 'Transformações'], ['buffs', 'Buffs'], ['tecnicas', 'Técnicas']
      ].map(([id, nome]) => ({ id, nome, ic: '' })) : this.CATS;
      if (mini) {
        box.style.setProperty('--ator-x', (100 * hero.x / FF.W) + '%');
        const voltar = document.createElement('button');
        voltar.className = 'arco-voltar'; voltar.textContent = '↶ Voltar';
        voltar.onclick = fechar; box.appendChild(voltar);
      }
      const botoesCat = CATS.map(c => {
        const b = document.createElement('button');
        b.className = 'mg-cat mg-cat-' + c.id;
        b.innerHTML = '<span class="mg-cat-ic">' + c.ic + '</span><span class="mg-cat-nome">' + c.nome + '</span>';
        const n = info.filter(x => x.cat === c.id).length;
        b.setAttribute('aria-label', c.nome);
        if (mini) {
          const marcas = { corpo: '»', energia: '✴', ki: '↑', supremo: '★', formas: '⇈', buffs: '✦', tecnicas: '◇' };
          b.querySelector('.mg-cat-ic').textContent = marcas[c.id];
          b.onpointerenter = b.onfocus = () => {
            if (box.classList.contains('mg-aberto') || !n || cat === c.id) return;
            cat = c.id; sel = 0; render();
          };
        }
        if (c.id === 'supremo') {
          b.title = hero.rageCheia ? 'Supremo' : 'Requer Sparking';
          b.classList.toggle('aceso', !!hero.rageCheia);
        }
        if (!n) b.classList.add('vazio');
        b.onclick = () => {
          if (!n) return;
          // círculo do Ki: um toque já carrega
          if (c.id === 'ki' && n === 1) { const x = info.find(y => y.cat === 'ki'); if (x.pode) return done(x.id); }
          // toque (celular) ou clique: abre / fecha a lista da esfera
          // o 1º clique numa esfera que o mouse acabou de abrir FIXA a lista (antes fechava); o 2º fecha
          if (mini && cat === c.id && box.classList.contains('mg-aberto')) { if (porHover && !fixo) { fixo = true; porHover = false; clearTimeout(fecharT); return; } fechar(); return; }
          cat = c.id; sel = 0; FF.Audio.play('tap_sound', 0.5); if (mini) { abrir(); fixo = true; porHover = false; } render();
        };
        if (mini) {   // cada círculo num "encaixe": as pílulas dos golpes abrem em cima do escolhido
          const slot = document.createElement('div'); slot.className = 'mg-slot'; slot.appendChild(b);
          if (!n) slot.hidden = true;
          // passar o mouse abre os golpes da esfera; tirar o mouse (da esfera e da lista) minimiza
          if (c.id !== 'ki' && !box.classList.contains('mg-arco')) {
            slot.addEventListener('mouseenter', () => { if (!n) return; clearTimeout(fecharT); const ja = box.classList.contains('mg-aberto'); if (cat !== c.id) { cat = c.id; sel = 0; fixo = false; FF.Audio.play('tap_sound', 0.35); } if (!ja || !fixo) porHover = true; abrir(); });
            slot.addEventListener('mouseleave', () => { clearTimeout(fecharT); if (!fixo) fecharT = setTimeout(fechar, 280); });
          }
          cats.appendChild(slot);
          return { c, b, slot };
        }
        cats.appendChild(b);
        return { c, b };
      });

      const mostrarDesc = (x) => {
        desc.innerHTML = '';
        if (!x || (mini && !box.classList.contains('mg-aberto'))) return;
        const t = document.createElement('b'); t.textContent = x.m.nome + (x.m.custoKi ? ' · ' + x.m.custoKi + ' KI' : '');
        const d = document.createElement('span'); d.textContent = ' ' + (x.m.descricao || '');
        desc.append(t, d);
        const mot = UI.motivo(hero, x.m);
        if (mot) { const e = document.createElement('em'); e.className = 'mg-motivo'; e.textContent = ' 🚫 ' + mot; desc.appendChild(e); }
        // 003/093: prévia tática contra o alvo provável (o inimigo de pé com a fraqueza vista, senão o primeiro)
        if (battle && FF.Battle.previaTatica) {
          const foes = (hero.isHero ? battle.enemies : battle.heroes).filter(f => !f.ko);
          const tp = FF.Battle.tipoGolpe(x.m);
          const alvo = foes.find(f => tp && f.fraqVistas && f.fraqVistas.has(tp) && (f.fraquezas || []).includes(tp)) || foes[0];
          const pv = FF.Battle.previaTatica(hero, alvo, x.m, boost);
          const txt = FF.Battle.textoPrevia(pv, alvo ? alvo.nome : '');
          if (txt) { const sm = document.createElement('small'); sm.className = 'mg-previa'; sm.textContent = txt; desc.appendChild(sm); }
        }
      };

      const visiveis = botoesCat.filter(o => o.slot && !o.slot.hidden);
      visiveis.forEach(({ slot }, i) => {
        const pos = visiveis.length > 1 ? i / (visiveis.length - 1) : 0.5;
        slot.style.marginLeft = (3 * Math.pow(2 * pos - 1, 2)) + 'cqw';
      });
      const render = () => {
        botoesCat.forEach(({ c, b }) => b.classList.toggle('sel', c.id === cat));
        lista.innerHTML = '';
        lista.dataset.titulo = (CATS.find(c => c.id === cat) || {}).nome || '';
        const l = doCat();
        sel = Math.max(0, Math.min(sel, l.length - 1));
        l.forEach((x, k) => {
          const b = document.createElement('button');
          b.className = 'mg-golpe' + (x.pode ? '' : ' bloq') + (x.m.supremo ? ' supremo' : '') + (x.m.requer && x.m.requer.parceiro ? ' sparking' : '') + (k === sel ? ' sel' : '');
          b.innerHTML = '<span class="mg-ic">' + UI.icone(x.m) + '</span><span class="mg-nome"></span>' + (x.m.custoKi ? '<span class="mg-ki">' + x.m.custoKi + '</span>' : '');
          b.querySelector('.mg-nome').textContent = x.m.nome + (mini && boost && k === sel ? ' ×' + (boost + 1) : '');
          b.onmouseenter = () => { sel = k; marcar(); };
          b.onfocus = () => { sel = k; marcar(); };   // teclado/controle também mostra o motivo
          // bloqueado: o toque mostra por que (no celular não existe "passar o mouse")
          b.onclick = () => { sel = k; marcar(); if (x.pode) done(x.id); else { FF.Audio.play('tap_sound', 0.3); const em = desc.querySelector('.mg-motivo'); if (em) { em.classList.remove('pisca'); void em.offsetWidth; em.classList.add('pisca'); } } };
          lista.appendChild(b);
        });
        if (mini) box.appendChild(lista);
        renderCat = cat;
        if (estilo === 'radial') this.posicionarLeque(lista, cats, botoesCat.find(o => o.c.id === cat).b);
        marcar();
      };
      const marcar = () => {
        if (mini && boost) {   // o "×N" acompanha o golpe selecionado
          [...lista.querySelectorAll('.mg-golpe')].forEach((b, k) => { const x = doCat()[k]; if (x) b.querySelector('.mg-nome').textContent = x.m.nome + (k === sel ? ' ×' + (boost + 1) : ''); });
        }
        [...lista.children].forEach((b, k) => b.classList.toggle('sel', k === sel));
        mostrarDesc(doCat()[sel]);
      };

      const trocarCat = (d) => {
        const comGolpes = CATS.filter(c => info.some(x => x.cat === c.id));
        if (comGolpes.length < 2) return;
        const i = comGolpes.findIndex(c => c.id === cat);
        cat = comGolpes[(i + d + comGolpes.length) % comGolpes.length].id; sel = 0;
        FF.Audio.play('tap_sound', 0.5); render();
      };
      const key = (e) => {
        const l = doCat();
        const vert = estilo !== 'dock' && !mini;
        if (mini && /^Arrow/.test(e.code) && !box.classList.contains('mg-aberto')) { e.preventDefault(); trocarCat(['ArrowDown', 'ArrowRight'].includes(e.code) ? 1 : -1); return; }
        const mvG = mini ? { ArrowDown: 1, ArrowUp: -1 }[e.code] : { [vert ? 'ArrowDown' : 'ArrowRight']: 1, [vert ? 'ArrowUp' : 'ArrowLeft']: -1 }[e.code];
        const mvC = mini ? { ArrowRight: 1, ArrowLeft: -1 }[e.code] : { [vert ? 'ArrowRight' : 'ArrowDown']: 1, [vert ? 'ArrowLeft' : 'ArrowUp']: -1 }[e.code];
        if (mvG && l.length) { e.preventDefault(); sel = (sel + mvG + l.length) % l.length; marcar(); FF.Audio.play('tap_sound', 0.5); }
        else if (mvC) { e.preventDefault(); trocarCat(mvC); }
        else if (e.code === 'Enter' && mini && !box.classList.contains('mg-aberto')) { e.preventDefault(); botoesCat.find(o => o.c.id === cat)?.b.click(); }
        else if (e.code === 'Enter') { e.preventDefault(); const x = l[sel]; if (x && x.pode) done(x.id); }
        else if (e.code === 'KeyR' && opts._repetir) { e.preventDefault(); opts._repetir.click(); }
        else if (e.code === 'KeyF' && opts._firmar) { e.preventDefault(); opts._firmar.click(); }
        else if (mini && (e.code === 'KeyE' || e.code === 'NumpadAdd' || e.code === 'Equal')) { e.preventDefault(); mudarBoost(1); }
        else if (mini && (e.code === 'KeyQ' || e.code === 'NumpadSubtract' || e.code === 'Minus')) { e.preventDefault(); mudarBoost(-1); }
        else if (mini && opts.ataqueZ && e.code === 'KeyZ') { e.preventDefault(); done('__ataquez'); }
        else if (e.code === 'Escape' && mini && box.classList.contains('mg-aberto')) { e.preventDefault(); fechar(); }
        else if (e.code === 'Escape' && opts.voltar) { e.preventDefault(); done('__voltar'); }
        else if (/^Digit[1-9]$/.test(e.code)) { const x = info[+e.code.slice(5) - 1]; if (x && x.pode) done(x.id); }
      };
      const canvas = document.getElementById('tela');
      const escolherAliado = e => {
        const candidatos = opts.candidatos || [];
        const aliado = candidatos[UI.lutadorNoPonto(canvas, candidatos, e)];
        if (aliado && aliado !== hero) done({ selecionarHeroi: aliado });
      };
      if (battle) battle.heroiNoMenu = hero;
      canvas.addEventListener('pointerdown', escolherAliado);
      const done = (id) => {
        canvas.removeEventListener('pointerdown', escolherAliado);
        if (battle) battle.heroiNoMenu = null;
        hero.impulsoPlan = typeof id !== 'string' || id === '__voltar' || id === '__ataquez' ? 0 : boost;
        hero.impulsoMostra = 0;
        if (typeof id === 'string' && id.indexOf('__') !== 0) hero.ultimoGolpe = { id, boost };   // 🔁 Repetir (Treinamento)
        clearTimeout(fecharT);
        window.removeEventListener('keydown', key, true);
        box.classList.remove('open');
        FF.Audio.play('decide_charasel', 0.6);
        resolve(id);
      };
      window.addEventListener('keydown', key, true);
      if (mini) desenharImp();
      render();
      box.classList.add('open');
      if (anteriorVisivel) abrir();
      if (mini) requestAnimationFrame(() => { const h = cats.querySelector('.mg-slot:hover'); if (h) h.dispatchEvent(new Event('mouseenter')); });
    });
  },

  // estilo "radial": os golpes saem da categoria escolhida num arco (com os fios ligando)
  posicionarLeque(lista, cats, botao) {
    const n = lista.querySelectorAll('.mg-golpe').length;
    if (!n) return;
    requestAnimationFrame(() => {
      const lb = lista.getBoundingClientRect(), r = botao.getBoundingClientRect();
      // centro da categoria escolhida, em coordenadas da lista
      const cx = r.left + r.width / 2 - lb.left, cy = r.top + r.height / 2 - lb.top;
      const bs = [...lista.querySelectorAll('.mg-golpe')];
      const h = bs[0].offsetHeight, gap = h * 0.22, total = n * h + (n - 1) * gap;
      const R = Math.max(r.width * 1.25, total * 0.62);
      // arco centrado na categoria, sem sair do topo da lista
      let y0 = cy - total / 2 + h / 2;
      y0 = Math.max(h / 2, y0);
      lista.querySelectorAll('svg').forEach(x => x.remove());
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'mg-fios');
      bs.forEach((b, k) => {
        const y = y0 + k * (h + gap), dy = Math.max(-R * 0.95, Math.min(R * 0.95, y - cy));
        const x = cx + Math.sqrt(R * R - dy * dy) - r.width * 0.15;
        b.style.left = x + 'px'; b.style.top = (y - h / 2) + 'px';
        const pth = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pth.setAttribute('d', 'M' + (cx + r.width / 2) + ' ' + cy + ' C' + (cx + r.width) + ' ' + cy + ' ' + (x - 20) + ' ' + y + ' ' + x + ' ' + y);
        svg.appendChild(pth);
      });
      lista.style.minHeight = Math.max(total + h / 2, cy + h) + 'px';
      lista.prepend(svg);
    });
  },
};
