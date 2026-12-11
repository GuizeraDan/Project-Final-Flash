// Habilidades do usuário: golpes novos criados no Estúdio. Ficam em FF.Edicoes (data/edicoes.js,
// sincronizado pelo GitHub entre aparelhos).
// Cada habilidade pertence a um personagem; as "equipadas" entram no menu de golpes dele em qualquer
// batalha (chave "hab_<id>" em def.golpes). Ligar/desligar funciona até no meio da luta (menu de pausa).
window.FF = window.FF || {};

FF.Habilidades = {
  ler() { return FF.Edicoes.dados().habilidades || {}; },
  listar(personagem) {
    return Object.values(this.ler()).filter(h => (!personagem || h.personagem === personagem) && !FF.Edicoes.estadoGolpe(['habilidades', h.id]))
      .sort((a, b) => (a.personagem + a.nome).localeCompare(b.personagem + b.nome));
  },

  // salva (nova ou atualizando a mesma id); devolve a habilidade
  salvar({ id, nome, personagem, forma, golpe }) {
    const t = this.ler();
    id = id || (nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'hab') + '_' + Date.now().toString(36).slice(-4);
    const g = JSON.parse(JSON.stringify(golpe));
    g.nome = nome;
    g.habId = id;
    // no jogo a habilidade aparece como um golpe normal do personagem (sem ⭐ nem "criada no Estúdio")
    const ant = t[id];
    const h = { id, nome, personagem, forma: forma || null, golpe: g, equipada: ant ? ant.equipada : true, criada: ant ? ant.criada : Date.now(), editada: Date.now() };
    FF.Edicoes.set(['habilidades', id], h);
    return h;
  },
  apagar(id) { return FF.Edicoes.mudarEstadoGolpe(['habilidades', id], 'lixeira'); },
  equipar(id, sim) { const h = this.ler()[id]; if (h) FF.Edicoes.set(['habilidades', id], Object.assign({}, h, { equipada: !!sim })); },

  // Condições de estado compartilhadas entre o menu de batalha e a lista do Estúdio.
  // ❓ fase 3 (10/12): por que um golpe aparece (ou não) no menu num estado — as mesmas regras do menu de batalha
  // (FF.UI.visivel / meets / motivo), em português. estado = {forma, buffs: {id: true}}.
  // Devolve {aparece, fora: [motivos que tiram do menu], condicoes: [o que precisa na hora de usar], ok: [o que já vale]}
  porQue(def, id, estado) {
    const m = def && def.golpes && def.golpes[id], fora = [], cond = [], ok = [];
    const nomeF = (f) => (def.formas[f] && def.formas[f].nome) || f, nomeB = (b) => (def.buffs && def.buffs[b] && def.buffs[b].nome) || b;
    const forma = estado.forma, buffs = estado.buffs || {};
    if (!m) return { aparece: false, fora: ['Não está na ficha do personagem (habilidade não equipada ou de outro personagem).'], condicoes: [], ok: [] };
    const f = def.formas[forma];
    if (f && Array.isArray(f.golpes) && !f.golpes.includes(id) && !m.habId) fora.push('Não está na lista de golpes da forma ' + nomeF(forma) + ' (aba Personagens → Formas).');
    else ok.push('Está na lista da forma ' + nomeF(forma) + (m.habId ? ' (habilidade equipada)' : '') + '.');
    const cam = m.habId ? ['habilidades', m.habId] : ['golpes', def.id, id], est = FF.Edicoes && FF.Edicoes.estadoGolpe(cam);
    if (est) fora.push(est === 'lixeira' ? 'Está na Lixeira (menu Inativos).' : 'Está desativado (menu Inativos).');
    const mo = m.mostrar || {}, es = m.esconder || {};
    if (mo.forma && mo.forma !== forma) fora.push('Só aparece na forma ' + nomeF(mo.forma) + ' (agora: ' + nomeF(forma) + ').');
    else if (mo.forma) ok.push('Aparece na forma ' + nomeF(mo.forma) + '.');
    if (mo.buff && !buffs[mo.buff]) fora.push('Só aparece com o ' + nomeB(mo.buff) + ' ativo.');
    else if (mo.buff) ok.push('Aparece com o ' + nomeB(mo.buff) + ' ativo.');
    if ((es.forma || es.buff) && (!es.buff || buffs[es.buff]) && (!es.forma || es.forma === forma)) fora.push('Escondido ' + [es.forma && 'na forma ' + nomeF(es.forma), es.buff && 'com o ' + nomeB(es.buff)].filter(Boolean).join(' e ') + '.');
    const trava = FF.Battle && FF.Battle.travadoPorBuff ? FF.Battle.travadoPorBuff(m, buffs, def) : null;
    if (trava) fora.push('Travado durante o ' + trava + ' (Supremo e golpes em conjunto não saem num buff).');
    const dest = FF.Battle && FF.Battle.formaDestino ? FF.Battle.formaDestino(m) : null;
    if (dest && dest === forma) fora.push('Transforma em ' + nomeF(dest) + ', a forma atual.');
    else if (dest && (!def.formas[dest] || def.formas[dest].desativada)) fora.push('Transforma em ' + nomeF(dest) + ', que está desligada neste personagem.');
    const r = m.requer || {};
    if (m.custoKi) cond.push('Custa ' + m.custoKi + ' de ki.');
    if (m.custoFuria) cond.push('Custa ' + m.custoFuria + '% de Fúria.');
    if (m.supremo) cond.push('Precisa da Barra de Fúria cheia (Supremo).');
    if (r.forma && r.forma !== forma) cond.push('Só pode usar na forma ' + nomeF(r.forma) + '.');
    if (r.semBuff) cond.push('Não pode com o ' + nomeB(r.semBuff) + ' já ativo.');
    if (r.vidaAbaixo) cond.push('Só com a vida abaixo de ' + r.vidaAbaixo + '%.');
    if (r.rodadaMin) cond.push('Só a partir da rodada ' + r.rodadaMin + '.');
    if (r.parceiro) cond.push('Precisa de ' + (r.parceiro.id || 'o parceiro') + ' no time, de pé' + (r.parceiro.ki ? ', com ' + r.parceiro.ki + ' de ki' : '') + '.');
    return { aparece: !fora.length, fora, condicoes: cond, ok };
  },
  apareceNoEstado(golpe, forma, buffs) {
    const atende = c => (!c.buff || buffs[c.buff]) && (!c.forma || c.forma === forma);
    return (!golpe.mostrar || atende(golpe.mostrar)) && (!golpe.esconder || !atende(golpe.esconder));
  },

  formasDisponiveis(habilidade, def) {
    const usaAnim = (habilidade.golpe.roteiro || []).some(p => p.anim);
    return usaAnim && habilidade.forma && def.formas[habilidade.forma] ? [habilidade.forma] : Object.keys(def.formas);
  },

  // coloca/tira as habilidades equipadas no personagem (idempotente)
  sincronizar(def) {
    if (!def || !def.golpes) return;
    for (const k of Object.keys(def.golpes)) if (k.startsWith('hab_')) delete def.golpes[k];
    Object.values(def.formas).forEach(f => { f.golpes = (f.golpes || []).filter(k => !k.startsWith('hab_')); });
    // 🧬 variante herdada: as habilidades ⭐ do original vêm junto (as da própria variante, com o mesmo nome, mandam)
    const proprias = this.listar(def.id), nomes = new Set(proprias.map(h => h.nome));
    const herdadas = def.herdaDe ? this.listar(def.herdaDe).filter(h => !nomes.has(h.nome)) : [];
    for (const h of proprias.concat(herdadas)) {
      if (!h.equipada) continue;
      const k = 'hab_' + h.id;
      const g = JSON.parse(JSON.stringify(h.golpe));
      if (/^⭐\s*Habilidade criada/i.test(g.descricao || '')) g.descricao = '';   // texto padrão antigo: não aparece no jogo
      def.golpes[k] = g;
      // golpe com animações do próprio lutador só entra na forma em que foi criado (outra forma pode não ter a animação)
      this.formasDisponiveis(h, def).forEach(fid => def.formas[fid].golpes.push(k));
    }
  },

  // carrega os sprites que as cenas livres das habilidades usam
  async preparar(defs) {
    const cenas = [];
    defs.forEach(d => Object.entries(d.golpes || {}).forEach(([k, g]) => {
      if (k.startsWith('hab_')) (g.roteiro || []).forEach(p => p.cena && cenas.push(p.cena));
    }));
    if (FF.Cena) await Promise.all(cenas.map(c => FF.Cena.preparar(c)));
  },

  // aplica de novo em todos os lutadores de uma batalha em andamento
  async atualizarBatalha(b) {
    if (!b) return;
    const defs = [...new Set(b.all.map(f => f.def))];
    defs.forEach(d => this.sincronizar(d));
    await this.preparar(defs);
  },

  // lista com liga/desliga, usada na seleção da Batalha Livre e no menu de pausa
  // opts: { personagens: [ids] (filtra e ordena), nomes: {id: nome}, aoMudar(), editar(h) }
  painel(box, opts = {}) {
    box.innerHTML = '';
    let lista = this.listar();
    if (opts.personagens) lista = lista.filter(h => opts.personagens.includes(h.personagem));
    if (!lista.length) {
      const p = document.createElement('p');
      p.className = 'hab-vazio';
      p.textContent = opts.personagens
        ? 'Nenhuma habilidade para esses lutadores. Crie no Estúdio (Golpes e cenas → ＋ Novo) e use "💾 Salvar no jogo".'
        : 'Nenhuma habilidade ainda. Crie no Estúdio (Golpes e cenas → ＋ Novo) e use "💾 Salvar no jogo".';
      box.appendChild(p);
      return;
    }
    const nomes = opts.nomes || {};
    let grupo = null;
    lista.forEach(h => {
      if (h.personagem !== grupo) {
        grupo = h.personagem;
        const t = document.createElement('div');
        t.className = 'hab-grupo';
        t.textContent = nomes[grupo] || grupo;
        box.appendChild(t);
      }
      const row = document.createElement('label');
      row.className = 'hab-item' + (h.equipada ? ' on' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!h.equipada;
      cb.onchange = () => { this.equipar(h.id, cb.checked); row.classList.toggle('on', cb.checked); opts.aoMudar && opts.aoMudar(h); };
      const n = document.createElement('span');
      n.className = 'hab-nome';
      n.textContent = '⭐ ' + h.nome;
      const info = document.createElement('small');
      const g = h.golpe;
      info.textContent = (g.custoKi ? g.custoKi + ' ki' : 'sem ki') + ' · poder ' + (g.poder || 1);
      row.append(cb, n, info);
      if (opts.editar) {
        const ed = document.createElement('button');
        ed.type = 'button'; ed.textContent = '✏'; ed.title = 'Editar no Estúdio';
        ed.onclick = (e) => { e.preventDefault(); opts.editar(h); };
        row.appendChild(ed);
      }
      if (opts.apagar) {
        const x = document.createElement('button');
        x.type = 'button'; x.textContent = '🗑'; x.title = 'Apagar habilidade';
        x.onclick = (e) => {
          e.preventDefault();
          if (!confirm('Apagar a habilidade "' + h.nome + '"?')) return;
          this.apagar(h.id); this.painel(box, opts); opts.aoMudar && opts.aoMudar(h);
        };
        row.appendChild(x);
      }
      box.appendChild(row);
    });
  },
};
