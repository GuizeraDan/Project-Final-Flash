// Modo Treinamento: usa a mesma tela de escolha da Batalha Livre (FF.Selecao no modo "treino": até 3 de cada lado,
// formas) e as opções do treino ficam no menu de pausa (🥋 Opções do treino), mudando na hora:
// CPU ataca (normal / agressivo / só carrega ki / parado), CPU defende (dificuldade / nunca / sempre), vida infinita
// (CPU / os dois / nenhum), dificuldade, ki infinito e fúria cheia do seu time. Guardado em FF.Save "treinoCfg".
// A batalha recebe def.treino (lido em js/battle/battle.js) e não dá AP.
window.FF = window.FF || {};

FF.Treinar = {
  PADRAO: { cpuAcao: 'normal', cpuGuarda: 'dificuldade', vida: 'cpu', kiInf: false, furia: false, cpuGolpe: '' },
  cfg() { const c = Object.assign({}, this.PADRAO, FF.Save.get().treinoCfg || {}); return { cpuAcao: c.cpuAcao, cpuGuarda: c.cpuGuarda, vida: c.vida, kiInf: !!c.kiInf, furia: !!c.furia, cpuGolpe: c.cpuGolpe || '', dif: c.dif || {} }; },
  // título → Treinamento: abre a escolha de lutadores no modo treino
  abrir() { FF.Selecao.abrir('treino'); },
  // painel na pausa: lê e grava direto em FF.battle.def.treino (vale na hora)
  painel(el) {
    const b = FF.battle, t = b && b.def.treino;
    if (!t) return;
    const sel = (k) => el.querySelector('[data-t="' + k + '"]');
    ['cpuAcao', 'cpuGuarda', 'vida'].forEach(k => {
      sel(k).value = t[k];
      sel(k).onchange = () => { t[k] = sel(k).value; this.gravar(t); };
    });
    ['kiInf', 'furia'].forEach(k => {
      sel(k).checked = !!t[k];
      sel(k).onchange = () => { t[k] = sel(k).checked; this.gravar(t); };
    });
    // golpe fixo da CPU (084): golpes de todos os inimigos (um id que o inimigo não tem é ignorado)
    const cg = sel('cpuGolpe');
    if (cg) {
      cg.length = 1;
      const vistos = new Set();
      b.enemies.forEach(e => (e.form.golpes || []).forEach(id => { const m = e.def.golpes[id]; if (!m || vistos.has(id)) return; vistos.add(id); const o = document.createElement('option'); o.value = id; o.textContent = e.nome + ': ' + (m.nome || id); cg.appendChild(o); }));
      cg.value = t.cpuGolpe || '';
      cg.onchange = () => { t.cpuGolpe = cg.value; this.gravar(t); };
    }
    // 008: cada parte da dificuldade num controle próprio (vale na hora; "↺" volta à do nível)
    const dif = sel('dif');
    if (dif) {
      dif.innerHTML = '';
      const base = FF.Dificuldade.NIVEIS[FF.Dificuldade.id()];
      t.dif = t.dif || {};
      [['guarda', 'CPU defende (chance)', 0, 1, 0.02, (v) => Math.round(v * 100) + '%'], ['perfeita', 'Defesas da CPU que são perfeitas', 0, 1, 0.02, (v) => Math.round(v * 100) + '%'],
        ['contraPerf', 'CPU defende seu contra-ataque', 0, 1, 0.02, (v) => Math.round(v * 100) + '%'], ['janelaPerf', 'Sua janela perfeita', 0.03, 0.2, 0.005, (v) => Math.round(v * 1000) + ' ms']].forEach(([k, nome, mn, mx, pa, fmt]) => {
        const l = document.createElement('label'); l.className = 'treino-dif';
        const r = document.createElement('input'); r.type = 'range'; r.min = mn; r.max = mx; r.step = pa; r.value = t.dif[k] != null ? t.dif[k] : base[k];
        const v = document.createElement('span'); v.textContent = fmt(+r.value) + (t.dif[k] != null ? '' : ' (nível)');
        r.oninput = () => { t.dif[k] = +r.value; v.textContent = fmt(+r.value); this.gravar(t); };
        l.append(document.createTextNode(nome + ' '), r, v); dif.appendChild(l);
      });
      const bt = document.createElement('button'); bt.textContent = '↺ Voltar ao nível ' + base.nome; bt.onclick = () => { t.dif = {}; this.gravar(t); this.painel(el); };
      dif.appendChild(bt);
    }
    // ⏱ toques em ms (010/085) e 🤖 explicação da IA (014)
    const tq = sel('toques');
    if (tq) {
      const l = (b.tentativas || []).slice(-12).reverse();
      const nome = { perfeita: '⭐ perfeita', aceita: '✓ aceita', adiantada: '⏪ cedo', atrasada: '⏩ tarde', bloqueada: '⛔ bloqueada (toque cedo antes)' };
      tq.innerHTML = l.length ? '' : '<p class="hab-dica">Nenhum toque ainda.</p>';
      l.forEach(x => { const d = document.createElement('div'); d.className = 'treino-toque t-' + x.resultado; d.textContent = (nome[x.resultado] || x.resultado) + ' · ' + (x.ms == null ? '—' : x.ms + ' ms') + ' · ' + (x.modo === 'guarda' ? 'guarda' : 'crítico') + ' (janela ' + x.janela + ' ms, perfeita ≤' + x.perfeito + ' ms)'; tq.appendChild(d); });
    }
    // 103: esperas antes do 1º contato do último golpe (comando → contato, com o cartão)
    const esp = sel('esperas');
    if (esp) {
      const ev = b.eventos || [];
      const ia = [...ev].reverse().findIndex(e => e.tipo === 'acao' && e.alvo && e.ator);
      const ac = ia >= 0 ? ev[ev.length - 1 - ia] : null;
      const ct = ac && ev.slice(ev.indexOf(ac)).find(e => e.tipo === 'contato' && e.ator === ac.ator);
      esp.textContent = ac && ct ? ac.ator + ' · ' + ac.golpe + ': ' + ((ct.t - ac.t)).toFixed(2).replace('.', ',') + ' s do começo da ação ao 1º contato (inclui cartão, entrada da cena e aproximação). Golpes com "esperarCartao: false" começam junto com o cartão.' : 'Nenhum golpe com contato ainda.';
    }
    const ia = sel('ia');
    if (ia && FF.AI.explicar) ia.textContent = FF.AI.explicar(FF.AI.ultimo);
    sel('dificuldade').value = FF.Dificuldade.id();
    sel('dificuldade').onchange = () => FF.Dificuldade.mudar(sel('dificuldade').value);
  },
  gravar(t) {
    FF.Save.set({ treinoCfg: { cpuAcao: t.cpuAcao, cpuGuarda: t.cpuGuarda, vida: t.vida, kiInf: t.kiInf, furia: t.furia, cpuGolpe: t.cpuGolpe || '', dif: t.dif || {} } });
    // "Lutar de novo" recarrega a definição guardada: leva as opções novas
    try { const d = JSON.parse(sessionStorage.getItem('ff_livre_def') || 'null'); if (d && d.treino) { d.treino = Object.assign({}, t); sessionStorage.setItem('ff_livre_def', JSON.stringify(d)); } } catch (e) { /* nada */ }
    // vida infinita desligada no meio do treino: quem estava "segurado" em 1 continua de pé
    const b = FF.battle;
    if (b && b.planejando) b.all.forEach(f => { if (!f.isHero && f.intencao && t.cpuAcao === 'parado') f.intencao = { icone: '💤', alvo: null }; });
  },
};
