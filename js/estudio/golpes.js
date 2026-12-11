// Estúdio — aba Golpes / habilidades (cenas): lista de golpes, palco ao vivo, linha do tempo e propriedades.
// Documento em edição: { origem: {tipo: 'golpe'|'habilidade'|'novo', personagem, forma, id}, golpe: {meta}, linha }
// Salvar: golpe do jogo → data/edicoes.js golpes[personagem][id]; novo/habilidade → habilidades[id] (⭐ no menu).
window.FF = window.FF || {};

(function () {
  const FORA = 500;   // quanto um ponto da tela (Mover para x, Caminho) pode passar da borda, em px
  const E = FF.Estudio;
  const TIPOS_TRILHA = [['lutador', '🧍 Lutador (parceiro / alvo)'], ['efeitos', '✺ Efeitos'], ['projeteis', '➶ Projéteis'], ['camadas', '▣ Camadas livres'], ['sons', '♪ Sons e vozes'], ['acertos', '✸ Acertos'], ['tela', '🎥 Tela (tremor, flash, câmera, mensagem)'], ['cutscenes', '🎞 Cutscenes'], ['acoes', '⚙ Ações (ki, buff, transformar…)']];
  const RERENDER = new Set(['Para onde', 'Sprite da camada', 'Ação', 'Editar JSON', 'Desligar trilha', 'Lutador da trilha', 'Animação', 'Efeito', 'Projétil', 'Explosão', 'Efeito na mão', 'Duração automática', 'Chaves', 'Anel', 'Lança o alvo', 'Voz do personagem']);
  const novoId = () => 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

  const G = {
    id: 'golpes', nome: 'Golpes e cenas', icone: '🎬',
    t: 0, tocando: false, vel: 1, loop: null, sel: null, trSel: null, autoChave: false, copiado: null,
    cfg: null, doc: null, defs: {},

    async montar(el) {
      el.innerHTML = '';
      // esquerda
      this.lado = E.el('div', 'es-lado');
      el.appendChild(this.lado);
      E.ladoRedimensionavel(this.lado, 'golpes_esq', 'esq', 400, { esconder: '🎬 Golpes' });
      // centro
      const centro = E.el('div', 'es-centro');
      this.barra = E.el('div', 'es-barra');
      const wrap = E.el('div', 'es-palco-wrap');
      this.cv = document.createElement('canvas');
      this.cv.width = FF.BW; this.cv.height = FF.H;
      this.infoPalco = E.el('div', 'es-palco-info');
      wrap.append(this.cv, this.infoPalco);
      if (FF.EstudioDepurador) setTimeout(() => FF.EstudioDepurador.ligar(this), 0);   // 🐞 depurador no Testar na batalha
      const tl = E.el('div');
      centro.append(this.barra, wrap, tl);
      el.appendChild(centro);
      // direita
      const dir = E.el('div', 'es-lado dir');
      this.titProps = E.el('div', 'es-titulo', 'Propriedades');
      this.props = E.el('div', 'es-rolar');
      this.rodape = E.el('div', 'es-barra es-rodape');
      dir.append(this.titProps, this.props, this.rodape);
      el.appendChild(dir);
      E.ladoRedimensionavel(dir, 'golpes_dir', 'dir', 460, { esconder: '⚙ Propriedades' });
      // 029: ⛶ modo Animar — recolhe biblioteca e propriedades (voltam sob demanda) e dá a altura à linha do tempo
      this.raizAba = el;
      this.animar = (lig) => {
        el.classList.toggle('es-animar', lig);
        E.rascunho.gravar('golpes_animar', lig);
        this.btAnimar.setAttribute('aria-pressed', String(lig));
        this.fecharPainel();
        requestAnimationFrame(() => { this.tl.render(); if (this.doc) this.redesenhar(); });
      };
      this.fecharPainel = (devolverFoco = false) => {
        const atual = el.dataset.painel;
        delete el.dataset.painel;
        for (const botao of el.querySelectorAll('.es-abrir-painel')) {
          botao.setAttribute('aria-expanded', 'false');
          if (devolverFoco && botao.dataset.painel === atual) botao.focus();
        }
      };
      el.addEventListener('keydown', e => {
        if (e.key === 'Escape' && el.dataset.painel) {
          this.fecharPainel(true); e.preventDefault(); e.stopPropagation();
        }
      });
      el.addEventListener('pointerdown', e => {
        if (!e.target.closest('.es-lado, .es-abrir-painel') && el.dataset.painel) this.fecharPainel();
      });
      const fecharPainel = E.botao('Fechar painel', () => this.fecharPainel(true), 'Fechar painel (Esc)', 'es-fechar-painel');
      el.appendChild(fecharPainel);
      matchMedia('(max-width: 980px)').addEventListener('change', () => this.fecharPainel());

      FF.W = FF.BW;
      this.palco = new FF.EstudioPalco(this.cv);
      ['pointermove', 'pointerdown', 'pointerup', 'wheel'].forEach(ev => this.cv.addEventListener(ev, () => { this._versaoPalco = (this._versaoPalco || 0) + 1; }, { passive: true }));
      window.addEventListener('keydown', () => { this._versaoPalco = (this._versaoPalco || 0) + 1; }, true);
      this.tl = new FF.EstudioLinha(tl, this);
      this.historico = new E.Historico(() => this.doc, (d) => { this.doc = d; if (!this.achar(this.sel)) this.sel = null; this.tudo(); this.salvarRascunho(); });
      this.montarBarra();
      this.ligarPalco();
      this.montarRodape();
      this.cfg = Object.assign({ atacante: 'goku', forma: 'base', alvo: 'raditz', lado: 'heroi', parceiros: [], aliadosAlvo: [] }, E.rascunho.ler('golpe_cfg') || {});
      delete this.cfg.filaAtk; delete this.cfg.filaAlvo; this.cfg.aliadosAlvo = []; delete this.cfg.alvoIdx;   // fileiras saíram do Estúdio (tudo é cena)
      if (!FF.Assets.listaPersonagens().includes(this.cfg.atacante)) this.cfg.atacante = 'goku';
      await this.carregarDefs();
      this.montarLado();
      if (E.rascunho.ler('golpes_animar')) this.animar(true);
      this.renderFilas();
      // abrir pela URL (?aba=golpes&personagem=goku&golpe=kamehameha | &hab=<id>) ou recuperar o rascunho
      const q = new URLSearchParams(location.search);
      const rasc = E.rascunho.ler('golpe_doc');
      const pq = q.get('personagem');
      if (pq && FF.Assets.listaPersonagens().includes(pq) && (pq !== this.cfg.atacante || q.get('alvo'))) {
        const alvo = q.get('alvo') && FF.Assets.listaPersonagens().includes(q.get('alvo')) ? q.get('alvo') : (pq === this.cfg.alvo ? (pq === 'raditz' ? 'goku' : 'raditz') : this.cfg.alvo);
        await this.aplicarCfg(Object.assign({}, this.cfg, { atacante: pq, forma: null, alvo, alvoForma: null }));
      }
      if (q.get('hab')) await this.abrirHabilidade(q.get('hab'));
      else if (q.get('golpe')) await this.abrirGolpe(q.get('personagem') || this.cfg.atacante, q.get('golpe'));
      else if (q.get('novo')) { await this.abrirPrimeiro(); this.novoDoZero(); }   // ＋ Criar no Estúdio (Batalha Livre → Habilidades)
      else if (pq) await this.abrirPrimeiro();
      else if (rasc && rasc.doc) {
        await this.aplicarCfg(Object.assign({}, this.cfg, { atacante: rasc.doc.origem.personagem, forma: rasc.doc.origem.forma }));
        this.abrirDoc(rasc.doc, 'Rascunho recuperado');
        E.aviso('📝 Rascunho recuperado: "' + (rasc.doc.golpe.nome || '') + '". Ctrl+Z não desfaz isso; use ↺ Recarregar se não quiser.');
      } else await this.abrirPrimeiro();
    },
    // primeiro golpe da forma atual do personagem (nem todo mundo tem Kamehameha)
    async abrirPrimeiro() {
      const def = this.defs[this.cfg.atacante];
      const f = def.formas[this.cfg.forma] || {};
      const gid = (f.golpes || []).find(g => def.golpes[g]) || Object.keys(def.golpes).find(g => !g.startsWith('hab_'));
      if (gid) return this.abrirGolpe(this.cfg.atacante, gid);
      this.novoDoZero();
    },

    mostrar() { FF.W = this.larga ? 1600 : FF.BW; if (this.doc) { this.redesenharTudo(); this.prepararAuraSparking(); } },
    trocarLarga(on) {
      this.larga = !!on;
      FF.W = this.larga ? 1600 : FF.BW;
      this.cv.width = FF.W;
      if (this.ckLarga) this.ckLarga.checked = this.larga;
      if (this.doc) { this.irPara(this.t); this.redesenhar(); }
      if (this.larga) E.aviso('📱 Tela larga (1600): só para ver. Desligue para editar as posições.');
    },
    esconder() { this.pausar(); this.fecharPainel?.(); },

    async carregarDefs() {
      await this.palco.montar(this.cfg);
      this.defs = this.palco.defs;
    },
    async aplicarCfg(cfg, manter) {
      this.cfg = cfg;
      await this.carregarDefs();
      if (!this.defs[cfg.atacante].formas[cfg.forma]) this.cfg.forma = this.defs[cfg.atacante].formaInicial || Object.keys(this.defs[cfg.atacante].formas)[0];
      if (this.cfg.buff && !this.defs[cfg.atacante].buffs?.[this.cfg.buff]) this.cfg.buff = null;
      E.rascunho.gravar('golpe_cfg', this.cfg);
      this.sincAlvo();
      this.montarLado();
      if (manter && this.doc) { this.doc.origem.forma = this.cfg.forma; this.irPara(this.t); this.tl.render(); FF.EstudioFicha?.atualizar(this); }
    },

    // ---------- painel da esquerda ----------
    montarLado() {
      const L = this.lado, cfg = this.cfg;
      L.innerHTML = '';
      const def = this.defs[cfg.atacante];
      const t1 = E.el('div', 'es-titulo', 'Quem solta');
      L.appendChild(t1);
      const box = E.el('div', 'es-rolar es-golpes-cfg');
      box.style.flex = 'none';
      const edicoes = FF.Edicoes.dados().personagens || {};
      const familias = FF.agruparPersonagens(FF.Assets.listaPersonagens(), id => {
        const ed = edicoes[id];
        if (ed && ed.novo) return ed.def;
        const caminho = 'data/characters/' + id + '.json';
        return Object.assign({}, FF.Assets.json[caminho] || window.FF_BUNDLE?.[caminho], ed);
      });
      const nomes = familias.flatMap(g => g.membros.map(m => [m.id, m.nome]));
      box.appendChild(E.campo('select', 'Personagem', cfg.atacante, (v) => this.aplicarCfg(Object.assign({}, cfg, { atacante: v, forma: null })), { lista: nomes }));
      box.appendChild(E.campo('select', 'Forma', cfg.forma, (v) => this.aplicarCfg(Object.assign({}, cfg, { forma: v }), true), { lista: Object.entries(def.formas).map(([k, f]) => [k, f.nome || k]) }));
      const buffs = [['', 'nenhum']].concat(Object.keys(def.buffs || {}).map(k => [k, def.buffs[k].nome || k]));
      if (buffs.length > 1) box.appendChild(E.campo('select', 'Buff ativo', cfg.buff || '', (v) => this.aplicarCfg(Object.assign({}, cfg, { buff: v || null }), true), { lista: buffs, dica: 'Para golpes que só aparecem com um buff (ex.: Kaioken)' }));
      L.appendChild(box);
      const t2 = E.el('div', 'es-titulo', 'Golpes');
      const inativos = E.botao('Inativos', () => this.abrirInativos(recolhidos), 'Golpes e cenas arquivados ou desativados', 'es-inativos-btn');
      t2.appendChild(inativos);
      const verTodos = E.botao(this.todosEstados ? 'Só este estado' : 'Todos', () => {
        this.todosEstados = !this.todosEstados;
        this.montarLado();
        this.lado.querySelector('.es-todos-golpes').focus();
      }, 'Alternar lista entre o estado selecionado e todos os estados', 'es-todos-golpes');
      t2.appendChild(verTodos);
      t2.appendChild(E.botao('＋ Novo', () => this.novo(), 'Criar uma habilidade nova do zero', 'es-bt-ouro es-mais'));
      L.appendChild(t2);
      const lista = E.el('div', 'es-rolar es-lista');
      const recolhidos = [];
      const gerir = (it, caminho, nome, { propria = false, editada = false, golpe, secao = null } = {}) => {
        const estado = FF.Edicoes.estadoGolpe(caminho);
        if (estado) {
          recolhidos.push({ caminho, nome, estado });
          return;
        }
        if (golpe && !secao) return;
        const row = E.el('div', 'es-item-gerenciavel');
        const menu = E.botao('⋯', () => this.acoesItem(caminho, nome, { propria, editada, golpe }), 'Ações de ' + nome, 'es-acoes-golpe');
        menu.setAttribute('aria-label', 'Ações de ' + nome);
        row.append(it, menu);
        if (!golpe) lista.appendChild(row);
        else {
          if (!grupos.has(secao)) grupos.set(secao, []);
          grupos.get(secao).push(row);
        }
      };
      const grupos = new Map();
      const nomeForma = id => def.formas[id]?.nome || id;
      const nomeBuff = id => def.buffs?.[id]?.nome || id;
      const buffAtivo = cfg.buff ? { [cfg.buff]: true } : {};
      const secaoDe = (g, formas) => {
        const formaObrigatoria = g.mostrar?.forma || g.requer?.forma;
        if (formaObrigatoria) formas = formas.filter(id => id === formaObrigatoria);
        if (this.todosEstados) {
          const rota = g.mostrar?.buff ? ' · ' + nomeBuff(g.mostrar.buff) : '';
          return (formas.map(nomeForma).join(' / ') || 'Sem forma atribuída') + rota;
        }
        if (!formas.includes(cfg.forma) || !FF.Habilidades.apareceNoEstado(g, cfg.forma, buffAtivo)) return null;
        if (g.requer?.semBuff && buffAtivo[g.requer.semBuff]) return null;
        if (FF.Battle.travadoPorBuff(g, buffAtivo, def)) return null;   // ⚡ Supremo e golpes em conjunto não valem durante o buff
        const alvo = FF.Battle.formaDestino(g);
        if (alvo && (alvo === cfg.forma || !def.formas[alvo] || def.formas[alvo].desativada)) return null;
        if (alvo) return 'Transformações';
        if (g.mostrar?.buff) return 'Só com ' + nomeBuff(g.mostrar.buff);
        return cfg.buff ? 'Golpes compartilhados' : 'Golpes sem buff';
      };
      Object.entries(def.golpes).filter(([k]) => !k.startsWith('hab_')).forEach(([gid, g]) => {
        const formas = Object.keys(def.formas).filter(id => (def.formas[id].golpes || []).includes(gid));
        const it = E.el('button', 'es-item' + (this.doc?.origem.tipo === 'golpe' && this.doc.origem.id === gid && this.doc.origem.personagem === cfg.atacante ? ' sel' : ''));
        const n = E.el('span'); n.textContent = g.nome; it.appendChild(n);
        const editada = FF.Edicoes.golpeAlterado(cfg.atacante, gid);
        if (editada) it.appendChild(E.el('span', 'tag alt', '✎'));
        if (g.supremo) it.appendChild(E.el('span', 'tag', 'supremo'));
        const sm = E.el('small'); sm.textContent = g.supremo ? 'fúria' : g.custoKi ? g.custoKi + ' ki' : g.tipo === 'suporte' || /carregar/i.test(gid) ? '' : 'grátis'; it.appendChild(sm);
        it.onclick = () => this.confirmarTroca(() => this.abrirGolpe(cfg.atacante, gid));
        gerir(it, ['golpes', cfg.atacante, gid], g.nome, { editada, golpe: g, secao: secaoDe(g, formas) });
      });
      for (const h of Object.values(FF.Habilidades.ler()).filter(h => h.personagem === cfg.atacante)) {
        const it = E.el('button', 'es-item' + (this.doc?.origem.tipo === 'habilidade' && this.doc.origem.id === h.id ? ' sel' : ''));
        const n = E.el('span'); n.textContent = '⭐ ' + h.nome; it.appendChild(n);
        if (!h.equipada) it.appendChild(E.el('span', 'tag', 'desligada'));
        const sm = E.el('small'); sm.textContent = (h.golpe.custoKi || 0) + ' ki'; it.appendChild(sm);
        it.onclick = () => this.confirmarTroca(() => this.abrirHabilidade(h.id));
        gerir(it, ['habilidades', h.id], h.nome, { propria: true, golpe: h.golpe, secao: secaoDe(h.golpe, FF.Habilidades.formasDisponiveis(h, def)) });
      }
      const secoes = [...grupos].sort(([a], [b]) => Number(b.startsWith('Só com ')) - Number(a.startsWith('Só com ')));
      for (const [titulo, linhas] of secoes) {
        const cab = E.el('div', 'es-sub');
        cab.textContent = titulo;
        lista.append(cab, ...linhas);
      }
      if (!grupos.size) lista.appendChild(E.el('p', 'es-vazio', 'Nenhum golpe neste estado.'));
      // cena de KO: o que acontece quando alguém é derrotado (padrão de todos + própria do alvo do palco)
      lista.appendChild(E.el('div', 'es-sub', '💀 Cena de KO'));
      const itemKO = (id, nome, tag, dica) => {
        const it = E.el('button', 'es-item' + (this.doc && this.doc.origem.tipo === 'ko' && this.doc.origem.id === id ? ' sel' : ''));
        const n = E.el('span'); n.textContent = nome; it.appendChild(n);
        if (tag) it.appendChild(E.el('span', 'tag' + (tag === '✎' ? ' alt' : ''), tag));
        it.title = dica;
        it.onclick = () => this.confirmarTroca(() => this.abrirKO(id));
        const propria = id !== 'padrao' && id !== 'supremo';
        if (!propria || koSalvo[id]) gerir(it, ['ko', id], nome, { propria, editada: !!koSalvo[id] });
        else lista.appendChild(it);
      };
      const koSalvo = FF.Edicoes.dados().ko || {};
      itemKO('padrao', '💀 Padrão (todos)', koSalvo.padrao ? '✎' : '', 'Vale para todo personagem que não tem cena de KO própria');
      itemKO('supremo', '💥 Vaporizado (golpe supremo)', koSalvo.supremo ? '✎' : '', 'Toca quando o golpe final é um Supremo (vale para todos): o derrotado se desfaz em faíscas');
      const nAlvo = (this.defs[cfg.alvo] || {}).nome || cfg.alvo;
      itemKO(cfg.alvo, '💀 Quando ' + nAlvo + ' cai', koSalvo[cfg.alvo] ? '✎' : 'usa a padrão', 'Cena própria do ' + nAlvo + ' (troque o Alvo do palco para editar a de outro personagem)');
      // 🎬 entrada / saída da cena do golpe (por tipo; padrão + própria de quem solta) e ⚡ entrada no Sparking
      const nAtk = (this.defs[cfg.atacante] || {}).nome || cfg.atacante;
      const TIPOS = [['normal', '👊', 'Normal'], ['rush', '💥', 'Rush'], ['supremo', '🔥', 'Supremo']];
      const ehDoc = (o) => this.doc && Object.keys(o).every(k => this.doc.origem[k] === o[k]);
      const secaoCena = (qual, titulo) => {
        lista.appendChild(E.el('div', 'es-sub', titulo));
        TIPOS.forEach(([tipo, ic, nm]) => {
          const it = E.el('button', 'es-item' + (ehDoc({ tipo: 'cena', qual, tipoCena: tipo, id: 'padrao' }) ? ' sel' : ''));
          const n = E.el('span'); n.textContent = ic + ' ' + nm + ' (todos)'; it.appendChild(n);
          if (FF.CenaGolpe.temSalva(qual, tipo, 'padrao')) it.appendChild(E.el('span', 'tag alt', '✎'));
          it.title = (qual === 'saida' ? 'Saída' : 'Entrada') + ' padrão da cena dos golpes ' + nm;
          it.onclick = () => this.confirmarTroca(() => this.abrirCena(qual, tipo, 'padrao'));
          gerir(it, [qual, tipo, 'padrao'], nm + ' · ' + titulo, { editada: FF.CenaGolpe.temSalva(qual, tipo, 'padrao') });
        });
        const it = E.el('div', 'es-item es-item-cenas');
        const n = E.el('span'); n.textContent = 'Quando ' + nAtk + ' solta:'; it.appendChild(n);
        TIPOS.forEach(([tipo, ic, nm]) => {
          if (FF.CenaGolpe.temPropria(qual, tipo, cfg.atacante)) return;
          const bt = E.botao(ic, (ev) => { ev.stopPropagation(); this.confirmarTroca(() => this.abrirCena(qual, tipo, cfg.atacante)); },
            nm + ' do ' + nAtk + ' (usa a padrão)' + ' — troque "Quem solta" para editar a de outro');
          if (ehDoc({ tipo: 'cena', qual, tipoCena: tipo, id: cfg.atacante })) bt.classList.add('es-bt-ouro');
          it.appendChild(bt);
        });
        lista.appendChild(it);
        TIPOS.forEach(([tipo, ic, nm]) => {
          if (!FF.CenaGolpe.temPropria(qual, tipo, cfg.atacante)) return;
          const nome = ic + ' ' + nm + ' · ' + nAtk;
          const abrir = E.botao(nome, () => this.confirmarTroca(() => this.abrirCena(qual, tipo, cfg.atacante)), null, 'es-item');
          gerir(abrir, [qual, tipo, cfg.atacante], nome, { propria: true });
        });
      };
      secaoCena('entrada', '🎬 Entrada da cena');
      secaoCena('saida', '🎬 Saída da cena');
      lista.appendChild(E.el('div', 'es-sub', '⚡ Entrada no Sparking'));
      const itemSp = (id, nome, tag, dica) => {
        const it = E.el('button', 'es-item' + (ehDoc({ tipo: 'sparking', id }) ? ' sel' : ''));
        const n = E.el('span'); n.textContent = nome; it.appendChild(n);
        if (tag) it.appendChild(E.el('span', 'tag' + (tag === '✎' ? ' alt' : ''), tag));
        it.title = dica;
        it.onclick = () => this.confirmarTroca(() => this.abrirSparking(id));
        const propria = id !== 'padrao';
        if (!propria || FF.Sparking.temSalva(id)) gerir(it, ['sparking', 'entrada', id], nome, { propria, editada: FF.Sparking.temSalva(id) });
        else lista.appendChild(it);
      };
      itemSp('padrao', '⚡ Padrão (todos)', FF.Sparking.temSalva('padrao') ? '✎' : '', 'Toca quando a Fúria de quem não tem cena própria enche');
      itemSp(cfg.atacante, '⚡ Quando ' + nAtk + ' entra', FF.Sparking.temPropria(cfg.atacante) ? '✎' : 'usa a padrão', 'Cena própria do ' + nAtk + ' (troque "Quem solta" para editar a de outro)');
      if (recolhidos.length) inativos.textContent += ' (' + recolhidos.length + ')';
      const busca = document.createElement('input');
      busca.type = 'search'; busca.className = 'es-busca-golpes'; busca.placeholder = 'Filtrar golpes e cenas';
      busca.setAttribute('aria-label', busca.placeholder);
      busca.value = this.filtroGolpes || '';
      const vazio = E.el('p', 'es-vazio', 'Nenhum resultado.');
      const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const filtrar = () => {
        this.filtroGolpes = busca.value;
        const termo = normalizar(busca.value.trim());
        let cabecalho, visiveis = 0;
        for (const item of lista.children) {
          if (item === vazio) continue;
          if (item.classList.contains('es-sub')) { cabecalho = item; item.hidden = true; continue; }
          item.hidden = !normalizar(item.textContent + ' ' + (cabecalho?.textContent || '')).includes(termo);
          if (!item.hidden) { visiveis++; if (cabecalho) cabecalho.hidden = false; }
        }
        vazio.hidden = visiveis > 0;
      };
      busca.oninput = filtrar;
      lista.appendChild(vazio);
      filtrar();
      L.append(busca, lista);
      // alvo e parceiro
      const palcoCfg = E.grupo('Configuração do palco', !!this.palcoCfgAberta);
      palcoCfg.classList.add('es-palco-cfg');
      palcoCfg.ontoggle = () => { if (palcoCfg.isConnected) this.palcoCfgAberta = palcoCfg.open; };
      L.appendChild(palcoCfg);
      const pb = E.el('div', 'es-rolar'); pb.style.flex = 'none';
      const trA = this.doc && this.trAlvo(), propriosA = Object.assign({}, (trA && trA.porAlvo) || {}, trA && trA._ver ? { [trA._ver]: 1 } : {});
      pb.appendChild(E.campo('select', 'Alvo', cfg.alvo, (v) => this.aplicarCfg(Object.assign({}, cfg, { alvo: v, alvoForma: null }), true), { lista: nomes.map(([id, n]) => [id, n + (propriosA[id] ? ' 🎭' : '')]) }));
      if (trA && ['golpe', 'habilidade', 'novo'].includes(this.doc.origem.tipo)) {
        const linhaA = E.el('div', 'es-alvo-proprio');
        if (trA._ver) {
          linhaA.appendChild(E.el('span', 'es-dica', '🎭 Trilha do Alvo: <b>só do ' + this.nomeDe(cfg.alvo) + '</b> (os outros usam a padrão)'));
          linhaA.appendChild(E.botao('↺ Usar a padrão', () => this.usarBaseAlvo(), 'Apaga a trilha própria dele neste golpe'));
        } else {
          linhaA.appendChild(E.el('span', 'es-dica', '🎭 Trilha do Alvo: padrão (vale para todos)'));
          linhaA.appendChild(E.botao('✏ Trilha só para ' + this.nomeDe(cfg.alvo), () => this.criarAlvoProprio(), 'Copia a trilha do Alvo e, daqui em diante, o que você mudar nela vale só quando o alvo for ' + this.nomeDe(cfg.alvo) + ' (animações próprias, tempos, movimentos)'));
        }
        pb.appendChild(linhaA);
      }
      const dA = this.defs[cfg.alvo];
      if (dA && Object.keys(dA.formas).length > 1) pb.appendChild(E.campo('select', 'Forma do alvo', cfg.alvoForma || dA.formaInicial, (v) => this.aplicarCfg(Object.assign({}, cfg, { alvoForma: v }), true), { lista: Object.entries(dA.formas).map(([k, f]) => [k, f.nome || k]) }));
      pb.appendChild(E.campo('select', 'Quem solta é', cfg.lado, async (v) => { await this.aplicarCfg(Object.assign({}, cfg, { lado: v }), true); if (this.pintarLado) this.pintarLado(); }, { lista: [['heroi', 'herói (esquerda)'], ['inimigo', 'inimigo (direita)']] }));
      const lista1 = (excluir) => [['', 'nenhum']].concat(nomes.filter(n => n[0] !== excluir));
      const mudarLista = (campo, i, v) => {
        const arr = (cfg[campo] || []).slice(); arr[i] = v;
        this.aplicarCfg(Object.assign({}, cfg, { [campo]: arr.filter(Boolean) }), true);
      };
      const par = cfg.parceiros || [], ali = cfg.aliadosAlvo || [];
      const ladoAtk = cfg.lado === 'inimigo' ? 'direita' : 'esquerda', ladoAlvo = cfg.lado === 'inimigo' ? 'esquerda' : 'direita';
      pb.appendChild(E.el('div', 'es-dica', 'Na cena do golpe só aparecem quem solta, o alvo e os parceiros com trilha.'));
      pb.appendChild(E.campo('select', 'Parceiro 1 (' + ladoAtk + ')', par[0] || '', (v) => mudarLista('parceiros', 0, v), { lista: lista1(cfg.atacante), dica: 'Entra no time de quem solta (Sparking Combo: o parceiro ganha uma trilha própria)' }));
      if (par[0]) pb.appendChild(E.campo('select', 'Parceiro 2 (' + ladoAtk + ')', par[1] || '', (v) => mudarLista('parceiros', 1, v), { lista: lista1(cfg.atacante), dica: 'Terceiro lutador do time de quem solta' }));
      palcoCfg.appendChild(pb);
    },

    async confirmarTroca(fn) {
      if (this.sujo) {
        const r = await E.escolha('Mudanças não salvas', 'O golpe "' + (this.doc.golpe.nome || '') + '" tem mudanças que ainda não foram salvas no jogo. O que fazer?', [
          { txt: '💾 Salvar e trocar', valor: 'salvar', cls: 'es-bt-ouro' },
          { txt: 'Trocar sem salvar', valor: 'descartar', cls: 'es-bt-perigo' },
          { txt: 'Ficar neste golpe', valor: null },
        ]);
        if (!r) return;
        if (r === 'salvar') this.salvar();
        this.sujo = false;
      }
      fn();
    },

    // ---------- abrir / criar ----------
    ctxConversao() {
      const sprites = new Map();
      const spriteDe = quem => {
        if (!sprites.has(quem)) sprites.set(quem, this.spriteDe(quem));
        return sprites.get(quem);
      };
      return {
        spriteDe,
        animsDe: quem => {
          const forma = this.formaDe(quem);
          if (!forma) return {};
          const set = spriteDe(quem);
          const mapa = { ...forma.anims };
          for (const acao of Object.keys(forma.animsBiblioteca || {})) {
            mapa[acao] = FF.Fighter.nomeAnimacao(forma, set, acao);
          }
          return mapa;
        },
      };
    },
    async abrirGolpe(pid, gid) {
      if (pid !== this.cfg.atacante) await this.aplicarCfg(Object.assign({}, this.cfg, { atacante: pid, forma: null }));
      const def = this.defs[pid];
      const g = def.golpes[gid];
      if (!g) return E.aviso('Golpe não encontrado: ' + gid, 'erro');
      const formas = Object.keys(def.formas).filter(id => (def.formas[id].golpes || []).includes(gid));
      const fm = g.mostrar?.forma || g.requer?.forma || (formas.includes(this.cfg.forma) ? this.cfg.forma : formas[0]);
      if (fm && fm !== this.cfg.forma) await this.aplicarCfg(Object.assign({}, this.cfg, { forma: fm }));
      await this.ajustarBuffDoGolpe(g);
      this.abrirDoc({ origem: { tipo: 'golpe', personagem: pid, forma: this.cfg.forma, id: gid }, golpe: this.meta(g), linha: this.linhaDe(g) });
    },
    async abrirHabilidade(id) {
      const h = FF.Habilidades.ler()[id];
      if (!h) return E.aviso('Habilidade não encontrada.', 'erro');
      const outraFicha = h.personagem !== this.cfg.atacante;
      const formas = outraFicha ? [] : FF.Habilidades.formasDisponiveis(h, this.defs[h.personagem]);
      const forma = h.golpe.mostrar?.forma || h.golpe.requer?.forma ||
        (outraFicha ? h.forma : (formas.includes(this.cfg.forma) ? this.cfg.forma : formas[0]));
      if (outraFicha || (forma && forma !== this.cfg.forma)) await this.aplicarCfg(Object.assign({}, this.cfg, { atacante: h.personagem, forma: forma || null }));
      await this.ajustarBuffDoGolpe(h.golpe);
      this.abrirDoc({ origem: { tipo: 'habilidade', personagem: h.personagem, forma: this.cfg.forma, id }, golpe: this.meta(h.golpe), linha: this.linhaDe(h.golpe) });
    },
    async ajustarBuffDoGolpe(g) {
      const atual = this.cfg.buff;
      const bloqueado = atual && g.esconder?.buff === atual && (!g.esconder.forma || g.esconder.forma === this.cfg.forma);
      const buff = g.mostrar?.buff || (bloqueado || (atual && g.requer?.semBuff === atual) ? null : atual);
      if (buff !== atual) await this.aplicarCfg({ ...this.cfg, buff });
    },
    // cena de KO (js/battle/ko.js): id = 'padrao' ou o personagem derrotado (fica como Alvo no palco)
    async abrirKO(id) {
      if (id !== 'padrao' && id !== 'supremo' && id !== this.cfg.alvo) await this.aplicarCfg(Object.assign({}, this.cfg, { alvo: id, alvoForma: null }));
      const nome = id === 'padrao' ? 'Cena de KO (padrão)' : id === 'supremo' ? 'KO por Supremo (vaporizado)' : 'KO de ' + ((this.defs[id] || {}).nome || id);
      this.abrirDoc({ origem: { tipo: 'ko', id, personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe: { nome }, linha: FF.KO.linhaDe(id, true) });
      if (id !== 'padrao' && id !== 'supremo' && !FF.KO.temPropria(id)) E.aviso('💀 ' + nome + ': começa pela cena padrão. Ao salvar, vira a cena própria dele.');
    },
    supremoDaForma() {
      const def = this.defs[this.cfg.atacante] || {};
      const golpes = def.golpes || {};
      const supremo = g => g && (g.supremo || g.categoria === 'supremo');
      return (def.formas?.[this.cfg.forma]?.golpes || []).map(id => golpes[id]).find(supremo)
        || Object.values(golpes).find(supremo);
    },
    abrirCena(qual, tipo, id, exemplo) {
      const d = this.defs[this.cfg.atacante] || {};
      const nomesT = { normal: 'Normal', rush: 'Rush', supremo: 'Supremo' };
      const nome = (qual === 'saida' ? 'Saída' : 'Entrada') + ' da cena · ' + nomesT[tipo] + (id === 'padrao' ? ' (padrão)' : ' · ' + (d.nome || id));
      const linha = FF.CenaGolpe.linhaDe(qual, tipo, id, true);
      const supremo = exemplo || (tipo === 'supremo' ? this.supremoDaForma() : null);
      const golpe = Object.assign({}, supremo ? this.meta(supremo) : null, {
        nome, nomeFaixa: supremo?.nome || (tipo === 'supremo' ? 'Golpe Supremo' : 'Nome do golpe'),
        categoria: tipo, _cenaDoc: qual,
      });
      this.abrirDoc({ origem: { tipo: 'cena', qual, tipoCena: tipo, id, personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe, linha });
      if (id !== 'padrao' && !FF.CenaGolpe.temPropria(qual, tipo, id)) E.aviso('🎬 ' + nome + ': começa pela padrão. Ao salvar, vira a própria dele.');
    },
    editarAnuncioDaEntrada() {
      const golpe = this.doc.golpe;
      const tipo = FF.Battle.categoria({ ...golpe, roteiro: [{ linha: this.doc.linha }] });
      const id = FF.CenaGolpe.temPropria('entrada', tipo, this.cfg.atacante) ? this.cfg.atacante : 'padrao';
      return this.confirmarTroca(() => {
        this.abrirCena('entrada', tipo, id, golpe);
        const achado = FF.Linha.clipes(this.doc.linha).find(({ c }) => c.tipo === 'anuncio');
        if (achado) {
          this.irPara((achado.c.t || 0) + Math.min(0.15, this.dur(achado.c, achado.tr) / 2));
          this.selecionar(achado.c.id, achado.tr.id);
        }
      });
    },
    abrirSparking(id) {
      const d = this.defs[this.cfg.atacante] || {};
      const nome = 'Entrada no Sparking' + (id === 'padrao' ? ' (padrão)' : ' · ' + (d.nome || id));
      this.abrirDoc({ origem: { tipo: 'sparking', id, personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe: { nome, nomeFaixa: 'SPARKING!', _proprio: true }, linha: FF.Sparking.linhaDe(id, true) });
      if (id !== 'padrao' && !FF.Sparking.temPropria(id)) E.aviso('⚡ ' + nome + ': começa pela padrão. Ao salvar, vira a própria dele.');
    },
    // 🧩 11/12: pedaços reutilizáveis (edicoes.trechos; o motor expande em FF.Linha.expandirTrechos)
    trechos() { return (FF.Edicoes.dados().trechos) || {}; },
    usosTrecho(id) {
      let n = 0; const D = FF.Edicoes.dados();
      const olhar = (linha) => { if (linha && FF.Linha.clipes(linha, null, true).some(({ c }) => c.tipo === 'trecho' && c.trecho === id)) n++; };
      Object.values(D.golpes || {}).forEach(gs => Object.values(gs || {}).forEach(g => (g && g.roteiro || []).forEach(p => olhar(p.linha))));
      Object.values(D.habilidades || {}).forEach(h => ((h && h.golpe && h.golpe.roteiro) || []).forEach(p => olhar(p.linha)));
      return n;
    },
    escolherTrecho(aoEscolher) {
      const T = this.trechos(), ids = Object.keys(T);
      const c = E.el('div', 'es-menu-clipes');
      const m = E.modal('🧩 Pedaço reutilizável', c);
      c.appendChild(E.el('p', 'es-dica', 'Um pedaço é um conjunto de clipes salvo uma vez e usado em vários golpes (ex.: "impacto padrão"). Mudou o pedaço = muda em todos. Para criar: marque vários clipes (Shift+clique) e use "🧩 Salvar como pedaço".'));
      if (!ids.length) c.appendChild(E.el('p', 'es-vazio', 'Nenhum pedaço ainda.'));
      ids.sort((a, b) => (T[a].nome || a).localeCompare(T[b].nome || b, 'pt')).forEach(id => c.appendChild(E.botao('🧩 ' + (T[id].nome || id) + ' · ' + (T[id].duracao || 0).toFixed(2).replace('.', ',') + ' s · usado em ' + this.usosTrecho(id), () => { m.fechar(); aoEscolher(id); })));
    },
    async salvarComoTrecho() {
      const grp = this.grupoSel && this.grupoSel();
      if (!grp || grp.l.length < 1) return E.aviso('Marque os clipes do pedaço (Shift+clique ou caixa na linha do tempo).', 'erro');
      const nome = await E.pedirTexto('🧩 Salvar como pedaço', 'Nome do pedaço', 'Impacto padrão');
      if (!nome) return;
      let id = E.idSeguro(nome), n = 2; while (this.trechos()[id]) id = E.idSeguro(nome) + '_' + n++;
      const t0 = grp.t0, trilhas = [];
      grp.l.forEach(({ c, tr }) => {
        let tt = trilhas.find(x => x.tipo === tr.tipo && (x.quem || null) === (tr.quem || null));
        if (!tt) { tt = { tipo: tr.tipo, clipes: [] }; if (tr.quem) tt.quem = tr.quem; trilhas.push(tt); }
        const k = E.copia(c); k.t = Math.round(((c.t || 0) - t0) * 1000) / 1000; delete k._tr;
        tt.clipes.push(k);
      });
      const duracao = Math.max(0.05, Math.round((grp.t1 - t0) * 1000) / 1000);
      E.salvarNoJogo(['trechos', id], { nome, duracao, trilhas }, '🧩 Pedaço "' + nome + '" salvo — use em qualquer golpe pelo ＋ da trilha Tela.');
      // os clipes viram um clipe do pedaço neste golpe
      const ids = new Set(grp.l.map(x => x.c.id));
      this.doc.linha.trilhas.forEach(tr => { tr.clipes = tr.clipes.filter(c => !ids.has(c.id)); });
      const tela = this.doc.linha.trilhas.find(t => t.tipo === 'tela');
      const nc = { id: novoId(), tipo: 'trecho', trecho: id, t: Math.round(t0 * 1000) / 1000 };
      tela.clipes.push(nc);
      if (this.multi) this.multi.clear();
      this.sel = nc.id;
      this.mudou('Salvar como pedaço'); this.renderProps(); this.tl.render();
    },
    abrirTrecho(id) {
      const T = this.trechos()[id];
      if (!T) return E.aviso('Pedaço não encontrado.', 'erro');
      const trilhas = this.trilhasPadrao();
      (T.trilhas || []).forEach(tt => {
        const tr = trilhas.find(o => o.tipo === tt.tipo && (tt.tipo !== 'lutador' || o.quem === (tt.quem || 'atacante')));
        if (tr) (tt.clipes || []).forEach(k => tr.clipes.push(E.copia(k)));
      });
      this.abrirDoc({ origem: { tipo: 'trecho', id, personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe: { nome: T.nome || id }, linha: { duracao: Math.max(0.3, T.duracao || 0.5), trilhas } });
      E.aviso('🧩 Editando o pedaço "' + (T.nome || id) + '": ao salvar, muda em todos os golpes que usam (' + this.usosTrecho(id) + ').');
    },
    desmontarTrecho(c) {
      const T = FF.Linha.pedaco(c.trecho); if (!T) return;
      this.doc.linha.trilhas.forEach(tr => { tr.clipes = tr.clipes.filter(x => x !== c); });
      (T.trilhas || []).forEach(tt => {
        const tr = this.doc.linha.trilhas.find(o => o.tipo === tt.tipo && (tt.tipo !== 'lutador' || (o.quem || 'atacante') === (tt.quem || 'atacante')));
        if (tr) (tt.clipes || []).forEach(k => tr.clipes.push(Object.assign(E.copia(k), { id: novoId(), t: Math.round(((c.t || 0) + (k.t || 0)) * 1000) / 1000 })));
      });
      this.sel = null; this.mudou('Desmontar pedaço'); this.renderProps(); this.tl.render();
    },
    // reabre o documento aberto a partir do que está salvo (depois de restaurar uma versão)
    async reabrirDoc() {
      const o = this.doc && this.doc.origem; if (!o) return;
      if (o.tipo === 'golpe') { await this.carregarDefs(); return this.abrirGolpe(o.personagem, o.id); }
      if (o.tipo === 'habilidade') return this.abrirHabilidade(o.id);
      if (o.tipo === 'ko') return this.abrirKO(o.id);
      if (o.tipo === 'cena') return this.abrirCena(o.qual, o.tipoCena, o.id);
      if (o.tipo === 'sparking') return this.abrirSparking(o.id);
      if (o.tipo === 'trecho') return this.abrirTrecho(o.id);
    },
    meta(g) { const m = E.copia(g); delete m.roteiro; delete m.habId; return m; },
    linhaDe(g) {
      const r = g.roteiro || [];
      if (r.length === 1 && r[0].linha) return E.copia(r[0].linha);
      const l = FF.Linha.converter(r, this.ctxConversao());
      return l;
    },
    // ＋ Novo (fase 2, 10/12): três caminhos com nomes claros — do zero, de um modelo, ou cópia do golpe aberto
    async novo() {
      const op = [{ txt: '🔋 Começar com modelo: Golpe carregado', valor: 'carregado', cls: 'es-bt-ouro', foco: true }, { txt: '✚ Criar do zero', valor: 'zero' }];
      if (this.doc && this.doc.origem && !['ko', 'cena', 'sparking'].includes(this.doc.origem.tipo)) op.push({ txt: '⧉ Duplicar este golpe (' + ((this.doc.golpe && this.doc.golpe.nome) || 'aberto') + ')', valor: 'dup' });
      const v = await E.escolha('Golpe novo', 'Como você quer começar?\n\nO modelo "Golpe carregado" já vem com a pose, a energia na mão, a carga (segurar e soltar), o raio e o acerto: você só troca as peças.', op);
      if (v === 'zero') return this.novoDoZero();
      if (v === 'dup') return this.duplicarGolpe();
      if (v === 'carregado') return this.novoCarregado();
    },
    // 🔋 modelo Golpe carregado: 1) pose escolhida na biblioteca; 2) carga no penúltimo quadro (a energia na mão
    // repete enquanto o jogador segura); 3) o último quadro solta o raio; 4) acerto de energia com 5 contatos
    novoCarregado() {
      const s0 = this.spriteDe('atacante'), pid = s0 && (s0.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === s0));
      FF.Estudio.escolherSprite({ titulo: '🔋 Golpe carregado · escolha a pose (carregar e soltar)', inicio: pid, forcarInicio: true,
        aoEscolher: async (anim, sid) => {
          const set = sid && sid !== pid ? await FF.Assets.loadSprite(sid).catch(() => null) : s0;
          const a = set && set.anim(anim);
          if (!a) return E.aviso('Não consegui abrir essa animação.', 'erro');
          const n = a.frames.length, ate = n >= 3 ? n - 2 : n - 1;
          const fps = a.fps || 10, dq = (i) => (a.frames[i] && a.frames[i][7] || 1) / fps;
          let tCarga = 0; for (let i = 0; i <= ate; i++) tCarga += dq(i);
          const tSolta = tCarga + (ate + 1 < n ? dq(ate + 1) : 0.05);
          const pose = { id: novoId(), tipo: 'anim', t: 0, anim, carga: { de: ate, ate, zona: [0.74, 0.92] } };
          if (sid && sid !== pid) pose.sprite = sid;
          const energia = { id: novoId(), tipo: 'efeito', t: Math.max(0, tCarga - 0.25), d: 1.2, fx: 'Efeito3_Loop', em: 'disparo', junto: true, escala: 0.6, cor: 200, corModo: 'brilho' };
          pose.carga.efeito = energia.id;
          const raio = Object.assign(this.novoRaio(), { id: novoId(), t: tSolta, d: 1.1 });
          const acerto = { id: novoId(), tipo: 'acerto', t: tSolta + 0.25, d: 0.7, hits: 5, fracao: 1, forca: 'energia', lanca: true };
          const linha = { duracao: Math.round((tSolta + 1.6) * 100) / 100, trilhas: this.trilhasPadrao() };
          const tr = (id) => linha.trilhas.find(t => t.id === id);
          tr('atacante').clipes.push(pose);
          tr('efeitos').clipes.push(energia, raio);
          tr('acertos').clipes.push(acerto);
          const mostrar = { forma: this.cfg.forma };
          if (this.cfg.buff) mostrar.buff = this.cfg.buff;
          this.confirmarTroca(() => {
            this.abrirDoc({ origem: { tipo: 'novo', personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe: { nome: 'Golpe carregado', descricao: 'Segure para carregar; solte na faixa verde para a potência máxima.', tipo: 'energia', custoKi: 30, poder: 2.4, mostrar }, linha });
            this.sujo = true;
            const t0 = this.doc.linha.trilhas.find(t => t.id === 'atacante');
            this.selecionar(pose.id, t0); this.irPara(Math.max(0, tCarga - 0.05));
            E.aviso('🔋 Golpe carregado criado. Troque a energia (clipe laranja) e as peças do raio; teste com 🎮 Testar controles.', 'ok');
          });
        } });
    },
    novoDoZero() {
      this.confirmarTroca(() => {
        const s = this.spriteDe('atacante');
        const anims = s ? Object.keys(s.def.anims) : [];
        const at = anims.find(a => /attack|ataque|special/i.test(a)) || 'parado';
        const linha = { duracao: 1.2, trilhas: this.trilhasPadrao() };
        linha.trilhas[0].clipes.push({ id: novoId(), tipo: 'anim', t: 0, anim: at });
        linha.trilhas.find(t => t.id === 'acertos').clipes.push({ id: novoId(), tipo: 'acerto', t: 0.6, fracao: 1, forca: 'media' });
        const mostrar = { forma: this.cfg.forma };
        if (this.cfg.buff) mostrar.buff = this.cfg.buff;
        this.abrirDoc({ origem: { tipo: 'novo', personagem: this.cfg.atacante, forma: this.cfg.forma }, golpe: { nome: 'Golpe novo', descricao: '', tipo: 'energia', custoKi: 20, poder: 2, mostrar }, linha });
        this.sujo = true;
      });
    },
    trilhasPadrao() {
      return [
        { id: 'atacante', tipo: 'lutador', quem: 'atacante', nome: 'Quem solta', clipes: [] },
        { id: 'alvo', tipo: 'lutador', quem: 'alvo', nome: 'Alvo', clipes: [] },
        { id: 'efeitos', tipo: 'efeitos', nome: 'Efeitos', clipes: [] },
        { id: 'projeteis', tipo: 'projeteis', nome: 'Projéteis', clipes: [] },
        { id: 'camadas', tipo: 'camadas', nome: 'Camadas livres', clipes: [] },
        { id: 'sons', tipo: 'sons', nome: 'Sons e vozes', clipes: [] },
        { id: 'acertos', tipo: 'acertos', nome: 'Acertos', clipes: [] },
        { id: 'tela', tipo: 'tela', nome: 'Tela (tremor, flash, câmera)', clipes: [] },
        this.trilhaCutscenes(),
        { id: 'acoes', tipo: 'acoes', nome: 'Ações (ki, buff, transformar…)', clipes: [] },
      ];
    },
    trilhaCutscenes() { return { id: 'cutscenes', tipo: 'cutscenes', nome: 'Cutscenes', clipes: [] }; },
    abrirDoc(doc, rot) {
      this.pausar();
      // garante ids e trilhas
      doc.linha.trilhas = doc.linha.trilhas || [];
      if (!doc.linha.trilhas.some(tr => tr.tipo === 'cutscenes')) {
        const acoes = doc.linha.trilhas.findIndex(tr => tr.tipo === 'acoes');
        doc.linha.trilhas.splice(acoes < 0 ? doc.linha.trilhas.length : acoes, 0, this.trilhaCutscenes());
      }
      doc.linha.trilhas.forEach(tr => (tr.clipes = tr.clipes || []).concat(...Object.values(tr.porAlvo || {})).forEach(c => { if (!c.id) c.id = novoId(); delete c._base; }));
      this.extrairImpactos(doc.linha);
      this.doc = doc;
      this.prepararAuraSparking();
      this.sincAlvo();
      this.sel = null; this.trSel = null; this.t = 0; this.loop = null;
      if (this.multi) this.multi.clear();
      this.sujo = false;
      this.historico.zerar(rot || 'Abrir');
      this.montarLado();
      this.tudo();
      this.tl.enquadrar();
      this.salvarRascunho();
      // sprites de outros personagens usados no golpe (efeitos/animações emprestadas)
      const extras = (doc.golpe.spritesUsados || []).filter(id => !FF.Assets.sprites[id]);
      if (!FF.Linha.pronta(doc.linha) || extras.length) {
        Promise.all([FF.Linha.preparar(doc.linha), ...extras.map(id => FF.Assets.loadSprite(id).catch(() => null))]).then(() => {
          if (this.doc !== doc) return;
          const editando = document.activeElement;
          // O fim do carregamento de um sprite não interrompe a edição de um campo.
          this.tudo(editando?.matches('input, select, textarea') && this.props.contains(editando));
        });
      }
    },

    // ---------- consultas usadas pela linha do tempo e pelas propriedades ----------
    linha() { return this.doc && this.doc.linha; },
    achar(id) { if (!id || !this.doc) return null; for (const tr of this.doc.linha.trilhas) for (const c of tr.clipes) if (c.id === id) return { c, tr }; return null; },
    clipe() { const a = this.achar(this.sel); return a && a.c; },
    trilha() { const a = this.achar(this.sel); if (a) return a.tr; return this.doc && this.doc.linha.trilhas.find(t => t.id === this.trSel); },
    formaDe(quem) {
      const cfg = this.cfg;
      if (!quem || quem === 'atacante') { const d = this.defs[cfg.atacante]; return d && d.formas[cfg.forma]; }
      if (quem === 'alvo') { const d = this.defs[cfg.alvo]; return d && d.formas[cfg.alvoForma || d.formaInicial || Object.keys(d.formas)[0]]; }
      const d = this.defs[quem]; return d && d.formas[d.formaInicial || Object.keys(d.formas)[0]];
    },
    spriteDe(quem) { const f = this.formaDe(quem); return f && FF.SpriteSet.daForma(f); },
    animsDe(quem) { const s = this.spriteDe(quem); return s ? Object.keys(s.def.anims).filter(n => !n.startsWith('@biblioteca:')) : []; },
    personagens() { return [...new Set([...(this.cfg.parceiros || []), ...(this.cfg.aliadosAlvo || [])])].filter(id => id !== this.cfg.atacante && id !== this.cfg.alvo); },
    prefixoVoz() { const d = this.defs[this.cfg.atacante]; const v = (d && d.vozes && d.vozes.dano) || []; const s = Array.isArray(v) ? v[0] : v; return s ? String(s).replace(/\d+$/, '').slice(0, 4) : ''; },
    animDoClipe(c, tr) {
      if (c.tipo === 'anim' && c.sprite && FF.Assets.sprites[c.sprite]) { const so = FF.Assets.sprites[c.sprite]; return so.anim(FF.Linha.trecho(so, c.anim, c.de, c.ate)); }
      const s = this.spriteDe(tr.quem), f = this.formaDe(tr.quem);
      if (!s) return null;
      const nome = c.tipo === 'teleporte' ? (c.animMov || 'teleporte') : c.anim;
      const real = FF.Fighter.nomeAnimacao(f, s, nome);
      return s.anim(c.tipo === 'anim' ? FF.Linha.trecho(s, real, c.de, c.ate) : real);
    },
    // ✂ cortar animações pelas bordas da trilha (de/ate = primeiro/último quadro do trecho)
    cortavel(c) { return c.tipo === 'anim'; },
    animCheia(c, tr) {
      if (c.sprite && FF.Assets.sprites[c.sprite]) return FF.Assets.sprites[c.sprite].anim(c.anim);
      const s = this.spriteDe(tr.quem), f = this.formaDe(tr.quem); if (!s) return null;
      return s.anim(FF.Fighter.nomeAnimacao(f, s, c.anim));
    },
    // tempo (s) em que cada quadro começa, da animação inteira
    inicios(a, c) { let f = c.fps || a.fps; if (!f) f = 10; const r = [0]; a.frames.forEach(q => r.push(r[r.length - 1] + (q[7] || 1) / f)); return r; },
    cortarInicio(c, tr, s0, tn) {
      const a = this.animCheia(c, tr); if (!a || !a.frames.length) return;
      const ini = this.inicios(a, c), de0 = s0.de || 0, ult = s0.ate != null ? Math.min(s0.ate, a.frames.length - 1) : a.frames.length - 1;
      // quadro cujo começo fica mais perto do ponto arrastado (sem passar do último quadro do trecho)
      let k = de0, best = Infinity;
      for (let i = 0; i <= ult; i++) { const t = s0.t + ini[i] - ini[de0]; if (t < 0) continue; const dd = Math.abs(t - tn); if (dd < best) { best = dd; k = i; } }
      const t = Math.round((s0.t + ini[k] - ini[de0]) * 1000) / 1000;
      if (k > 0) c.de = k; else delete c.de;
      c.t = Math.max(0, t);
      if (s0.d != null) c.d = Math.max(0.02, Math.round((s0.d - (c.t - s0.t)) * 1000) / 1000);
    },
    cortarFim(c, tr, s0, fimT) {
      const a = this.animCheia(c, tr);
      if (!a || !a.frames.length) { c.d = Math.max(0.02, Math.round((fimT - c.t) * 1000) / 1000); return; }
      const ini = this.inicios(a, c), de = c.de || 0, n = a.frames.length, len = fimT - c.t, inteira = ini[n] - ini[de];
      if (len > inteira + 0.004) { delete c.ate; c.d = Math.round(len * 1000) / 1000; return; }   // passou do fim: repete (como antes)
      // até o quadro cujo fim fica mais perto
      let k = n - 1, best = Infinity;
      for (let i = de; i < n; i++) { const dd = Math.abs(ini[i + 1] - ini[de] - len); if (dd < best) { best = dd; k = i; } }
      delete c.d;
      if (k < n - 1) c.ate = k; else delete c.ate;
    },
    // 〰 Caminho novo: dois pontos à frente do lutador (um no ar e outro no chão), para arrastar no palco
    novoCaminho(tr) {
      const b = this.palco && this.palco._b, f = b && FF.Linha.lutadorDe(b, b.atk, b.alvo, tr.quem);
      const lx = FF.legado().x, x0 = f ? f.x - lx : 300, dir = f ? f.dir : 1, ld = FF.Linha.ladoTela(b && b.atk);
      return { tipo: 'caminho', d: 0.6, ritmo: 'suave', animMov: 'avancar', pontos: [{ x: Math.round(FF.Linha.xTela(x0 + 180 * dir, ld)), y: -120 }, { x: Math.round(FF.Linha.xTela(x0 + 360 * dir, ld)), y: 0 }] };
    },
    // ⚡ raio novo: peças do Kamehameha do acervo (troque no seletor), atravessando até a borda
    novoRaio() {
      const spr = 'dw_sactx_512x256_etc2_ki_beam_pack_742c5349';
      return { tipo: 'raio', d: 1.2, crescer: 0.25, sumir: 0.2, alcance: 'atravessar', corpoModo: 'repetir', escala: 1,
        base: { fx: 'kame_start', sprite: spr }, corpo: { fx: 'kame_scale', sprite: spr }, ponta: { fx: 'kame_head', sprite: spr } };
    },
    redimensionavel(c) { if (this.rajada(c)) return true; return ['anim', 'mover', 'caminho', 'efeito', 'raio', 'projetil', 'camada', 'cutscene', 'mensagem', 'camera', 'vaporizar', 'escurecer', 'linhas', 'anuncio', 'faixa', 'tremer', 'flash', 'retrato', 'cartao'].includes(c.tipo); },
    dur(c, tr) {
      switch (c.tipo) {
        case 'anim': { if (c.d != null) return c.d + (c.segurar || 0); const a = this.animDoClipe(c, tr); return (c.segurar || 0) + (a ? FF.Linha.duracaoAnim(a, c.fps || undefined) : 0.3); }
        case 'teleporte': { const a = this.animDoClipe(c, tr); return a ? FF.Linha.duracaoAnim(a) : 0.25; }
        case 'mover': return c.d || 0.22;
        case 'acerto': if (this.rajada(c)) { const ts = this.temposHits(c); return Math.max(c.d || 0, ts.length ? ts[ts.length - 1] - (c.t || 0) : 0, 0.05); } return 0;
        case 'raio': return c.d || 1.2;
        case 'trecho': { const T = FF.Linha.pedaco(c.trecho); return T ? Math.max(0.05, T.duracao || 0.5) : 0.5; }
        case 'particulas': return (c.d || 1) + (c.vida != null && c.vida !== '' ? +c.vida : 0.6);   // soltando + a vida da última
        case 'caminho': return c.d || 0.6;
        case 'vaporizar': return c.d || 1.2;
        case 'escurecer': case 'linhas': case 'anuncio': case 'faixa': return c.d || 1.5;
        case 'retrato': return c.d || 1.2;
        case 'cartao': return (c.d || 1.3) + (FF.Cartao ? FF.Cartao.ENTRADA + FF.Cartao.SAIDA : 0.5);
        case 'corte': return 0.05;
        case 'efeito': { if (c.d) return c.d; const s = c.sprite ? FF.Assets.sprites[c.sprite] : (FF.Assets.sprites.fx.has(c.fx) ? FF.Assets.sprites.fx : FF.Assets.sprites.fx_extra); const a = s && s.anim(c.fx); return a ? FF.Linha.duracaoAnim(a, c.fps || undefined) : 0.3; }
        case 'cutscene': return c.d || 2;
        case 'camada': return c.d != null ? c.d : 1;
        case 'projetil': {   // d = tempo total (espera no ar + voo); sem d, a velocidade decide o voo
          const esp = Math.max(0, +c.espera || 0);
          if (c.d > 0) return Math.max(c.d, esp + 0.05);
          const b = this.palco._b; const dist = b ? Math.abs(b.alvo.x - b.atk.x) * 0.9 : 600; return esp + Math.max(0.05, dist / (c.velocidade || 650));
        }
        case 'mensagem': return c.d || 1.3;
        case 'camera': return c.d || 0;
        // sem duração: o tempo que o impacto leva para sumir sozinho (tremor cai até ~0,3; flash perde 2,5 por segundo)
        case 'tremer': return c.d || Math.max(0.1, Math.log(0.3 / (c.forca || 6)) / Math.log(0.001));
        case 'flash': return c.d || Math.max(0.05, (c.forca || 0.5) / 2.5);
      }
      return 0;
    },
    // ✸ rajada: os hits que caem dentro da barra (risquinhos, como os quadros das animações)
    rajada(c) { return c.tipo === 'acerto' && (+c.hits > 1 || c.ritmo === 'animacao'); },
    temposHits(c) { return FF.Linha.temposRajada(c, this.doc.linha, this.palco._b ? this.palco._b.atk : null); },
    quadros(c, tr) {
      if (this.rajada(c)) { const ts = this.temposHits(c); return ts.length > 1 ? ts.map(t => t - (c.t || 0)) : null; }
      if (c.tipo !== 'anim' && c.tipo !== 'teleporte') return null;
      const a = this.animDoClipe(c, tr);
      if (!a) return null;
      const out = [];
      let t = c.segurar || 0;
      const total = this.dur(c, tr);
      let f = c.fps || a.fps; if (!f && a.frames.length > 1) f = 10; if (!f) return null;
      for (let i = 0, k = 0; t < total - 1e-6 && k < 400; k++) {
        out.push(t);
        t += (a.frames[i][7] || 1) / f;
        i++;
        if (i >= a.frames.length) { if (c.d != null || c.loop) i = a.repeatTo || 0; else break; }
      }
      return out;
    },

    // ---------- mudanças ----------
    autoDuracao() {
      const L = this.doc.linha;
      if (L.duracaoManual) return;
      let fim = 0.3;
      L.trilhas.forEach(tr => tr.clipes.forEach(c => { fim = Math.max(fim, c.t + this.dur(c, tr)); }));
      L.duracao = Math.round((fim + 0.1) * 1000) / 1000;
    },
    // rotulo: texto para o desfazer; juntar: agrupa mudanças seguidas; arrastando: ainda no meio de um arraste
    mudou(rot, juntar, arrastando) {
      this._versaoPalco = (this._versaoPalco || 0) + 1;   // 072: edição = redesenha
      this.sincronizarPresos();
      this.autoDuracao();
      this.sujo = true;
      if (!arrastando) { this.historico.marcar(rot, juntar); this.salvarRascunho(); }
      this.irPara(this.t, arrastando);
      this.tl.render();
      if (RERENDER.has(rot) || (!juntar && !arrastando && this._deCanvas)) this.renderProps();
      else FF.EstudioFicha?.atualizar(this);
      this.renderRodape();
    },
    // ---------- explosões do impacto de um objeto lançado (Genki Dama, Esfera da Destruição…) ----------
    // Viram clipes de efeito de verdade na trilha Efeitos, "presos" ao clipe que lança o objeto: o tempo deles
    // acompanha o lançamento (início + tempo até chegar + ajuste). No jogo é um efeito comum (prende/extra são ignorados).
    trilhaEfeitos(L) {
      L = L || this.doc.linha;
      let tr = L.trilhas.find(t => t.tipo === 'efeitos');
      if (!tr) { tr = { id: 'efeitos', tipo: 'efeitos', nome: 'Efeitos', clipes: [] }; L.trilhas.splice(2, 0, tr); }
      return tr;
    },
    clipeEfeitoDoImpacto(acao, ef) {
      const lo = acao.passo.lancarObjeto;
      const c = { id: novoId(), tipo: 'efeito', t: Math.round((acao.t + (lo.tempo || 1)) * 1000) / 1000, fx: ef.fx, em: ef.chao ? 'alvoPes' : 'alvo', prende: acao.id, extra: 0 };
      ['dx', 'dy', 'escala', 'fps', 'alpha', 'sprite'].forEach(k => { if (ef[k] != null) c[k] = ef[k]; });
      if (ef.duracao) c.d = ef.duracao;
      return c;
    },
    extrairImpactos(L) {
      const tr = this.trilhaEfeitos(L);
      L.trilhas.forEach(t => t.clipes.forEach(c => {
        const lo = c.tipo === 'acao' && c.passo && c.passo.lancarObjeto;
        if (!lo || !Array.isArray(lo.impacto) || !lo.impacto.length) return;
        lo.impacto.forEach(ef => { if (ef && ef.fx) tr.clipes.push(this.clipeEfeitoDoImpacto(c, ef)); });
        lo.impacto = [];
      }));
    },
    baseDoPreso(c) {
      const a = this.achar(c.prende);
      const lo = a && a.c.tipo === 'acao' && a.c.passo && a.c.passo.lancarObjeto;
      return lo ? a.c.t + (lo.tempo || 1) : null;
    },
    sincronizarPresos() {
      if (!this.doc) return;
      this.doc.linha.trilhas.forEach(tr => tr.clipes.forEach(c => {
        if (!c.prende) return;
        const base = this.baseDoPreso(c);
        if (base == null) { delete c.prende; delete c.extra; return; }          // o lançamento foi apagado: fica solto
        if (c.id === this.sel) c.extra = Math.round((c.t - base) * 1000) / 1000; // arrastou o próprio efeito: guarda o ajuste
        else c.t = Math.max(0, Math.round((base + (c.extra || 0)) * 1000) / 1000);
      }));
    },
    explosaoNoImpacto(acao) {
      const tr = this.trilhaEfeitos();
      const c = this.clipeEfeitoDoImpacto(acao, { fx: 'Explosao15', escala: 0.8 });
      tr.clipes.push(c);
      this.sel = c.id;
      this.mudou('Explosão no impacto');
      this.renderProps();
    },

    salvarRascunho() {
      clearTimeout(this._rt);
      this._rt = setTimeout(() => E.rascunho.gravar('golpe_doc', this.doc ? { doc: this.doc, t: Date.now() } : null), 300);
    },
    antesDeSair() { if (this.doc) E.rascunho.gravar('golpe_doc', { doc: this.doc, t: Date.now() }); },

    selecionar(id, trId, doCanvas) {
      this.sel = id;
      if (trId) this.trSel = trId;
      const a = this.achar(id);
      if (a) {
        // leva o cursor para dentro do clipe (para ver e posicionar no palco)
        const d = this.dur(a.c, a.tr);
        if (this.t < a.c.t || this.t > a.c.t + Math.max(d, 0.02)) this.irPara(a.c.t + Math.min(d * 0.35, 0.12) + (a.c.tipo === 'acerto' || a.c.tipo === 'projetil' ? 0.001 : 0));
      }
      this.renderProps();
      this.tl.render();
    },
    adicionar(trId, t, direto) {   // direto: cria o clipe padrão da trilha sem abrir o menu (testes, atalhos)
      const tr = this.doc.linha.trilhas.find(x => x.id === trId);
      if (!tr) return;
      const criar = (c) => {
        if (c.tipo === 'anuncio' && this.doc.origem.tipo === 'cena' && this.doc.origem.qual === 'entrada') {
          const existente = FF.Linha.clipes(this.doc.linha).find(({ c }) => c.tipo === 'anuncio');
          if (existente) return this.selecionar(existente.c.id, existente.tr.id);
        }
        c.id = novoId(); c.t = Math.max(0, Math.round(t * 1000) / 1000);
        tr.clipes.push(c);
        this.sel = c.id; this.trSel = tr.id;
        this.mudou('Novo clipe');
        this.renderProps();
      };
      if (tr.tipo === 'cutscenes') {
        if (direto) return criar({ tipo: 'cutscene', d: 2 });
        const doc = this.doc;
        return E.escolherSprite({ titulo: 'Cutscene · Escolher animação do acervo', inicio: 'cat:cutscenes',
          aoEscolher: (anim, sprite) => {
            if (this.doc !== doc || !doc.linha.trilhas.includes(tr)) return;
            const a = FF.Assets.sprites[sprite]?.anim(anim);
            if (!a) return E.aviso('Não foi possível carregar a animação.', 'erro');
            criar({ tipo: 'cutscene', sprite, anim, d: Math.max(0.1, Math.round(FF.Linha.duracaoAnim(a) * 1000) / 1000) });
            this.irPara(this.achar(this.sel).c.t + 0.001);
          },
        });
      }
      const s = this.spriteDe(tr.quem);
      const opcoes = {
        lutador: [['🎬 Animação', () => criar({ tipo: 'anim', anim: (s && Object.keys(s.def.anims)[0]) || 'parado' })], ['➡ Mover', () => criar({ tipo: 'mover', d: 0.22, para: 'alvo', dist: 24, animMov: 'avancar' })], ['⚡ Teleporte', () => criar({ tipo: 'teleporte', para: 'casa' })], ['〰 Caminho', () => criar(this.novoCaminho(tr))], ['🙈 Sumir', () => criar({ tipo: 'visivel', alpha: 0 })], ['👁 Aparecer', () => criar({ tipo: 'visivel', alpha: 1 })], ['💨 Vaporizar', () => criar({ tipo: 'vaporizar', d: 1.2 })]],
        sons: [['♪ Som', () => criar({ tipo: 'som', som: 'hit_small-a' })], ['🗣 Voz', () => criar({ tipo: 'voz', voz: ((this.defs[this.cfg.atacante].vozes || {}).dano || ['vgkn100'])[0] })]],
        efeitos: [['✺ Efeito', () => criar({ tipo: 'efeito', fx: 'hit3', em: 'disparo', seguir: true, escala: 1 })], ['⚡ Raio de energia', () => criar(this.novoRaio())], ['✨ Partículas', () => criar({ tipo: 'particulas', em: 'peito', d: 0.1, forma: 'faisca', qtd: 0, rajada: 26, vida: 0.45, vel: 520, abertura: 360, gravidade: 900, tam: 4, tamFim: 1, cor: 45, corLuz: 65 })]],
        tela: [['🧩 Pedaço reutilizável', () => this.escolherTrecho((id) => criar({ tipo: 'trecho', trecho: id }))], ['🌑 Escurecer', () => criar({ tipo: 'escurecer', d: 1.5, forca: 0.65 })], ['💨 Linhas de velocidade', () => criar({ tipo: 'linhas', d: 1.5 })], ['🎌 Anúncio do golpe', () => criar({ tipo: 'anuncio', d: 1.5 })], ['〰 Tremor', () => criar({ tipo: 'tremer', forca: 8 })], ['✦ Flash / clarão', () => criar({ tipo: 'flash', forca: 0.5 })], ['✂ Corte para a cena', () => criar({ tipo: 'corte' })], ['🖼 Retrato', () => criar({ tipo: 'retrato', d: 1.2 })], ['🎥 Câmera', () => criar({ tipo: 'camera', d: 0.3, zoom: 1.4, foco: 'alvo' })], ['💬 Mensagem', () => criar({ tipo: 'mensagem', texto: 'Texto', d: 1.3 })]],
      }[tr.tipo];
      if (opcoes && !direto) {
        const c = E.el('div', 'es-menu-clipes');
        const m = E.modal('Novo clipe em "' + (tr.nome || tr.tipo) + '"', c);
        opcoes.forEach(([n, fn]) => c.appendChild(E.botao(n, () => { m.fechar(); fn(); })));
        return;
      }
      const fx2 = FF.Assets.sprites.fx_extra;
      criar({
        efeitos: { tipo: 'efeito', fx: 'hit3', em: 'disparo', seguir: true, escala: 1 },
        projeteis: { tipo: 'projetil', fx: 'kiblast_amarelo', velocidade: 650, acerto: { fracao: 0.3, forca: 'energia' } },
        camadas: { tipo: 'camada', sprite: 'fx_extra', anim: fx2 ? Object.keys(fx2.def.anims)[0] : '', d: 1, ancora: 'atacante', x: 60, y: -60, escala: 1 },
        acertos: { tipo: 'acerto', fracao: 0.3, forca: 'leve' },
        acoes: { tipo: 'acao', passo: { ki: 10 } },
      }[tr.tipo] || { tipo: 'som', som: 'hit_small-a' });
    },
    // 10/12: o arquivo (sprite + animação) que um clipe mostra — para o duplo clique abrir direto na aba Sprites
    alvoNoAcervo(c, tr) {
      const quem = (tr && tr.quem) || 'atacante';
      const temAnim = (sid, a) => { const s = sid && FF.Assets.sprites[sid]; return !!(s && a && s.anim && s.anim(a)); };
      const efeito = (fx, spr) => {
        if (!fx) return null;
        if (spr) return { sprite: spr, anim: fx };
        const set = this.palco && this.palco._b && this.palco._b.fxSet ? this.palco._b.fxSet(fx) : null;
        const id = set && (set.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === set));
        if (id) return { sprite: id, anim: fx };
        const k = ['fx', 'fx_extra'].concat(Object.keys(FF.Assets.sprites)).find(sid => temAnim(sid, fx));
        return k ? { sprite: k, anim: fx } : null;
      };
      const lutador = (anim, spr) => {
        if (!anim) return null;
        if (spr) return { sprite: spr, anim };
        const forma = this.formaDe(quem);
        const bib = forma && forma.animsBiblioteca && forma.animsBiblioteca[anim];
        if (bib && bib.sprite) return { sprite: bib.sprite, anim: bib.anim };
        const prop = this.spriteDe(quem), pid = prop && (prop.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === prop));
        const real = (forma && forma.anims && forma.anims[anim]) || anim;
        const sid = (forma && typeof forma.sprite === 'string' && temAnim(forma.sprite, real)) ? forma.sprite : pid;
        return sid ? { sprite: sid, anim: real } : null;
      };
      switch (c.tipo) {
        case 'efeito': case 'projetil': case 'acerto': return efeito(c.fx, c.sprite);
        case 'raio': return c.corpo ? efeito(c.corpo.fx, c.corpo.sprite) : null;
        case 'anim': return lutador(c.anim, c.sprite);
        case 'mover': case 'teleporte': case 'caminho': return c.animMov ? lutador(c.animMov, c.spriteMov) : null;
        case 'cutscene': case 'camada': return c.sprite && c.anim ? { sprite: c.sprite, anim: c.anim } : null;
        default: return null;
      }
    },
    // onde o arquivo mora na biblioteca: a pasta com essa animação (ou o sprite inteiro), senão o próprio sprite
    lugarNaBiblioteca(a) {
      const F = FF.Favoritos;
      if (F && F.pastasDe) {
        const p = F.pastasDe(a.sprite, a.anim)[0] || F.pastasDe(a.sprite, null)[0] || (F.pastaDoSprite && F.pastaDoSprite(a.sprite));
        if (p) return 'pasta:' + p;
      }
      return a.sprite;
    },
    // 10/12 (pedido do usuário): duplo clique no clipe abre a BIBLIOTECA (o seletor) já na pasta/sprite onde a
    // animação mora, com o cartão dela marcado; escolher outro troca o clipe, como antes
    abrirNoAcervo(c, tr) {
      const a = this.alvoNoAcervo(c, tr);
      if (!a || !a.sprite) return false;
      const inicio = this.lugarNaBiblioteca(a), orig = E.escolherSprite;
      E.escolherSprite = function (o) {
        E.escolherSprite = orig;
        return orig.call(E, Object.assign({}, o, { inicio, forcarInicio: true, atual: { sprite: a.sprite, anim: a.anim } }));
      };
      try { this.trocarConteudo(c, tr, true); } finally { E.escolherSprite = orig; }
      return true;
    },
    // duplo clique num clipe da linha do tempo: abre o seletor do que ele toca/mostra
    trocarConteudo(c, tr, direto) {
      const P = FF.EstudioProps, quem = tr.quem || 'atacante';
      const pronto = (rot) => { this.mudou(rot); this.renderProps(); };
      // vários marcados: o 1º entra no lugar deste clipe e os outros vêm em seguida na mesma trilha, um depois do outro
      const emSeguida = (k, ks, rot) => (l) => {
        let t = c.t;
        l.forEach(([fx, spr], i) => {
          const n = i ? Object.assign(JSON.parse(JSON.stringify(c)), { id: novoId() }) : c;
          n[k] = fx; if (spr) n[ks] = spr; else delete n[ks];
          n.t = Math.round(t * 1000) / 1000;
          if (i) tr.clipes.push(n);
          t += Math.max(this.dur(n, tr), 0.05);
        });
        pronto(l.length > 1 ? rot + ' (' + l.length + ' em seguida)' : rot);
      };
      const efeito = (k, ks, rot, varios) => P.escolherEfeito(c[k], (fx, spr) => { c[k] = fx; if (spr) c[ks] = spr; else delete c[ks]; pronto(rot); }, null, this, c[ks], varios ? emSeguida(k, ks, rot) : null);
      switch (c.tipo) {
        case 'som': return E.escolherSom(c.som, (v) => { c.som = v; pronto('Som'); });
        case 'voz':
          if (c.vozTipo) { delete c.vozTipo; delete c.quem; }   // escolher um arquivo troca a "voz do personagem" por um som fixo
          return E.escolherSom(c.voz, (v) => { c.voz = v; pronto('Voz'); }, this.prefixoVoz());
        case 'efeito': return efeito('fx', 'sprite', 'Efeito', true);
        case 'raio': {   // duplo clique: escolhe o corpo (a base e a ponta ficam nas propriedades)
          if (!c.corpo) c.corpo = {};
          return P.escolherEfeito(c.corpo.fx, (fx, spr) => { c.corpo.fx = fx; if (spr) c.corpo.sprite = spr; else delete c.corpo.sprite; pronto('Corpo do raio'); }, null, this, c.corpo.sprite);
        }
        case 'projetil': return efeito('fx', 'sprite', 'Projétil', true);
        case 'acerto':   // acerto: troca a explosão ou o som do impacto
          if (direto && c.fx) return efeito('fx', 'sprite', 'Explosão');   // duplo clique: direto na explosão, na biblioteca
          return E.escolha('✸ Acerto', 'O que você quer trocar neste acerto?', [
            { txt: '✺ Efeito (explosão)', valor: 'fx', cls: 'es-bt-ouro' }, { txt: '♪ Som do acerto', valor: 'som', cls: 'es-bt-ouro' }, { txt: 'Cancelar', valor: null }])
            .then(v => {
              if (v === 'fx') efeito('fx', 'sprite', 'Explosão');
              else if (v === 'som') E.escolherSom(c.som || '', (s) => { c.som = s; pronto('Som do acerto'); });
            });
        case 'anim': {
          const prop = this.spriteDe(quem), pid = prop && (prop.def.id || Object.keys(FF.Assets.sprites).find(k => FF.Assets.sprites[k] === prop));
          return E.escolherSprite({ titulo: '🎬 Animação (de qualquer sprite)', atual: { anim: c.anim, sprite: c.sprite || pid }, inicio: c.sprite || pid,
            aoEscolher: (a, id) => { c.anim = a; if (id && id !== pid) c.sprite = id; else delete c.sprite; pronto('Animação'); } });
        }
        case 'mover': case 'teleporte': case 'caminho':
          return P.escolherAnimMov(this, quem, c);
        case 'cutscene':
          return E.escolherSprite({ titulo: 'Cutscene · Trocar animação', atual: { anim: c.anim, sprite: c.sprite }, inicio: c.sprite || 'cat:cutscenes',
            aoEscolher: (anim, sprite) => {
              if (!FF.Assets.sprites[sprite]?.anim(anim)) return E.aviso('Não foi possível carregar a animação.', 'erro');
              c.anim = anim; c.sprite = sprite;
              pronto('Animação da cutscene');
            },
          });
        case 'camada':
          return E.escolherSprite({ titulo: '▣ Sprite da camada', atual: { anim: c.anim, sprite: c.sprite }, inicio: c.sprite, aoEscolher: (a, id) => { c.sprite = id; c.anim = a; pronto('Sprite da camada'); } });
        default: return null;   // os outros (tremor, câmera, ação…) se mudam pelas propriedades
      }
    },
    remover() {
      if (this.multi && this.multi.size > 1) {   // vários selecionados (Shift+clique): apaga todos
        const ids = new Set(this.multi);
        this.doc.linha.trilhas.forEach(tr => { tr.clipes = tr.clipes.filter(c => !ids.has(c.id)); });
        this.multi.clear(); this.sel = null;
        this.mudou('Apagar clipes'); this.renderProps();
        return;
      }
      const a = this.achar(this.sel); if (!a) return;
      a.tr.clipes = a.tr.clipes.filter(c => c !== a.c);
      this.sel = null;
      this.mudou('Apagar clipe');
      this.renderProps();
    },
    // 035: vários selecionados = um trecho; duplicar/copiar/colar mantém os intervalos entre ator, efeito, som e acerto (1 Desfazer)
    grupoSel() {
      if (!(this.multi && this.multi.size > 1)) return null;
      const l = [...this.multi].map(id => this.achar(id)).filter(Boolean);
      if (l.length < 2) return null;
      const t0 = Math.min(...l.map(a => a.c.t || 0)), t1 = Math.max(...l.map(a => (a.c.t || 0) + Math.max(this.dur(a.c, a.tr), 0.05)));
      return { l, t0, t1 };
    },
    colarGrupo(itens, inicio) {
      const novos = [];
      itens.forEach(({ c, trId, tipo, dt }) => {
        const tr = this.doc.linha.trilhas.find(t => t.id === trId) || this.doc.linha.trilhas.find(t => t.tipo === tipo);
        if (!tr) return;
        const n = E.copia(c); n.id = novoId(); n.t = Math.round((inicio + dt) * 1000) / 1000;
        tr.clipes.push(n); novos.push(n.id);
      });
      this.multi = new Set(novos); this.sel = novos[0] || null;
      return novos.length;
    },
    duplicar() {
      const g = this.grupoSel();
      if (g) {
        const n = this.colarGrupo(g.l.map(a => ({ c: a.c, trId: a.tr.id, tipo: a.tr.tipo, dt: (a.c.t || 0) - g.t0 })), g.t1);
        this.mudou('Duplicar ' + n + ' clipes'); this.renderProps(); E.aviso('⧉ ' + n + ' clipes duplicados juntos, com os mesmos intervalos (Ctrl+Z desfaz tudo).');
        return;
      }
      const a = this.achar(this.sel); if (!a) return;
      const c = E.copia(a.c); c.id = novoId(); c.t = Math.round((a.c.t + Math.max(this.dur(a.c, a.tr), 0.1)) * 1000) / 1000;
      a.tr.clipes.push(c); this.sel = c.id;
      this.mudou('Duplicar clipe'); this.renderProps();
    },
    copiar() {
      const g = this.grupoSel();
      if (g) { this.copiado = { grupo: g.l.map(a => ({ c: E.copia(a.c), trId: a.tr.id, tipo: a.tr.tipo, dt: (a.c.t || 0) - g.t0 })) }; E.aviso('📋 ' + g.l.length + ' clipes copiados (colam juntos no cursor)'); return; }
      const a = this.achar(this.sel); if (a) { this.copiado = { c: E.copia(a.c), tipo: a.tr.tipo }; E.aviso('📋 Clipe copiado'); }
    },
    colar() {
      if (!this.copiado) return;
      if (this.copiado.grupo) { const n = this.colarGrupo(this.copiado.grupo, this.t); this.mudou('Colar ' + n + ' clipes'); this.renderProps(); return; }
      const tr = this.trilha() && this.trilha().tipo === this.copiado.tipo ? this.trilha() : this.doc.linha.trilhas.find(t => t.tipo === this.copiado.tipo);
      if (!tr) return;
      const c = E.copia(this.copiado.c); c.id = novoId(); c.t = Math.round(this.t * 1000) / 1000;
      tr.clipes.push(c); this.sel = c.id; this.trSel = tr.id;
      this.mudou('Colar clipe'); this.renderProps();
    },
    novaTrilha() {
      const c = E.el('div', 'es-menu-clipes');
      const m = E.modal('＋ Nova trilha', c);
      TIPOS_TRILHA.forEach(([tipo, nome]) => c.appendChild(E.botao(nome, () => {
        m.fechar();
        const tr = { id: 't' + novoId(), tipo, nome: nome.replace(/^\S+\s/, ''), clipes: [] };
        if (tipo === 'lutador') { tr.quem = (this.cfg.parceiros || [])[0] || 'alvo'; tr.nome = tr.quem === 'alvo' ? 'Alvo (2)' : 'Parceiro: ' + tr.quem; if (!this.cfg.parceiros.length) E.aviso('Dica: escolha um Parceiro no painel da esquerda (Sparking Combo) e mude o lutador da trilha.'); }
        this.doc.linha.trilhas.push(tr);
        this.trSel = tr.id; this.sel = null;
        this.mudou('Nova trilha'); this.renderProps();
      })));
    },
    async removerTrilha(id) {
      const tr = this.doc.linha.trilhas.find(t => t.id === id);
      if (!tr) return;
      if (tr.clipes.length && !(await E.confirmar('Apagar trilha', 'Apagar a trilha "' + (tr.nome || tr.tipo) + '" e seus ' + tr.clipes.length + ' clipe(s)?', '🗑 Apagar', true))) return;
      this.doc.linha.trilhas = this.doc.linha.trilhas.filter(t => t !== tr);
      this.trSel = null; this.sel = null;
      this.mudou('Apagar trilha'); this.renderProps();
    },
    gravarChave() {
      const c = this.clipe(); if (!c || c.tipo !== 'camada') return;
      const tl = Math.round((this.t - c.t) * 1000) / 1000;
      const est = FF.Cena.estado(c, tl);
      c.chaves = (c.chaves || []).filter(k => Math.abs(k.t - tl) > 0.005);
      c.chaves.push({ t: tl, x: Math.round(est.x), y: Math.round(est.y), escala: +est.escala.toFixed(3), alpha: +est.alpha.toFixed(3), rot: Math.round(est.rot) });
      c.chaves.sort((a, b) => a.t - b.t);
      this.mudou('Gravar chave'); this.renderProps();
    },

    // ---------- tempo ----------
    irPara(t, arrastando) {
      if (!this.doc) return;
      this.t = Math.max(0, t);
      if (this.palco.modo === 'batalha') return;
      // 071: arrastando o cursor, cada movimento re-simulava do zero; agora só a posição mais recente, uma vez por quadro
      if (arrastando) {
        if (!this._saltoPend) { this._saltoPend = true; requestAnimationFrame(() => { this._saltoPend = false; if (this.doc && this.palco.modo !== 'batalha') { const t0 = performance.now(); this.palco.irPara(this.golpeAtual(), this.doc.linha, this.t); if (E.Perf) E.Perf.medir('palco_simular', performance.now() - t0); this.tl.desenhar(); } }); }
        this.tl.desenhar();
        return;
      }
      const t0s = performance.now();
      this.palco.irPara(this.golpeAtual(), this.doc.linha, this.t);
      if (E.Perf) E.Perf.medir('palco_simular', performance.now() - t0s);
      // ⚡ o desenho fica para o laço de quadros (quadro()): vários saltos/seleções no mesmo quadro = um desenho só
      this._versaoPalco = (this._versaoPalco || 0) + 1; this._chavePalco = null;
      if (this.palco.modo === 'batalha' || !E.ativa || E.ativa.id !== 'golpes') this.redesenhar();
      if (!arrastando) this.tl.seguir();
      this.tl.desenhar();
    },
    prepararAuraSparking() {
      const doc = this.doc;
      if (doc?.origem.tipo !== 'sparking') return;
      const sprite = FF.Sparking.visual(this.cfg.atacante)?.aura?.sprite;
      if (sprite && !FF.Assets.sprites[sprite]) FF.Assets.loadSprite(sprite).then(() => {
        if (this.doc === doc) this.redesenharTudo();
      }).catch(() => null);
    },
    golpeAtual() {
      const { tipo, id } = this.doc.origem;
      const golpe = { ...this.doc.golpe, _previaSparking: tipo === 'sparking' };
      if (tipo === 'habilidade' || tipo === 'novo') golpe.habId = id || 'previa';
      return golpe;
    },
    // 033/105: simula o golpe inteiro e guarda os eventos de regra (anel, contato, escudo, quebra) em tempo da linha
    simularRegras() {
      if (!this.doc || this.palco.modo === 'batalha') return;
      const L = this.doc.linha, p = this.palco;
      p.irPara(this.golpeAtual(), L, (L.duracao || 1) + 2);
      const b = p._b, atr = p.atraso || 0;
      const evs = (b.eventos || []).filter(e => ['anel', 'contato', 'escudo', 'quebra'].includes(e.tipo)).map(e => Object.assign({}, e, { lt: Math.round((e.t - atr) * 1000) / 1000, lfim: e.ate != null ? Math.round((e.ate - atr) * 1000) / 1000 : null }));
      const dist = b.atk && b.alvo ? Math.abs(b.alvo.x - b.atk.x) : 0;
      const contatos = evs.filter(e => e.tipo === 'contato');
      const diferencas = [];
      L.trilhas.forEach(tr => (tr.clipes || []).forEach(c => {
        if (c.tipo !== 'projetil') return;
        const previsto = c.d ? (c.t || 0) + c.d : (c.t || 0) + (c.espera || 0) + dist / (c.velocidade || 650);
        const real = contatos.find(e => e.lt >= (c.t || 0) - 0.001);
        if (real) diferencas.push({ id: c.id, previsto: Math.round(previsto * 1000) / 1000, real: real.lt });
      }));
      this.regras = { chave: JSON.stringify(L), evs, diferencas };
      this.irPara(this.t);
      this.tl.render();
      E.aviso('⚖ ' + contatos.length + ' contato(s), ' + evs.filter(e => e.tipo === 'anel').length + ' anel(éis)' + (diferencas.length ? ', ' + diferencas.length + ' projétil(eis) comparado(s)' : '') + '. A faixa some quando o golpe muda (clique de novo para atualizar).');
    },
    // 086: A/B — versão salva (A) × rascunho (B) com o mesmo alvo, lado, distância, semente e toques (o palco é determinístico);
    // mostra lado a lado os eventos de regra e o que mudou nos campos de combate (para separar pose/tempo de regra)
    eventosDe(golpe, linha) {
      const p = this.palco;
      p.irPara(Object.assign({}, golpe), linha, (linha.duracao || 1) + 2);
      const b = p._b, atr = p.atraso || 0;
      return (b.eventos || []).filter(e => ['anel', 'contato', 'escudo', 'quebra'].includes(e.tipo)).map(e => ({ tipo: e.tipo, t: Math.round((e.t - atr) * 1000) / 1000, dano: e.dano != null ? Math.round(e.dano) : null, modo: e.modo || null }));
    },
    compararAB() {
      const o = this.doc && this.doc.origem;
      if (!o || this.palco.modo === 'batalha') return;
      let gA = null;
      if (o.tipo === 'golpe') gA = (this.defs[o.personagem] || {}).golpes[o.id];
      else if (o.tipo === 'habilidade') gA = ((FF.Edicoes.dados().habilidades || {})[o.id] || {}).golpe;
      if (!gA) { E.aviso('Sem versão salva para comparar (golpe novo): salve uma vez e mude o rascunho.', 'erro'); return; }
      const LA = this.linhaDe(gA), metaA = this.meta(gA), gB = this.golpeAtual(), LB = this.linhaBase();
      const evA = this.eventosDe(metaA, LA), evB = this.eventosDe(gB, LB);
      this.irPara(this.t);
      const c = E.el('div', 'es-ab');
      const CAMPOS = [['tipo', 'Afinidade'], ['custoKi', 'Custo de Ki'], ['poder', 'Poder'], ['supremo', 'Supremo'], ['categoria', 'Tipo de cena'], ['velocidade', 'Velocidade']];
      const mud = CAMPOS.filter(([k]) => JSON.stringify(metaA[k]) !== JSON.stringify(gB[k]));
      const tA = FF.Battle.tipoGolpe(Object.assign({}, metaA, { roteiro: [{ linha: LA }] })), tB = FF.Battle.tipoGolpe(Object.assign({}, gB, { roteiro: [{ linha: LB }] }));
      c.appendChild(E.el('p', mud.length || tA !== tB ? 'es-aviso-erro' : 'es-dica', mud.length || tA !== tB ? '⚠ Regra de combate mudou: ' + mud.map(([k, n]) => n + ' ' + (metaA[k] ?? '—') + ' → ' + (gB[k] ?? '—')).concat(tA !== tB ? ['afinidade efetiva ' + (tA || '—') + ' → ' + (tB || '—')] : []).join(' · ') : '✔ Mesmas regras de combate (custo, poder, afinidade): a diferença é de pose, tempo ou efeito.'));
      const durA = LA.duracao || 0, durB = LB.duracao || 0;
      c.appendChild(E.el('p', null, 'Duração: A ' + String(durA).replace('.', ',') + ' s · B ' + String(durB).replace('.', ',') + ' s (' + (durB >= durA ? '+' : '') + Math.round((durB - durA) * 1000) + ' ms)'));
      const tb = document.createElement('table'); tb.className = 'es-usos-tab';
      tb.innerHTML = '<tr><th>#</th><th>Evento</th><th>A (salvo)</th><th>B (rascunho)</th><th>Δ</th></tr>';
      const n = Math.max(evA.length, evB.length);
      const nome = { anel: '◎ anel', contato: '◆ contato', escudo: '🛡 escudo', quebra: '💥 quebra' };
      for (let i = 0; i < n; i++) {
        const a = evA[i], b2 = evB[i], tr = document.createElement('tr');
        const fmt = (e) => e ? String(e.t).replace('.', ',') + ' s' + (e.dano != null ? ' · ' + e.dano + ' dano' : '') : '—';
        const d = a && b2 ? Math.round((b2.t - a.t) * 1000) : null;
        [String(i + 1), nome[(a || b2).tipo] + (a && b2 && a.tipo !== b2.tipo ? ' ≠ ' + nome[b2.tipo] : ''), fmt(a), fmt(b2), d == null ? 'só em ' + (a ? 'A' : 'B') : (d > 0 ? '+' : '') + d + ' ms'].forEach(x => { const td = document.createElement('td'); td.textContent = x; tr.appendChild(td); });
        if (!a || !b2 || a.tipo !== b2.tipo || Math.abs(d) > 0 || (a.dano !== b2.dano)) tr.classList.add('es-ab-dif');
        tb.appendChild(tr);
      }
      c.appendChild(tb);
      c.appendChild(E.el('p', 'es-dica', 'Mesmo alvo, lado, distância, semente e toques nas duas versões (palco determinístico). Mude uma coisa por vez e compare de novo.'));
      E.modal('⚖ A/B — ' + (gB.nome || 'golpe'), c, { larga: true });
      return { evA, evB, mud };
    },
    // 023: em cada contato (e na abertura do anel), o alvo e o anel aparecem na tela, já com a câmera do golpe?
    conferirEnquadramento() {
      if (!this.doc || this.palco.modo === 'batalha') return [];
      const L = this.doc.linha, LEAD = FF.Linha.LEAD || 0.55, avisos = [], W = FF.W, H = FF.H, M = 30;
      const tela = (b, x, y) => {
        const cam = b.cam; if (!cam || (cam.zoom === 1 && !cam.x && !cam.y)) return { x, y };
        const z = cam.zoom, mx = Math.max(0, W / 2 - W / (2 * z)), my = Math.max(0, H / 2 - H / (2 * z));
        const cx = Math.max(-mx, Math.min(mx, cam.x)), cy = Math.max(-my, Math.min(my, cam.y));
        return { x: (x - W / 2 - cx) * z + W / 2, y: (y - H / 2 - cy) * z + H / 2 };
      };
      const ac = []; L.trilhas.forEach(tr => (tr.clipes || []).forEach(c => { if (c.tipo === 'acerto') ac.push(c); }));
      const pontos = []; ac.forEach(c => { pontos.push({ t: c.t, o: 'contato', c }); pontos.push({ t: Math.max(0, c.t - LEAD), o: 'anel abre', c }); });
      pontos.forEach(p => {
        this.palco.irPara(this.golpeAtual(), L, p.t);
        const b = this.palco._b, al = b && b.alvo; if (!al) return;
        const pe = al.peito ? al.peito() : { x: al.x, y: al.y - 60 };
        const s = tela(b, pe.x, pe.y);
        if (s.x < M || s.x > W - M || s.y < M || s.y > H - M) avisos.push({ t: p.t, txt: (p.o === 'contato' ? 'Contato' : 'Anel abre') + ' em ' + String(Math.round(p.t * 1000) / 1000).replace('.', ',') + ' s: o alvo fica fora da tela (' + Math.round(s.x) + ', ' + Math.round(s.y) + ')', c: p.c });
        else if (b.cam && b.cam.zoom > 1.6 && p.o === 'anel abre') avisos.push({ t: p.t, txt: 'Anel abre em ' + String(Math.round(p.t * 1000) / 1000).replace('.', ',') + ' s com zoom ×' + b.cam.zoom.toFixed(1) + ': confira se dá para ler o anel', c: p.c, leve: true });
      });
      this.irPara(this.t);
      return avisos;
    },
    // clique num evento de regra: seleciona o clipe que causou
    irCausa(ev) {
      const todos = [];
      this.doc.linha.trilhas.forEach(tr => (tr.clipes || []).forEach(c => todos.push({ c, tr })));
      let alvo = null;
      if (ev.tipo === 'anel') alvo = todos.filter(x => x.c.tipo === 'acerto' && x.c.t >= ev.lt - 0.001).sort((a, b) => a.c.t - b.c.t)[0] || todos.find(x => x.c.tipo === 'projetil');
      else {
        const dif = (this.regras && this.regras.diferencas || []).find(d => Math.abs(d.real - ev.lt) < 0.002);
        if (dif) alvo = todos.find(x => x.c.id === dif.id);
        if (!alvo) alvo = todos.filter(x => x.c.tipo === 'acerto').sort((a, b) => Math.abs(a.c.t - ev.lt) - Math.abs(b.c.t - ev.lt))[0];
      }
      if (alvo) { this.selecionar(alvo.c.id, alvo.tr.id); E.aviso('➜ ' + ({ anel: 'O anel abre ' + String(FF.Linha.LEAD).replace('.', ',') + ' s antes deste acerto', contato: 'Contato causado por este clipe', escudo: 'Escudo tirado por este contato', quebra: 'Quebra causada por este contato' }[ev.tipo] || '')); }
    },
    tocar() {
      if (this.palco.modo === 'batalha') return;
      const L = this.doc.linha;
      if (this.t >= L.duracao - 0.01) this.t = this.loop ? this.loop.a : 0;
      if (this.loop && (this.t < this.loop.a || this.t >= this.loop.b)) this.t = this.loop.a;
      this.palco.irPara(this.golpeAtual(), L, this.t);
      this.palco._acum = 0;
      this.tocando = true;
      this.btPlay.textContent = '⏸';
    },
    pausar() { this.tocando = false; if (this.btPlay) this.btPlay.textContent = '▶'; },
    alternar() { if (this.tocando) this.pausar(); else this.tocar(); },
    passoQuadro(dir, grande) {
      this.pausar();
      // próximo/anterior limite de quadro de qualquer animação; sem animação, 1/60 s
      const L = this.doc.linha;
      const marcas = new Set();
      L.trilhas.forEach(tr => tr.clipes.forEach(c => (this.quadros(c, tr) || []).forEach(q => marcas.add(Math.round((c.t + q) * 1000) / 1000))));
      const l = [...marcas].sort((a, b) => a - b);
      let alvo;
      if (grande) alvo = this.t + dir * 10 / 60;
      else if (dir > 0) alvo = l.find(x => x > this.t + 0.0005);
      else alvo = [...l].reverse().find(x => x < this.t - 0.0005);
      if (alvo == null || Math.abs(alvo - this.t) > 0.25) alvo = this.t + dir / 60;
      this.irPara(Math.max(0, alvo) + 0.0005);
    },
    quadro(dt) {
      if (!this.doc) return;
      const p = this.palco;
      if (p.modo === 'batalha') { p.quadroBatalha(dt); p.desenhar(); return; }
      if (this.tocando) {
        p.tocar(dt * this.vel);
        this.t = p.tempo;
        const fim = this.loop ? this.loop.b : this.doc.linha.duracao + 0.25;
        if (this.t >= fim) {
          if (this.loop || this.ckRepetir.checked) { this.t = this.loop ? this.loop.a : 0; p.irPara(this.golpeAtual(), this.doc.linha, this.t); p._acum = 0; }
          else { this.pausar(); this.t = Math.min(this.t, this.doc.linha.duracao); }
        }
        this.tl.seguir();
        this.tl.desenhar();
      }
      // 072: pausado e nada mudou (tempo, seleção, opções, tamanho, mouse, edição) = não redesenha o palco a cada quadro.
      // Um redesenho a cada 0,5 s cobre imagens que terminam de carregar sozinhas.
      const agora = performance.now();
      const chave = this.tocando ? null : [this.t, this.sel, this.multi ? this.multi.size : 0, JSON.stringify(p.opts), this.cv.clientWidth, this.cv.clientHeight, this._versaoPalco || 0].join('|');
      if (chave && chave === this._chavePalco && agora - (this._ultPalco || 0) < 500) { if (E.Perf) E.Perf.contar('palco_pulado'); return; }
      this._chavePalco = chave; this._ultPalco = agora;
      const t0 = agora;
      this.redesenhar();
      if (E.Perf) E.Perf.medir('palco_desenho', performance.now() - t0);
    },

    // ---------- barra de controles ----------
    montarBarra() {
      const b = this.barra;
      b.innerHTML = '';
      b.appendChild(E.botao('⏮', () => this.irPara(this.loop ? this.loop.a : 0), 'Início (Home)'));
      b.appendChild(E.botao('◀', () => this.passoQuadro(-1), 'Quadro anterior (←)'));
      this.btPlay = E.botao('▶', () => this.alternar(), 'Tocar / pausar (Espaço)', 'es-bt-ouro es-bt-play');
      b.appendChild(this.btPlay);
      b.appendChild(E.botao('▶|', () => this.passoQuadro(1), 'Próximo quadro (→)'));
      b.appendChild(E.botao('⏭', () => this.irPara(this.doc.linha.duracao), 'Fim (End)'));
      const vel = E.campo('select', '', '1', (v) => { this.vel = +v; }, { lista: [['0.25', '0,25×'], ['0.5', '0,5×'], ['1', '1×'], ['1.5', '1,5×'], ['2', '2×']] });
      vel.title = 'Velocidade';
      b.appendChild(vel);
      vel._inp.setAttribute('aria-label', 'Velocidade de reprodução');
      const rep = E.el('label', 'es-repetir', '<input type="checkbox"> Repetir');
      this.ckRepetir = rep.querySelector('input');
      b.appendChild(rep);
      this.btAnimar = E.botao('Foco', () => this.animar(!this.raizAba.classList.contains('es-animar')), 'Ampliar o espaço do palco e da linha do tempo');
      this.btAnimar.setAttribute('aria-pressed', 'false');
      b.appendChild(this.btAnimar);
      for (const [id, nome, painel] of [['biblioteca', 'Biblioteca', this.lado], ['inspetor', 'Inspetor', this.props.parentElement]]) {
        painel.id = 'es-painel-' + id;
        const botao = E.botao(nome, () => {
          const abrir = this.raizAba.dataset.painel !== id;
          this.fecharPainel();
          if (abrir) {
            this.raizAba.dataset.painel = id;
            botao.setAttribute('aria-expanded', 'true');
            painel.querySelector('button:not(:disabled),input,select,summary')?.focus();
          }
        }, 'Abrir ou fechar ' + nome, 'es-abrir-painel');
        botao.dataset.painel = id;
        botao.setAttribute('aria-expanded', 'false');
        botao.setAttribute('aria-controls', painel.id);
        b.appendChild(botao);
      }
      const vista = E.menu('Visualização');
      const teste = E.menu('Simular');
      b.append(vista.raiz, teste.raiz);
      const opts = this.palco.opts;
      Object.assign(opts, E.rascunho.ler('palco_opts') || {});
      const check = (nome, valor, aplicar) => {
        const l = E.el('label');
        const i = document.createElement('input');
        i.type = 'checkbox'; i.checked = valor; i.onchange = () => aplicar(i.checked);
        l.append(i, ' ' + nome);
        return l;
      };
      const opcao = (chave, nome, invertida = false) => {
        vista.painel.appendChild(check(nome, invertida ? !opts[chave] : !!opts[chave], marcado => {
          opts[chave] = invertida ? !marcado : marcado;
          E.rascunho.gravar('palco_opts', opts);
          this.redesenhar();
        }));
      };
      opcao('cebola', 'Casca de cebola');
      opcao('grade', 'Grade e chão');
      opcao('refs', 'Pontos de referência');
      opcao('hud', 'Barras de vida e ki');
      opcao('fora', 'Área fora da tela');
      opcao('silhueta', 'Silhueta dos lutadores');
      vista.painel.appendChild(E.campo('select', 'Contraste', opts.contraste || '', v => {
        opts.contraste = v || null; E.rascunho.gravar('palco_opts', opts); this.redesenhar();
      }, { lista: [['', 'Cor original'], ['cinza', 'Tons de cinza'], ['borrar', 'Cinza com desfoque']] }));
      opcao('semCenario', 'Cenário', true);
      opcao('semCamera', 'Câmera e tremor', true);
      opcao('semEfeitos', 'Efeitos e projéteis', true);
      opcao('semAudio', 'Sons e vozes', true);
      opts.defendido = false;
      const defesa = check('Último acerto defendido', false, v => { opts.defendido = v; this.irPara(this.t); this.redesenhar(); });
      this.ckDefendido = defesa.querySelector('input');
      const larga = check('Tela larga (prévia)', false, v => this.trocarLarga(v));
      this.ckLarga = larga.querySelector('input');
      teste.painel.append(defesa, larga);
      // fileiras rápidas (Diagonal): 🧍 quem solta e 🎯 alvo nos lugares 1 (frente), 2 (meio), 3 (fundo)
      // fileiras e ajustes por combinação saíram: todo golpe que acerta alguém vira cena (palco fixo)
      this.renderFilas = () => {};
      b.appendChild(E.el('span', 'sep'));
      // ⬅➡ lado de quem solta (o mesmo do "Quem solta é" do painel): ver o golpe dos dois lados da luta; atalho L
      this.btLado = E.botao('', () => this.trocarLado(), 'Ver o golpe saindo do outro lado da luta (atalho: L). O tempo e o clipe selecionado continuam; as alças gravam como se fosse da esquerda.', 'es-bt-lado');
      this.pintarLado = () => { if (this.btLado) this.btLado.textContent = (this.cfg && this.cfg.lado === 'inimigo') ? '⬅ Solta da direita' : '➡ Solta da esquerda'; };
      this.pintarLado();
      teste.painel.appendChild(this.btLado);
      teste.painel.appendChild(E.botao('🎮 Testar controles', () => this.testarControles(), 'Só o golpe, aqui no palco: segure e solte na carga, aperte nos anéis. Volta ao mesmo instante.'));
      teste.painel.appendChild(E.botao('⚓ Revisar origens dos efeitos', () => this.revisarOrigens(), 'Passa por todos os golpes deste personagem e lista os efeitos desenhados em cima da mão/peito de outro lutador mas presos em outro ponto. Nada muda sozinho.'));
      teste.painel.appendChild(E.botao('Testar na batalha', () => this.naBatalha(), 'Roda o golpe completo na batalha real (dano, anéis de guarda/crítico). Espaço/clique = apertar no anel.'));
      b.appendChild(E.botao('＋ Trilha', () => this.novaTrilha(), 'Nova trilha (efeitos, sons, parceiro…)'));
      b.appendChild(E.botao('🎮 Testar controles', () => this.testarControles(), 'Só o golpe, aqui no palco: segure e solte na carga (Espaço ou clique), aperte nos anéis. Volta ao mesmo instante e diz o dano.', 'es-bt-testar'));
    },

    // 🎮 fase 2 (10/12): o golpe em edição tocado com os controles de verdade, sem entrada/cartão/saída, e de volta
    // ao instante e ao clipe em que você estava
    testarControles() {
      if (!this.doc || this.palco.modo === 'batalha') return;
      this.pausar();
      const t0 = this.t, sel = this.sel, golpe = this.golpeAtual();
      const temCarga = FF.Linha.temCarga({ roteiro: [{ linha: this.doc.linha }] });
      E.aviso(temCarga ? '🎮 Segure Espaço (ou o clique) quando a carga começar e solte na faixa verde.' : '🎮 Aperte Espaço (ou clique) quando o anel fechar.');
      this.palco.naBatalha(golpe, this.doc.linha, (b) => {
        const dano = b.alvo.hpMax - b.alvo.hp, mult = b.atk.cargaMult;
        E.aviso('🎮 ' + dano + ' de dano em ' + b.alvo.nome + (mult && mult !== 1 ? ' · carga ×' + String(mult.toFixed(2)).replace('.', ',') : '') + (b.alvo.ko ? ' (nocaute!)' : '') + '.', 'ok');
        if (sel) this.sel = sel;
        this.irPara(t0);
      }, { soGolpe: true });
    },

    async trocarLado() {
      await this.aplicarCfg(Object.assign({}, this.cfg, { lado: this.cfg.lado === 'inimigo' ? 'heroi' : 'inimigo' }), true);
      if (this.pintarLado) this.pintarLado();
      E.aviso(this.cfg.lado === 'inimigo' ? '⬅ Agora quem solta está na direita (como o inimigo)' : '➡ Agora quem solta está na esquerda (como o herói)');
    },

    async naBatalha() {
      this.pausar();
      const golpe = this.golpeAtual();
      E.aviso('⚔ Rodando na batalha real… aperte Espaço (ou toque no palco) quando o anel fechar.');
      this.palco.naBatalha(golpe, this.doc.linha, (b) => {
        const dano = b.alvo.hpMax - b.alvo.hp;
        E.aviso('Fim: ' + dano + ' de dano em ' + b.alvo.nome + (b.alvo.ko ? ' (nocaute!)' : '') + '.', 'ok');
        this.irPara(this.t);
      });
    },

    // ---------- rodapé (salvar) ----------
    montarRodape() { this.renderRodape(); },
    renderRodape() {
      const r = this.rodape;
      if (!r || !this.doc) return;
      r.innerHTML = '';
      const o = this.doc.origem;
      const salvar = E.botao('💾 Salvar no jogo' + (this.sujo ? ' ●' : ''), () => this.salvar(), 'Aplicar ao jogo neste aparelho. O envio aos outros aparelhos depende da sincronização (Ctrl+S)', 'es-bt-ouro');
      salvar.style.flex = '1';
      r.appendChild(salvar);
      if (o.tipo === 'golpe' && FF.Edicoes.golpeAlterado(o.personagem, o.id)) r.appendChild(E.botao('↺ Original', () => this.original(), 'Volta este golpe ao original do jogo'));
      if (o.tipo === 'ko' && (FF.Edicoes.dados().ko || {})[o.id]) r.appendChild(E.botao('↺ Original', () => this.original(), o.id === 'padrao' ? 'Volta a cena de KO padrão à do jogo' : 'Apaga a cena própria (volta a usar a padrão)'));
      if (o.tipo === 'cena' && FF.CenaGolpe.temSalva(o.qual, o.tipoCena, o.id)) r.appendChild(E.botao('↺ Original', () => this.original(), 'Volta à original (padrão) / apaga a própria'));
      if (o.tipo === 'sparking' && FF.Sparking.temSalva(o.id)) r.appendChild(E.botao('↺ Original', () => this.original(), 'Volta à original (padrão) / apaga a própria'));
      if (!['ko', 'cena', 'sparking'].includes(o.tipo)) r.appendChild(E.botao('⧉', () => this.duplicarGolpe(), 'Duplicar como habilidade nova'));
      if (o.tipo === 'habilidade') r.appendChild(E.botao('🗑', () => this.apagarHab(), 'Gerenciar esta habilidade', 'es-bt-perigo'));
      r.appendChild(E.botao('⚖ A/B', () => this.compararAB(), 'Compara a versão salva (A) com o rascunho (B): eventos de regra lado a lado e o que mudou nas regras de combate'));
      r.appendChild(E.botao('🎮', () => this.testarNoJogo(), 'Treinar este golpe agora (com o rascunho, sem publicar): mesma forma, alvo e lado'));
      r.appendChild(E.botao('{ }', () => this.verJson(), 'Ver/colar o JSON do golpe'));
      const cam = this.caminhoItem(o);
      if (cam && FF.EstudioHistorico) r.appendChild(E.botao('🕘', () => FF.EstudioHistorico.abrir(cam, { titulo: this.doc.golpe.nome || '', aoRestaurar: () => { this.sujo = false; this.reabrirDoc(); } }), 'Versões anteriores salvas (histórico do GitHub): ver e restaurar'));
      const tipo = { golpe: 'golpe do jogo', habilidade: '⭐ habilidade', novo: 'novo (vira ⭐ habilidade ao salvar)', ko: '💀 cena de KO', cena: '🎬 cena do golpe', sparking: '⚡ Sparking', trecho: '🧩 pedaço reutilizável' }[o.tipo];
      this.titProps.innerHTML = '';
      const t = E.el('span'); t.textContent = (this.doc.golpe.nome || '') + ' · ' + tipo; this.titProps.appendChild(t);
    },
    montarGolpe() {
      const g = E.copia(this.doc.golpe);
      const linha = this.linhaBase();
      g.roteiro = [{ linha }];
      // sprites de que o golpe precisa além dos do lutador (o jogo carrega antes da luta)
      const usados = new Set(FF.Linha.spritesUsados(linha));
      // nomes de efeitos usados em qualquer campo de efeito (fx, impacto, disparo) que não são do fx/fx_extra
      const nomesFx = new Set();
      const varrer = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (typeof v === 'string' && ['fx', 'impacto', 'disparo'].includes(k)) nomesFx.add(v); else varrer(v); } };
      varrer(linha);
      const UTIL = ['fx', 'fx_extra', 'hud_zl3', 'retratos', 'cenarios_preview', 'stage_campo', 'hud_moderno'];
      for (const nome of nomesFx) {
        if (FF.Assets.sprites.fx.has(nome) || (FF.Assets.sprites.fx_extra && FF.Assets.sprites.fx_extra.has(nome))) continue;
        const id = Object.keys(FF.Assets.sprites).find(k => !UTIL.includes(k) && FF.Assets.sprites[k] && FF.Assets.sprites[k].has && FF.Assets.sprites[k].has(nome));
        if (id && id !== this.formaDe('atacante')?.sprite) usados.add(id);
      }
      if (usados.size) g.spritesUsados = [...usados]; else delete g.spritesUsados;
      return g;
    },
    salvar() {
      const o = this.doc.origem;
      const g = this.montarGolpe();
      if (!g.nome) g.nome = 'Sem nome';
      if (o.tipo === 'cena' || o.tipo === 'sparking') {
        const linha = this.linhaBase();
        if (g.spritesUsados) linha.spritesUsados = g.spritesUsados;
        if (o.tipo === 'cena' && o.qual === 'entrada') linha.semAnuncio = !FF.Linha.clipes(linha).some(({ c }) => FF.Linha.ehAnuncio(c));
        if (o.tipo === 'cena') E.salvarNoJogo([o.qual, o.tipoCena, o.id], linha, '🎬 ' + g.nome + ' salva no jogo.');
        else E.salvarNoJogo(['sparking', 'entrada', o.id], linha, '⚡ ' + g.nome + ' salva no jogo.');
      } else if (o.tipo === 'trecho') {
        const linha = this.linhaBase(), trilhas = [];
        (linha.trilhas || []).forEach(tr => { if ((tr.clipes || []).length) { const tt = { tipo: tr.tipo, clipes: E.copia(tr.clipes) }; if (tr.quem) tt.quem = tr.quem; trilhas.push(tt); } });
        const fim = Math.max(0.05, ...FF.Linha.clipes(linha).map(({ c, tr }) => (c.t || 0) + this.dur(c, tr)));
        E.salvarNoJogo(['trechos', o.id], { nome: g.nome, duracao: Math.round(fim * 1000) / 1000, trilhas }, '🧩 Pedaço "' + g.nome + '" salvo — vale em todos os golpes que usam.');
      } else if (o.tipo === 'ko') {
        const linha = this.linhaBase();
        if (g.spritesUsados) linha.spritesUsados = g.spritesUsados;
        E.salvarNoJogo(['ko', o.id], linha, '💀 ' + g.nome + ' salva no jogo.');
      } else if (o.tipo === 'golpe') {
        E.salvarNoJogo(['golpes', o.personagem, o.id], g, '💾 "' + g.nome + '" salvo no jogo.');
        // o personagem carregado no palco passa a usar o golpe novo
        const d = this.defs[o.personagem]; if (d) FF.Edicoes.aplicarGolpes(d);
      } else {
        const h = FF.Habilidades.salvar({ id: o.tipo === 'habilidade' ? o.id : null, nome: g.nome, personagem: o.personagem, forma: o.forma, golpe: g });
        this.doc.origem = { tipo: 'habilidade', personagem: o.personagem, forma: o.forma, id: h.id };
        E.aviso('⭐ Habilidade "' + g.nome + '" salva' + (h.equipada ? ' e equipada: aparece no menu de golpes do ' + (this.defs[o.personagem].nome || o.personagem) : '') + '.', 'ok');
        E.renderSync();
      }
      this.sujo = false;
      this.historico.marcar('Salvar');
      this.montarLado();
      this.renderRodape();
    },
    caminhoItem(o) {
      if (!o) return null;
      if (o.tipo === 'habilidade') return ['habilidades', o.id];
      if (o.tipo === 'golpe') return ['golpes', o.personagem, o.id];
      if (o.tipo === 'ko') return ['ko', o.id];
      if (o.tipo === 'trecho') return ['trechos', o.id];
      if (o.tipo === 'sparking') return ['sparking', 'entrada', o.id];
      if (o.tipo === 'cena') return [o.qual, o.tipoCena, o.id];
      return null;
    },
    abrirInativos(itens) {
      const corpo = E.el('div', 'es-golpes-inativos');
      const render = () => {
        corpo.replaceChildren();
        for (const [estado, titulo, acao] of [
          ['lixeira', 'Lixeira', 'Restaurar'],
          ['desativado', 'Desativados', 'Reativar'],
        ]) {
          const grupo = itens.filter(item => item.estado === estado && FF.Edicoes.estadoGolpe(item.caminho) === estado);
          if (!grupo.length) continue;
          const secao = E.el('section');
          const cab = E.el('h3');
          cab.textContent = titulo;
          secao.appendChild(cab);
          for (const { caminho, nome } of grupo) {
            const linha = E.el('div', 'es-item-gerenciavel');
            const rotulo = E.el('span', 'es-item');
            rotulo.textContent = nome;
            const bt = E.botao(acao, () => {
              FF.Edicoes.mudarEstadoGolpe(caminho, null);
              if (FF.Edicoes.estadoGolpe(caminho)) return;
              E.renderSync();
              this.montarLado();
              render();
              (corpo.querySelector('button') || corpo.parentElement.querySelector('button'))?.focus();
            });
            bt.setAttribute('aria-label', acao + ' ' + nome);
            linha.append(rotulo, bt);
            secao.appendChild(linha);
          }
          corpo.appendChild(secao);
        }
        if (!corpo.children.length) corpo.appendChild(E.el('p', 'es-vazio', 'Nenhum item inativo para quem solta e para o alvo selecionados.'));
      };
      render();
      E.modal('Golpes e cenas inativos', corpo, { aoFechar: () => this.el.querySelector('.es-inativos-btn')?.focus() });
    },
    async acoesItem(caminho, nome, { propria = false, editada = false, golpe } = {}) {
      const estado = FF.Edicoes.estadoGolpe(caminho);
      const acao = estado ? (estado === 'lixeira' ? 'Restaurar da Lixeira' : 'Reativar') : (propria ? 'Mover para a Lixeira' : 'Desativar');
      const roteiro = JSON.stringify(golpe?.roteiro || []);
      const buffs = [...new Set([...roteiro.matchAll(/"aplicar":"([^"]+)"/g)].map(m => m[1]))];
      const forma = FF.Battle.formaDestino(golpe);
      const vinculos = [forma && 'transformação para ' + forma, buffs.length && 'ativa ' + buffs.join(', ')].filter(Boolean);
      const texto = nome + (vinculos.length ? ' · Vínculos: ' + vinculos.join(' · ') : '');
      const opcoes = [{ txt: acao, valor: 'estado', cls: estado ? 'es-bt-ouro' : 'es-bt-perigo' }];
      if (editada && !propria) opcoes.push({ txt: 'Restaurar original', valor: 'original' });
      const anterior = FF.Edicoes.estadoGolpe(['edicaoAnterior', ...caminho]);
      if (!editada && anterior) opcoes.push({ txt: 'Recuperar edição anterior', valor: 'recuperar' });
      if (golpe && (caminho[0] === 'golpes' || caminho[0] === 'habilidades')) opcoes.unshift({ txt: '❓ Por que aparece / está fora?', valor: 'porque' });
      opcoes.push({ txt: 'Cancelar', valor: null, foco: true });
      const escolha = await E.escolha('Ações do item', texto, opcoes);
      if (!escolha) return;
      if (escolha === 'porque') return this.porQue(caminho, nome);
      if (escolha === 'original') return this.restaurarItem(caminho, nome);
      if (escolha === 'recuperar') return this.restaurarItem(caminho, nome, anterior);
      if (!estado && !(await E.confirmar(acao, texto, acao, true))) return;
      FF.Edicoes.mudarEstadoGolpe(caminho, estado ? null : (propria ? 'lixeira' : 'desativado'));
      E.renderSync();
      this.montarLado();
    },
    // ❓ explica, para a forma e o buff escolhidos no palco, por que o golpe aparece ou não no menu da luta
    porQue(caminho, nome) {
      const def = this.defs && this.defs[this.cfg.atacante];
      if (!def) return;
      const id = caminho[0] === 'habilidades' ? (Object.keys(def.golpes).find(k => def.golpes[k] && def.golpes[k].habId === caminho[1]) || 'hab_' + caminho[1]) : caminho[caminho.length - 1];
      const buffs = this.cfg.buff ? { [this.cfg.buff]: true } : {};
      const r = FF.Habilidades.porQue(def, id, { forma: this.cfg.forma, buffs });
      const estado = ((def.formas[this.cfg.forma] || {}).nome || this.cfg.forma) + (this.cfg.buff ? ' + ' + ((def.buffs[this.cfg.buff] || {}).nome || this.cfg.buff) : '');
      const linhas = [(r.aparece ? '✅ Aparece no menu de ' + (def.nome || def.id) + ' em: ' : '⛔ Não aparece no menu de ' + (def.nome || def.id) + ' em: ') + estado, ''];
      if (r.fora.length) linhas.push('Por que está fora:', ...r.fora.map(x => '• ' + x), '');
      if (r.ok.length) linhas.push('O que já vale:', ...r.ok.map(x => '• ' + x), '');
      if (r.condicoes.length) linhas.push('Na hora de usar:', ...r.condicoes.map(x => '• ' + x));
      linhas.push('', 'Troque a forma e o buff no painel "Quem solta" para ver outros estados.');
      E.escolha('❓ ' + nome, linhas.join('\n'), [{ txt: 'Entendi', valor: true, cls: 'es-bt-ouro', foco: true }]);
    },
    async restaurarItem(caminho, nome, anterior) {
      const confirmar = async () => {
        const acao = anterior ? 'Recuperar edição anterior' : 'Restaurar original';
        if (!(await E.confirmar(acao, acao + ' de ' + nome + '?', acao, true))) return;
        if (!anterior) {
          const atual = caminho.reduce((o, k) => o?.[k], FF.Edicoes.dados());
          if (atual) {
            FF.Edicoes.setDepois(['estadoGolpes', JSON.stringify(['edicaoAnterior', ...caminho])], atual);
            if (FF.Edicoes.cheio) return E.aviso('Sem espaço para guardar a edição anterior.', 'erro');
          }
        }
        E.salvarNoJogo(caminho, anterior || null, '↺ ' + acao + '.');
        const origem = this.doc?.origem;
        if (JSON.stringify(this.caminhoItem(origem)) !== JSON.stringify(caminho)) {
          await this.carregarDefs();
          this.montarLado();
          return;
        }
        this.sujo = false;
        if (origem.tipo === 'golpe') { await this.carregarDefs(); return this.abrirGolpe(origem.personagem, origem.id); }
        if (origem.tipo === 'ko') return this.abrirKO(origem.id);
        if (origem.tipo === 'trecho') return this.abrirTrecho(origem.id);
        if (origem.tipo === 'cena') return this.abrirCena(origem.qual, origem.tipoCena, origem.id);
        if (origem.tipo === 'sparking') return this.abrirSparking(origem.id);
      };
      return this.confirmarTroca(confirmar);
    },
    original() {
      const origem = this.doc.origem;
      const caminho = this.caminhoItem(origem);
      const propria = ['ko', 'cena', 'sparking'].includes(origem.tipo) && origem.id !== 'padrao' && origem.id !== 'supremo';
      return propria ? this.acoesItem(caminho, this.doc.golpe.nome, { propria }) : this.restaurarItem(caminho, this.doc.golpe.nome);
    },
    duplicarGolpe() {
      const d = E.copia(this.doc);
      d.origem = { tipo: 'novo', personagem: d.origem.personagem, forma: d.origem.forma };
      d.golpe.nome = (d.golpe.nome || 'Golpe') + ' (cópia)';
      this.abrirDoc(d, 'Duplicar');
      this.sujo = true; this.renderRodape();
      E.aviso('⧉ Cópia criada: ajuste e salve (vira uma ⭐ habilidade nova).');
    },
    apagarHab() {
      return this.acoesItem(this.caminhoItem(this.doc.origem), this.doc.golpe.nome, { propria: true, golpe: this.montarGolpe() });
    },
    async testarNoJogo() {
      // 037: o Treinamento abre com o golpe do RASCUNHO (sem publicar), a forma, o alvo e o lado do palco;
      // esta aba continua aberta no mesmo clipe e instante (o treino abre em outra aba)
      let rascunho = null;
      const o = this.doc && this.doc.origem;
      const r = await E.escolha('🥋 Testar no Treinamento', 'Treinar com este golpe' + (this.sujo ? ' (tem mudanças não salvas)' : '') + ': mesma forma, alvo e lado do palco.', [
        { txt: '🧪 Usar o rascunho (sem salvar)', valor: 'rascunho', cls: 'es-bt-ouro' }, { txt: '💾 Salvar e testar', valor: 'salvar' }, { txt: 'Versão salva', valor: 'salva' }, { txt: 'Cancelar', valor: null }]);
      if (!r) return;
      if (r === 'salvar') this.salvar();
      if (r === 'rascunho' && o && ['golpe', 'habilidade', 'novo'].includes(o.tipo)) rascunho = { pid: o.personagem, gid: o.tipo === 'golpe' ? o.id : 'hab_' + (o.id || 'rascunho'), forma: this.cfg.forma, golpe: this.montarGolpe() };
      const h = [this.cfg.atacante, ...(this.cfg.parceiros || [])].slice(0, 3), i = [this.cfg.alvo, ...(this.cfg.aliadosAlvo || [])].slice(0, 3);
      const herois = this.cfg.lado === 'inimigo' ? i : h, inimigos = this.cfg.lado === 'inimigo' ? h : i;
      const posH = { 1: [170], 2: [250, 150], 3: [250, 150, 350] }[herois.length], posI = { 1: [915], 2: [870, 990], 3: [820, 930, 1020] }[inimigos.length];
      const def = { id: 'treino', saga: 'treino', titulo: 'Treino do Estúdio', cenario: 'campo', musica: 'tournament_theme', escala: herois.length === 1 && inimigos.length === 1 ? 2.5 : 2.2, posicoes: { herois: posH, inimigos: posI }, herois, inimigos, ajustes: {},
        treino: Object.assign(FF.Treinar ? FF.Treinar.cfg() : {}, { vida: 'ambos', kiInf: true }), formas: { herois: herois.map(id => id === this.cfg.atacante && this.cfg.lado !== 'inimigo' ? this.cfg.forma : null), inimigos: inimigos.map(id => id === this.cfg.atacante && this.cfg.lado === 'inimigo' ? this.cfg.forma : null) }, rascunho };
      E.rascunho.gravar('golpe_volta', { t: this.t, sel: this.sel });
      try { sessionStorage.setItem('ff_livre_def', JSON.stringify(def)); } catch (e) { /* nada */ }
      const w = window.open('index.html?livre=1', '_blank');
      if (!w) location.href = 'index.html?livre=1';
    },
    verJson() {
      const c = E.el('div');
      const ta = document.createElement('textarea');
      ta.style.cssText = 'width:100%;height:50vh;font:11px monospace';
      ta.value = JSON.stringify(this.montarGolpe(), null, 1);
      c.appendChild(ta);
      c.appendChild(E.botao('📋 Copiar', () => { ta.select(); navigator.clipboard && navigator.clipboard.writeText(ta.value).catch(() => {}); E.aviso('Copiado'); }));
      c.appendChild(E.botao('Usar este JSON', () => {
        try {
          const g = JSON.parse(ta.value);
          const linha = this.linhaDe(g);
          const meta = this.meta(g);
          this.doc.golpe = meta; this.doc.linha = linha;
          linha.trilhas.forEach(tr => tr.clipes.forEach(cc => { if (!cc.id) cc.id = novoId(); }));
          this.sel = null; m.fechar(); this.mudou('Colar JSON'); this.tudo();
        } catch (e) { E.aviso('JSON inválido: ' + e.message, 'erro'); }
      }, 'Aceita golpes antigos (roteiro em passos) — são convertidos para linha do tempo', 'es-bt-ouro'));
      const m = E.modal('{ } JSON do golpe', c, { larga: true });
    },

    // ---------- desenho ----------
    tudo(preservarCampos = false) {
      this.sincAlvo();
      this.autoDuracao();
      this.irPara(Math.min(this.t, this.doc.linha.duracao));
      this.tl.render();
      if (preservarCampos) FF.EstudioFicha?.atualizar(this); else this.renderProps();
      this.renderRodape();
    },
    redesenharTudo() { this.irPara(this.t); this.tl.render(); },
    renderProps() { if (this.doc) FF.EstudioProps.render(this.props, this); this._deCanvas = false; },
    redesenhar() {
      this.palco.desenhar((ctx, b) => this.desenharSelecao(ctx, b));
      const b = this.palco._b;
      if (b) this.infoPalco.textContent = (this.palco.modo === 'batalha' ? '⚔ BATALHA REAL · ' : '') + 't = ' + this.t.toFixed(3).replace('.', ',') + ' s · ' + (b.atk.anim.name || '') + ' q' + (b.atk.anim.i || 0) + (b.alvo ? ' · alvo: ' + Math.ceil(b.alvo.hp) + '/' + b.alvo.hpMax : '');
    },

    // 📍 onde o motor desenha o efeito (a mesma conta do motor: FF.Linha.posEfeito sobre a foto gravada pelo palco)
    posEf(c, r, dx, dy) { return r && r.s && this.palco._b ? FF.Linha.posEfeito(this.palco._b, r.s, c, dx, dy) : null; },
    // alças do clipe escolhido; devolve a lista para o ponteiro
    alcas() {
      const a = this.achar(this.sel), b = this.palco._b;
      if (!a || !b) return [];
      const c = a.c, r = this.palco.ref[c.id] || {};
      const dir = r.dir || b.atk.dir;
      const L = [];
      if (c.tipo === 'efeito' && r.s) {
        // onde o efeito é desenhado de verdade (FF.Linha.posEfeito: perspectiva, câmera, tela larga) e no tamanho da fileira (q.kp);
        // na tela, com quem solta à direita, espelhado no meio (FF.Linha.ladoTela)
        const q = this.posEf(c, r), x = q.x, y = q.y;
        const raio = 30 * (c.escala || 1) * (q.kp || 1);
        L.push({ k: 'mover', x, y, cor: '#fff', raio }, { k: 'escala', x: x + raio, y: y + raio, cor: '#ffd84a', cx: x, cy: y, r0: raio }, { k: 'giro', x, y: y - raio - 16, cor: '#6cc8ff', cx: x, cy: y });
      }
      if (c.tipo === 'projetil' && r.de) {
        L.push({ k: 'de', x: r.de.x + (c.deDx || 0) * dir, y: r.de.y + (c.deDy || 0), cor: '#5fe08a' });
        if (r.ate) L.push({ k: 'ate', x: r.ate.x + (c.alvoDx || 0) * dir, y: r.ate.y + (c.alvoDy || 0), cor: '#ff5a5a' });
      }
      if (c.tipo === 'projetil') {   // o projétil voando agora: alça roxa no meio do desenho
        const pj = b.projectiles.find(x => x.clipe === c.id && !x.dead), cx = pj && b.caixaProjetil(pj);
        if (cx) {   // como nos efeitos: mover (branca), tamanho (amarela) e giro (azul)
          const raio = Math.max(18, Math.max(cx.w, cx.h) / 2);
          // carregando no ar (espera): arrastar o desenho muda o ponto onde ele carrega (= a saída, alça verde)
          const carregando = pj.espera && pj.tEsp < pj.espera;
          L.push({ k: carregando ? 'de' : 'sprite', x: cx.cx, y: cx.cy, cor: '#fff', caixa: cx, raio },
            { k: 'escala', x: cx.cx + raio * 0.75, y: cx.cy + raio * 0.75, cor: '#ffd84a', cx: cx.cx, cy: cx.cy },
            { k: 'giro', x: cx.cx, y: cx.cy - raio - 16, cor: '#6cc8ff', cx: cx.cx, cy: cx.cy });
        }
      }
      if (c.tipo === 'raio' && FF.Raio && b.atk) { const P = FF.Raio.pontos(b, b.atk, b.alvo, c); L.push({ k: 'raio', x: P.de.x, y: P.de.y, cor: '#fff', raio: 12 }); }
      if (c.tipo === 'acerto' && r.p) L.push({ k: 'acerto', x: r.p.x + (c.dx || 0) * dir, y: r.p.y + (c.dy || 0), cor: '#ff5a5a' });
      // teleporte/movimento para um ponto da tela: alça no destino (com silhueta do lutador)
      if ((c.tipo === 'teleporte' || c.tipo === 'mover') && c.para === 'x') {
        const f = FF.Linha.lutadorDe(b, b.atk, b.alvo, a.tr.quem);
        if (f) {
          const dx = c.x != null ? FF.Linha.xTela(c.x, FF.Linha.ladoTela(b.atk, c)) + FF.legado().x : f.homeX, dy = f.groundY + (c.y || 0);
          const sc = f.scale * (c.escala || 1), raio = 34 * sc, cy = dy - 30 * sc;
          L.push({ k: 'destino', x: dx, y: cy, px: dx, py: dy, cor: '#5fe08a', f, arco: c.tipo === 'mover' ? c.arco || 0 : 0, mover: c.tipo === 'mover', animMov: c.animMov, esc: c.escala || 1, rot: (c.rot || 0) * f.dir, flip: !!c.flip, raio },
            { k: 'escala', x: dx + raio * 0.75, y: cy + raio * 0.75, cor: '#ffd84a', cx: dx, cy },
            { k: 'giro', x: dx, y: cy - raio - 16, cor: '#6cc8ff', cx: dx, cy });
        }
      }
      // 〰 caminho: em cada ponto, a silhueta na pose dele (giro/tamanho) + alças: verde = mover, azul = giro, amarela = tamanho
      if (c.tipo === 'caminho') {
        const f = FF.Linha.lutadorDe(b, b.atk, b.alvo, a.tr.quem);
        if (f) {
          const pts = FF.Linha.pontosCaminho(b, b.atk, b.alvo, f, c);
          const ini = r.p0 || { x: f.x + (f.offX || 0), y: f.y + (f.offY || 0) };
          const P = FF.Linha.posesCaminho(f, c, r.r0 != null ? r.r0 : (c.reto ? 0 : f.rotExtra || 0), r.e0 != null ? r.e0 : (c.reto ? 1 : f.escExtra || 1));
          const cvc = FF.Linha.curva([ini].concat(pts));
          const flip0 = r.fl0 != null ? r.fl0 : !!f.flipExtra;
          // saída: alças de giro e tamanho em cima do próprio lutador (pose com que ele sai)
          {
            const esc = P.escs[0], sc = f.scale * esc, raio = 34 * sc, cy = ini.y - 30 * sc;
            const tg0 = cvc.at(0), fl0 = c.virar && Math.abs(tg0.tx) > 0.3 ? (tg0.tx < 0) !== (f.dir < 0) : flip0, vira0 = (f.dir < 0) !== fl0;
            let rot = P.rots[0];
            if (c.girarCaminho) { let ang = Math.atan2(tg0.ty, tg0.tx) * 180 / Math.PI; if (vira0) ang -= 180; rot = ang + rot * (vira0 ? -1 : 1); }
            L.push({ k: 'saida', x: ini.x, y: cy, px: ini.x, py: ini.y, cor: '#ffffff', f, esc, rot, vira: vira0, rr: raio, raio: 10 },
              { k: 'pgiro', i: -1, x: ini.x, y: cy - raio - 16, cor: '#6cc8ff', cx: ini.x, cy, dir: f.dir },
              { k: 'pesc', i: -1, x: ini.x + raio * 0.75, y: cy + raio * 0.75, cor: '#ffd84a', cx: ini.x, cy, esc0: esc });
          }
          pts.forEach((q, i) => {
            const esc = P.escs[i + 1], sc = f.scale * esc, raio = 34 * sc, cy = q.y - 30 * sc;
            let rot = P.rots[i + 1];
            let fl = flip0;
            const tg = cvc.at(cvc.nos ? cvc.nos[i + 1] : 1);
            if (c.virar && Math.abs(tg.tx) > 0.3) fl = (tg.tx < 0) !== (f.dir < 0);
            const vira = (f.dir < 0) !== fl;
            if (c.girarCaminho) { let ang = Math.atan2(tg.ty, tg.tx) * 180 / Math.PI; if (vira) ang -= 180; rot = ang + rot * (vira ? -1 : 1); }
            const ult = i === pts.length - 1;
            L.push({ k: 'ponto', i, x: q.x, y: cy, px: q.x, py: q.y, cor: ult ? '#5fe08a' : '#9fffc2', f, caminho: { ini, pts, amostras: cvc.amostras }, ult, animMov: c.animMov, esc, rot, vira, raio: 12, rr: raio },
              { k: 'pgiro', i, x: q.x, y: cy - raio - 16, cor: '#6cc8ff', cx: q.x, cy, dir: f.dir },
              { k: 'pesc', i, x: q.x + raio * 0.75, y: cy + raio * 0.75, cor: '#ffd84a', cx: q.x, cy, esc0: esc });
          });
        }
      }
      if (c.tipo === 'anim' && r.f) {   // lutador: mover (branca), tamanho (amarela) e giro (azul), como os efeitos
        const f = r.f, sc = f.scale * (f.escExtra || 1), x = f.x + (f.offX || 0), y = f.y + (f.offY || 0) - 30 * sc, raio = 34 * sc;
        L.push({ k: 'lutador', x, y, cor: '#fff', f, raio },
          { k: 'escala', x: x + raio * 0.75, y: y + raio * 0.75, cor: '#ffd84a', cx: x, cy: y },
          { k: 'giro', x, y: y - raio - 16, cor: '#6cc8ff', cx: x, cy: y });
      }
      if (c.tipo === 'camada') {
        const v = (b.cenasVivas || []).find(x => x.linha);
        const cam = v && v.cena.camadas.find(k => k.id === c.id);
        const p = cam && FF.Cena.naTela(b, v.actor, v.target, cam, v.t);
        if (p) { const cx = FF.Cena.caixa(p); L.push({ k: 'camada', x: p.x, y: p.y, cor: '#b06cff', caixa: cx, dir: c.ancora === 'tela' ? FF.Linha.ladoTela(v.actor, c) : v.actor ? v.actor.dir : 1 }); }
      }
      return L;
    },
    // ⚓ onde o efeito escolhido está preso (fase 2 da reformulação, 10/12): nome do ponto de apoio e, se ele está
    // preso em um lutador mas desenhado em cima do outro, o aviso (o caso do Kamehameha na mão do Goku preso no
    // peito do Raditz: coincidia nesta formação e saía do lugar em outra)

    // ⚓ fase 6 (10/12): origens duvidosas — simula cada golpe do personagem (e as ⭐ habilidades dele) até o fim e junta os
    // efeitos que o ⚓ apoio acusa (desenhados em cima de um ponto de outro lutador). Lista para revisar; nada troca sozinho.
    async revisarOrigens() {
      const pid = this.cfg.atacante, def = this.defs[pid];
      if (!def) return;
      const volta = this.doc && { origem: this.doc.origem }, achados = [];
      const aviso = E.aviso('⚓ Conferindo os golpes de ' + (def.nome || pid) + '…');
      const itens = Object.keys(def.golpes || {}).filter(g => !g.startsWith('hab_')).map(g => ['golpe', g]).concat(FF.Habilidades.listar(pid).map(h => ['hab', h.id]));
      for (const [tipo, id] of itens) {
        try { if (tipo === 'golpe') await this.abrirGolpe(pid, id); else await this.abrirHabilidade(id); } catch (e) { continue; }
        if (!this.doc || !this.doc.linha) continue;
        this.irPara(this.doc.linha.duracao || 0);
        for (const tr of this.doc.linha.trilhas) for (const c of tr.clipes) {
          if (c.tipo !== 'efeito') continue;
          const ap = this.apoioEfeito(c);
          if (ap && ap.sugere) achados.push({ tipo, id, nome: (this.doc.golpe && this.doc.golpe.nome) || id, clipe: c.id, fx: c.fx || '(efeito)', t: c.t || 0, ap });
        }
        this.sujo = false;
      }
      if (aviso && aviso.remove) aviso.remove();
      if (volta && volta.origem) { try { if (volta.origem.tipo === 'golpe') await this.abrirGolpe(volta.origem.personagem, volta.origem.id); else if (volta.origem.tipo === 'habilidade') await this.abrirHabilidade(volta.origem.id); } catch (e) { /* fica no último */ } }
      const c = E.el('div');
      c.appendChild(E.el('p', 'es-dica', achados.length ? achados.length + ' efeito(s) desenhado(s) em cima de um ponto de outro lutador, mas preso(s) em outro lugar. Nesta formação coincide; com o alvo mais longe, do outro lado ou em tela larga, sai do lugar. Abra e decida (o inspetor oferece "⚓ Prender na …").' : 'Nenhum efeito suspeito nos golpes de ' + (def.nome || pid) + '. ✔'));
      const ul = E.el('div', 'es-origens');
      achados.forEach(a => {
        const ln = E.el('div', 'es-origem');
        ln.appendChild(E.el('span', null, a.nome + ' · ' + a.fx + ' · ' + a.t.toFixed(2).replace('.', ',') + ' s — preso em ' + a.ap.nome + ', desenhado na ' + a.ap.nomeSugere));
        ln.appendChild(E.botao('Abrir', async () => { m.fechar(); if (a.tipo === 'golpe') await this.abrirGolpe(pid, a.id); else await this.abrirHabilidade(a.id); const tr = this.doc.linha.trilhas.find(t => t.clipes.some(x => x.id === a.clipe)); if (tr) { this.irPara(a.t + 0.05); this.selecionar(a.clipe, tr); } }, 'Abre o golpe com o efeito escolhido'));
        ul.appendChild(ln);
      });
      c.appendChild(ul);
      const m = E.modal('⚓ Origens dos efeitos — ' + (def.nome || pid), c);
      return achados;
    },
    NOMES_APOIO: { atacante: 'pés de quem solta', peito: 'peito de quem solta', disparo: 'mão de quem solta', boca: 'boca de quem solta', alvo: 'peito do alvo', alvoPes: 'pés do alvo', tela: 'tela' },
    apoioEfeito(c) {
      const r = (this.palco.ref || {})[c && c.id], b = this.palco._b;
      if (!c || c.tipo !== 'efeito' || !r || !r.s || !b) return null;
      const em = c.em || 'atacante', P = r.pontos || {};
      const q = this.posEf(c, r);
      const a0 = em === 'tela' ? null : this.posEf(c, r, 0, 0);
      // perto da mão/peito do OUTRO lutador (ou de algum lutador, se preso na tela)?
      const doAtk = ['atacante', 'peito', 'disparo', 'boca'].includes(em), doAlvo = em === 'alvo' || em === 'alvoPes';
      const cand = doAlvo ? ['disparo', 'peito'] : doAtk ? ['alvo'] : ['disparo', 'peito', 'alvo'];
      let sugere = null, melhor = 48;
      for (const k of cand) { const p = P[k]; if (!p) continue; const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < melhor) { melhor = d; sugere = k; } }
      return { em, nome: this.NOMES_APOIO[em] || em, q, a0, sugere, nomeSugere: sugere && this.NOMES_APOIO[sugere] };
    },
    desenharApoio(ctx) {
      const ap = this.apoioEfeito(this.clipe());
      if (!ap) return;
      ctx.save();
      ctx.font = 'bold 15px sans-serif'; ctx.lineWidth = 2;
      if (ap.a0) {
        ctx.strokeStyle = ap.sugere ? '#ffae42' : 'rgba(108,200,255,0.95)'; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(ap.a0.x, ap.a0.y); ctx.lineTo(ap.q.x, ap.q.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(ap.a0.x, ap.a0.y - 7); ctx.lineTo(ap.a0.x + 7, ap.a0.y); ctx.lineTo(ap.a0.x, ap.a0.y + 7); ctx.lineTo(ap.a0.x - 7, ap.a0.y); ctx.closePath(); ctx.fill();
      }
      const txt = '⚓ preso em: ' + ap.nome + (ap.sugere ? '  ·  ⚠ está em cima da ' + ap.nomeSugere : '');
      const lx = 8, ly = 42;   // fixo no canto (não cobre as alças do efeito)
      ctx.fillStyle = 'rgba(10,8,20,0.82)'; ctx.fillRect(lx - 5, ly - 16, ctx.measureText(txt).width + 10, 22);
      ctx.fillStyle = ap.sugere ? '#ffd27a' : '#cfeaff'; ctx.fillText(txt, lx, ly);
      // efeitos não têm chaves por instante: arrastar muda a posição do efeito inteiro (dito na tela, pedido do estudo)
      const t2 = 'arrastar move o efeito inteiro (o tempo todo)';
      ctx.font = '13px sans-serif'; ctx.fillStyle = 'rgba(10,8,20,0.7)'; ctx.fillRect(lx - 5, ly + 8, ctx.measureText(t2).width + 10, 18);
      ctx.fillStyle = '#b9c8de'; ctx.fillText(t2, lx, ly + 22);
      ctx.restore();
    },
    desenharSelecao(ctx) {
      if (this.larga) return;   // 📱 tela larga: só para ver
      this.desenharApoio(ctx);
      const L = this.alcas();
      ctx.save();
      const proj = L.filter(h => (h.k === 'de' || h.k === 'ate') && !h.caixa);
      if (proj.length === 2) { ctx.strokeStyle = 'rgba(255,216,74,0.8)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(proj[0].x, proj[0].y); ctx.lineTo(proj[1].x, proj[1].y); ctx.stroke(); ctx.setLineDash([]); }
      // guias de alinhamento ao arrastar (ciano) e trava de eixo com Shift (amarelo)
      for (const g of (this.guiasPalco || [])) {
        ctx.save();
        ctx.strokeStyle = g.trava ? 'rgba(255,216,74,0.9)' : '#3cf0ff'; ctx.lineWidth = 2; ctx.setLineDash(g.trava ? [8, 4] : [5, 3]);
        ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 4;
        ctx.beginPath();
        if (g.eixo === 'x') { ctx.moveTo(g.v + 0.5, 0); ctx.lineTo(g.v + 0.5, this.cv.height); } else { ctx.moveTo(0, g.v + 0.5); ctx.lineTo(this.cv.width, g.v + 0.5); }
        ctx.stroke();
        if (g.de) { ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.fillStyle = '#3cf0ff'; ctx.beginPath(); ctx.arc(g.de.x, g.de.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = 'bold 11px sans-serif'; ctx.fillText(g.de.nome, g.de.x + 6, g.de.y - 6); }
        ctx.restore();
      }
      // 〰 caminho: a curva (do lugar atual passando pelos pontos), a silhueta na pose de cada ponto e os números
      const pc = L.filter(h => h.k === 'ponto');
      const sd = L.find(h => h.k === 'saida');
      if (pc.length) {
        const f = pc[0].f, ofs = 30 * f.scale;
        ctx.save();
        ctx.strokeStyle = 'rgba(95,224,138,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath();
        (pc[0].caminho.amostras || []).forEach((q, i) => { if (i) ctx.lineTo(q.x, q.y - ofs); else ctx.moveTo(q.x, q.y - ofs); });
        ctx.stroke(); ctx.setLineDash([]);
        const an = (pc[0].animMov && f.sprite.anim(f.animName(pc[0].animMov))) || f.sprite.anim(f.animName('parado'));
        const qa = an && an.frames ? an.frames[0] : null;
        pc.forEach(h => {
          if (!qa) return;
          const sc = f.scale * h.esc, fl = h.vira, alpha = h.ult ? 0.45 : 0.28;
          if (h.rot) {
            const cx = (fl ? -1 : 1) * (qa[3] / 2 - qa[5]) * sc, cy = (qa[4] / 2 - qa[6]) * sc;
            ctx.save(); ctx.translate(h.px + cx, h.py + cy); ctx.rotate(h.rot * Math.PI / 180); FF.drawFrame(ctx, f.sprite, qa, -cx, -cy, sc, fl, { alpha }); ctx.restore();
          } else FF.drawFrame(ctx, f.sprite, qa, h.px, h.py, sc, fl, { alpha });
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(h.x, h.y, h.rr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        });
        if (sd && qa) {   // saída: pose com que ele sai (o próprio lutador fica por baixo)
          const sc = f.scale * sd.esc;
          if (sd.rot) { const cx = (sd.vira ? -1 : 1) * (qa[3] / 2 - qa[5]) * sc, cy = (qa[4] / 2 - qa[6]) * sc; ctx.save(); ctx.translate(sd.px + cx, sd.py + cy); ctx.rotate(sd.rot * Math.PI / 180); FF.drawFrame(ctx, f.sprite, qa, -cx, -cy, sc, sd.vira, { alpha: 0.3 }); ctx.restore(); }
          else FF.drawFrame(ctx, f.sprite, qa, sd.px, sd.py, sc, sd.vira, { alpha: 0.3 });
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(sd.x, sd.y, sd.rr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#eaffef';
        pc.forEach(h => ctx.fillText(String(h.i + 1), h.x + 9, h.y - 8));
        if (sd) ctx.fillText('saída', sd.x + 9, sd.y - 8);
        ctx.restore();
      }
      for (const h of L) {
        if (h.k === 'destino' && h.f) {   // silhueta do lutador no ponto de chegada
          // com a animação do movimento (ex.: deitado sendo lançado), para a prévia bater com o que acontece
          const f = h.f, an = (h.animMov && f.sprite.anim(f.animName(h.animMov))) || f.sprite.anim(f.animName('parado')) || f.anim.cur;
          const qa = an && an.frames ? an.frames[an.frames.length - 1] : null;
          if (qa) {
            const sc = f.scale * h.esc;
            const fl = (f.dir < 0) !== !!h.flip;   // ⇋ Espelhar do movimento
            if (h.rot) {
              const fr = qa, cx = (fl ? -1 : 1) * (fr[3] / 2 - fr[5]) * sc, cy = (fr[4] / 2 - fr[6]) * sc;
              ctx.save(); ctx.translate(h.px + cx, h.py + cy); ctx.rotate(h.rot * Math.PI / 180); FF.drawFrame(ctx, f.sprite, fr, -cx, -cy, sc, fl, { alpha: 0.45 }); ctx.restore();
            }
            else FF.drawFrame(ctx, f.sprite, qa, h.px, h.py, sc, fl, { alpha: 0.45 });
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(h.x, h.y, h.raio, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(95,224,138,0.8)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(h.px - 22, f.groundY); ctx.lineTo(h.px + 22, f.groundY); ctx.moveTo(h.px, f.groundY); ctx.lineTo(h.px, h.py); ctx.stroke(); ctx.setLineDash([]);
          if (h.mover) {   // caminho do movimento (com o arco), a partir de onde o lutador está agora
            const x0 = f.x, y0 = f.y - 30 * f.scale, x1 = h.px, y1 = h.py - 30 * f.scale;
            ctx.strokeStyle = 'rgba(95,224,138,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath();
            for (let i = 0; i <= 24; i++) { const e = i / 24, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - h.arco * Math.sin(Math.PI * e); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
            ctx.stroke(); ctx.setLineDash([]);
          }
        }
        if (h.caixa && h.k !== 'sprite') { ctx.strokeStyle = '#b06cff'; ctx.lineWidth = 2; ctx.strokeRect(h.caixa.x, h.caixa.y, h.caixa.w, h.caixa.h); }
        if (h.k === 'escala' || h.k === 'giro') { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(h.cx, h.cy); ctx.lineTo(h.x, h.y); ctx.stroke(); }
        if (h.k === 'lutador' && h.raio) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(h.x, h.y, h.raio, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
        if (h.k === 'sprite') { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(h.x, h.y, h.raio, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
        if (h.k === 'mover') { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(h.x, h.y, h.raio || 30 * ((this.clipe() || {}).escala || 1), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
        // fora da tela: a alça fica presa na borda, com uma seta para onde a coisa está (arraste para trazer de volta)
        const q = this.prender(h);
        if (q.preso) {
          const ang = Math.atan2(h.y - q.y, h.x - q.x);
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang);
          ctx.fillStyle = h.cor; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(6, -8); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.setLineDash([3, 3]); ctx.strokeStyle = h.cor; ctx.beginPath(); ctx.arc(q.x, q.y, 11, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.fillStyle = h.cor; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    },

    // trocar "Preso em" de um efeito sem ele sair do lugar na tela: recalcula X/Y a partir do ponto novo
    // (pontos de quando o efeito começou, gravados pelo palco). Passando para quem solta, já fica "junto do lutador".
    trocarAncora(c, novo) {
      const velho = c.em || 'atacante';
      if (novo === velho) return;
      const r = (this.palco.ref || {})[c.id] || {}, P = r.pontos, b = this.palco._b;
      if (r.s && b && P && P[velho] && P[novo]) {
        // fica onde está desenhado: acha o dx/dy do apoio novo pela mesma conta do motor
        const c2 = Object.assign({}, c, { em: novo });
        if (['atacante', 'peito', 'disparo', 'boca'].includes(novo) && c.junto == null && !c.seguir && ['alvo', 'alvoPes', 'tela'].includes(velho)) c2.junto = true;
        const q = this.posEf(c, r);
        const v = FF.Linha.acharDeslocamento(b, r.s, c2, q.x, q.y, 0, 0);
        c.dx = Math.round(v.dx); c.dy = Math.round(v.dy);
        if (!c.dx) delete c.dx; if (!c.dy) delete c.dy;
      }
      c.em = novo;
      if (['atacante', 'peito', 'disparo', 'boca'].includes(novo) && c.junto == null && !c.seguir && ['alvo', 'alvoPes', 'tela'].includes(velho)) c.junto = true;
      this.mudou('Preso em');
      this.renderProps();
    },
    linhaBase() { return this.juntarAlvo(E.copia(this.doc.linha)); },
    // ---------- 🎭 trilha do Alvo por personagem (tr.porAlvo[id]) ----------
    // No Estúdio, quando o Alvo do palco tem versão própria, os clipes dela ficam em tr.clipes (a base guardada em
    // tr._base, tr._ver = id); ao salvar (linhaBase) tudo volta para o formato do jogo.
    trAlvo(L) { return ((L || (this.doc && this.doc.linha) || {}).trilhas || []).find(t => t.tipo === 'lutador' && t.quem === 'alvo'); },
    juntarAlvo(L) {
      const tr = this.trAlvo(L);
      if (!tr || !tr._ver) return L;
      (tr.porAlvo = tr.porAlvo || {})[tr._ver] = tr.clipes;
      tr.clipes = tr._base || [];
      delete tr._ver; delete tr._base;
      return L;
    },
    sincAlvo() {
      if (!this.doc) return;
      const L = this.doc.linha, tr = this.trAlvo(L);
      if (!tr) return;
      const quer = tr.porAlvo && tr.porAlvo[this.cfg.alvo] && !tr.porAlvo[this.cfg.alvo]._apagar ? this.cfg.alvo : null;
      if ((tr._ver || null) === quer) { if (quer) tr.porAlvo[quer] = tr.clipes; return; }
      this.juntarAlvo(L);
      if (quer) { tr._base = tr.clipes; tr.clipes = tr.porAlvo[quer]; tr._ver = quer; }
      if (this.sel && !this.clipe()) this.sel = null;
    },
    alvoProprio() { const tr = this.trAlvo(); return !!(tr && tr._ver); },
    criarAlvoProprio() {
      this.sincAlvo();
      const tr = this.trAlvo(); if (!tr || tr._ver) return;
      (tr.porAlvo = tr.porAlvo || {})[this.cfg.alvo] = E.copia(tr.clipes).map(c => Object.assign(c, { id: novoId() }));
      this.sel = null;
      this.sincAlvo();
      this.mudou('Trilha do Alvo só para ' + this.nomeDe(this.cfg.alvo));
      this.montarLado(); this.tudo();
      E.aviso('🎭 Agora a trilha do Alvo vale só para ' + this.nomeDe(this.cfg.alvo) + '. Os outros alvos continuam com a padrão.', 'ok');
    },
    async usarBaseAlvo() {
      const tr = this.trAlvo(); if (!tr || !tr._ver) return;
      const id = tr._ver;
      if (!(await E.confirmar('Usar a padrão', 'Apagar a trilha do Alvo própria de ' + this.nomeDe(id) + ' neste golpe? Ele volta a usar a padrão.', '↺ Usar a padrão', true))) return;
      tr.clipes = tr._base || [];
      delete tr._ver; delete tr._base; delete tr.porAlvo[id];
      if (!Object.keys(tr.porAlvo).length) delete tr.porAlvo;
      this.sel = null;
      this.mudou('Trilha do Alvo padrão para ' + this.nomeDe(id));
      this.montarLado(); this.tudo();
    },
    nomeDe(id) { return (this.defs[id] || {}).nome || id; },
    // ⌖ Trazer para a tela: põe o clipe selecionado de volta num lugar visível (pelo tipo)
    podeTrazer(c) { return !!c && ['efeito', 'anim', 'camada', 'projetil', 'caminho'].includes(c.tipo) || (!!c && (c.tipo === 'mover' || c.tipo === 'teleporte') && c.para === 'x'); },
    trazerParaTela() {
      const c = this.clipe(); if (!this.podeTrazer(c)) return;
      const cx = 542, cy = 290;   // meio da tela (na tela antiga de 1084×580, centralizada)
      const limX = (x) => Math.max(-38, Math.min(1122, x)), limY = (y) => Math.max(-450, Math.min(100, y || 0));
      switch (c.tipo) {
        case 'efeito': if (c.em === 'tela') { c.dx = cx; c.dy = cy; } else { delete c.dx; delete c.dy; } break;
        case 'anim': delete c.dx; delete c.dy; break;
        case 'camada': {
          const x0 = c.ancora === 'tela' ? cx : 0, y0 = c.ancora === 'tela' ? cy : 0;
          if (c.chaves && c.chaves.length) { const k0 = c.chaves[0], ddx = x0 - (k0.x != null ? k0.x : c.x || 0), ddy = y0 - (k0.y != null ? k0.y : c.y || 0); c.chaves.forEach(k => { k.x = (k.x != null ? k.x : c.x || 0) + ddx; k.y = (k.y != null ? k.y : c.y || 0) + ddy; }); }
          c.x = x0; c.y = y0; break;
        }
        case 'projetil': ['deDx', 'deDy', 'alvoDx', 'alvoDy', 'spriteDx', 'spriteDy'].forEach(k => delete c[k]); break;
        case 'mover': case 'teleporte': c.x = limX(c.x != null ? c.x : cx); c.y = limY(c.y); if (!c.y) delete c.y; break;
        case 'caminho': (c.pontos || []).forEach(q => { q.x = limX(q.x != null ? q.x : cx); q.y = limY(q.y); if (!q.y) delete q.y; }); break;
      }
      this.mudou('Trazer para a tela');
      this.renderProps();
      E.aviso('⌖ De volta para a tela.', 'ok');
    },
    // alça fora do que o palco mostra: posição presa na borda (para desenhar e clicar); a alça de verdade não muda
    prender(h) {
      const v = this.palco.visivel ? this.palco.visivel() : null;
      if (!v) return h;
      const m = 16 / (this.palco.escalaFora ? this.palco.escalaFora() : 1);
      const x = Math.max(v.x0 + m, Math.min(v.x1 - m, h.x)), y = Math.max(v.y0 + m, Math.min(v.y1 - m, h.y));
      return x === h.x && y === h.y ? h : Object.assign({}, h, { x, y, preso: true });
    },
    // pontos para alinhar no palco: as outras alças do clipe + pés, peito e mão dos lutadores
    pontosRef(h) {
      const L = this.alcas().filter(x => x !== h && x.k !== h.k && !['escala', 'giro', 'pgiro', 'pesc', 'saida'].includes(x.k)).map(x => ({ x: x.x, y: x.y, nome: 'alça' }));
      const b = this.palco._b;
      if (b) for (const f of b.all) {
        const pe = f.peito();
        L.push({ x: f.x, y: f.groundY, nome: 'pés' }, { x: pe.x, y: pe.y, nome: 'peito' });
        try { const d = f.pontoDisparo(); if (d) L.push({ x: d.x, y: d.y, nome: 'mão' }); } catch (e) { /* sem ponto */ }
      }
      return L;
    },
    alinharPalco(h, x, y, refs) {
      const lim = 6;
      let sx = null, sy = null, bx = lim, by = lim, dxp = null, dyp = null;
      // as outras alças do clipe (ex.: saída × chegada do projétil) têm prioridade sobre os lutadores
      const pen = (r) => (r.nome === 'alça' ? 0 : 3);
      for (const r of refs || []) {
        const ax = Math.abs(r.x - x) + pen(r), ay = Math.abs(r.y - y) + pen(r);
        if (ax < bx + (dxp ? pen(dxp) : 0) && Math.abs(r.x - x) < lim) { bx = ax - pen(r); sx = r.x; dxp = r; }
        if (ay < by + (dyp ? pen(dyp) : 0) && Math.abs(r.y - y) < lim) { by = ay - pen(r); sy = r.y; dyp = r; }
      }
      return { sx, sy, dx: dxp, dy: dyp };
    },

    // ---------- palco: clicar e arrastar ----------
    ligarPalco() {
      let arr = null;
      const cv = this.cv;
      cv.addEventListener('pointerdown', (e) => {
        if (this.palco.modo === 'batalha') { this.palco.apertar(); return; }
        if (!this.doc || this.larga) return;
        const p = this.palco.pontoTela(e);
        const k = this.palco.escalaFora ? this.palco.escalaFora() : 1;
        const perto = (h) => { const q = this.prender(h); return Math.hypot(q.x - p.x, q.y - p.y) < 14 / k; };
        let h = this.alcas().find(perto);
        if (!h) {
          // escolher pelo que está no palco: efeitos, camadas, lutadores
          const achou = this.acharNoPalco(p);
          if (achou) { this.selecionar(achou.id, achou.tr); const hs = this.alcas(); h = hs.find(x => x.k === 'sprite' && x.caixa && p.x >= x.caixa.x && p.x <= x.caixa.x + x.caixa.w && p.y >= x.caixa.y && p.y <= x.caixa.y + x.caixa.h) || hs.find(x => x.k !== 'escala' && x.k !== 'giro' && x.k !== 'sprite') || null; }
        }
        if (!h) return;
        const c = this.clipe();
        cv.setPointerCapture(e.pointerId);
        arr = { h, c: E.copia(c), p0: p, refs: this.pontosRef(h) };
        this.pausar();
      });
      cv.addEventListener('pointermove', (e) => {
        if (!arr) return;
        const p = this.palco.pontoTela(e);
        const c = this.clipe(); if (!c) return;
        const o = arr.c, h = arr.h;
        let dx = p.x - arr.p0.x, dy = p.y - arr.p0.y;
        // Shift: trava num eixo (só para os lados ou só para cima/baixo)
        if (e.shiftKey && !['escala', 'giro', 'pgiro', 'pesc'].includes(h.k)) { if (Math.abs(dx) >= Math.abs(dy)) dy = 0; else dx = 0; }
        // guias: encaixa na mesma linha (X ou Y) de outras alças e dos lutadores — Alt solta
        this.guiasPalco = [];
        if (!e.altKey && !['escala', 'giro', 'pgiro', 'pesc'].includes(h.k)) {
          const g = this.alinharPalco(h, h.x + dx, h.y + dy, arr.refs);
          if (g.sx != null && !(e.shiftKey && dx === 0)) { dx += g.sx - (h.x + dx); this.guiasPalco.push({ eixo: 'x', v: g.sx, de: g.dx }); }
          if (g.sy != null && !(e.shiftKey && dy === 0)) { dy += g.sy - (h.y + dy); this.guiasPalco.push({ eixo: 'y', v: g.sy, de: g.dy }); }
          if (e.shiftKey) this.guiasPalco.push({ eixo: dy === 0 ? 'y' : 'x', v: dy === 0 ? h.y : h.x, trava: true });
        }
        const r = this.palco.ref[c.id] || {}, dir = r.dir || 1;
        const R = (v) => Math.round(v);
        switch (h.k) {
          case 'mover': case 'acerto': {
            // efeito: o desenho segue o mouse 1 para 1 — acha o dx/dy pela mesma conta do motor (perspectiva, câmera, tela larga)
            if (c.tipo === 'efeito' && r.s && this.palco._b) {
              const q0 = this.posEf(c, r, o.dx || 0, o.dy || 0), v = FF.Linha.acharDeslocamento(this.palco._b, r.s, c, q0.x + dx, q0.y + dy, o.dx || 0, o.dy || 0);
              c.dx = R(v.dx); c.dy = R(v.dy); break;
            }
            const d = c.em === 'tela' ? FF.Linha.ladoTela(this.palco._b && this.palco._b.atk, c) : dir;
            c.dx = R((o.dx || 0) + dx * d); c.dy = R((o.dy || 0) + dy); break;
          }
          case 'raio': { const B = this.palco._b, dd = B && B.atk ? B.atk.dir : 1, kf = (B && B.fov) || 1; c.dx = R((o.dx || 0) + dx * dd / kf); c.dy = R((o.dy || 0) + dy / kf); if (!c.dx) delete c.dx; if (!c.dy) delete c.dy; break; }
          case 'lutador': { const dd = r.f ? r.f.dir : dir; c.dx = R((o.dx || 0) + dx * dd); c.dy = R((o.dy || 0) + dy); break; }
          case 'destino': {
            const lx = FF.legado().x, ld = FF.Linha.ladoTela(this.palco._b && this.palco._b.atk, c), x0 = o.x != null ? o.x : FF.Linha.xTela(h.f.homeX - lx, ld);
            c.x = Math.max(-lx - FORA, Math.min(1084 + lx + FORA, R(x0 + dx * ld)));   // ↔ quem solta à direita: o golpe é guardado como se fosse da esquerda   // x na tela antiga (1084), no miolo da de 1280; pode sair da tela (bater na parede, sair voando)
            c.y = Math.min(200, R((o.y || 0) + dy));   // pode descer um pouco abaixo do chão (desenhos deitados/girados)
            if (!c.y) delete c.y;
            break;
          }
          case 'ponto': {   // 〰 caminho: arrastar um ponto (x na tela antiga, y = altura a partir do chão)
            const lx = FF.legado().x, q0 = (o.pontos || [])[h.i] || { x: 542, y: 0 };
            c.pontos = (o.pontos || []).map(q => Object.assign({}, q));
            const ld = FF.Linha.ladoTela(this.palco._b && this.palco._b.atk, c);
            c.pontos[h.i] = Object.assign({}, c.pontos[h.i] || {}, { x: Math.max(-lx - FORA, Math.min(1084 + lx + FORA, R((q0.x != null ? q0.x : 542) + dx * ld))), y: Math.min(200, R((q0.y || 0) + dy)) });
            break;
          }
          case 'pgiro': {   // 〰 giro de um ponto do caminho
            let ang = Math.atan2(p.y - h.cy, p.x - h.cx) * 180 / Math.PI + 90;
            if (ang > 180) ang -= 360;
            c.pontos = (o.pontos || []).map(q => Object.assign({}, q));
            // i = -1: a saída (giro com que ele sai) fica no próprio clipe (rot0)
            const q = h.i < 0 ? { rot: o.rot0 } : c.pontos[h.i]; if (!q) break;
            const hp = this.alcas().find(x => h.i < 0 ? x.k === 'saida' : (x.k === 'ponto' && x.i === h.i));
            if (c.girarCaminho) {   // ajuste em cima da inclinação do caminho: o que falta para chegar no ângulo do mouse
              const base = hp ? hp.rot - ((q.rot || 0) * (hp.vira ? -1 : 1)) : 0;
              q.rot = R((ang - base) * (hp && hp.vira ? -1 : 1));
            } else q.rot = R(ang * (h.dir || 1));
            if (Math.abs(q.rot) <= 2) q.rot = 0;
            if (h.i < 0) c.rot0 = q.rot;
            break;
          }
          case 'pesc': {   // 〰 tamanho de um ponto do caminho
            const d0 = Math.hypot(arr.p0.x - h.cx, arr.p0.y - h.cy), d1 = Math.hypot(p.x - h.cx, p.y - h.cy);
            c.pontos = (o.pontos || []).map(q => Object.assign({}, q));
            const ne = Math.max(0.05, Math.round((h.esc0 || 1) * d1 / Math.max(1, d0) * 100) / 100);
            if (h.i < 0) c.esc0 = ne; else if (c.pontos[h.i]) c.pontos[h.i].esc = ne;
            break;
          }
          case 'de': c.deDx = R((o.deDx || 0) + dx * dir); c.deDy = R((o.deDy || 0) + dy); break;
          case 'ate': c.alvoDx = R((o.alvoDx || 0) + dx * dir); c.alvoDy = R((o.alvoDy || 0) + dy); break;
          case 'sprite': c.spriteDx = R((o.spriteDx || 0) + dx * dir); c.spriteDy = R((o.spriteDy || 0) + dy); if (!c.spriteDx) delete c.spriteDx; if (!c.spriteDy) delete c.spriteDy; break;
          case 'escala': { const d0 = Math.hypot(arr.p0.x - h.cx, arr.p0.y - h.cy), d1 = Math.hypot(p.x - h.cx, p.y - h.cy); c.escala = Math.max(0.05, Math.round((o.escala || 1) * d1 / Math.max(1, d0) * 100) / 100); break; }
          case 'giro': {
            let ang = Math.atan2(p.y - h.cy, p.x - h.cx) * 180 / Math.PI + 90;
            if (ang > 180) ang -= 360;
            const destino = (c.tipo === 'mover' || c.tipo === 'teleporte') && this.alcas().find(x => x.k === 'destino');
            const dd = c.tipo === 'anim' && r.f ? r.f.dir : destino && destino.f ? destino.f.dir : dir;
            c.rot = R(ang * (c.em === 'tela' ? FF.Linha.ladoTela(this.palco._b && this.palco._b.atk, c) : dd));
            if (Math.abs(c.rot) <= 2) delete c.rot;   // perto do zero = reto
            break;
          }
          case 'camada': {
            const tl = this.t - c.t;
            if (this.autoChave) {
              const est = FF.Cena.estado(o, tl);
              c.chaves = (o.chaves || []).filter(k => Math.abs(k.t - tl) > 0.005).map(k => Object.assign({}, k));
              c.chaves.push({ t: Math.round(tl * 1000) / 1000, x: R(est.x + dx * h.dir), y: R(est.y + dy), escala: est.escala, alpha: est.alpha, rot: est.rot });
              c.chaves.sort((a, b) => a.t - b.t);
            } else if (c.chaves && c.chaves.length) {
              c.chaves = o.chaves.map(k => Object.assign({}, k, { x: (k.x != null ? k.x : o.x || 0) + dx * h.dir, y: (k.y != null ? k.y : o.y || 0) + dy }));
              c.x = R((o.x || 0) + dx * h.dir); c.y = R((o.y || 0) + dy);
            } else { c.x = R((o.x || 0) + dx * h.dir); c.y = R((o.y || 0) + dy); }
            break;
          }
        }
        this.mudou('Posicionar no palco', true, true);
      });
      const fim = () => { this.guiasPalco = null; if (arr) { this._deCanvas = true; this.mudou('Posicionar no palco', false); this.renderProps(); } arr = null; };
      cv.addEventListener('pointerup', fim);
      cv.addEventListener('pointercancel', fim);
      cv.addEventListener('wheel', (e) => {
        const c = this.clipe();
        if (!c || !['efeito', 'camada', 'anim', 'projetil', 'mover', 'teleporte'].includes(c.tipo)) return;
        if ((c.tipo === 'mover' || c.tipo === 'teleporte') && c.para !== 'x') return;
        e.preventDefault();
        c.escala = Math.max(0.05, Math.round((c.escala || 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08) * 100) / 100);
        this._deCanvas = true;
        this.mudou('Tamanho (roda)', true);
        this.renderProps();
      }, { passive: false });
    },
    acharNoPalco(p) {
      const b = this.palco._b; if (!b) return null;
      // efeitos vivos (de trás para frente)
      for (let i = b.fxList.length - 1; i >= 0; i--) {
        const e = b.fxList[i];
        if (!e._clipe) continue;
        const f = e.a.frame(); if (!f) continue;
        const w = f[3] * e.scale, h = f[4] * e.scale;
        const x = e.flip ? e.x - (f[3] - f[5]) * e.scale : e.x - f[5] * e.scale, y = e.y - f[6] * e.scale;
        if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) { const a = this.achar(e._clipe); if (a) return { id: e._clipe, tr: a.tr.id }; }
      }
      // projéteis voando
      for (const pj of b.projectiles.slice().reverse()) {
        if (pj.dead || !pj.clipe) continue;
        const cx = b.caixaProjetil(pj);
        if (cx && p.x >= cx.x && p.x <= cx.x + cx.w && p.y >= cx.y && p.y <= cx.y + cx.h) { const a = this.achar(pj.clipe); if (a) return { id: pj.clipe, tr: a.tr.id }; }
      }
      const v = (b.cenasVivas || []).find(x => x.linha);
      if (v) for (const cam of v.cena.camadas.slice().reverse()) {
        const q = FF.Cena.naTela(b, v.actor, v.target, cam, v.t);
        if (!q) continue;
        const cx = FF.Cena.caixa(q);
        if (p.x >= cx.x && p.x <= cx.x + cx.w && p.y >= cx.y && p.y <= cx.y + cx.h) { const a = this.achar(cam.id); if (a) return { id: cam.id, tr: a.tr.id }; }
      }
      // lutadores: o clipe de animação ativo na trilha dele
      for (const f of b.all) {
        const fr = f.anim.frame(); if (!fr) continue;
        const sc = f.scale * (f.escExtra || 1);
        const x = f.x + (f.offX || 0), y = f.y + (f.offY || 0);
        if (Math.abs(p.x - x) < fr[3] * sc / 2 + 4 && p.y <= y + 4 && p.y >= y - fr[4] * sc) {
          const quem = f === b.atk ? 'atacante' : f === b.alvo ? 'alvo' : f.id;
          const tr = this.doc.linha.trilhas.find(t => t.tipo === 'lutador' && (t.quem || 'atacante') === quem);
          if (!tr) continue;
          const c = tr.clipes.filter(k => k.tipo === 'anim' && k.t <= this.t + 1e-6).sort((a, b2) => b2.t - a.t)[0];
          if (c) return { id: c.id, tr: tr.id };
        }
      }
      return null;
    },

    teclado(e) {
      if (E.digitando(e) || document.querySelector('.es-modal')) return false;
      const ctrl = e.ctrlKey || e.metaKey;
      if (this.palco.modo === 'batalha') { if (e.code === 'Space' || e.code === 'KeyZ' && !ctrl) { this.palco.apertar(); return true; } return false; }
      if (e.code === 'Space') { this.alternar(); return true; }
      if (!ctrl && (e.key === 'l' || e.key === 'L')) { this.trocarLado(); return true; }
      if (e.key === 'ArrowRight') { this.passoQuadro(1, e.shiftKey); return true; }
      if (e.key === 'ArrowLeft') { this.passoQuadro(-1, e.shiftKey); return true; }
      if (e.key === 'Home') { this.irPara(0); return true; }
      if (e.key === 'End') { this.irPara(this.doc.linha.duracao); return true; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.sel) { this.remover(); return true; }
      if (ctrl && (e.key === 'd' || e.key === 'D')) { this.duplicar(); return true; }
      if (ctrl && (e.key === 'c' || e.key === 'C')) { this.copiar(); return true; }
      if (ctrl && (e.key === 'v' || e.key === 'V')) { this.colar(); return true; }
      if (ctrl && (e.key === 's' || e.key === 'S')) { this.salvar(); return true; }
      if (e.key === 'Escape' && this.sel) { this.selecionar(null); return true; }
      return false;
    },
  };

  E.registrarAba(G);
  E.Golpes = G;
})();
