// Estúdio Final Flash — aba "Personagens": atributos, formas (sprite, animações básicas, vozes, retrato,
// lista e ordem dos golpes no menu), buffs (tinta + aura), IA e criação de personagens novos a partir de
// qualquer sprite. Salva em FF.Edicoes seção personagens[id] (campos de topo que substituem os do JSON,
// ou {novo: true, def} para personagem criado aqui). Os golpes em si são editados na aba Golpes.
(function () {
  const E = () => FF.Estudio;
  const CAMPOS = ['nome', 'formaInicial', 'atributos', 'vozes', 'formas', 'buffs', 'ia', 'familia', 'periodo', 'custo', 'regras'];
  const ATRIBUTOS = [['hp', 'Vida (HP)'], ['ataque', 'Ataque'], ['defesa', 'Defesa'], ['kiMax', 'Ki máximo'], ['kiInicial', 'Ki inicial'], ['kiPorTurno', 'Ki por turno'], ['velocidade', 'Velocidade']];
  const ANIMS = [['parado', 'Parado'], ['dano1', 'Dano 1'], ['dano2', 'Dano 2'], ['guarda', 'Guarda'], ['lancado', 'Lançado'], ['caido', 'Caído'], ['avancar', 'Avançar'], ['recuar', 'Recuar'], ['teleporte', 'Teleporte']];
  const MULTS = [['ataque', 'Ataque ×'], ['defesa', 'Defesa ×'], ['velocidade', 'Velocidade ×']];
  const NAO_LUTADOR = /^(fx|fx_extra|hud_zl3|retratos|cenarios_preview|stage_)/;
  // nomes parecidos para o mapeamento automático: [nomes exatos], regex
  const AUTO = {
    parado: [['Parado', 'Idle', 'Stand'], /parado|idle|stand/i],
    dano1: [['Dano_Chao1', 'Dano1', 'Hit1'], /dano|hit|damage/i],
    dano2: [['Dano_Chao2', 'Dano2', 'Hit2'], /dano.*2|hit.*2|damage.*2/i],
    guarda: [['Defesa_Chao', 'Guarda', 'Defesa', 'Block'], /defesa|guarda|block|guard/i],
    lancado: [['SendoLancado_LADO', 'Lancado'], /lancado|lançado|knock|thrown/i],
    caido: [['Caido', 'Down', 'KO'], /caido|caído|down|\bko\b/i],
    avancar: [['MovimentoParaFrente', 'Avancar', 'Dash', 'Walk'], /frente|avan|dash|walk|run/i],
    recuar: [['MovimentoParaTras', 'Recuar', 'Back'], /tras|trás|recu|back/i],
    teleporte: [['Teletransporte_Chao', 'Teleporte', 'Teleport'], /teletransporte|teleport/i],
  };

  const P = {
    id: 'personagens', nome: 'Personagens', icone: '🧑',
    ids: [], defs: {}, salvo: {}, hist: {}, docs: {},
    pid: null, doc: null, sub: 'atributos', formaSel: null, buffSel: null,
    animSel: 'parado', buffPrev: '', fundo: 'campo', oponente: 'raditz',
    get historico() { return this.pid ? this.hist[this.pid] : null; },

    // ---------- montagem ----------
    async montar(el) {
      this.el = el;
      el.innerHTML = '';
      const esq = E().el('div', 'es-lado ep-lista-lado');
      const tit = E().el('div', 'es-titulo', 'Personagens');
      tit.appendChild(E().botao('＋ Novo', () => this.dialogoNovo(), 'Criar personagem a partir de um sprite', 'es-mais es-bt-ouro'));
      this.lista = E().el('div', 'es-rolar es-lista ep-lista');
      this.buscaLista = document.createElement('input'); this.buscaLista.type = 'search'; this.buscaLista.className = 'ep-busca ep-busca-lista'; this.buscaLista.placeholder = '🔎 Buscar personagem ou período';
      this.buscaLista.oninput = () => { clearTimeout(this._tBusca); this._tBusca = setTimeout(() => this.renderLista(), 120); };
      esq.append(tit, this.buscaLista, this.lista);

      const centro = E().el('div', 'es-centro');
      this.barra = E().el('div', 'es-barra ep-barra');
      this.palco = E().el('div', 'es-palco-wrap ep-palco');
      this.cv = document.createElement('canvas');
      this.cv.width = 480; this.cv.height = 300;
      this.palco.appendChild(this.cv);
      this.info = E().el('div', 'es-palco-info');
      this.palco.appendChild(this.info);
      centro.append(this.barra, this.palco);

      const dir = E().el('div', 'es-lado dir ep-dir');
      this.cab = E().el('div', 'ep-cab');
      this.subAbas = E().el('div', 'ep-subabas');
      this.painel = E().el('div', 'es-rolar ep-painel');
      this.rodape = E().el('div', 'es-barra ep-rodape');
      dir.append(this.cab, this.subAbas, this.painel, this.rodape);
      el.append(esq, centro, dir);
      E().colunasCompactas(el, [['Elenco', esq], ['Prévia', centro], ['Ficha', dir]], 2);
      E().ladoRedimensionavel(esq, 'personagens_esq', 'esq', 400, { esconder: '🧑 Elenco' });
      E().ladoRedimensionavel(dir, 'personagens_dir', 'dir', 520, { titulo: ':scope > .ep-cab', antes: true, esconder: '📋 Ficha' });

      this.oponente = E().rascunho.ler('pers_oponente') || 'raditz';
      await this.carregarLista();
      const ult = E().rascunho.ler('pers_sel');
      await this.selecionar(this.ids.includes(ult) ? ult : this.ids[0]);
    },

    async carregarLista() {
      const ids = FF.Assets.listaPersonagens().slice();
      this.ids = [];
      for (const id of ids) {
        try { this.defs[id] = await FF.Assets.loadCharacter(id); this.ids.push(id); }
        catch (e) { console.log('[Estúdio] personagem não carregou:', id, e.message); }
      }
      this.renderLista();
    },

    edicao(id) { return (FF.Edicoes.dados().personagens || {})[id] || null; },
    ehNovo(id) { const e = this.edicao(id); return !!(e && e.novo); },

    // família do personagem (períodos/variantes ficam juntos: Goku (Início), Goku (Mid)…)
    renderLista() {
      this.lista.innerHTML = '';
      const f = ((this.buscaLista && this.buscaLista.value) || '').trim().toLowerCase();
      const ficha = id => id === this.pid && this.doc ? this.doc : this.defs[id];
      const grupos = FF.agruparPersonagens(this.ids, ficha);
      this.ids = grupos.flatMap(g => g.membros.map(m => m.id));
      this._famAbertas = this._famAbertas || new Set(E().rascunho.ler('pers_fam_abertas') || []);
      for (const { chave: k, familia, membros } of grupos) {
        const ids = membros.filter(m => [m.nome, m.id, m.periodo, familia].join(' ').toLowerCase().includes(f)).map(m => m.id);
        if (ids.length > 1) {
          const aberta = f || this._famAbertas.has(k) || ids.includes(this.pid);
          const h = E().el('div', 'ep-fam' + (aberta ? ' aberta' : ''));
          h.textContent = (aberta ? '▾ ' : '▸ ') + familia + '  ·  ' + ids.length + ' períodos';
          h.onclick = () => { if (this._famAbertas.has(k)) this._famAbertas.delete(k); else this._famAbertas.add(k); E().rascunho.gravar('pers_fam_abertas', [...this._famAbertas]); this.renderLista(); };
          this.lista.appendChild(h);
          if (!aberta) continue;
        }
        for (const id of ids) this.itemLista(id, ids.length > 1);
      }
    },
    itemLista(id, naFamilia) {
      {
        const d = this.defs[id];
        const it = E().el('div', 'es-item ep-item' + (id === this.pid ? ' sel' : '') + (naFamilia ? ' ep-var' : ''));
        it.dataset.id = id;
        const cv = document.createElement('canvas'); cv.width = 30; cv.height = 42;
        const n = E().el('span', 'ep-nome'); n.textContent = (id === this.pid && this.doc ? this.doc.nome : d.nome) || id;
        it.append(cv, n);
        const ed = this.edicao(id);
        if (ed && ed.novo) it.appendChild(E().el('span', 'tag', '⭐'));
        else if (ed) it.appendChild(E().el('span', 'tag alt', '✎'));
        if (this.sujo(id)) it.appendChild(E().el('span', 'tag ep-sujo', '•'));
        const s = E().el('small'); s.textContent = id; it.appendChild(s);
        it.title = ed && ed.novo ? 'Criado no Estúdio' : ed ? 'Alterado no Estúdio' : 'Original';
        it.onclick = () => this.selecionar(id);
        const per = (id === this.pid && this.doc ? this.doc : d).periodo;
        if (per) it.appendChild(E().el('span', 'tag ep-per', per.replace(/[<>&]/g, '')));
        this.lista.appendChild(it);
        const dd = id === this.pid && this.doc ? this.doc : d;
        FF.Retrato.noCanvas(cv, dd, dd.formaInicial, 'retrato').catch(() => null);
      }
    },

    // documento editável: só os campos de topo (original) ou a definição inteira (novo)
    docDe(id) {
      if (this.ehNovo(id)) return E().copia(this.edicao(id).def);
      const d = this.defs[id], o = {};
      CAMPOS.forEach(k => { if (d[k] !== undefined) o[k] = E().copia(d[k]); });
      return o;
    },
    sujo(id) {
      const doc = id === this.pid ? this.doc : this.docs[id];
      return !!(doc && this.salvo[id] && JSON.stringify(this.limpo(doc)) !== this.salvo[id]);
    },
    // cópia sem objetos vazios e sem null (os painéis criam {} vazios ao mostrar os campos)
    limpo(o) {
      if (Array.isArray(o)) return o.map(x => this.limpo(x));
      if (!o || typeof o !== 'object') return o;
      const r = {};
      for (const [k, v] of Object.entries(o)) {
        if (v === null || v === undefined) continue;
        const c = this.limpo(v);
        if (c && typeof c === 'object' && !Array.isArray(c) && !Object.keys(c).length) continue;
        r[k] = c;
      }
      return r;
    },

    async selecionar(id) {
      if (!id) { this.painel.innerHTML = '<p class="es-vazio">Nenhum personagem.</p>'; return; }
      if (this.pid && this.doc) this.docs[this.pid] = this.doc;
      this.pid = id;
      E().rascunho.gravar('pers_sel', id);
      if (!this.docs[id]) {
        const base = this.docDe(id);
        this.salvo[id] = JSON.stringify(this.limpo(base));
        const r = E().rascunho.ler('pers_' + id);
        if (r && r.formas && JSON.stringify(this.limpo(r)) !== this.salvo[id]) {
          // rascunho diferente do salvo: pergunta (antes recuperava sozinho — um rascunho velho, de antes de salvar
          // noutro aparelho, trazia de volta formas/buffs antigos, ex.: a forma SSJ e a aura velha do Kaioken)
          const quando = E().rascunho.ler('pers_' + id + '_quando');
          const fs = (o) => Object.keys(o.formas || {}).join(', ') || '—';
          const bs = (o) => Object.keys(o.buffs || {}).join(', ') || '—';
          const txt = 'Há um rascunho NÃO salvo de ' + (base.nome || id) + (quando ? ' (de ' + new Date(quando).toLocaleString('pt-BR') + ')' : ' (antigo, sem data)') + ' diferente do que está salvo no jogo.\n\n' +
            'Rascunho → formas: ' + fs(r) + ' · buffs: ' + bs(r) + '\nSalvo no jogo → formas: ' + fs(base) + ' · buffs: ' + bs(base);
          const usar = await E().escolha('Rascunho não salvo', txt, [{ txt: 'Usar o salvo no jogo (descarta o rascunho)', valor: false, cls: 'es-bt-ouro', foco: true }, { txt: 'Usar o rascunho', valor: true }]);
          if (usar) { this.docs[id] = r; E().aviso('Rascunho de ' + (base.nome || id) + ' aberto — lembre de 💾 Salvar no jogo.'); }
          else { this.docs[id] = base; E().rascunho.gravar('pers_' + id, null); E().rascunho.gravar('pers_' + id + '_quando', null); }
        }
        else this.docs[id] = base;
      }
      this.doc = this.docs[id];
      if (!this.hist[id]) {
        this.hist[id] = new (E().Historico)(() => this.doc, (s) => { this.doc = this.docs[this.pid] = s; this.depoisDeMudar(true); });
        this.hist[id].zerar('Abrir');
      }
      this.formaSel = this.doc.formas && this.doc.formas[this.formaSel] ? this.formaSel : (this.doc.formaInicial || Object.keys(this.doc.formas || {})[0]);
      this.buffSel = null; this.buffPrev = '';
      await this.carregarSprites();
      this.renderLista();
      this.renderTudo();
      E().renderHist();
    },

    async carregarSprites() {
      const ids = new Set(Object.values(this.doc.formas || {}).flatMap(FF.SpriteSet.spritesDaForma).concat(FF.SpriteSet.spritesDosBuffs(this.doc)));
      await Promise.all([...ids].map(s => FF.Assets.loadSprite(s).catch(() => null)));
    },

    // ---------- mudanças ----------
    mudar(rotulo, juntar) {
      this.hist[this.pid].marcar(rotulo, juntar);
      this.depoisDeMudar(false);
    },
    depoisDeMudar(reconstruir) {
      const sujo = this.sujo(this.pid);
      E().rascunho.gravar('pers_' + this.pid, sujo ? this.doc : null);
      E().rascunho.gravar('pers_' + this.pid + '_quando', sujo ? Date.now() : null);
      if (reconstruir) this.renderTudo(); else { this.renderCab(); this.renderRodape(); this.renderBarra(); }
      this._prev = null;
      clearTimeout(this._tLista);
      this._tLista = setTimeout(() => this.renderLista(), 250);
    },

    // campo ligado a obj[chave]
    cp(obj, chave, tipo, rotulo, opts = {}) {
      return E().campo(tipo, rotulo, obj[chave], (v, juntar) => {
        if (v === undefined || (tipo === 'numero' && isNaN(v))) delete obj[chave]; else obj[chave] = v;
        this.mudar(rotulo, juntar);
        if (opts.depois) opts.depois(v);
      }, opts);
    },

    forma() { return (this.doc.formas || {})[this.formaSel]; },
    golpesDisp(comHab) {
      const g = Object.assign({}, this.ehNovo(this.pid) ? (this.doc.golpes || {}) : (this.defs[this.pid].golpes || {}));
      // ⭐ habilidades criadas no Estúdio para este personagem (no jogo viram golpes "hab_<id>")
      if (comHab && FF.Habilidades) FF.Habilidades.listar(this.pid).forEach(h => { g['hab_' + h.id] = Object.assign({}, h.golpe, { nome: '⭐ ' + (h.nome || h.golpe.nome || h.id) + (h.equipada ? '' : ' (desligada)') }); });
      return g;
    },
    animsDoSprite(spriteId, forma) {
      const s = FF.Assets.sprites[spriteId];
      const l = s ? Object.keys(s.def.anims) : [];
      Object.keys((forma && forma.animsDerivadas) || {}).forEach(n => { if (!l.includes(n)) l.push(n); });
      return l;
    },
    fxSet(nome) {
      for (const id of ['fx', 'fx_extra']) { const s = FF.Assets.sprites[id]; if (s && s.has(nome)) return s; }
      return null;
    },

    // ---------- render ----------
    renderTudo() { this.renderCab(); this.renderSubAbas(); this.renderPainel(); this.renderRodape(); this.renderBarra(); this._prev = null; },

    renderCab() {
      const novo = this.ehNovo(this.pid), ed = this.edicao(this.pid);
      this.cab.innerHTML = '';
      const t = E().el('div', 'ep-cab-nome');
      t.textContent = (this.doc.nome || this.pid) + ' ';
      const s = E().el('small'); s.textContent = novo ? '⭐ criado no Estúdio' : ed ? '✎ alterado' : 'original'; t.appendChild(s);
      if (this.sujo(this.pid)) { const u = E().el('span', 'ep-naosalvo', '● não salvo'); t.appendChild(u); }
      this.cab.appendChild(t);
    },

    renderSubAbas() {
      this.subAbas.innerHTML = '';
      [['atributos', 'Atributos'], ['formas', 'Formas'], ['buffs', 'Buffs'], ['estados', '🗂 Estados'], ['ia', 'IA'], ['regras', '⚙ Regras']].forEach(([k, n]) => {
        const b = E().botao(n, () => { this.sub = k; this.renderSubAbas(); this.renderPainel(); }, null, this.sub === k ? 'sel' : '');
        b.dataset.sub = k;
        this.subAbas.appendChild(b);
      });
    },

    renderPainel() {
      const top = this.painel.scrollTop;
      this.painel.innerHTML = '';
      if (!this.doc) return;
      ({ atributos: () => this.pAtributos(), formas: () => this.pFormas(), buffs: () => this.pBuffs(), estados: () => this.pEstados(), ia: () => this.pIA(), regras: () => this.pRegras() })[this.sub]();
      this.painel.scrollTop = top;
    },

    // 🗂 fase 5 (10/12): tabela de estados — ações × (formas, buffs por cima da forma, Sparking). Cada célula é a pose que
    // a luta usa (FF.Estados.pose = código do FF.Fighter); "= forma" = herdada. Clicar toca na prévia; 🖼 troca a
    // animação daquela camada (forma.animsBiblioteca / buff.animsBiblioteca); ↺ volta à herdada.
    async pEstados() {
      const p = this.painel, d = Object.assign({}, this.doc, { id: this.pid });
      const ajuda = E().el('p', 'es-dica', 'Cada coluna é um estado do lutador. A forma é a base; o buff e o Sparking são camadas por cima: só trocam o que você escolher, o resto vem da forma (= forma). A tabela usa a mesma regra da luta.');
      p.appendChild(ajuda);
      const faltam = FF.Estados.spritesDe(d).filter(id => !FF.Assets.sprites[id]);
      if (faltam.length) {
        const c = E().el('p', 'es-dica', '⏳ carregando ' + faltam.length + ' sprite(s)…'); p.appendChild(c);
        await Promise.all(faltam.map(id => FF.Assets.loadSprite(id).catch(() => null)));
        if (this.sub !== 'estados') return;
        c.remove();
      }
      const estados = FF.Estados.lista(d);
      const tab = E().el('table', 'ep-estados');
      const cab = document.createElement('tr');
      cab.appendChild(E().el('th', null, 'Ação'));
      estados.forEach(es => {
        const th = E().el('th', 'ep-est-' + es.camada);
        th.appendChild(E().el('div', 'ep-est-nome', (es.camada === 'buff' ? '✨ ' : es.camada === 'forma' ? '🧍 ' : '') + es.nome));
        if (es.sobre) th.appendChild(E().el('div', 'ep-est-sobre', 'sobre ' + es.sobre));
        cab.appendChild(th);
      });
      tab.appendChild(cab);
      const NOMES = { forma: '', biblioteca: '📚 biblioteca', buff: '✨ do buff', sparking: '⚡ Sparking', reacao: '↪ equivalente', falta: '✕ falta' };
      FF.Estados.ACOES.forEach(([acao, rot]) => {
        const tr = document.createElement('tr');
        tr.appendChild(E().el('th', 'ep-est-acao', rot));
        const base = {};
        estados.forEach(es => {
          const r = FF.Estados.pose(d, es, acao);
          const td = E().el('td', 'ep-est-cel de-' + r.de);
          td.dataset.estado = es.id; td.dataset.acao = acao; td.dataset.anim = r.anim || '';
          if (es.camada === 'forma' && es.forma === FF.Fighter.formaInicial(d)) Object.assign(base, { [acao]: r.anim });
          const herdada = es.camada !== 'forma' && r.de !== 'buff' && r.de !== 'sparking' && r.anim === FF.Estados.pose(d, { forma: es.forma, buffs: [] }, acao).anim;
          if (herdada) td.classList.add('herdada');
          const cv = document.createElement('canvas'); cv.width = 56; cv.height = 56; cv.className = 'ep-est-mini';
          if (r.existe) try { E().miniatura(cv, r.set, r.anim, 0); } catch (e) { /* sem miniatura */ }
          td.appendChild(cv);
          const nome = E().el('div', 'ep-est-anim', herdada ? '= forma' : (r.anim || '—').replace(/^@biblioteca:/, '📚 '));
          nome.title = (r.anim || 'sem animação') + (NOMES[r.de] ? ' · ' + NOMES[r.de] : '');
          td.appendChild(nome);
          if (!herdada && NOMES[r.de]) td.appendChild(E().el('div', 'ep-est-de', NOMES[r.de]));
          td.title = 'Clique para ver na prévia';
          td.onclick = (ev) => {
            if (ev.target.closest('button')) return;
            this.formaSel = es.forma; this.buffPrev = es.buffs[0] || '';
            this.animSel = es.sparking && acao === 'parado' ? 'sparking' : acao;
            this._prev = null; this.renderBarra();
            tab.querySelectorAll('td.sel').forEach(x => x.classList.remove('sel')); td.classList.add('sel');
          };
          // trocar a animação desta camada (forma ou buff); o Sparking se edita em Atributos → ⚡ Sparking
          if (es.camada !== 'sparking') {
            const dono = es.camada === 'buff' ? (this.doc.buffs || {})[es.buffs[0]] : (this.doc.formas || {})[es.forma];
            const bts = E().el('div', 'ep-est-bts');
            bts.appendChild(E().botao('🖼', () => FF.Estudio.escolherSprite({ titulo: '🗂 ' + rot + ' — ' + es.nome, inicio: (r.set && r.set.def && r.set.def.id) || dono.sprite, forcarInicio: true,
              aoEscolher: (anim, sprite) => { dono.animsBiblioteca = dono.animsBiblioteca || {}; dono.animsBiblioteca[acao] = { sprite, anim }; this.mudar(rot + ' (' + es.nome + ')'); this._prev = null; this.renderPainel(); } }),
              'Escolher a animação de "' + rot + '" ' + (es.camada === 'buff' ? 'enquanto o buff durar' : 'nesta forma')));
            if (dono && dono.animsBiblioteca && dono.animsBiblioteca[acao]) bts.appendChild(E().botao('↺', () => { delete dono.animsBiblioteca[acao]; if (!Object.keys(dono.animsBiblioteca).length) delete dono.animsBiblioteca; this.mudar(rot + ' (' + es.nome + ')'); this._prev = null; this.renderPainel(); },
              es.camada === 'buff' ? 'Voltar à da forma' : 'Voltar à animação original da forma'));
            td.appendChild(bts);
          }
          tr.appendChild(td);
        });
        tab.appendChild(tr);
      });
      const rolar = E().el('div', 'ep-estados-rolar'); rolar.appendChild(tab);
      p.appendChild(rolar);
      p.appendChild(E().el('p', 'es-dica', 'Legenda: 📚 escolhida da biblioteca · ✨ do buff · ⚡ pose do Sparking (Atributos → ⚡ Sparking) · ↪ equivalente (o lutador não tem essa animação e usa a parecida) · ✕ falta.'));
    },

    renderRodape() {
      this.rodape.innerHTML = '';
      const sv = E().botao('💾 Salvar no jogo', () => this.salvar(), 'Vale no jogo todo (e em todos os aparelhos com o ☁)', 'es-bt-ouro');
      sv.dataset.ep = 'salvar';
      this.rodape.appendChild(sv);
      if (this.ehNovo(this.pid)) {
        this.rodape.appendChild(E().botao('🗑 Apagar', () => this.apagarNovo(), 'Apagar este personagem criado no Estúdio', 'es-bt-perigo'));
      } else {
        const o = E().botao('↺ Original', () => this.original(), 'Volta ao personagem original do jogo');
        o.disabled = !this.edicao(this.pid) && !this.sujo(this.pid);
        this.rodape.appendChild(o);
      }
      this.rodape.appendChild(E().botao('⧉', () => this.dialogoNovo(this.pid), 'Duplicar como personagem novo'));
      if (FF.EstudioHistorico) this.rodape.appendChild(E().botao('🕘', () => FF.EstudioHistorico.abrir(['personagens', this.pid], { titulo: this.doc.nome || this.pid, aoRestaurar: () => this.recarregar(this.pid, true) }), 'Versões anteriores salvas deste personagem (histórico do GitHub)'));
      this.rodape.appendChild(E().botao('{ }', () => this.verJSON(), 'Ver/colar o JSON do personagem'));
    },

    renderBarra() {
      const b = this.barra;
      b.innerHTML = '';
      const f = this.forma() || {};
      const lAnim = ANIMS.map(a => [a[0], a[1]]).concat(Object.keys(FF.Fighter.reacoes).map(n => [n, n]), [['vitoria', 'Vitória'], ['sparking', '⚡ Sparking']]);
      const sa = E().campo('select', 'Anim', this.animSel, (v) => { this.animSel = v; this._prev = null; }, { lista: lAnim });
      const fs = E().campo('select', 'Forma', this.formaSel, (v) => { this.formaSel = v; this._prev = null; if (this.sub === 'formas') this.renderPainel(); }, { lista: Object.entries(this.doc.formas || {}).map(([k, x]) => [k, x.nome || k]) });
      const bs = E().campo('select', 'Buff', this.buffPrev, (v) => { this.buffPrev = v; this._prev = null; }, { lista: [['', '(nenhum)']].concat(Object.entries(this.doc.buffs || {}).map(([k, x]) => [k, x.nome || k])) });
      const fu = E().campo('select', 'Fundo', this.fundo, (v) => { this.fundo = v; }, { lista: [['campo', 'Campo'], ['escuro', 'Escuro']] });
      [sa, fs, bs, fu].forEach(c => { c.classList.add('ep-mini'); b.appendChild(c); });
      b.appendChild(E().el('span', 'sep'));
      const op = E().campo('select', 'contra', this.oponente, (v) => { this.oponente = v; E().rascunho.gravar('pers_oponente', v); }, { lista: this.ids.map(i => [i, (this.defs[i] || {}).nome || i]) });
      op.classList.add('ep-mini');
      b.appendChild(op);
      const t = E().botao('▶ Testar na Batalha Livre', () => this.testar(), 'Abre uma Batalha Livre em outra aba (usa a versão salva)', 'es-bt-ouro');
      t.dataset.ep = 'testar';
      b.appendChild(t);
      void f;
    },

    // ---------- 🪪 arte padrão do cartão de ataque (todas as formas ou uma forma) — grava direto em edicoes.artes ----------
    grupoArte() {
      const id = this.pid, d = this.doc || {}, g = E().grupo('🪪 Arte de ataque (padrão)', false);
      g.appendChild(E().el('p', 'es-dica', 'Vale para os golpes dele que não têm arte própria (a do golpe se importa nas propriedades do golpe, aba Golpes). Pode ter uma por forma.'));
      const formas = Object.keys(d.formas || {});
      this._arteForma = this._arteForma != null ? this._arteForma : '';
      if (formas.length > 1) g.appendChild(E().campo('select', 'Para', this._arteForma, (v) => { this._arteForma = v; this.renderPainel(); },
        { lista: [['', 'todas as formas']].concat(formas.map(f => [f, 'forma ' + ((d.formas[f] || {}).nome || f)])) }));
      const fid = this._arteForma || d.formaInicial || formas[0];
      const chave = this._arteForma ? id + ':' + this._arteForma : id;
      const ed = (FF.Edicoes.dados().artes || {});
      const her = this._arteForma ? ed[id] || null : null;
      g.appendChild(FF.EstudioArte.painel({ def: Object.assign({ id }, d), formId: fid, texto: 'Nome do golpe', atual: ed[chave] || null, herdadaArte: her, chave: chave.replace(':', '_'),
        titulo: '🪪 Arte de ataque — ' + (d.nome || id) + (this._arteForma ? ' (' + this._arteForma + ')' : ''),
        herdada: her ? 'Esta forma usa a arte de todas as formas.' : 'Sem arte: os golpes usam a arte do Z Legends 3.',
        aoSalvar: (arte) => { FF.Edicoes.set(['artes', chave], arte || null); E().aviso(arte ? '🪪 Arte salva — vale no jogo.' : '🪪 Arte tirada.', 'ok'); this.renderPainel(); } }));
      g.appendChild(E().el('div', 'es-sub', 'Imagem padrão do supremo'));
      const recortes = FF.Edicoes.dados().artesSupremo || {};
      g.appendChild(FF.EstudioArte.painelSupremo({
        atual: recortes[chave], herdada: this._arteForma ? recortes[id] : null,
        chave, texto: 'Golpe supremo', palco: this.cv,
        aoSalvar: (arte) => {
          FF.Edicoes.set(['artesSupremo', chave], arte);
          E().aviso(arte ? 'Imagem padrão do supremo salva.' : 'Imagem padrão removida.', 'ok');
          this.renderPainel();
        },
      }));
      return g;
    },

    // ---------- ⚡ Sparking (Fúria cheia): aura em loop e pose parada enquanto durar ----------
    // grava direto em edicoes.sparking.visual[id] (não depende do 💾 do personagem); a cena de entrada fica na aba Golpes
    grupoSparking() {
      const id = this.pid, g = E().grupo('⚡ Sparking (Fúria cheia)', false);
      const v = E().copia(FF.Sparking.visual(id) || {});
      const gravar = (txt) => { const vazio = !v.parado && !(v.aura && v.aura.anim); FF.Edicoes.setDepois(['sparking', 'visual', id], vazio ? null : E().copia(v), 1500); E().aviso('⚡ ' + txt + ' — vale no jogo.', 'ok'); };
      g.appendChild(E().el('p', 'es-dica', 'Enquanto a Fúria estiver cheia: uma aura em loop em volta dele e, se quiser, uma pose parada diferente. Volta ao normal quando a Fúria é gasta. A cena que toca quando ela enche: aba Golpes → ⚡ Entrada no Sparking.'));
      g.appendChild(E().botao('Editar entrada no Sparking', async () => {
        const forma = this.formaSel;
        await E().abrir('golpes');
        const aba = E().ativa;
        if (aba.id !== 'golpes' || !aba._montada) return;
        await aba.confirmarTroca(async () => {
          await aba.aplicarCfg({ ...aba.cfg, atacante: id, forma, buff: null,
            alvo: aba.cfg.alvo === id ? (id === 'raditz' ? 'goku' : 'raditz') : aba.cfg.alvo });
          aba.abrirSparking(id);
        });
      }));
      const au = v.aura || null;
      const rot = E().el('p', 'es-dica'); rot.textContent = au && au.anim ? 'Aura: ' + au.anim + (au.sprite ? ' (' + au.sprite + ')' : '') : 'Sem aura.';
      g.appendChild(rot);
      g.appendChild(E().botao('🎞 Escolher aura…', () => E().escolherSprite({ titulo: '⚡ Aura do Sparking', atual: au ? { sprite: au.sprite, anim: au.anim } : null, inicio: (au && au.sprite) || 'efeitos',
        aoEscolher: (a, sid) => { v.aura = Object.assign({ escala: 1 }, v.aura || {}, { anim: a, sprite: sid }); gravar('Aura do Sparking'); this.renderPainel(); } })));
      if (au && au.anim) {
        const ch = (k, n, o) => g.appendChild(E().campo('numero', n, au[k], (x) => { if (x === '' || x == null || isNaN(x)) delete au[k]; else au[k] = +x; gravar(n); }, o));
        ch('escala', 'Escala', { passo: 0.05, min: 0 });
        ch('dx', 'Desloc. X', { passo: 1 });
        ch('dy', 'Desloc. Y', { passo: 1 });
        ch('alpha', 'Opacidade', { passo: 0.05, min: 0, max: 1 });
        ch('fps', 'FPS', { passo: 1, min: 0 });
        g.appendChild(E().campo('select', 'Presa em', au.em || 'pés', (x) => { if (x === 'pés') delete au.em; else au.em = x; gravar('Aura presa em'); }, { lista: [['pés', 'Pés'], ['peito', 'Peito']] }));
        g.appendChild(E().campo('check', 'Na frente do personagem', !!au.frente, (x) => { if (x) au.frente = true; else delete au.frente; gravar('Aura na frente'); }));
        g.appendChild(E().botao('✕ Tirar aura', () => { delete v.aura; gravar('Aura tirada'); this.renderPainel(); }));
      }
      const d = this.doc || {}, fi = (d.formas || {})[d.formaInicial] || Object.values(d.formas || {})[0] || {};
      const sp = FF.Assets.sprites[fi.sprite];
      const anims = sp ? Object.keys(sp.def.anims) : [];
      if (v.parado && !anims.includes(v.parado)) anims.unshift(v.parado);
      g.appendChild(E().campo('select', 'Pose parada no Sparking', v.parado || '', (x) => { if (x) v.parado = x; else delete v.parado; gravar('Pose do Sparking'); },
        { lista: [['', '— a de sempre —']].concat(anims.map(a => [a, a])), dica: 'Animação do sprite da forma (em loop) enquanto a Fúria estiver cheia' }));
      return g;
    },

    // ---------- Atributos ----------
    pAtributos() {
      const d = this.doc;
      const g = E().grupo('Geral');
      g.appendChild(this.cp(d, 'nome', 'texto', 'Nome', { depois: () => this.renderLista() }));
      g.appendChild(E().campo('select', 'Forma inicial', d.formaInicial, (v) => { d.formaInicial = v; this.mudar('Forma inicial'); }, { lista: Object.entries(d.formas || {}).map(([k, f]) => [k, (f.nome || k) + ' (' + k + ')']) }));
      g.appendChild(E().el('p', 'es-dica', 'id: <b>' + this.pid + '</b>'));
      // períodos (como Goku (Z - Early/Mid/End) em Sparking! Zero): mesma família = juntos na lista e na seleção
      g.appendChild(this.cp(d, 'familia', 'texto', 'Família', { placeholder: this.pid, dica: 'Personagens com a mesma família ficam juntos (ex.: goku). Vazio = o próprio id.', depois: () => this.renderLista() }));
      g.appendChild(this.cp(d, 'periodo', 'texto', 'Período', { placeholder: 'ex.: Início, Mid, Z, Super', depois: () => this.renderLista() }));
      g.appendChild(this.cp(d, 'custo', 'numero', 'Custo no time', { passo: 1, min: 0, placeholder: 'sem custo', dica: 'Pontos para montar times equilibrados (como o DP de Sparking! Zero)' }));
      { const edH = this.edicao(this.pid); if (edH && edH.def && edH.def.herdaDe) {
        const nb = (this.defs[edH.def.herdaDe] && this.defs[edH.def.herdaDe].nome) || edH.def.herdaDe;
        const l = E().el('div', 'ep-heranca', '🧬 Herda de <b></b> · o que você não mudar aqui segue o original');
        l.querySelector('b').textContent = nb;
        l.appendChild(E().botao('Abrir original', () => this.selecionar(edH.def.herdaDe)));
        l.appendChild(E().botao('✂ Virar cópia', () => this.desligarHeranca(), 'Desliga a herança: a variante vira uma cópia independente'));
        g.appendChild(l);
      } }
      g.appendChild(E().botao('⧉ Criar variante (outro período)', () => this.dialogoNovo(this.pid, { variante: true }), 'Copia o personagem inteiro (formas, golpes, transformações) como outro período da mesma família', 'es-bt-ouro'));
      this.painel.appendChild(g);
      if (FF.EstudioTransf) this.painel.appendChild(FF.EstudioTransf.grupoChecklist(this));
      const a = E().grupo('Atributos');
      d.atributos = d.atributos || {};
      ATRIBUTOS.forEach(([k, n]) => {
        const c = this.cp(d.atributos, k, 'numero', n, { min: 0, passo: 1 });
        c._inp.dataset.atr = k;
        a.appendChild(c);
      });
      a.appendChild(E().el('p', 'es-dica', 'Velocidade decide a ordem dos turnos. Ki por turno pode ser trocado por forma.'));
      this.painel.appendChild(a);
      this.painel.appendChild(this.grupoSparking());
      this.painel.appendChild(this.grupoArte());
      const v = E().grupo('Vozes (todas as formas)');
      d.vozes = d.vozes || {};
      const pre = this.prefixoVoz();
      v.appendChild(this.cp(d.vozes, 'dano', 'som', 'Dano', { vozes: pre, dica: 'Uma ou várias (separadas por vírgula): sorteia uma' }));
      v.appendChild(this.cp(d.vozes, 'lancado', 'som', 'Lançado', { vozes: pre }));
      v.appendChild(E().el('p', 'es-dica', 'Uma forma pode ter vozes próprias (aba Formas).'));
      this.painel.appendChild(v);
    },
    prefixoVoz() {
      const v = (this.doc.vozes || {}).dano;
      const s = Array.isArray(v) ? v[0] : v;
      return s ? s.replace(/\d+$/, '').replace(/_\w*$/, '') : '';
    },

    // ---------- Formas ----------
    pFormas() {
      const d = this.doc;
      d.formas = d.formas || {};
      const topo = E().el('div', 'ep-linha');
      const sel = E().campo('select', 'Forma', this.formaSel, (v) => { this.formaSel = v; this._prev = null; this.renderBarra(); this.renderPainel(); }, { lista: Object.entries(d.formas).map(([k, f]) => [k, (f.nome || k) + ' (' + k + ')']) });
      sel.classList.add('ep-cresce');
      topo.append(sel,
        E().botao('＋', () => this.novaForma(false), 'Nova forma'),
        E().botao('⧉', () => this.novaForma(true), 'Duplicar forma'),
        E().botao('🗑', () => this.apagarForma(), 'Apagar forma', 'es-bt-perigo'));
      this.painel.appendChild(topo);
      if (FF.EstudioTransf) this.painel.appendChild(FF.EstudioTransf.grupoArvore(this));
      const f = this.forma();
      if (!f) return;
      const fid = this.formaSel;

      const g = E().grupo('Forma "' + fid + '"');
      g.appendChild(this.cp(f, 'nome', 'texto', 'Nome', { depois: () => this.renderBarra() }));
      const sprites = FF.Assets.listaSprites().filter(s => !NAO_LUTADOR.test(s) && ['jogo', 'personagens'].includes(FF.Assets.tipoSprite(s)));
      if (f.sprite && !sprites.includes(f.sprite)) sprites.unshift(f.sprite);
      g.appendChild(E().campo('select', 'Sprite', f.sprite, async (v) => {
        f.sprite = v;
        await FF.Assets.loadSprite(v).catch(() => null);
        this.mudar('Sprite da forma');
        this.renderPainel();
      }, { lista: sprites.map(s => [s, FF.Assets.doAcervo(s) ? FF.Assets.nomeSprite(s) + ' · ' + s : s]) }));
      g.appendChild(E().botao('🎞 Escolher o sprite na biblioteca…', () => E().escolherSprite({ titulo: '🎞 Sprite da forma "' + (f.nome || fid) + '"', inicio: f.sprite, atual: { sprite: f.sprite, anim: (f.anims || {}).parado },
        aoEscolher: async (a, sid) => { if (!sid) return; f.sprite = sid; await FF.Assets.loadSprite(sid).catch(() => null); if (!f.anims || !Object.keys(f.anims).length) f.anims = this.mapearAnims(sid, f); this.mudar('Sprite da forma'); this._prev = null; this.renderPainel(); } }), 'Qualquer sprite: acervo, pastas, favoritos'));
      g.appendChild(this.cp(f, 'kiPorTurno', 'numero', 'Ki por turno', { passo: 1, dica: 'Vazio = usa o do personagem' }));
      f.multiplicadores = f.multiplicadores || {};
      MULTS.forEach(([k, n]) => g.appendChild(this.cp(f.multiplicadores, k, 'numero', n, { passo: 0.05, min: 0, placeholder: '1', dica: 'Multiplica o atributo nesta forma. Vazio = 1' })));
      this.painel.appendChild(g);

      // animações básicas
      const ga = E().grupo('Animações básicas');
      const lista = [['', '(não tem)']].concat(this.animsDoSprite(f.sprite, f));
      const set = FF.SpriteSet.daForma(f);
      f.anims = f.anims || {};
      const reacoes = Object.keys(FF.Fighter.reacoes).map(nome => [nome, 'Reação · ' + nome]);
      ANIMS.concat(reacoes).forEach(([k, n]) => {
        const escolhida = f.animsBiblioteca?.[k];
        const atual = escolhida || { sprite: f.sprite, anim: f.anims[k] };
        const valor = escolhida ? '@biblioteca:' + k : (atual.anim || '');
        const opcoes = escolhida ? [[valor, atual.anim + ' · ' + FF.Assets.nomeSprite(atual.sprite)], ...lista] : lista;
        const aplicar = (anim, sprite) => {
          if (this.forma() !== f) return;
          if (sprite === f.sprite) {
            if (f.animsBiblioteca) delete f.animsBiblioteca[k];
            if (anim) f.anims[k] = anim;
            else delete f.anims[k];
          } else {
            f.animsBiblioteca ||= {};
            f.animsBiblioteca[k] = { sprite, anim };
          }
          this.animSel = k;
          this.mudar('Animação ' + n);
          this.renderPainel();
        };
        const c = E().campo('select', n, valor, v => {
          if (!escolhida || v !== valor) aplicar(v, f.sprite);
        }, { lista: opcoes });
        c._inp.dataset.anim = k;
        const cv = document.createElement('canvas'); cv.width = 34; cv.height = 34; cv.className = 'ep-minianim';
        E().miniatura(cv, set, FF.Fighter.nomeAnimacao(f, set, k), 0);
        cv.title = 'Ver na prévia';
        cv.onclick = (e) => { e.preventDefault(); this.animSel = k; this._prev = null; this.renderBarra(); };
        const bib = E().botao('🎞', () => E().escolherSprite({
          titulo: 'Biblioteca de animações · ' + n,
          inicio: atual.sprite,
          atual,
          aoEscolher: (anim, sprite) => {
            if (!FF.Assets.sprites[sprite]?.has(anim)) {
              E().aviso('Não foi possível carregar a animação escolhida.', 'erro');
              return;
            }
            aplicar(anim, sprite);
          },
        }), 'Escolher ' + n + ' na biblioteca', 'ep-mini-bt');
        bib.dataset.animBiblioteca = k;
        c.append(cv, bib);
        if (atual.anim) {
          const ed = E().botao('✂', () => E().editarSprite(atual.sprite, atual.anim), 'Editar animação na aba Sprites', 'ep-mini-bt');
          const us = E().botao('🔎', () => FF.EstudioUsos?.abrir(atual.sprite, atual.anim), 'Ver usos da animação', 'ep-mini-bt');
          c.append(ed, us);
        }
        ga.appendChild(c);
      });
      ga.appendChild(E().botao('✨ Mapear automaticamente', () => { f.anims = this.mapearAnims(f.sprite, f); this.mudar('Mapear animações'); this.renderPainel(); }, 'Mapeia as animações do sprite da forma e mantém as escolhas da biblioteca'));
      this.painel.appendChild(ga);

      // pose de vitória (passos em sequência; o último com duração longa fica parado no fim da luta)
      const gvit = E().grupo('Pose de vitória', false);
      const passos = Array.isArray(f.vitoria) ? f.vitoria : [];
      const V = () => (Array.isArray(f.vitoria) ? f.vitoria : (f.vitoria = []));
      passos.forEach((p, i) => {
        const box = E().el('div', 'ep-vit');
        box.appendChild(E().el('div', 'es-dica', '<b>Passo ' + (i + 1) + '</b>'));
        const fora = p.sprite && p.sprite !== f.sprite;
        const ca = fora
          ? E().campo('texto', 'Animação', p.anim + '  ·  ' + (FF.Assets.nomeSprite ? FF.Assets.nomeSprite(p.sprite) : p.sprite), () => {}, { dica: 'Animação de outro sprite (' + p.sprite + ')' })
          : E().campo('select', 'Animação', p.anim || '', (v) => { p.anim = v; delete p.sprite; this.mudar('Vitória: animação'); this.animSel = 'vitoria'; this._prev = null; this.renderBarra(); }, { lista });
        if (fora && ca._inp) ca._inp.readOnly = true;
        const bt = E().botao('🎞', (e) => { e.preventDefault(); E().escolherSprite({ titulo: '🏆 Pose de vitória — passo ' + (i + 1), inicio: p.sprite || f.sprite, atual: { sprite: p.sprite || f.sprite, anim: p.anim },
          aoEscolher: async (a, sid) => { p.anim = a; if (sid && sid !== f.sprite) { p.sprite = sid; await FF.Assets.loadSprite(sid).catch(() => null); } else delete p.sprite; this.mudar('Vitória: animação'); this.animSel = 'vitoria'; this._prev = null; this.renderBarra(); this.renderPainel(); } }); }, 'Escolher em qualquer sprite (biblioteca completa)');
        bt.classList.add('ep-mini-bt'); bt.dataset.ep = 'vitsel'; ca.appendChild(bt);
        if (p.anim) { const ed = E().botao('✂', (e) => { e.preventDefault(); E().editarSprite(p.sprite || f.sprite, p.anim); }, 'Editar na aba Sprites'); ed.classList.add('ep-mini-bt'); ca.appendChild(ed); }
        box.appendChild(ca);
        box.appendChild(E().campo('numero', 'Duração (s)', p.duracao, (v, j) => { if (v > 0) p.duracao = v; else delete p.duracao; this.mudar('Vitória: duração', j); }, { passo: 0.1, min: 0, placeholder: 'uma vez', dica: 'Vazio = toca a animação uma vez. No último passo, use um tempo grande (ex.: 60) para ficar parado na pose.' }));
        const ev = (p.eventos || []).find(e => e.quadro === 0 && (e.voz || e.som)) || null;
        box.appendChild(E().campo('som', 'Voz/som', ev ? (ev.voz || ev.som) : '', (v) => {
          p.eventos = (p.eventos || []).filter(e => !(e.quadro === 0 && (e.voz || e.som)));
          if (v && (Array.isArray(v) ? v.length : String(v).trim())) p.eventos.unshift({ quadro: 0, [/^v[a-z]{3}\d|_voice|_victory/.test(Array.isArray(v) ? v[0] : v) ? 'voz' : 'som']: v });
          if (!p.eventos.length) delete p.eventos;
          this.mudar('Vitória: som');
        }, { vozes: this.prefixoVoz() }));
        const bts = E().el('div', 'ep-linha');
        if (i > 0) bts.appendChild(E().botao('↑', () => { V().splice(i - 1, 0, V().splice(i, 1)[0]); this.mudar('Vitória: ordem'); this.renderPainel(); }, 'Subir'));
        bts.appendChild(E().botao('✕ Tirar', () => { V().splice(i, 1); this.mudar('Vitória: tirar passo'); this.renderPainel(); }, null, 'es-bt-perigo'));
        box.appendChild(bts);
        gvit.appendChild(box);
      });
      const bv = E().el('div', 'ep-linha');
      bv.append(
        E().botao('＋ Passo', () => { V().push({ anim: (f.anims && f.anims.parado) || this.animsDoSprite(f.sprite, f)[0] || '', duracao: 60 }); this.mudar('Vitória: novo passo'); this.renderPainel(); }, 'Acrescenta uma animação no fim da pose'),
        E().botao('▶ Ver', () => { this.animSel = 'vitoria'; this._prev = null; this.renderBarra(); }, 'Mostra a pose de vitória na prévia'));
      gvit.appendChild(bv);
      if (!passos.length) gvit.appendChild(E().el('p', 'es-dica', 'Sem pose de vitória: fica na animação parada.'));
      this.painel.appendChild(gvit);

      // vozes da forma
      const gv = E().grupo('Vozes da forma', false);
      f.vozes = f.vozes || {};
      gv.appendChild(this.cp(f.vozes, 'dano', 'som', 'Dano', { vozes: this.prefixoVoz() }));
      gv.appendChild(this.cp(f.vozes, 'lancado', 'som', 'Lançado', { vozes: this.prefixoVoz() }));
      gv.appendChild(E().el('p', 'es-dica', 'Vazio = usa as vozes do personagem.'));
      this.painel.appendChild(gv);

      // retrato e banner: um cartão para cada, com a prévia e as fontes (computador, acervo, arte do ZL3, gerado)
      const gr = E().grupo('Retrato e banner', !!this._reabrirRetrato);
      this._reabrirRetrato = false;
      const rr = E().el('div', 'ep-ret-cartoes');
      const tmp = { formas: { x: f }, formaInicial: 'x' };
      [['retrato', 'Retrato', 'Rosto da seleção e do HUD'], ['banner', 'Banner', 'Arte do time (inclinada)']].forEach(([tipo, nome, dica]) => {
        const card = E().el('div', 'ep-ret-cartao ' + tipo);
        const cv = document.createElement('canvas'); [cv.width, cv.height] = FF.Retrato.TAMANHOS[tipo];
        cv.setAttribute('aria-label', 'Prévia do ' + nome.toLowerCase()); cv.title = 'Clique para recortar';
        FF.Retrato.noCanvas(cv, tmp, 'x', tipo).catch(() => null);
        const arte = FF.Retrato.arte(f.retrato, tipo), r = f.retrato || {};
        const origem = arte ? (/assets\/img\/acervo\//.test(arte.img) ? 'quadro do acervo' : 'imagem importada')
          : (tipo === 'banner' ? r.banner : r.quadro) != null ? 'arte do Z Legends 3 #' + (tipo === 'banner' ? r.banner : r.quadro) : 'gerado do sprite';
        const info = E().el('div', 'ep-ret-info');
        const t = E().el('b'); t.textContent = nome; const o = E().el('small'); o.textContent = dica + ' · ' + origem;
        info.append(t, o);
        const abrir = (iniciar) => this.editarArteDaForma(f, tipo, iniciar);
        cv.onclick = () => abrir(arte ? null : 'acervo');
        const bts = E().el('div', 'ep-ret-bts');
        bts.append(
          E().botao('🎞 Do acervo', () => abrir('acervo'), 'Qualquer quadro de sprite (abre na sua pasta de retratos)'),
          E().botao('⬆ Do computador', () => abrir('arquivo'), 'PNG, JPG ou WEBP do seu computador'));
        if (arte) bts.appendChild(E().botao('✂ Recortar', () => abrir(null), 'Ajustar o enquadramento da imagem atual'));
        bts.append(
          E().botao('🎮 Z Legends 3', () => this.escolherRetrato(f, tipo), 'Artes prontas do Z Legends 3'),
          E().botao('↺', () => { const n = { ...(f.retrato || {}) }; if (tipo === 'banner') { delete n.banner; delete n.arteBanner; } else { delete n.quadro; delete n.arteRetrato; delete n.img; } if (Object.keys(n).length) f.retrato = n; else delete f.retrato; this.mudarRetrato(nome + ' gerado do sprite'); }, 'Voltar ao gerado do sprite'));
        card.append(cv, info, bts);
        rr.appendChild(card);
      });
      gr.appendChild(rr);
      this.painel.appendChild(gr);

      if (FF.EstudioTransf) this.painel.appendChild(FF.EstudioTransf.grupoForma(this, fid));
      // golpes do menu
      const gg = E().grupo('Golpes no menu (ordem)');
      gg.appendChild(this.listaGolpes(f));
      this.painel.appendChild(gg);

      // avançado
      const gj = E().grupo('Avançado (JSON)', false);
      gj.appendChild(this.cp(f, 'animsDerivadas', 'json', 'Anims derivadas', { linhas: 4, dica: '{"Parado": {"de": "Ataque_1", "quadros": [0, 1], "fps": 4, "loop": true}} — para sprites sem parado/dano', depois: () => this.renderPainel() }));
      gj.appendChild(this.cp(f, 'reverter', 'json', 'Reverter', { linhas: 4, dica: 'Roteiro quando o ki acaba (formas transformadas)' }));
      gj.appendChild(this.cp(f, "vitoria", "json", "Vitória (JSON)", { linhas: 5, dica: "O mesmo da Pose de vitória, em JSON (aceita eventos extras)", depois: () => this.renderPainel() }));
      this.painel.appendChild(gj);
    },

    listaGolpes(f) {
      f.golpes = f.golpes || [];
      const disp = this.golpesDisp();
      const box = E().el('div', 'ep-golpes');
      const ul = E().el('div', 'ep-golpes-lista');
      f.golpes.forEach((gid, i) => {
        const r = E().el('div', 'ep-golpe' + (disp[gid] ? '' : ' falta'));
        r.draggable = true;
        r.dataset.golpe = gid;
        const n = E().el('span'); n.textContent = (i + 1) + '. ' + ((disp[gid] && disp[gid].nome) || gid) + (disp[gid] ? '' : ' (não existe)');
        n.title = gid;
        r.appendChild(E().el('span', 'ep-alca', '⠿'));
        r.appendChild(n);
        const mover = (j) => { if (j < 0 || j >= f.golpes.length) return; const [x] = f.golpes.splice(i, 1); f.golpes.splice(j, 0, x); this.mudar('Ordem dos golpes'); this.renderPainel(); };
        const up = E().botao('↑', () => mover(i - 1), 'Subir'); up.disabled = i === 0;
        const dn = E().botao('↓', () => mover(i + 1), 'Descer'); dn.disabled = i === f.golpes.length - 1;
        r.append(up, dn, E().botao('✕', () => { f.golpes.splice(i, 1); this.mudar('Tirar golpe do menu'); this.renderPainel(); }, 'Tirar do menu'));
        r.ondragstart = (e) => { e.dataTransfer.setData('text/plain', String(i)); r.classList.add('arrastando'); };
        r.ondragend = () => r.classList.remove('arrastando');
        r.ondragover = (e) => { e.preventDefault(); r.classList.add('alvo'); };
        r.ondragleave = () => r.classList.remove('alvo');
        r.ondrop = (e) => { e.preventDefault(); const de = +e.dataTransfer.getData('text/plain'); if (!isNaN(de) && de !== i) { const [x] = f.golpes.splice(de, 1); f.golpes.splice(i, 0, x); this.mudar('Ordem dos golpes'); this.renderPainel(); } };
        ul.appendChild(r);
      });
      // A batalha acrescenta as habilidades equipadas depois dos golpes da forma.
      for (const h of FF.Habilidades.listar(this.pid)) {
        if (!h.equipada || !FF.Habilidades.formasDisponiveis(h, this.doc).includes(this.formaSel)) continue;
        if (h.golpe.mostrar?.forma && h.golpe.mostrar.forma !== this.formaSel) continue;
        const linha = E().el('div', 'ep-golpe');
        linha.dataset.golpe = 'hab_' + h.id;
        linha.textContent = (ul.children.length + 1) + '. ' + h.nome;
        linha.title = 'Habilidade equipada' + (h.golpe.mostrar?.buff ? ' · requer ' + h.golpe.mostrar.buff : '');
        ul.appendChild(linha);
      }
      if (!ul.children.length) ul.appendChild(E().el('p', 'es-dica', 'Nenhum golpe no menu: o lutador não terá o que fazer.'));
      box.appendChild(ul);
      const fora = Object.keys(disp).filter(g => !f.golpes.includes(g));
      if (fora.length) {
        const add = E().campo('select', 'Pôr golpe', '', (v) => { if (!v) return; f.golpes.push(v); this.mudar('Pôr golpe no menu'); this.renderPainel(); }, { lista: [['', '— escolher —']].concat(fora.map(g => [g, (disp[g].nome || g) + ' (' + g + ')'])) });
        add._inp.dataset.ep = 'porgolpe';
        box.appendChild(add);
      }
      box.appendChild(E().el('p', 'es-dica', 'Arraste ou use ↑↓. O conteúdo dos golpes é editado na aba Golpes.'));
      return box;
    },

    async novaForma(duplicar) {
      const base = this.forma();
      const nome = await E().perguntar(duplicar ? 'Duplicar forma' : 'Nova forma', 'Nome da forma (ex.: Super Saiyajin):', duplicar && base ? (base.nome || '') + ' 2' : '');
      if (!nome) return;
      let id = E().idSeguro(nome);
      while (this.doc.formas[id]) id += '_2';
      const f = duplicar && base ? E().copia(base) : { nome, sprite: base ? base.sprite : 'gokubase', anims: base ? E().copia(base.anims) : {}, golpes: base ? base.golpes.slice() : [] };
      f.nome = nome;
      if (duplicar) delete f.reverter;
      this.doc.formas[id] = f;
      this.formaSel = id;
      this.mudar(duplicar ? 'Duplicar forma' : 'Nova forma');
      this.renderTudo();
      E().aviso('Forma "' + id + '" criada. Para o lutador chegar nela, um golpe precisa ter {"transformar": "' + id + '"} (aba Golpes).');
    },
    async apagarForma() {
      const ks = Object.keys(this.doc.formas);
      if (ks.length < 2) return E().aviso('O personagem precisa de pelo menos uma forma.', 'erro');
      if (!(await E().confirmar('Apagar forma', 'Apagar a forma "' + this.formaSel + '"?', '🗑 Apagar', true))) return;
      delete this.doc.formas[this.formaSel];
      if (!this.doc.formas[this.doc.formaInicial]) this.doc.formaInicial = Object.keys(this.doc.formas)[0];
      this.formaSel = this.doc.formaInicial;
      this.mudar('Apagar forma');
      this.renderTudo();
    },

    mudarRetrato(rotulo) {
      this.mudar(rotulo);
      this._reabrirRetrato = true;
      this.renderPainel();
      this.renderLista();
    },

    botaoArteDaForma(f, tipo, aoAplicar) {
      const atual = FF.Retrato.arte(f.retrato, tipo);
      return E().botao((atual ? 'Editar ' : 'Importar ') + (tipo === 'banner' ? 'banner' : 'retrato'), () => this.editarArteDaForma(f, tipo, null, aoAplicar), 'Importe do computador ou do acervo e ajuste o recorte.');
    },
    // editor de recorte do retrato/banner (iniciar: 'acervo' | 'arquivo' | null = só recortar a atual)
    editarArteDaForma(f, tipo, iniciar, aoAplicar) {
      const nome = tipo === 'banner' ? 'banner' : 'retrato';
      const atual = FF.Retrato.arte(f.retrato, tipo);
      {
        const chave = tipo === 'banner' ? 'arteBanner' : 'arteRetrato';
        const tamanho = FF.Retrato.TAMANHOS[tipo].map(n => n * 3);
        FF.EstudioArte.abrir({
          titulo: (atual ? 'Editar ' : 'Importar ') + nome + ' de ' + (f.nome || this.formaSel),
          atual: iniciar ? null : atual, iniciar, tamanho, banner: tipo === 'banner', chave: [this.pid, this.formaSel, tipo].join('_'),
          prever: (ctx, im, recorte, w, h) => {
            ctx.fillStyle = '#1a223a'; ctx.fillRect(0, 0, w, h);
            if (im) FF.Retrato.desenhoDaArte(ctx, im, recorte, 0, 0, w, h);
          },
          aoSalvar: (arte) => {
            f.retrato = { ...f.retrato, [chave]: arte };
            aoAplicar?.();
            this.mudarRetrato(tipo === 'banner' ? 'Arte do banner' : 'Arte do retrato');
          },
        });
      }
    },

    escolherRetrato(f, soTipo) {
      const set = FF.Assets.sprites.retratos;
      if (!set) return E().aviso('Sprite de retratos não carregou.', 'erro');
      const c = E().el('div', 'ep-ret-escolha');
      const r = f.retrato ? E().copia(f.retrato) : {};

      const sec = (tipo, titulo) => {
        c.appendChild(E().el('div', 'es-titulo', titulo));
        const g = E().el('div', 'es-grade ep-ret-grade' + (tipo === 'banner' ? ' banner' : ''));
        set.anim(tipo).frames.forEach((q, i) => {
          const k = E().el('div', 'es-cartao' + (r[tipo === 'banner' ? 'banner' : 'quadro'] === i && f.retrato ? ' sel' : ''));
          const cv = document.createElement('canvas'); cv.width = tipo === 'banner' ? 96 : 60; cv.height = tipo === 'banner' ? 110 : 80;
          E().miniatura(cv, set, tipo, i, { max: 3 });
          const s = E().el('span'); s.textContent = '#' + i;
          k.append(cv, s);
          k.onclick = () => {
            if (tipo === 'banner') { r.banner = i; delete r.arteBanner; }
            else { r.quadro = i; delete r.arteRetrato; delete r.img; }
            g.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
            k.classList.add('sel');
          };
          g.appendChild(k);
        });
        c.appendChild(g);
      };
      if (!soTipo || soTipo === 'retrato') sec('retrato', 'Rosto (seleção)');
      if (!soTipo || soTipo === 'banner') sec('banner', 'Banner (time)');
      const ok = E().botao('Usar estes', () => { if (Object.keys(r).length) f.retrato = r; else delete f.retrato; m.fechar(); this.mudarRetrato('Arte do acervo'); }, null, 'es-bt-ouro');
      const bar = E().el('div', 'ep-linha'); bar.appendChild(ok);
      c.appendChild(bar);
      const m = E().modal('🎮 Arte do Z Legends 3 — ' + (f.nome || this.formaSel), c, { larga: true });
    },

    // ---------- Buffs ----------
    pBuffs() {
      const d = this.doc;
      d.buffs = d.buffs || {};
      const ks = Object.keys(d.buffs);
      if (!d.buffs[this.buffSel]) this.buffSel = ks[0] || null;
      const topo = E().el('div', 'ep-linha');
      const sel = E().campo('select', 'Buff', this.buffSel || '', (v) => { this.buffSel = v; this.buffPrev = v; this._prev = null; this.renderBarra(); this.renderPainel(); }, { lista: ks.length ? ks.map(k => [k, (d.buffs[k].nome || k) + ' (' + k + ')']) : [['', '(nenhum)']] });
      sel.classList.add('ep-cresce');
      const nv = E().botao('＋ Novo buff', () => this.novoBuff(), null, 'es-bt-ouro'); nv.dataset.ep = 'novobuff';
      topo.append(sel, nv, E().botao('🗑', () => this.apagarBuff(), 'Apagar buff', 'es-bt-perigo'));
      this.painel.appendChild(topo);
      this.painel.appendChild(E().el('p', 'es-dica', 'Um buff é ativado por um golpe (🎬 Golpe que ativa, lá embaixo). A prévia mostra tinta e aura.'));
      const b = d.buffs[this.buffSel];
      if (!b) return;
      if (this.buffPrev !== this.buffSel) { this.buffPrev = this.buffSel; this._prev = null; this.renderBarra(); }
      const g = E().grupo('Buff "' + this.buffSel + '"');
      g.appendChild(this.cp(b, 'nome', 'texto', 'Nome', { depois: () => this.renderBarra() }));
      g.appendChild(this.cp(b, 'turnos', 'numero', 'Turnos', { passo: 1, min: 1 }));
      g.appendChild(this.cp(b, 'hpPorTurno', 'numero', 'Vida/turno', { passo: 0.01, dica: 'Fração da vida perdida por turno (0.03 = 3%). Negativo cura.' }));
      b.multiplicadores = b.multiplicadores || {};
      MULTS.forEach(([k, n]) => g.appendChild(this.cp(b.multiplicadores, k, 'numero', n, { passo: 0.05, min: 0, placeholder: '1' })));
      g.appendChild(this.cp(b, 'liberaEspeciais', 'check', 'Permite Supremo e golpes em conjunto', { dica: 'Desmarcado (padrão): durante este buff o Supremo e os golpes em conjunto (com parceiro) somem do menu e da IA. Golpes feitos só para este buff continuam.' }));
      const f = this.forma() || {};
      g.appendChild(E().campo('select', 'Pose parado', b.parado || '', (v) => { if (v) b.parado = v; else delete b.parado; this.mudar('Pose do buff'); this._prev = null; }, { lista: [['', '(a normal)']].concat(this.animsDoSprite(f.sprite, f)), dica: 'Animação parada enquanto o buff durar (se o sprite da forma tiver)' }));
      this.painel.appendChild(g);
      this.painel.appendChild(this.grupoAnimsBuff(b, f));

      // tinta
      const gt = E().grupo('Tinta');
      const t = this.lerTinta(b.tint);
      const aplicarT = (rot) => { if (t.on) b.tint = this.escreverTinta(t); else delete b.tint; this.mudar(rot); this._prev = null; };
      gt.appendChild(E().campo('check', 'Usar tinta', t.on, (v) => { t.on = v; aplicarT('Tinta'); }));
      gt.appendChild(E().campo('cor', 'Cor', t.cor, (v) => { t.cor = v || '#ff0000'; t.on = true; aplicarT('Cor da tinta'); }));
      gt.appendChild(E().campo('select', 'Intensidade', t.a, (v) => { t.a = v; t.on = true; aplicarT('Intensidade da tinta'); },
        { lista: [['$a', 'Pulsando (padrão)'], ['0.1', 'Fixa 10%'], ['0.2', 'Fixa 20%'], ['0.3', 'Fixa 30%'], ['0.45', 'Fixa 45%'], ['0.6', 'Fixa 60%']] }));
      const ts = E().el('p', 'es-dica'); ts.textContent = b.tint || '(sem tinta)'; gt.appendChild(ts);
      this.painel.appendChild(gt);

      // aura
      const gu = E().grupo('Aura');
      gu.appendChild(E().campo('check', 'Aura vermelha de Impulso (contorno do corpo)', FF.Fighter.auraCorporal(this.buffSel, b), v => {
        b.auraCorporal = v;
        this.mudar('Aura corporal'); this._prev = null;
      }));
      const temAura = !!(b.aura && b.aura.fx);
      gu.appendChild(E().campo('check', 'Usar aura', temAura, (v) => { if (v) b.aura = Object.assign({ fx: 'Efeito3_Loop', escala: 1, frente: true }, b.aura || {}); else delete b.aura; this.mudar('Aura'); this._prev = null; this.renderPainel(); }));
      if (temAura) {
        const au = b.aura;
        const efs = E().efeitos();
        if (!efs.includes(au.fx)) efs.unshift(au.fx);
        const cfx = E().campo('select', 'Efeito', au.fx, (v) => { au.fx = v; this.mudar('Efeito da aura'); this._prev = null; mini(); }, { lista: efs });
        cfx._inp.dataset.ep = 'aurafx';
        const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; cv.className = 'ep-minianim';
        const mini = () => E().miniatura(cv, (au.sprite && FF.Assets.sprites[au.sprite]) || this.fxSet(au.fx), au.fx, 0);
        mini();
        cfx.appendChild(cv);
        gu.appendChild(cfx);
        if (au.sprite) gu.appendChild(E().el('p', 'es-dica', 'Do sprite <b>' + String(FF.Assets.nomeSprite ? FF.Assets.nomeSprite(au.sprite) : au.sprite).replace(/[<>&]/g, '') + '</b>'));
        const bAura = E().botao('🎞 Escolher na biblioteca…', () => E().escolherSprite({ titulo: '⚡ Aura do buff "' + (b.nome || this.buffSel) + '"', inicio: au.sprite || 'efeitos', atual: { sprite: au.sprite, anim: au.fx }, efeitosPrimeiro: true,
          aoEscolher: async (a, sid) => { au.fx = a; if (sid && !['fx', 'fx_extra'].includes(sid)) { au.sprite = sid; await FF.Assets.loadSprite(sid).catch(() => null); } else delete au.sprite; this.mudar('Efeito da aura'); this._prev = null; this.renderPainel(); } }), 'Qualquer efeito de qualquer sprite (acervo, pastas, favoritos)');
        bAura.dataset.ep = 'aurabib'; gu.appendChild(bAura);
        const ch = (k, tipo, n, o) => gu.appendChild(this.cp(au, k, tipo, n, Object.assign({ depois: () => { this._prev = null; } }, o || {})));
        ch('escala', 'numero', 'Escala', { passo: 0.05, min: 0 });
        ch('dx', 'numero', 'Desloc. X', { passo: 1 });
        ch('dy', 'numero', 'Desloc. Y', { passo: 1 });
        gu.appendChild(E().campo('select', 'Presa em', au.em || 'pés', (v) => { if (v === 'pés') delete au.em; else au.em = v; this.mudar('Aura presa em'); this._prev = null; }, { lista: [['pés', 'Pés'], ['peito', 'Peito']] }));
        gu.appendChild(E().campo('check', 'Na frente', !!au.frente, (v) => { if (v) au.frente = true; else delete au.frente; this.mudar('Aura na frente'); this._prev = null; }));
        ch('alpha', 'numero', 'Opacidade', { passo: 0.05, min: 0, max: 1, placeholder: '1' });
        ch('fps', 'numero', 'FPS', { passo: 1, min: 0, placeholder: 'do efeito' });
      }
      this.painel.appendChild(gu);
      if (FF.EstudioTransf) { const ga = FF.EstudioTransf.grupoAnimAtivar(this, this.buffSel); if (ga) this.painel.appendChild(ga); this.painel.appendChild(FF.EstudioTransf.grupoBuff(this, this.buffSel)); }
    },
    lerTinta(s) {
      const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([^)]+))?\)/.exec(s || '');
      if (!m) return { on: false, cor: '#ff2020', a: '$a' };
      const h = (n) => (+n).toString(16).padStart(2, '0');
      const a = (m[4] || '$a').trim();
      return { on: true, cor: '#' + h(m[1]) + h(m[2]) + h(m[3]), a: a === '$a' ? '$a' : String(+a) };
    },
    escreverTinta(t) {
      const n = parseInt(t.cor.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + t.a + ')';
    },
    async novoBuff() {
      const nome = await E().perguntar('Novo buff', 'Nome do buff (ex.: Kaioken):', '');
      if (!nome) return;
      let id = E().idSeguro(nome);
      while (this.doc.buffs[id]) id += '_2';
      this.doc.buffs[id] = { nome, turnos: 3, multiplicadores: { ataque: 1.3 }, tint: 'rgba(255,220,60,$a)', aura: { fx: 'Efeito3_Loop', escala: 1, frente: true } };
      this.buffSel = id; this.buffPrev = id;
      this.mudar('Novo buff');
      this.renderTudo();
    },
    async apagarBuff() {
      if (!this.buffSel || !(await E().confirmar('Apagar buff', 'Apagar o buff "' + this.buffSel + '"?', '🗑 Apagar', true))) return;
      delete this.doc.buffs[this.buffSel];
      if (this.buffPrev === this.buffSel) this.buffPrev = '';
      this.buffSel = null;
      this.mudar('Apagar buff');
      this.renderTudo();
    },
    escolherEfeito(atual, aoEscolher) {
      const c = E().el('div');
      const busca = document.createElement('input'); busca.type = 'search'; busca.placeholder = 'Filtrar (ex.: aura, loop, efeito)'; busca.className = 'ep-busca';
      const g = E().el('div', 'es-grade');
      const render = () => {
        g.innerHTML = '';
        const f = busca.value.toLowerCase();
        E().efeitos().filter(n => !f || n.toLowerCase().includes(f)).slice(0, 300).forEach(n => {
          const k = E().el('div', 'es-cartao' + (n === atual ? ' sel' : ''));
          const cv = document.createElement('canvas'); cv.width = 80; cv.height = 72;
          const set = this.fxSet(n);
          const a = set && set.anim(n);
          E().miniatura(cv, set, n, a ? Math.floor(a.frames.length / 2) : 0, { max: 2 });
          const s = E().el('span'); s.textContent = n;
          k.append(cv, s); k.title = n;
          k.onclick = () => { aoEscolher(n); m.fechar(); };
          g.appendChild(k);
        });
      };
      busca.oninput = render;
      c.append(busca, g);
      const m = E().modal('🎞 Efeitos', c, { larga: true });
      render();
    },

    // ---------- IA ----------
    // 🤖 simulador (014): numa situação (vida, ki, forma), quais regras valem, a chance de cada uma e por que as outras não
    simularIA(d, disp) {
      const g = E().grupo('🤖 Simular a escolha', true);
      const st = this._simIA = this._simIA || { hp: 100, ki: 100, forma: d.formaInicial || Object.keys(d.formas || {})[0] };
      const saida = E().el('div', 'ep-ia-sim');
      const calc = () => {
        saida.innerHTML = '';
        const form = Object.assign({}, (d.formas || {})[st.forma] || {});
        const kiMax = (d.atributos && d.atributos.ki) || 100;
        const actor = { def: Object.assign({}, d, { golpes: disp }), form, formId: st.forma, nome: d.nome, hp: st.hp, hpMax: 100, ki: st.ki * kiMax / 100, kiMax, buffs: [], rage: 0, impulso: 0, stat: () => 50, temBuff: () => false };
        let av;
        try { av = FF.AI.avaliar(actor); } catch (e) { saida.textContent = 'Não deu para simular: ' + e.message; return; }
        const ok = av.filter(a => !a.motivo), tot = ok.reduce((s, a) => s + a.peso, 0);
        const tb = document.createElement('table'); tb.className = 'ep-ia';
        tb.innerHTML = '<thead><tr><th>Golpe</th><th>Peso</th><th>Chance</th><th>Por quê</th></tr></thead>';
        av.forEach(a => {
          const tr = document.createElement('tr'); if (a.motivo) tr.style.opacity = 0.55;
          [((disp[a.golpe] || {}).nome || a.golpe), String(a.peso), a.motivo ? '—' : Math.round(100 * a.peso / tot) + '%', a.motivo || '✓ elegível'].forEach(t => { const td = document.createElement('td'); td.textContent = t; tr.appendChild(td); });
          tb.appendChild(tr);
        });
        saida.appendChild(tb);
        if (!ok.length) { let r = null; try { r = FF.AI.reserva(actor); } catch (e) { /* nada */ } saida.appendChild(E().el('p', 'es-dica', 'Nenhuma regra serve: usa a reserva ' + (r ? '"' + ((disp[r] || {}).nome || r) + '"' : '— nenhuma (espera a vez)') + '.')); }
      };
      g.appendChild(E().campo('select', 'Forma', st.forma, (v) => { st.forma = v; calc(); }, { lista: Object.keys(d.formas || {}).map(k => [k, (d.formas[k].nome || k)]) }));
      g.appendChild(E().campo('numero', 'Vida (%)', st.hp, (v) => { st.hp = Math.max(1, Math.min(100, +v || 1)); calc(); }, { min: 1, max: 100, passo: 5 }));
      g.appendChild(E().campo('numero', 'Ki (%)', st.ki, (v) => { st.ki = Math.max(0, Math.min(100, +v || 0)); calc(); }, { min: 0, max: 100, passo: 5 }));
      g.appendChild(saida);
      calc();
      return g;
    },
    // ⚙ 11/12: regras "quando… então…" do personagem (passivas, falas, IA especial) — js/battle/regras.js
    pRegras() {
      const d = this.doc;
      const lista = Array.isArray(d.regras) ? d.regras : [];
      const caixa = E().el('div', 'es-regras');
      this.painel.appendChild(caixa);
      const nomes = FF.Assets.listaPersonagens().map(id => [id, (this.defs[id] && this.defs[id].nome) || id]);
      const disp = this.golpesDisp(true);
      FF.EstudioRegras.editor(caixa, lista, {
        dono: true, personagens: nomes,
        golpes: Object.keys(disp).map(k => [k, (disp[k] && disp[k].nome) || k]),
        buffs: Object.entries(d.buffs || {}).map(([k, b]) => [k, (b && b.nome) || k]),
        aoMudar: (rot) => { if (lista.length) d.regras = lista; else delete d.regras; this.mudar('Regras: ' + rot); },
      });
    },
    pIA() {
      const d = this.doc;
      const disp = this.golpesDisp(true);
      const auto = !Array.isArray(d.ia) || !d.ia.length;
      const g = E().grupo('Regras da IA');
      g.appendChild(E().el('p', 'es-dica', 'Quando o personagem é controlado pelo computador, sorteia um golpe pelo <b>peso</b> entre as regras válidas (custo de ki, "vida abaixo de", "ki abaixo de"). Sem regras, usa a IA automática. As ⭐ habilidades equipadas que não estiverem na lista entram sozinhas com peso automático (3 para golpes com ki, 4 sem custo); coloque uma aqui para escolher o peso ou a condição dela.'));
      g.appendChild(E().campo('check', 'IA automática', auto, (v) => {
        if (v) d.ia = null;
        else { const f = (d.formas || {})[d.formaInicial] || {}; d.ia = (f.golpes || []).filter(x => disp[x]).map(x => ({ golpe: x, peso: 3 })); }
        this.mudar('IA automática'); this.renderPainel();
      }));
      if (!auto) {
        const tb = document.createElement('table'); tb.className = 'ep-ia';
        tb.innerHTML = '<thead><tr><th>Golpe</th><th>Peso</th><th title="Só quando a vida estiver abaixo desta fração (0.3 = 30%)">Vida &lt;</th><th title="Só quando o ki estiver abaixo deste valor">Ki &lt;</th><th></th></tr></thead>';
        const corpo = document.createElement('tbody');
        const lista = Object.keys(disp).map(k => [k, disp[k].nome || k]);
        d.ia.forEach((r, i) => {
          const tr = document.createElement('tr');
          const td = (el) => { const x = document.createElement('td'); x.appendChild(el); tr.appendChild(x); };
          const s = document.createElement('select');
          (disp[r.golpe] ? lista : [[r.golpe, r.golpe + ' (não existe)']].concat(lista)).forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); });
          s.value = r.golpe; s.onchange = () => { r.golpe = s.value; this.mudar('Golpe da regra'); };
          td(s);
          const num = (k, passo) => { const n = document.createElement('input'); n.type = 'number'; n.step = passo; n.value = r[k] == null ? '' : r[k]; n.onchange = () => { if (n.value === '') delete r[k]; else r[k] = +n.value; this.mudar('Regra da IA'); }; return n; };
          td(num('peso', 1)); td(num('hpAbaixo', 0.05)); td(num('kiAbaixo', 5));
          td(E().botao('✕', () => { d.ia.splice(i, 1); if (!d.ia.length) d.ia = null; this.mudar('Apagar regra'); this.renderPainel(); }, 'Apagar regra'));
          corpo.appendChild(tr);
        });
        tb.appendChild(corpo);
        g.appendChild(tb);
        g.appendChild(E().botao('＋ Regra', () => { d.ia.push({ golpe: Object.keys(disp)[0], peso: 3 }); this.mudar('Nova regra'); this.renderPainel(); }));
        // chance de cada golpe (sem condições)
        const sup = (r) => !!(disp[r.golpe] || {}).supremo;
        const pesoDe = (r) => FF.AI.peso(r);   // 0 = desativada (antes "peso || 1" contava a regra com peso 0)
        const base = d.ia.filter(r => !r.hpAbaixo && !r.kiAbaixo && !sup(r) && pesoDe(r) > 0);
        const tot = base.reduce((s, r) => s + pesoDe(r), 0);
        const sups = d.ia.filter(sup);
        if (sups.length) g.appendChild(E().el('p', 'es-dica', '⚡ ' + sups.map(r => (disp[r.golpe] || {}).nome || r.golpe).join(', ') + ': supremo — o computador só usa quando a barra de Fúria (Rage) enche; o peso não vale para ele.'));
        if (tot) {
          const p = E().el('p', 'es-dica');
          p.textContent = 'Chance (sem condições, ki sobrando): ' + base.map(r => ((disp[r.golpe] || {}).nome || r.golpe) + ' ' + Math.round(100 * pesoDe(r) / tot) + '%').join(' · ');
          g.appendChild(p);
        }
      }
      this.painel.appendChild(g);
      this.painel.appendChild(this.simularIA(d, disp));
      const gj = E().grupo('JSON da IA', false);
      gj.appendChild(E().campo('json', 'ia', d.ia || null, (v) => {
        if (v != null && !Array.isArray(v)) return E().aviso('A IA é uma lista: [{"golpe": "combo", "peso": 5}]', 'erro');
        d.ia = v && v.length ? v : null; this.mudar('JSON da IA'); this.renderPainel();
      }, { linhas: 8 }));
      this.painel.appendChild(gj);
    },

    // ---------- salvar ----------
    salvar() {
      const id = this.pid;
      if (this.ehNovo(id) && this.edicao(id).def && this.edicao(id).def.herdaDe) return this.salvarHerdado(id);
      if (this.ehNovo(id)) {
        const atual = this.edicao(id).def;
        const def = this.limpo(this.doc);
        def.id = id;
        def.golpes = E().copia(atual.golpes || def.golpes || {});   // golpes ficam com a aba Golpes
        E().salvarNoJogo(['personagens', id], { novo: true, def }, '💾 ' + (def.nome || id) + ' salvo.');
      } else {
        const orig = this.limpo(FF.Assets.json['data/characters/' + id + '.json'] || {});
        const L = this.limpo(this.doc);
        const o = {};
        CAMPOS.forEach(k => {
          const v = L[k] === undefined ? null : L[k];
          const ov = orig[k] === undefined ? null : orig[k];
          if (JSON.stringify(v) !== JSON.stringify(ov)) o[k] = E().copia(v);
        });
        E().salvarNoJogo(['personagens', id], Object.keys(o).length ? o : null, Object.keys(o).length ? '💾 ' + (this.doc.nome || id) + ' salvo (' + Object.keys(o).join(', ') + ').' : '💾 Igual ao original: edição removida.');
      }
      return this.recarregar(id);
    },
    // 🧬 variante que herda (11/12): grava só o que é diferente do original — o resto continua seguindo ele
    async salvarHerdado(id) {
      const atual = this.edicao(id).def, baseId = atual.herdaDe;
      const base = this.limpo(await FF.Assets.loadCharacter(baseId));
      const L = this.limpo(this.doc), def = { id, herdaDe: baseId, nome: L.nome || atual.nome, familia: L.familia || atual.familia || baseId, periodo: L.periodo || '' };
      if (L.custo != null && L.custo !== base.custo) def.custo = L.custo;
      const igual = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
      CAMPOS.forEach(k => {
        if (['nome', 'familia', 'periodo', 'custo'].includes(k)) return;
        const v = L[k], bv = base[k];
        if (FF.Assets.MAPAS_HERANCA.includes(k) && v && typeof v === 'object' && !Array.isArray(v) && bv && typeof bv === 'object') {
          const dif = {};
          Object.keys(v).forEach(n => { if (!igual(v[n], bv[n])) dif[n] = E().copia(v[n]); });
          if (Object.keys(dif).length) def[k] = dif;
        } else if (!igual(v, bv)) def[k] = E().copia(v);
      });
      def.golpes = E().copia(atual.golpes || {});
      const mud = Object.keys(def).filter(k => !['id', 'herdaDe', 'nome', 'familia', 'periodo', 'golpes'].includes(k));
      E().salvarNoJogo(['personagens', id], { novo: true, def }, '💾 ' + def.nome + ' salvo' + (mud.length ? ' (próprio: ' + mud.join(', ') + '; o resto segue ' + (base.nome || baseId) + ')' : ' (tudo segue ' + (base.nome || baseId) + ')') + '.');
      return this.recarregar(id);
    },
    async desligarHeranca() {
      const id = this.pid, ed = this.edicao(id);
      if (!ed || !ed.def || !ed.def.herdaDe) return;
      if (!(await E().confirmar('Desligar herança', 'Transformar "' + (this.doc.nome || id) + '" numa cópia independente? Depois disso, mudanças no original não chegam mais nele.', '✂ Virar cópia'))) return;
      const def = this.limpo(this.doc); def.id = id; delete def.herdaDe; def.golpes = E().copia(this.doc.golpes || {});
      Object.keys(def.golpes).forEach(k => { if (k.startsWith('hab_')) delete def.golpes[k]; });
      E().salvarNoJogo(['personagens', id], { novo: true, def }, '✂ ' + (def.nome || id) + ' agora é uma cópia independente.');
      await this.recarregar(id, true);
    },
    async original() {
      if (!(await E().confirmar('Voltar ao original', 'Voltar "' + (this.doc.nome || this.pid) + '" ao original do jogo? (o que foi salvo e o rascunho se perdem)', '↺ Voltar ao original', true))) return;
      E().salvarNoJogo(['personagens', this.pid], null, '↺ ' + (this.doc.nome || this.pid) + ' voltou ao original.');
      await this.recarregar(this.pid, true);
    },
    async apagarNovo() {
      const id = this.pid;
      if (!(await E().confirmar('Apagar personagem', 'Apagar o personagem "' + (this.doc.nome || id) + '"? Ele sai da Batalha Livre.', '🗑 Apagar', true))) return;
      E().salvarNoJogo(['personagens', id], null, '🗑 ' + (this.doc.nome || id) + ' apagado.');
      E().rascunho.gravar('pers_' + id, null);
      delete this.docs[id]; delete this.hist[id]; delete this.defs[id]; delete this.salvo[id];
      this.pid = null; this.doc = null;
      await this.carregarLista();
      await this.selecionar(this.ids[0]);
    },
    // depois de salvar: recarrega do jogo (com as edições) e marca como salvo, mantendo o histórico
    async recarregar(id, trocarDoc) {
      this.defs[id] = await FF.Assets.loadCharacter(id);
      const base = this.docDe(id);
      this.salvo[id] = JSON.stringify(this.limpo(base));
      if (this.pid === id) { this.docs[id] = this.doc = base; this.hist[id].marcar(trocarDoc ? 'Original' : 'Salvo'); } else this.docs[id] = base;
      E().rascunho.gravar('pers_' + id, null);
      this.renderLista();
      this.renderTudo();
    },

    verJSON() {
      const c = E().el('div');
      const ta = document.createElement('textarea'); ta.className = 'ep-json'; ta.value = JSON.stringify(this.doc, null, 1);
      const ok = E().botao('Aplicar', () => {
        try {
          const v = JSON.parse(ta.value);
          if (!v || typeof v !== 'object' || !v.formas) throw new Error('precisa ter "formas"');
          this.doc = this.docs[this.pid] = v;
          if (!v.formas[this.formaSel]) this.formaSel = v.formaInicial || Object.keys(v.formas)[0];
          this.mudar('Colar JSON'); this.renderTudo(); m.fechar();
        } catch (e) { E().aviso('JSON inválido: ' + e.message, 'erro'); }
      }, null, 'es-bt-ouro');
      c.append(E().el('p', 'es-dica', this.ehNovo(this.pid) ? 'Definição completa do personagem novo.' : 'Campos editáveis do personagem (os golpes ficam na aba Golpes).'), ta, ok);
      const m = E().modal('{ } ' + (this.doc.nome || this.pid), c, { larga: true });
    },

    // ---------- testar ----------
    montarBatalha(herois, inimigos) {
      const nh = herois.length, ni = inimigos.length;
      return {
        id: 'livre', saga: 'livre', titulo: 'Batalha Livre', cenario: 'campo', musica: 'tournament_theme',
        escala: nh === 1 && ni === 1 ? 2.5 : 2.2,
        posicoes: { herois: { 1: [170], 2: [250, 150], 3: [250, 150, 350] }[nh], inimigos: { 1: [915], 2: [870, 990], 3: [820, 930, 1020] }[ni] },
        herois: herois.slice(), inimigos: inimigos.slice(), ajustes: {},
      };
    },
    async testar() {
      if (this.sujo(this.pid)) {
        const r = await E().escolha('Testar na Batalha Livre', 'A Batalha Livre usa a versão salva no jogo. Salvar as mudanças antes de testar?', [
          { txt: '💾 Salvar e testar', valor: 'salvar', cls: 'es-bt-ouro' }, { txt: 'Testar sem salvar', valor: 'nao' }, { txt: 'Cancelar', valor: null }]);
        if (!r) return;
        if (r === 'salvar') this.salvar();
      }
      const def = this.montarBatalha([this.pid], [this.oponente || 'raditz']);
      try { sessionStorage.setItem('ff_livre_def', JSON.stringify(def)); } catch (e) { /* sem sessionStorage */ }
      const w = window.open('index.html?livre=1', '_blank');
      if (!w) location.href = 'index.html?livre=1';
    },

    // ---------- criar personagem novo ----------
    mapearAnims(spriteId, forma) {
      const l = this.animsDoSprite(spriteId, forma);
      const out = {};
      const low = l.map(x => x.toLowerCase());
      for (const [k, [exatos, re]] of Object.entries(AUTO)) {
        let a = null;
        for (const e of exatos) { const i = low.indexOf(e.toLowerCase()); if (i >= 0) { a = l[i]; break; } }
        if (!a) a = l.find(x => re.test(x)) || null;
        if (a) out[k] = a;
      }
      if (!out.dano2 && out.dano1) out.dano2 = out.dano1;
      const first = out.parado || l[0];
      ANIMS.forEach(([k]) => { if (!out[k] && first) out[k] = first; });
      return out;
    },
    dialogoNovo(duplicarDe, opcoes) {
      const c = E().el('div', 'ep-novo');
      const src = duplicarDe ? this.defs[duplicarDe] : null;
      const variante = !!(src && opcoes && opcoes.variante);
      const baseNome = src ? String(this.doc.nome || src.nome).replace(/\s*\(.*\)\s*$/, '') : '';
      const st = { nome: src ? (variante ? baseNome + ' (Mid)' : (this.doc.nome || src.nome) + ' 2') : '', id: '', sprite: null, anim: null, periodo: variante ? 'Mid' : '' };
      const iNome = E().campo('texto', 'Nome', st.nome, (v) => { st.nome = v || ''; if (!idMexido) { st.id = E().idSeguro(st.nome); iId._inp.value = st.id; } });
      let idMexido = false;
      const iId = E().campo('texto', 'id', st.id, (v) => { st.id = E().idSeguro(v || ''); iId._inp.value = st.id; idMexido = true; }, { dica: 'Letras minúsculas, números e _' });
      iNome._inp.oninput = () => iNome._inp.onchange();
      iNome._inp.dataset.ep = 'novonome'; iId._inp.dataset.ep = 'novoid';
      c.append(iNome, iId);
      let abrirBiblioteca;
      if (!src) {
        const prev = document.createElement('canvas'); prev.width = 120; prev.height = 120; prev.className = 'ep-novo-prev'; prev.hidden = true;
        const resumo = E().el('p', 'es-dica', 'Selecione um sprite e a animação inicial.');
        const escolher = E().botao('🎞 Escolher sprite na biblioteca', () => abrirBiblioteca());
        abrirBiblioteca = () => E().escolherSprite({
          titulo: 'Sprite do novo personagem',
          inicio: st.sprite || 'todos',
          atual: st.sprite ? { sprite: st.sprite, anim: st.anim } : null,
          aoEscolher: (anim, sid) => {
            const set = FF.Assets.sprites[sid];
            if (!set?.has(anim)) return E().aviso('Não deu para carregar essa animação. Escolha outra na biblioteca.', 'erro');
            st.sprite = sid; st.anim = anim;
            resumo.textContent = FF.Assets.nomeSprite(sid) + ' · ' + anim;
            escolher.textContent = '🎞 Trocar sprite ou animação';
            prev.hidden = false;
          },
        });
        c.append(escolher, prev, resumo);
        E().miniAnim(prev, () => st.sprite ? { set: FF.Assets.sprites[st.sprite], anim: st.anim } : null);
      } else if (variante) {
        let nomeMexido = false;
        const iP = E().campo('texto', 'Período', st.periodo, (v) => { st.periodo = v || ''; if (!nomeMexido) { st.nome = baseNome + (st.periodo ? ' (' + st.periodo + ')' : ''); iNome._inp.value = st.nome; iNome._inp.onchange(); } });
        iNome._inp.addEventListener('input', () => { nomeMexido = true; });
        iP._inp.oninput = () => iP._inp.onchange();
        st.herdar = true;
        const ckH = E().campo('check', '🧬 Herdar do original (recomendado)', true, (v) => { st.herdar = !!v; dicaH.innerHTML = v ? DH : DC; });
        const DH = 'A variante <b>segue o original</b>: formas, golpes, buffs, IA e habilidades ⭐ que você não mudar nela acompanham as melhorias feitas no original. O que mudar nela fica só nela.';
        const DC = 'Cópia completa e independente: mudanças no original depois não chegam nela.';
        const dicaH = E().el('p', 'es-dica', DH);
        c.append(iP, ckH, dicaH);
        if (false) c.append(iP, E().el('p', 'es-dica', 'Cópia completa de ' + (this.doc.nome || duplicarDe) + ' (formas, buffs, IA, golpes e transformações ⭐) na mesma família. Depois desligue as formas que este período não tem (aba Formas → 🧬).'));
        setTimeout(() => iNome._inp.onchange(), 0);
      } else {
        c.append(E().el('p', 'es-dica', 'Cria uma cópia completa de ' + (this.doc.nome || duplicarDe) + ' (formas, buffs, IA e golpes) como personagem novo.'));
      }
      const ok = E().botao('Criar', async () => {
        const id = st.id || E().idSeguro(st.nome);
        if (!id || !st.nome.trim()) return E().aviso('Dê um nome ao personagem.', 'erro');
        if (!src && !st.sprite) return E().aviso('Escolha o sprite do personagem.', 'erro');
        if (this.ids.includes(id) || FF.Assets.listaPersonagens().includes(id)) return E().aviso('Já existe um personagem com o id "' + id + '".', 'erro');
        ok.disabled = true;
        try {
          const def = variante && st.herdar ? { id, nome: st.nome, herdaDe: duplicarDe, golpes: {} } : src ? await this.defDuplicada(duplicarDe, id, st.nome) : await this.defNova(id, st);
          if (variante) {
            def.familia = (this.doc.familia || duplicarDe); def.periodo = st.periodo || '';
            if (!this.doc.familia) { this.doc.familia = duplicarDe; this.mudar('Família'); }
            // transformações e outras habilidades ⭐ vão junto (na herança, vêm do original sozinhas)
            if (FF.Habilidades && !st.herdar) FF.Habilidades.listar(duplicarDe).forEach(h => FF.Habilidades.salvar({ nome: h.nome, personagem: id, forma: h.forma, golpe: h.golpe }));
          }
          m.fechar();
          E().salvarNoJogo(['personagens', id], { novo: true, def }, '⭐ ' + st.nome + ' criado! Já aparece na Batalha Livre.');
          this.defs[id] = await FF.Assets.loadCharacter(id);
          if (!this.ids.includes(id)) this.ids.push(id);
          await this.selecionar(id);
        } catch (e) { console.error(e); E().aviso('Não deu para criar: ' + e.message, 'erro'); }
        finally { ok.disabled = false; }
      }, null, 'es-bt-ouro');
      ok.dataset.ep = 'criar';
      c.appendChild(ok);
      const m = E().modal(src ? '⧉ Duplicar personagem' : '＋ Novo personagem', c);
      iNome._inp.focus();
      if (abrirBiblioteca) abrirBiblioteca();
    },

    async defDuplicada(de, id, nome) {
      const doc = de === this.pid ? this.doc : this.docDe(de);
      const d = this.defs[de];
      const golpes = {};
      for (const [k, g] of Object.entries(d.golpes || {})) golpes[k] = E().copia(g);
      return Object.assign(E().copia(doc), { id, nome, golpes });
    },

    async defNova(id, st) {
      const set = await FF.Assets.loadSprite(st.sprite);
      if (!set.has(st.anim)) throw new Error('A animação escolhida está indisponível.');
      const anims = { ...this.mapearAnims(st.sprite), parado: st.anim };
      return {
        id, nome: st.nome.trim(), formaInicial: 'base',
        atributos: { hp: 1000, ataque: 100, defesa: 50, kiMax: 100, kiInicial: 0, kiPorTurno: 8, velocidade: 10 },
        vozes: {},
        formas: { base: { nome: st.nome.trim(), sprite: st.sprite, anims, golpes: [] } },
        buffs: {},
        golpes: {},
      };
    },

    // 🎞 animações do buff: o personagem "veste" estas animações enquanto o buff durar (parado, dano, avançar…),
    // como as animações básicas da forma. Vazio = usa a da forma. Grava em buff.animsBiblioteca[ação] = {sprite, anim}.
    grupoAnimsBuff(b, f) {
      const g = E().grupo('🎞 Animações do buff', true);
      g.appendChild(E().el('p', 'es-dica', 'Enquanto o buff durar, o personagem usa estas animações no lugar das da forma (ex.: as sprites do Kaioken). Deixe vazio para usar a da forma. Qualquer animação da biblioteca.'));
      const reacoes = Object.keys(FF.Fighter.reacoes).map(nome => [nome, 'Reação · ' + nome]);
      ANIMS.concat(reacoes).forEach(([k, n]) => {
        const esc = b.animsBiblioteca && b.animsBiblioteca[k];
        const linha = E().el('div', 'ep-buff-anim');
        const cv = document.createElement('canvas'); cv.width = 34; cv.height = 34; cv.className = 'ep-minianim';
        const rot = E().el('span', null); rot.textContent = n;
        const val = E().el('small', null); val.textContent = esc ? esc.anim + ' · ' + FF.Assets.nomeSprite(esc.sprite) : '(a da forma)';
        if (esc) FF.Assets.loadSprite(esc.sprite).then(set => { if (set && set.has(esc.anim)) E().miniatura(cv, set, esc.anim, 0); }).catch(() => {});
        else { const sf = FF.SpriteSet.daForma(f); if (sf) E().miniatura(cv, sf, FF.Fighter.nomeAnimacao(f, sf, k), 0); }
        cv.title = 'Ver na prévia';
        cv.onclick = () => { this.animSel = k; this._prev = null; this.renderBarra(); };
        const bt = E().botao('🎞', () => E().escolherSprite({ titulo: '🎞 ' + n + ' durante ' + (b.nome || 'o buff'), inicio: esc ? esc.sprite : f.sprite, atual: esc || null,
          aoEscolher: async (anim, sprite) => {
            const set = await FF.Assets.loadSprite(sprite).catch(() => null);
            if (!set || !set.has(anim)) { E().aviso('Não foi possível carregar a animação escolhida.', 'erro'); return; }
            b.animsBiblioteca = b.animsBiblioteca || {}; b.animsBiblioteca[k] = { sprite, anim };
            this.animSel = k; this.mudar(n + ' do buff'); this._prev = null; this.renderPainel(); this.renderBarra();
          } }), 'Escolher ' + n + ' na biblioteca', 'ep-mini-bt');
        bt.dataset.animBuff = k;
        linha.append(cv, rot, val, bt);
        if (esc) linha.appendChild(E().botao('✕', () => { delete b.animsBiblioteca[k]; if (!Object.keys(b.animsBiblioteca).length) delete b.animsBiblioteca; this.mudar(n + ' do buff'); this._prev = null; this.renderPainel(); }, 'Voltar a usar a da forma', 'ep-mini-bt'));
        g.appendChild(linha);
      });
      return g;
    },

    // ---------- prévia ----------
    mostrar() { this._prev = null; },
    novaPrevia() {
      const f0 = this.forma();
      const b = this.buffPrev && (this.doc.buffs || {})[this.buffPrev];
      // buff com animações próprias: a prévia usa a forma com elas por cima (igual ao Fighter.refazerSprite)
      const f = b && b.animsBiblioteca && Object.keys(b.animsBiblioteca).length ? Object.assign({}, f0, { animsBiblioteca: Object.assign({}, f0.animsBiblioteca, b.animsBiblioteca) }) : f0;
      const set = FF.SpriteSet.daForma(f);
      if (!set) return null;
      let seq, sets = null;
      if (this.animSel === 'vitoria') {
        const ps = (f.vitoria || []).map(s => ({ a: s.anim, set: s.sprite && s.sprite !== f.sprite ? FF.Assets.sprites[s.sprite] : set })).filter(x => x.a && x.set && x.set.has(x.a));
        seq = ps.map(x => x.a); sets = ps.map(x => x.set);
      } else if (this.animSel === 'sparking') {
        // ⚡ ao encher a Fúria: as animações de quem solta na "Entrada no Sparking" (aba Golpes) e depois a pose
        // parada do Sparking com a aura dele (Atributos → ⚡ Sparking), repetindo — como no jogo
        const v = (FF.Sparking && FF.Sparking.visual(this.pid)) || {};
        const linha = FF.Sparking ? FF.Sparking.linhaDe(this.pid, true) : null;
        const tr = linha && (linha.trilhas || []).find(t => t.tipo === 'lutador' && (!t.quem || t.quem === 'atacante'));
        const clipes = (tr ? tr.clipes || [] : []).filter(c => c.tipo === 'anim' && c.anim).sort((a, b2) => (a.t || 0) - (b2.t || 0));
        const faltam = clipes.map(c => c.sprite).concat(v.aura && v.aura.sprite).filter(id => id && !FF.Assets.sprites[id]);
        if (faltam.length && !this._carregandoSpk) { this._carregandoSpk = true; Promise.all(faltam.map(id => FF.Assets.loadSprite(id).catch(() => null))).then(() => { this._carregandoSpk = false; if (this.animSel === 'sparking') this._prev = null; }); }
        const ps = clipes.map(c => c.sprite ? { a: c.anim, set: FF.Assets.sprites[c.sprite] } : { a: FF.Fighter.nomeAnimacao(f, set, c.anim) || c.anim, set }).filter(x => x.set && x.set.has(x.a));
        const par = v.parado && set.has(v.parado) ? v.parado : FF.Fighter.nomeAnimacao(f, set, 'parado');
        if (par && set.has(par)) ps.push({ a: par, set });
        seq = ps.map(x => x.a); sets = ps.map(x => x.set);
        var spark = { aura: v.aura && v.aura.anim ? Object.assign({ fx: v.aura.anim }, v.aura) : null, ultimo: ps.length - 1 };
      } else {
        // 🗂 fase 5: a mesma resposta da luta (FF.Estados.pose usa o código do FF.Fighter: forma → buff → Sparking)
        const r = FF.Estados ? FF.Estados.pose(Object.assign({}, this.doc, { id: this.pid }), { forma: this.formaSel, buffs: b ? [this.buffPrev] : [] }, this.animSel) : null;
        if (r && r.set) { seq = r.existe ? [r.anim] : []; sets = [r.set]; }
        else {
          let n = FF.Fighter.nomeAnimacao(f, set, this.animSel);
          if (this.animSel === 'parado' && b && b.parado && !(b.animsBiblioteca && b.animsBiblioteca.parado) && set.has(b.parado)) n = b.parado;
          seq = n && set.has(n) ? [n] : [];
        }
      }
      const s0 = (sets && sets[0]) || set;
      const p = { set: s0, sets, seq, i: 0, a: new FF.Animator(s0), buff: b || null, espera: 0, aura: null, t: 0, spark: spark || null };
      if (seq.length) p.a.play(seq[0], { loop: seq.length === 1 });
      const au = (spark && spark.aura) || (b && b.aura && b.aura.fx ? b.aura : null);
      if (au) {
        const fs = (au.sprite && FF.Assets.sprites[au.sprite]) || this.fxSet(au.fx);
        if (fs && fs.has(au.fx)) { const a = new FF.Animator(fs); a.play(au.fx, { loop: true, fps: au.fps }); p.aura = { set: fs, a, cfg: au }; }
      }
      return p;
    },
    quadro(dt) {
      if (!this.doc || !this.cv) return;
      if (!this._prev) this._prev = this.novaPrevia();
      const p = this._prev;
      const ctx = this.cv.getContext('2d');
      const W = this.cv.width, H = this.cv.height, chao = H - 40;
      ctx.imageSmoothingEnabled = false;
      if (this.fundo === 'campo') {
        const g = ctx.createLinearGradient(0, 0, 0, chao);
        g.addColorStop(0, '#3d7fd6'); g.addColorStop(1, '#bfe2ff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, chao);
        ctx.fillStyle = '#6aa531'; ctx.fillRect(0, chao, W, H - chao);
        ctx.fillStyle = '#4f8424'; ctx.fillRect(0, chao, W, 4);
      } else {
        ctx.fillStyle = '#0b0716'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#2e1e52'; ctx.beginPath(); ctx.moveTo(0, chao + 0.5); ctx.lineTo(W, chao + 0.5); ctx.stroke();
      }
      if (!p) { this.info.textContent = 'sprite não carregado'; return; }
      p.t += dt;
      if (!p.seq.length) { this.info.textContent = 'sem animação "' + this.animSel + '" nesta forma'; return; }
      p.a.update(dt);
      const troca = (i) => { if (p.sets && p.sets[i] !== p.set) { p.set = p.sets[i]; p.a = new FF.Animator(p.set); } };
      if (p.spark && p.seq.length > 1 && p.i === p.spark.ultimo) {   // ⚡ pose do Sparking repete um pouco e recomeça
        p.espera += dt;
        if (p.espera > 3) { p.espera = 0; p.i = 0; troca(0); p.a.play(p.seq[0], { loop: false }); }
      } else if (p.a.done && p.seq.length > 1) {
        if (p.i < p.seq.length - 1) { p.i++; troca(p.i); p.a.play(p.seq[p.i], { loop: !!(p.spark && p.i === p.spark.ultimo) }); }
        else { p.espera += dt; if (p.espera > 1.2) { p.espera = 0; p.i = 0; troca(0); p.a.play(p.seq[0]); } }
      }
      if (p.aura) p.aura.a.update(dt);
      const esc = 2.5, x = W / 2, y = chao;
      const fx = FF.Assets.sprites.fx;
      const sombra = fx && fx.anim('sombra');
      if (sombra) FF.drawFrame(ctx, fx, sombra.frames[1], x, y + 2, esc, false, { alpha: 0.45 });
      const au = p.aura && p.aura.cfg;
      const aura = (frente) => {
        if (p.buff && FF.Fighter.auraCorporal(this.buffPrev, p.buff)) {
          FF.Fighter.desenharEnergia(ctx, frente, 3, p.set, p.a.frame(), x, y, esc, false, 1, p.t);
        }
        if (!p.aura || !!au.frente !== frente || (p.spark && p.i !== p.spark.ultimo)) return;
        const by = au.em === 'peito' ? y - 26 * esc : y;
        FF.drawFrame(ctx, p.aura.set, p.aura.a.frame(), x + (au.dx || 0), by + (au.dy || 0), esc * (au.escala || 1) * (p.aura.set.def.escala || 1), false, { alpha: au.alpha != null ? au.alpha : 1 });
      };
      aura(false);
      let tint = null;
      if (p.buff && p.buff.tint) tint = p.buff.tint.replace('$a', (0.18 + 0.2 * (0.5 + 0.5 * Math.sin(p.t * 10))).toFixed(3));
      FF.drawFrame(ctx, p.set, p.a.frame(), x, y, esc, false, { tint });
      aura(true);
      this.info.textContent = (this.forma().nome || this.formaSel) + ' · ' + (p.seq[p.i] || '') + ' ' + (p.a.i + 1) + '/' + (p.a.a ? p.a.a.frames.length : 0) + (p.buff ? ' · ' + (p.buff.nome || this.buffPrev) : '') + (p.spark ? ' · ⚡ Sparking' + (p.i === p.spark.ultimo ? '' : ' (entrada)') : '');
    },
  };

  FF.Estudio.registrarAba(P);
  FF.Estudio.Personagens = P;
})();
