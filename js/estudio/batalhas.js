// Estúdio — ⚔ aba Batalhas (refeita em 11/12, a partir da Layout View do Construct e do editor de cena 2D do Godot):
//  • À esquerda: PROJETO (todas as batalhas por saga, com busca; ✎ = mexida no Estúdio, nova = criada aqui) e CENA
//    (o "outliner" da batalha aberta: Batalha, Cenário e música, cada herói e cada inimigo).
//  • No meio: a VISTA com o motor DE VERDADE (FF.Battle) mostrando a luta como ela começa — cenário, fileiras em
//    diagonal, barras de vida — com os lutadores animando. Clique num lutador para escolher; arraste até outro do
//    mesmo time para trocar a ordem (fileira). 🎬 Ensaiar abertura toca a apresentação, as falas e as regras do começo
//    com som, ali mesmo.
//  • Embaixo (como o painel de baixo do Godot / a folha de eventos do Construct): ⚙ Eventos (regras quando/então em
//    linhas de condição | ação), 💬 Falas, 🎤 Apresentação e ⚠ Problemas (o que não vai funcionar no jogo).
//  • À direita: o INSPETOR do que está escolhido (batalha, cenário, lutador).
// Grava em edicoes.batalhas[id] (só os campos que mudaram) ou {novo: true, def}. O motor aplica em FF.Assets.loadJSON.
window.FF = window.FF || {};

(function () {
  const E = FF.Estudio;
  const copia = (o) => o == null ? o : JSON.parse(JSON.stringify(o));
  const CAMPOS_BAT = ['titulo', 'saga', 'cenario', 'musica', 'escala', 'posicoes', 'herois', 'inimigos', 'ajustes', 'ajustesHerois', 'formas', 'fileiras', 'intro', 'falas', 'regras', 'ap', 'tutorial'];
  const LADOS = [['herois', 'heroi', '🟦 Heróis'], ['inimigos', 'inimigo', '🟥 Inimigos']];
  const FILEIRAS = [['', 'Automática (pela ordem)'], ['0', 'Frente'], ['0.5', 'Meio'], ['1', 'Fundo']];
  const ATRIB = [['hp', 'Vida'], ['ataque', 'Ataque'], ['defesa', 'Defesa'], ['velocidade', 'Velocidade'], ['kiPorTurno', 'Ki por turno']];
  const el = (t, c, txt) => E.el(t, c, txt);
  const secao = (titulo) => { const s = el('section', 'es-insp-secao'); s.appendChild(el('h4', 'es-insp-cab', titulo)); return s; };
  const NOMES_SAGA = { saiyajin: 'Saga Saiyajin', livre: 'Criadas no Estúdio', tutorial: 'Tutorial' };

  function cenarios() {
    const l = Object.keys(window.FF_BUNDLE || {}).map(k => (/^data\/stages\/(.+)\.json$/.exec(k) || [])[1]).filter(Boolean);
    return l.map(id => [id, (window.FF_BUNDLE['data/stages/' + id + '.json'] || {}).nome || id]);
  }
  const POS_H = { 1: [170], 2: [250, 150], 3: [250, 150, 350] }, POS_I = { 1: [915], 2: [870, 990], 3: [820, 930, 1020] };

  const B = {
    id: 'batalhas', nome: 'Batalhas', icone: '⚔',
    montar(raiz) {
      this.raiz = raiz;
      raiz.classList.add('es-bat2');
      // esquerda: projeto + cena
      const lado = el('aside', 'es-lado es-bat2-esq');
      const t1 = el('div', 'es-titulo', 'Projeto');
      t1.appendChild(E.botao('＋ Nova', () => this.nova(), 'Criar uma batalha nova', 'es-mais'));
      this.busca = document.createElement('input'); this.busca.type = 'search'; this.busca.placeholder = '🔎 Procurar batalha'; this.busca.className = 'es-bat2-busca';
      this.busca.oninput = () => this.renderProjeto();
      this.projeto = el('div', 'es-rolar es-bat2-projeto');
      const t2 = el('div', 'es-titulo', 'Cena');
      this.outliner = el('div', 'es-rolar es-bat2-cena');
      lado.append(t1, this.busca, this.projeto, t2, this.outliner);
      // meio: barra + vista + painel de baixo
      const centro = el('div', 'es-centro es-bat2-centro');
      this.barra = el('div', 'es-barra es-bat2-barra');
      const wrap = el('div', 'es-bat2-vista');
      this.cv = document.createElement('canvas'); this.cv.width = FF.BW || 1280; this.cv.height = FF.H || 720;
      this.ctx = this.cv.getContext('2d');
      wrap.appendChild(this.cv);
      this.status = el('div', 'es-bat2-status');
      wrap.appendChild(this.status);
      this.baixo = el('div', 'es-bat2-baixo');
      this.abasBaixo = el('div', 'es-bat2-abas');
      this.corpoBaixo = el('div', 'es-rolar es-bat2-corpo');
      this.baixo.append(this.abasBaixo, this.corpoBaixo);
      const div = el('div', 'es-bat2-divisor'); div.title = 'Arraste para mudar a altura do painel de baixo';
      centro.append(this.barra, wrap, div, this.baixo);
      // direita: inspetor
      const dir = el('aside', 'es-lado dir');
      this.inspTit = el('div', 'es-titulo'); this.inspNome = el('span', '', 'Inspetor'); this.inspTit.appendChild(this.inspNome);
      this.insp = el('div', 'es-rolar es-bat2-insp');
      this.rodape = el('div', 'es-barra es-bat2-rodape');
      dir.append(this.inspTit, this.insp, this.rodape);
      raiz.append(lado, centro, dir);
      if (E.ladoRedimensionavel) { E.ladoRedimensionavel(lado, 'bat2_esq', 'esq'); E.ladoRedimensionavel(dir, 'bat2_dir', 'dir', 440); }
      if (E.colunasCompactas) E.colunasCompactas(raiz, [['Projeto', lado], ['Vista', centro], ['Inspetor', dir]], 1);   // telas ≤740 px: uma coluna por vez
      // altura do painel de baixo
      const hSalva = E.rascunho.ler('bat2_baixo'); if (hSalva) this.baixo.style.height = hSalva + 'px';
      div.addEventListener('pointerdown', (e) => {
        const y0 = e.clientY, h0 = this.baixo.getBoundingClientRect().height; div.setPointerCapture(e.pointerId);
        const mv = (ev) => { const h = Math.max(120, Math.min(innerHeight * 0.7, h0 - (ev.clientY - y0))); this.baixo.style.height = h + 'px'; };
        const up = () => { div.removeEventListener('pointermove', mv); div.removeEventListener('pointerup', up); E.rascunho.gravar('bat2_baixo', Math.round(this.baixo.getBoundingClientRect().height)); };
        div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up);
      });
      this.abaBaixo = E.rascunho.ler('bat2_aba') || 'eventos';
      this.sel = { tipo: 'batalha' };
      this.ligarVista();
      this.teclas = (e) => this.tecla(e);
      document.addEventListener('keydown', this.teclas);
    },
    async mostrar() {
      if (!this.nomes) await this.carregarNomes();
      this.renderProjeto();
      if (!this.doc) await this.abrir(E.rascunho.ler('bat_aberta') || FF.Assets.listaBatalhas()[0]);
      else this.render();
    },
    esconder() { this.pararEnsaio(); },
    antesDeSair() { if (this.doc && this.id && this.sujo()) E.rascunho.gravar('bat2_rasc_' + this.id, { doc: this.doc, quando: Date.now() }); },
    async carregarNomes() {
      const ids = FF.Assets.listaPersonagens();
      const defs = await Promise.all(ids.map(id => FF.Assets.loadCharacter(id).catch(() => null)));
      this.defsPers = {};
      ids.forEach((id, i) => { if (defs[i]) this.defsPers[id] = defs[i]; });
      this.nomes = ids.filter(id => this.defsPers[id]).map(id => [id, this.defsPers[id].nome || id]).sort((a, b) => a[1].localeCompare(b[1], 'pt'));
    },
    nomeP(id) { return ((this.nomes || []).find(x => x[0] === id) || [id, id])[1]; },
    sujo() { return !!(this.doc && JSON.stringify(this.doc) !== this.salvo); },
    tecla(e) {
      if (!E.ativa || E.ativa.id !== 'batalhas' || document.querySelector('.es-modal-fundo')) return;
      const emCampo = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); this.salvar(); return; }
      if (emCampo) return;
      if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); this.desfazer(e.shiftKey); }
      else if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); this.desfazer(true); }
      else if (e.key === 'F5') { e.preventDefault(); this.jogar(); }
      else if ((e.key === 'Delete') && this.sel.tipo === 'lutador') { e.preventDefault(); this.tirarLutador(this.sel.lado, this.sel.i); }
    },
    // ---------------------------------------------------------------- desfazer
    antes() { this.pilha = this.pilha || []; this.pilha.push(JSON.stringify(this.doc)); if (this.pilha.length > 80) this.pilha.shift(); this.refazerP = []; },
    desfazer(volta) {
      this.pilha = this.pilha || []; this.refazerP = this.refazerP || [];
      const de = volta ? this.refazerP : this.pilha, para = volta ? this.pilha : this.refazerP;
      if (!de.length) return;
      para.push(JSON.stringify(this.doc)); this.doc = JSON.parse(de.pop());
      if (this.sel.tipo === 'lutador' && !(this.doc[this.sel.lado] || [])[this.sel.i]) this.sel = { tipo: 'batalha' };
      this.mudou({ vista: true, tudo: true });
      E.aviso(volta ? '↷ Refeito' : '↶ Desfeito');
    },
    // mudou: redesenha o que depende do documento (o, vista = refazer a luta da vista)
    // 💾 rascunho no aparelho a cada mudança (fechar a aba ou o navegador cair não perde o trabalho)
    guardarRascunho() {
      clearTimeout(this._tRasc);
      this._tRasc = setTimeout(() => {
        if (!this.doc || !this.id) return;
        if (this.sujo()) E.rascunho.gravar('bat2_rasc_' + this.id, { doc: this.doc, quando: Date.now() });
        else E.rascunho.gravar('bat2_rasc_' + this.id, null);
      }, 400);
    },
    mudou(o = {}) {
      this.guardarRascunho();
      if (o.vista) this.montarVista();
      this.renderBarra(); this.renderProjeto(); this.renderCena(); this.renderRodape(); this.renderAbas();
      if (o.tudo) { this.renderInsp(); this.renderBaixo(); }
      else if (o.insp) this.renderInsp();
      if (o.baixo) this.renderBaixo();
    },
    // ---------------------------------------------------------------- abrir / documento
    async abrirId(id) { if (id && id !== this.id) await this.confirmarTroca(() => this.abrir(id)); },
    async confirmarTroca(fn) {
      if (this.sujo() && !(await E.confirmar('Trocar de batalha', 'A batalha aberta tem mudanças não salvas. Trocar mesmo assim (as mudanças se perdem)?', 'Trocar', true))) return;
      await fn();
    },
    async abrir(id) {
      if (!id) return;
      this.pararEnsaio();
      this.id = id;
      E.rascunho.gravar('bat_aberta', id);
      const def = await FF.Assets.loadJSON('data/battles/' + id + '.json').catch(() => null);
      this.doc = copia(def || { id, titulo: id, cenario: 'campo', musica: 'tournament_theme', escala: 2.5, herois: ['goku'], inimigos: ['raditz'] });
      this.normalizar();
      this.salvo = JSON.stringify(this.doc);
      this.pilha = []; this.refazerP = [];
      const rasc = E.rascunho.ler('bat2_rasc_' + id);
      if (rasc && rasc.doc && JSON.stringify(rasc.doc) !== this.salvo) {
        const quando = new Date(rasc.quando || Date.now()).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        if (await E.confirmar('Rascunho encontrado', 'Esta batalha tem mudanças que não foram salvas (de ' + quando + '). Continuar de onde parou?', 'Recuperar o rascunho')) { this.pilha.push(this.salvo); this.doc = rasc.doc; this.normalizar(); }
        else E.rascunho.gravar('bat2_rasc_' + id, null);
      }
      this.sel = { tipo: 'batalha' };
      await this.montarVista();
      this.render();
    },
    normalizar() {
      const d = this.doc;
      d.herois = d.herois || []; d.inimigos = d.inimigos || [];
      this.ajustarPosicoes();
    },
    // posições "laterais" (a tela antiga) só valem para golpes montados na formação; a vista diagonal ignora — ficam
    // coerentes com a quantidade de lutadores
    ajustarPosicoes() {
      const d = this.doc;
      d.posicoes = d.posicoes || {};
      ['herois', 'inimigos'].forEach(l => {
        const n = d[l].length, base = (l === 'herois' ? POS_H : POS_I)[Math.max(1, Math.min(3, n))] || [];
        const p = d.posicoes[l] || [];
        if (p.length !== n) d.posicoes[l] = base.slice(0, n);
      });
    },
    ehNova() { const ed = (FF.Edicoes.dados().batalhas || {})[this.id]; return !!(ed && ed.novo); },
    // listas paralelas por índice (formas iniciais e fileiras) andam junto quando a ordem muda
    paralelas(l) { const d = this.doc; return [[d.posicoes, l], [d.formas, l], [d.fileiras, l]].filter(([o]) => o && o[l]).map(([o]) => o[l]); },
    trocarOrdem(l, a, b) {
      const d = this.doc; if (a === b) return;
      this.antes();
      const sw = (arr) => { while (arr.length <= Math.max(a, b)) arr.push(null); const x = arr[a]; arr[a] = arr[b]; arr[b] = x; };
      sw(d[l]); this.paralelas(l).forEach(sw);
      ['formas', 'fileiras'].forEach(k => { if (d[k] && d[k][l]) { d[k][l] = d[k][l].slice(0, d[l].length); } });
      if (this.sel.tipo === 'lutador' && this.sel.lado === l) this.sel.i = this.sel.i === a ? b : this.sel.i === b ? a : this.sel.i;
      this.mudou({ vista: true, insp: true });
    },
    async addLutador(l, id) {
      const d = this.doc; if (d[l].length >= 3) return;
      this.antes();
      d[l].push(id || (l === 'herois' ? 'goku' : 'raditz'));
      this.ajustarPosicoes();
      this.sel = { tipo: 'lutador', lado: l, i: d[l].length - 1 };
      if (d.escala == null || (d.herois.length + d.inimigos.length > 2 && d.escala === 2.5)) d.escala = 2.2;
      this.mudou({ vista: true, insp: true, baixo: true });
    },
    tirarLutador(l, i) {
      const d = this.doc;
      this.antes();
      d[l].splice(i, 1);
      ['formas', 'fileiras'].forEach(k => { if (d[k] && d[k][l]) { d[k][l].splice(i, 1); if (!d[k][l].some(x => x != null)) delete d[k][l]; if (!Object.keys(d[k]).length) delete d[k]; } });
      this.ajustarPosicoes();
      this.sel = { tipo: 'batalha' };
      this.mudou({ vista: true, insp: true, baixo: true });
    },
    // ---------------------------------------------------------------- vista (motor de verdade)
    servicos(comSom) {
      return {
        audio: comSom ? { play: (...a) => FF.Audio.play(...a), voice: (...a) => FF.Audio.voice(...a), music: () => null } : { play: () => null, voice: () => null, music: () => null },
        entrada: false,
      };
    },
    async montarVista(comSom) {
      const d = this.doc; if (!d) return;
      const vez = (this._vez = (this._vez || 0) + 1);
      try {
        const ids = [...new Set(d.herois.concat(d.inimigos))].filter(id => this.defsPers && this.defsPers[id]);
        await Promise.all(ids.map(async id => {
          const def = this.defsPers[id];
          await Promise.all(Object.values(def.formas).flatMap(FF.SpriteSet.spritesDaForma).map(s => FF.Assets.loadSprite(s).catch(() => null)));
        }));
        const stage = await FF.Assets.loadJSON('data/stages/' + (d.cenario || 'campo') + '.json').catch(() => FF.Assets.loadJSON('data/stages/campo.json'));
        await Promise.all([FF.Assets.loadSprite(stage.sprite).catch(() => null), FF.Assets.loadImage('assets/img/hud_moderno.png').catch(() => null), FF.Assets.loadSprite('retratos').catch(() => null)]);
        if (vez !== this._vez) return;
        const def = copia(d); def.id = 'estudio_' + (this.id || 'bat');
        const ui = { chooseMove: () => new Promise(() => {}), chooseTarget: (f) => Promise.resolve(f[0]), showEnd: () => {} };
        const b = new FF.Battle(def, stage, ui, this.servicos(comSom));
        b.semDesafios = true; b.semSparking = true;
        d.herois.forEach((id, i) => { if (this.defsPers[id]) b.addFighter(this.defsPers[id], 'heroi', i); });
        d.inimigos.forEach((id, i) => { if (this.defsPers[id]) b.addFighter(this.defsPers[id], 'inimigo', i); });
        b.montarPerspectiva();
        this.b = b;
        this._idx = null;
      } catch (e) { console.error(e); this.b = null; this.erroVista = e.message; }
    },
    quadro(dt) {
      if (!this.b) { if (!this._vazioDesenhado || this.erroVista !== this._vazioErro) { this._vazioDesenhado = true; this._vazioErro = this.erroVista; this.desenharVazio(); } return; }
      this._vazioDesenhado = false;
      // ⚡ 16/12: a vista parada (lutadores respirando) redesenha a 30 quadros/s — antes 60 (≈8% de CPU num PC fraco);
      // o ensaio da abertura continua a 60
      if (!this.ensaio) { this._acumVista = (this._acumVista || 0) + dt; if (this._acumVista < 1 / 31) return; dt = Math.min(0.1, this._acumVista); this._acumVista = 0; }
      const g = this.ensaio ? FF.Clock.tick(dt) : dt;
      try { this.b.update(g); } catch (e) { /* nada */ }
      this.desenhar();
    },
    desenharVazio() {
      const ctx = this.ctx; ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
      ctx.fillStyle = '#9aa0b4'; ctx.font = '28px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(this.erroVista ? 'Não consegui montar a luta: ' + this.erroVista : 'Carregando…', this.cv.width / 2, this.cv.height / 2); ctx.textAlign = 'left';
    },
    desenhar() {
      const ctx = this.ctx, b = this.b;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const hud = FF.HUD.draw;
      if (this.semHud && !this.ensaio) FF.HUD.draw = () => {};
      try { b.draw(ctx); } catch (e) { /* nada */ } finally { FF.HUD.draw = hud; }
      if (this.ensaio) return;
      // seleção e nomes (como as caixas de seleção da Layout View)
      ctx.save();
      const sel = this.lutadorSel();
      this.caixas().forEach(k => {
        const f = k.f, eSel = sel === f, eSobre = this._sobre === f;
        ctx.strokeStyle = eSel ? '#ffd84a' : eSobre ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,0)';
        ctx.lineWidth = eSel ? 3 : 2; ctx.setLineDash(eSel ? [] : [6, 4]);
        ctx.strokeRect(k.x, k.y, k.w, k.h);
        if (eSel || eSobre || this.mostrarNomes) {
          ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center';
          const fil = ['Frente', 'Meio', 'Fundo'][[0, 0.5, 1].indexOf(f.prof)];
          const t = f.nome + (f.sufixo || '') + (fil ? ' · ' + fil : '');
          const w = ctx.measureText(t).width + 12;
          ctx.fillStyle = 'rgba(10,12,20,.82)'; ctx.fillRect(k.x + k.w / 2 - w / 2, k.y + k.h + 4, w, 24);
          ctx.fillStyle = eSel ? '#ffd84a' : '#fff'; ctx.fillText(t, k.x + k.w / 2, k.y + k.h + 22);
        }
      });
      if (this._arrasto && this._arrasto.alvo) {
        const k = this.caixas().find(x => x.f === this._arrasto.alvo);
        if (k) { ctx.strokeStyle = '#6fd08c'; ctx.lineWidth = 4; ctx.setLineDash([]); ctx.strokeRect(k.x - 4, k.y - 4, k.w + 8, k.h + 8); }
      }
      ctx.restore();
    },
    // caixa de cada lutador na tela (para clicar/arrastar)
    caixas() {
      const b = this.b; if (!b) return [];
      return b.all.map(f => { const s = f.scale || 2.5; const w = 46 * s, h = 92 * s; return { f, x: f.x - w / 2, y: f.groundY - h, w, h }; });
    },
    lutadorSel() {
      if (!this.b || this.sel.tipo !== 'lutador') return null;
      return (this.sel.lado === 'herois' ? this.b.heroes : this.b.enemies)[this.sel.i] || null;
    },
    indiceDe(f) { const l = f.isHero ? 'herois' : 'inimigos', i = (f.isHero ? this.b.heroes : this.b.enemies).indexOf(f); return { l, i }; },
    ligarVista() {
      const cv = this.cv;
      const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
      const achar = (p) => { const l = this.caixas().filter(k => p.x >= k.x && p.x <= k.x + k.w && p.y >= k.y && p.y <= k.y + k.h); return l.length ? l.sort((a, b) => b.f.prof - a.f.prof).pop().f : null; };
      cv.addEventListener('pointermove', (e) => {
        if (this.ensaio) return;
        const p = pt(e), f = achar(p);
        if (this._arrasto) {
          const a = this._arrasto; a.moveu = a.moveu || Math.abs(p.x - a.x0) > 8;
          a.alvo = f && f !== a.f && f.isHero === a.f.isHero ? f : null;
          cv.style.cursor = 'grabbing';
          return;
        }
        this._sobre = f; cv.style.cursor = f ? 'grab' : 'default';
        this.status.textContent = f ? (f.nome + ' — clique para escolher; arraste até outro do mesmo time para trocar de fileira') : 'Clique num lutador para editar · fundo = propriedades da batalha';
      });
      cv.addEventListener('pointerleave', () => { this._sobre = null; });
      cv.addEventListener('pointerdown', (e) => {
        if (this.ensaio) return;
        const p = pt(e), f = achar(p);
        if (!f) { this.escolher({ tipo: 'batalha' }); return; }
        const { l, i } = this.indiceDe(f);
        this.escolher({ tipo: 'lutador', lado: l, i });
        this._arrasto = { f, x0: p.x }; cv.setPointerCapture(e.pointerId);
      });
      const soltar = () => {
        const a = this._arrasto; this._arrasto = null; this.cv.style.cursor = 'default';
        if (a && a.moveu && a.alvo) { const x = this.indiceDe(a.f), y = this.indiceDe(a.alvo); this.trocarOrdem(x.l, x.i, y.i); E.aviso('↔ Trocaram de lugar: ' + a.f.nome + ' e ' + a.alvo.nome); }
      };
      cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
      cv.addEventListener('dblclick', (e) => { const f = achar(pt(e)); if (f) this.escolherPersonagem(this.indiceDe(f).l, this.indiceDe(f).i); });
    },
    escolher(sel) { this.sel = sel; this.renderCena(); this.renderInsp(); },
    // ---------------------------------------------------------------- 🎬 ensaiar a abertura
    async ensaiar() {
      if (this.ensaio) { this.pararEnsaio(); return; }
      Object.assign(FF.Clock, { t: 0, waits: [], freeze: 0, scale: 1, velocidade: 1, pausado: false });
      await this.montarVista(true);
      if (!this.b) return;
      this.ensaio = true; this.renderBarra();
      if (this.doc.musica) FF.Audio.music(this.doc.musica);
      const b = this.b, vez = this._vez;
      try { await b.intro(); } catch (e) { console.error(e); }
      if (vez === this._vez) setTimeout(() => { if (vez === this._vez) this.pararEnsaio(); }, 400);
    },
    pararEnsaio() {
      if (!this.ensaio) return;
      this.ensaio = false;
      FF.Audio.music(null);
      this.montarVista();
      this.renderBarra();
    },
    // ---------------------------------------------------------------- desenho das partes
    render() {
      if (!this.doc) return;
      this.renderBarra(); this.renderProjeto(); this.renderCena(); this.renderInsp(); this.renderAbas(); this.renderBaixo(); this.renderRodape();
    },
    renderBarra() {
      const b = this.barra; b.innerHTML = '';
      const d = this.doc; if (!d) return;
      const t = el('b', 'es-bat-tit'); t.textContent = (d.titulo || this.id) + (this.sujo() ? ' ●' : ''); b.appendChild(t);
      b.append(
        E.botao('▶ Jogar', () => this.jogar(), 'Abre o jogo nesta batalha (F5) — com o que está salvo', 'es-bt-ouro'),
        E.botao(this.ensaio ? '⏹ Parar ensaio' : '🎬 Ensaiar abertura', () => this.ensaiar(), 'Toca a apresentação, as falas e as regras do começo aqui, com som', this.ensaio ? 'tocando' : ''),
        E.botao('↶', () => this.desfazer(), 'Desfazer (Ctrl+Z)'), E.botao('↷', () => this.desfazer(true), 'Refazer (Ctrl+Y)'));
      const vis = el('div', 'es-seg');
      const tg = (rot, k, dica) => { const x = E.botao(rot, () => { this[k] = !this[k]; E.rascunho.gravar('bat2_' + k, this[k]); this.renderBarra(); }, dica, this[k] ? 'sel' : ''); vis.appendChild(x); };
      if (this._visLido == null) { this._visLido = 1; this.semHud = !!E.rascunho.ler('bat2_semHud'); this.mostrarNomes = !!E.rascunho.ler('bat2_mostrarNomes'); }
      tg('▤ Sem barras', 'semHud', 'Esconde as barras de vida e ki na vista');
      tg('🏷 Nomes', 'mostrarNomes', 'Nome e fileira embaixo de cada lutador');
      b.appendChild(vis);
      const pr = this.problemas().length;
      const bp = E.botao(pr ? '⚠ ' + pr : '✓ Sem problemas', () => this.irAba('problemas'), pr ? 'Ver o que não vai funcionar no jogo' : 'Nada a corrigir', pr ? 'es-bat2-aviso' : 'es-bat2-ok');
      b.appendChild(bp);
    },
    renderProjeto() {
      const p = this.projeto; if (!p) return;
      const top = p.scrollTop; p.innerHTML = '';
      const D = FF.Edicoes.dados().batalhas || {};
      const q = (this.busca.value || '').trim().toLowerCase();
      const grupos = {};
      const usadas = this.usadasNaHistoria();
      FF.Assets.listaBatalhas().forEach(id => {
        const ed = D[id];
        const base = (window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {};
        const def = ed && ed.novo ? ed.def : Object.assign({}, base, ed || {});
        const titulo = (def.titulo || id).replace(/^Saga \w+ — /, '');
        if (q && !(titulo.toLowerCase().includes(q) || id.includes(q))) return;
        const saga = def.saga || (ed && ed.novo ? 'livre' : 'outras');
        (grupos[saga] = grupos[saga] || []).push({ id, titulo, ed, usada: usadas[id] });
      });
      Object.keys(grupos).sort().forEach(sg => {
        p.appendChild(el('div', 'es-bat2-grupo', NOMES_SAGA[sg] || sg));
        grupos[sg].sort((a, b) => a.id.localeCompare(b.id)).forEach(x => {
          const it = E.botao('', () => this.confirmarTroca(() => this.abrir(x.id)), x.id, 'es-item es-bat2-item' + (this.id === x.id ? ' sel' : ''));
          it.appendChild(el('span', 'es-bat2-nome', '⚔ ' + x.titulo));
          if (x.usada) { const u = el('span', 'tag', '📖 ' + x.usada); u.title = 'Usada no capítulo ' + x.usada + ' da história'; it.appendChild(u); }
          if (x.ed) it.appendChild(el('span', 'tag' + (x.ed.novo ? '' : ' alt'), x.ed.novo ? 'nova' : '✎'));
          it.dataset.bat = x.id;
          p.appendChild(it);
        });
      });
      p.scrollTop = top;
    },
    usadasNaHistoria() {
      const base = FF.Assets.json['data/historia.json'] || (window.FF_BUNDLE || {})['data/historia.json'];
      const h = base ? FF.Assets.comEdicao('data/historia.json', base) : null;
      const o = {}; ((h && h.capitulos) || []).forEach((c, i) => { if (c.batalha && !o[c.batalha]) o[c.batalha] = i + 1; });
      return o;
    },
    renderCena() {
      const o = this.outliner; if (!o || !this.doc) return;
      o.innerHTML = '';
      const d = this.doc;
      const no = (txt, sel, nivel, extra) => {
        const b = E.botao('', () => this.escolher(sel), null, 'es-bat2-no n' + nivel + (this.igualSel(sel) ? ' sel' : ''));
        b.appendChild(document.createTextNode(txt));
        if (extra) b.appendChild(extra);
        o.appendChild(b); return b;
      };
      no('⚔ ' + (d.titulo || this.id).replace(/^Saga \w+ — /, ''), { tipo: 'batalha' }, 0);
      no('🏞 Cenário e música', { tipo: 'cenario' }, 1);
      LADOS.forEach(([l, , rot]) => {
        const cab = el('div', 'es-bat2-no n1 cab', rot + ' (' + d[l].length + '/3)');
        if (d[l].length < 3) cab.appendChild(E.botao('＋', () => this.escolherPersonagem(l, d[l].length), 'Pôr mais um lutador neste time', 'es-bat2-mais'));
        o.appendChild(cab);
        d[l].forEach((id, i) => {
          const cv = document.createElement('canvas'); cv.width = 28; cv.height = 28; cv.className = 'es-bat2-rosto';
          this.rosto(cv, id);
          const fil = ((d.fileiras || {})[l] || [])[i];
          const ex = el('span', 'es-bat2-no-extra', fil != null ? ['Frente', 'Meio', 'Fundo'][[0, 0.5, 1].indexOf(+fil)] : '');
          const b = no('', { tipo: 'lutador', lado: l, i }, 2, ex);
          b.prepend(cv, document.createTextNode(' ' + this.nomeP(id)));
          if (!this.defsPers[id]) b.classList.add('ruim');
        });
      });
    },
    igualSel(s) { const t = this.sel; return t.tipo === s.tipo && (t.lado ?? null) === (s.lado ?? null) && (t.i ?? null) === (s.i ?? null); },
    rosto(cv, id) {
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
      const def = this.defsPers && this.defsPers[id];
      if (!def) { ctx.fillStyle = '#ff6b6b'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
      const desenhar = () => { try { FF.Retrato.desenhar(ctx, def, FF.Fighter.formaInicial ? FF.Fighter.formaInicial(def) : def.formaInicial, 'retrato', 0, 0, cv.width, cv.height, {}); } catch (e) { /* nada */ } };
      if (FF.Assets.sprites.retratos) desenhar(); else FF.Assets.loadSprite('retratos').then(desenhar).catch(() => null);
    },
    renderRodape() {
      const r = this.rodape; if (!r) return; r.innerHTML = '';
      r.appendChild(E.botao('💾 Salvar no jogo', () => this.salvar(), 'Grava a batalha (Ctrl+S)', 'es-bt-ouro'));
      if (this.ehNova()) r.appendChild(E.botao('🗑', () => this.apagar(), 'Apagar esta batalha criada no Estúdio', 'es-bt-perigo'));
      else if ((FF.Edicoes.dados().batalhas || {})[this.id]) r.appendChild(E.botao('↺ Original', () => this.original(), 'Voltar ao arquivo original do jogo'));
      r.appendChild(E.botao('⧉', () => this.nova(true), 'Duplicar como batalha nova'));
      r.appendChild(E.botao('🕘', () => FF.EstudioHistorico && FF.EstudioHistorico.abrir(['batalhas', this.id], { titulo: this.doc.titulo || this.id, aoRestaurar: () => this.abrir(this.id) }), 'Versões anteriores salvas desta batalha'));
    },
    // ---------------------------------------------------------------- inspetor
    campo(pai, tipo, rot, valor, mudar, opts, o = {}) {
      const c = E.campo(tipo, rot, valor, (v, aoVivo) => { if (!aoVivo) this.antes(); mudar(v); if (!aoVivo) this.mudou({ vista: !!o.vista, baixo: !!o.baixo }); }, opts);
      pai.appendChild(c); return c;
    },
    renderInsp() {
      const g = this.insp; if (!g || !this.doc) return;
      const top = g.scrollTop; g.innerHTML = '';
      if (this.sel.tipo === 'lutador' && this.doc[this.sel.lado] && this.doc[this.sel.lado][this.sel.i] != null) { this.inspNome.textContent = 'Lutador'; this.inspLutador(g, this.sel.lado, this.sel.i); }
      else if (this.sel.tipo === 'cenario') { this.inspNome.textContent = 'Cenário e música'; this.inspCenario(g); }
      else { this.inspNome.textContent = 'Batalha'; this.inspBatalha(g); }
      g.scrollTop = top;
    },
    inspBatalha(g) {
      const d = this.doc;
      const s = secao('⚔ Batalha'); g.appendChild(s);
      this.campo(s, 'texto', 'Título', d.titulo, (v) => { d.titulo = v || ''; });
      const sagas = [...new Set(['saiyajin', 'livre', 'tutorial'].concat(FF.Assets.listaBatalhas().map(id => ((window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {}).saga).filter(Boolean)))];
      this.campo(s, 'select', 'Grupo (saga)', d.saga || '', (v) => { d.saga = v || undefined; }, { lista: [['', '—']].concat(sagas.map(x => [x, NOMES_SAGA[x] || x])) });
      this.campo(s, 'numero', 'AP de prêmio', d.ap, (v) => { d.ap = v; }, { min: 0, placeholder: 'automático' });
      s.appendChild(el('code', 'es-bat2-id', 'id: ' + this.id));
      const t = secao('🥊 Times'); g.appendChild(t);
      LADOS.forEach(([l, , rot]) => {
        const row = el('div', 'es-bat2-time'); row.appendChild(el('b', '', rot));
        this.doc[l].forEach((id, i) => { const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; cv.title = this.nomeP(id); this.rosto(cv, id); cv.onclick = () => this.escolher({ tipo: 'lutador', lado: l, i }); row.appendChild(cv); });
        if (this.doc[l].length < 3) row.appendChild(E.botao('＋', () => this.escolherPersonagem(l, this.doc[l].length), 'Pôr mais um'));
        t.appendChild(row);
      });
      const u = secao('📖 Na história'); g.appendChild(u);
      const cap = this.usadasNaHistoria()[this.id];
      u.appendChild(el('p', 'es-dica', cap ? 'Usada no capítulo ' + cap + '.' : 'Não está em nenhum capítulo (dá para jogar pela Batalha Livre/▶ Jogar).'));
      if (cap) u.appendChild(E.botao('📖 Abrir o capítulo', () => E.abrir('historia').then(() => E.Historia && E.Historia.escolher({ vista: 'capitulo', cap: cap - 1 }))));
    },
    inspCenario(g) {
      const d = this.doc;
      const s = secao('🏞 Cenário'); g.appendChild(s);
      this.campo(s, 'select', 'Cenário', d.cenario || 'campo', (v) => { d.cenario = v; }, { lista: cenarios() }, { vista: true });
      this.campo(s, 'numero', 'Tamanho dos lutadores', d.escala, (v) => { d.escala = v || 2.5; }, { passo: 0.1, dica: '2,5 = luta 1×1; 2,2 = times de 3' }, { vista: true });
      const m = secao('🎵 Música'); g.appendChild(m);
      const mus = el('div', 'es-campo'); mus.appendChild(el('span', 'es-rot', 'Música'));
      mus.appendChild(E.botao('🎧 ' + (d.musica ? String(d.musica).split('/').pop() : 'escolher'), () => E.escolherSom(d.musica || '', (v) => { this.antes(); d.musica = v; this.mudou({ insp: true }); })));
      if (d.musica) { mus.appendChild(E.botao('▶', () => FF.Audio.music(d.musica), 'Ouvir')); mus.appendChild(E.botao('⏹', () => FF.Audio.music(null), 'Parar')); }
      m.appendChild(mus);
    },
    inspLutador(g, l, i) {
      const d = this.doc, id = d[l][i], def = this.defsPers[id];
      const s = secao((l === 'herois' ? '🟦 Herói ' : '🟥 Inimigo ') + (i + 1)); g.appendChild(s);
      const cab = el('div', 'es-bat2-lut');
      const cv = document.createElement('canvas'); cv.width = 72; cv.height = 72; this.rosto(cv, id);
      const tx = el('div', ''); tx.appendChild(el('b', '', this.nomeP(id))); tx.appendChild(el('code', '', id));
      cab.append(cv, tx, E.botao('🔁 Trocar', () => this.escolherPersonagem(l, i), 'Escolher outro personagem (ou duplo clique na vista)'));
      s.appendChild(cab);
      if (!def) { s.appendChild(el('p', 'es-aviso', '⚠ Esse personagem não existe mais. Troque por outro.')); return; }
      // forma inicial
      const formas = Object.keys(def.formas || {}).filter(f => !def.formas[f].desativada);
      const fAtual = ((d.formas || {})[l] || [])[i] || '';
      this.campo(s, 'select', 'Forma no começo', fAtual, (v) => {
        d.formas = d.formas || {}; d.formas[l] = d.formas[l] || [];
        while (d.formas[l].length < d[l].length) d.formas[l].push(null);
        d.formas[l][i] = v || null;
        if (!d.formas[l].some(Boolean)) delete d.formas[l]; if (!Object.keys(d.formas).length) delete d.formas;
      }, { lista: [['', 'A inicial dele (' + (def.formas[def.formaInicial] ? (def.formas[def.formaInicial].nome || def.formaInicial) : '—') + ')']].concat(formas.map(f => [f, def.formas[f].nome || f])) }, { vista: true });
      // fileira
      const fil = ((d.fileiras || {})[l] || [])[i];
      this.campo(s, 'select', 'Fileira', fil == null ? '' : String(fil), (v) => {
        d.fileiras = d.fileiras || {}; d.fileiras[l] = d.fileiras[l] || [];
        while (d.fileiras[l].length < d[l].length) d.fileiras[l].push(null);
        d.fileiras[l][i] = v === '' ? null : +v;
        if (!d.fileiras[l].some(x => x != null)) delete d.fileiras[l]; if (!Object.keys(d.fileiras).length) delete d.fileiras;
      }, { lista: FILEIRAS, dica: 'Onde ele fica na diagonal. Automática = pela ordem do time (arraste na vista para trocar)' }, { vista: true });
      // atributos nesta batalha
      const a = secao('📊 Atributos nesta batalha'); g.appendChild(a);
      a.appendChild(el('p', 'es-dica', 'Vazio = o do personagem. Vale só nesta luta (ex.: o Raditz com mais vida contra 3 heróis).'));
      const k = l === 'herois' ? 'ajustesHerois' : 'ajustes';
      const aj = ((d[k] || {})[id]) || {};
      const at = def.atributos || {};
      ATRIB.forEach(([c, n]) => this.campo(a, 'numero', n, aj[c], (v) => {
        d[k] = d[k] || {}; d[k][id] = d[k][id] || {};
        if (v == null) delete d[k][id][c]; else d[k][id][c] = v;
        if (!Object.keys(d[k][id]).length) delete d[k][id]; if (!Object.keys(d[k]).length) delete d[k];
      }, { placeholder: at[c] != null ? String(at[c]) : '—', min: 0 }, { vista: true }));
      if (d[l].filter(x => x === id).length > 1) a.appendChild(el('p', 'es-dica', 'ℹ Há mais de um ' + this.nomeP(id) + ' neste time: os atributos valem para todos eles.'));
      const ac = secao('Ações'); g.appendChild(ac);
      ac.append(
        E.botao('🧑 Abrir em Personagens', () => E.abrir('personagens').then(() => E.Personagens && E.Personagens.selecionar && E.Personagens.selecionar(id)), 'Editar a ficha dele'),
        E.botao('🗑 Tirar da batalha', () => this.tirarLutador(l, i), 'Tirar (Delete)', 'es-bt-perigo'));
    },
    // seletor de personagem com os rostos (trocar ou pôr um novo no índice i)
    escolherPersonagem(l, i) {
      const c = el('div', 'es-bat2-escolher');
      const busca = document.createElement('input'); busca.type = 'search'; busca.placeholder = '🔎 Procurar personagem';
      const grade = el('div', 'es-bat2-grade');
      c.append(busca, grade);
      const m = E.modal((this.doc[l][i] != null ? '🔁 Trocar ' : '＋ ') + (l === 'herois' ? 'herói' : 'inimigo'), c);
      const desenhar = () => {
        grade.innerHTML = '';
        const q = busca.value.trim().toLowerCase();
        this.nomes.filter(([id, n]) => !q || n.toLowerCase().includes(q) || id.includes(q)).forEach(([id, n]) => {
          const b = E.botao('', () => {
            m.fechar();
            if (this.doc[l][i] == null) this.addLutador(l, id);
            else { this.antes(); this.doc[l][i] = id; this.mudou({ vista: true, insp: true, baixo: true }); }
          }, id, 'es-bat2-pers' + (this.doc[l][i] === id ? ' sel' : ''));
          const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; this.rosto(cv, id);
          const d = this.defsPers[id];
          b.append(cv, el('span', '', n), el('small', '', d && d.periodo ? d.periodo : ''));
          grade.appendChild(b);
        });
      };
      busca.oninput = desenhar; desenhar(); setTimeout(() => busca.focus(), 30);
    },
    // ---------------------------------------------------------------- painel de baixo
    irAba(a) { this.abaBaixo = a; E.rascunho.gravar('bat2_aba', a); this.renderAbas(); this.renderBaixo(); },
    renderAbas() {
      const x = this.abasBaixo; if (!x || !this.doc) return; x.innerHTML = '';
      const d = this.doc, f = d.falas || {};
      const nf = (f.inicio || []).length + (f.vitoria || []).length + (f.derrota || []).length;
      const pr = this.problemas().length;
      [['eventos', '⚙ Eventos', (d.regras || []).length], ['falas', '💬 Falas', nf], ['apresentacao', '🎤 Apresentação', (d.intro || []).length], ['problemas', '⚠ Problemas', pr]].forEach(([k, n, c]) => {
        const b = E.botao(n + (c ? ' (' + c + ')' : ''), () => this.irAba(k), null, 'es-bat2-aba' + (this.abaBaixo === k ? ' sel' : '') + (k === 'problemas' && pr ? ' ruim' : ''));
        x.appendChild(b);
      });
    },
    renderBaixo() {
      const c = this.corpoBaixo; if (!c || !this.doc) return;
      const top = c.scrollTop; c.innerHTML = '';
      const a = this.abaBaixo;
      if (a === 'eventos') this.baixoEventos(c);
      else if (a === 'falas') this.baixoFalas(c);
      else if (a === 'apresentacao') this.baixoApresentacao(c);
      else this.baixoProblemas(c);
      c.scrollTop = top;
    },
    quemOpcoes() { const d = this.doc; return d.herois.concat(d.inimigos).filter((v, i, a) => a.indexOf(v) === i).map(id => [id, this.nomeP(id)]); },
    baixoEventos(c) {
      const d = this.doc;
      const lista = Array.isArray(d.regras) ? copia(d.regras) : [];
      const caixa = el('div', 'es-regras folha');
      c.appendChild(caixa);
      FF.EstudioRegras.editor(caixa, lista, {
        dono: false, folha: true, personagens: this.quemOpcoes(),
        formas: [...new Set(d.herois.concat(d.inimigos))].flatMap(id => { const df = this.defsPers[id]; return df ? Object.keys(df.formas || {}).map(f => [f, (df.formas[f].nome || f) + ' (' + (df.nome || id) + ')']) : []; }),
        golpes: [], buffs: [],
        aoMudar: () => { this.antes(); if (lista.length) d.regras = copia(lista); else delete d.regras; this.mudou(); },
      });
    },
    baixoFalas(c) {
      const d = this.doc;
      c.appendChild(el('p', 'es-dica', 'Balões sobre quem fala. Abertura: depois da apresentação, antes do "LUTE!". Vitória/derrota: no fim da luta. Para conversas maiores entre lutas, use a aba 📖 História.'));
      const col = el('div', 'es-bat2-falas');
      const quem = [['', '📢 Ninguém (meio da tela)']].concat(this.quemOpcoes().map(([id, n]) => [id, '👤 ' + n]));
      [['inicio', '🎬 Abertura'], ['vitoria', '🏆 Vitória'], ['derrota', '💀 Derrota']].forEach(([k, n]) => {
        const box = el('div', 'es-bat2-col');
        box.appendChild(el('h5', '', n));
        const l = ((d.falas || {})[k]) || [];
        l.forEach((x, i) => {
          const row = el('div', 'es-bat2-fala');
          const s = document.createElement('select');
          quem.forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; s.appendChild(op); });
          s.value = x.quem || ''; s.onchange = () => { this.antes(); x.quem = s.value || undefined; this.mudou(); };
          const tx = document.createElement('textarea'); tx.rows = 2; tx.value = x.texto || ''; tx.placeholder = 'O que ele fala…';
          tx.onfocus = () => { tx._snap = JSON.stringify(this.doc); };
          tx.onchange = () => { if (tx._snap) { this.pilha.push(tx._snap); this.refazerP = []; } x.texto = tx.value; this.mudou(); };
          const ac = el('div', 'es-bat2-fala-ac');
          ac.append(E.botao('↑', () => { if (i) { this.antes(); l.splice(i - 1, 0, l.splice(i, 1)[0]); this.mudou({ baixo: true }); } }, 'Subir'),
            E.botao('🗑', () => { this.antes(); l.splice(i, 1); if (!l.length) { delete d.falas[k]; if (!Object.keys(d.falas).length) delete d.falas; } this.mudou({ baixo: true }); }, 'Tirar'));
          row.append(s, tx, ac);
          box.appendChild(row);
        });
        box.appendChild(E.botao('＋ Fala', () => { this.antes(); d.falas = d.falas || {}; (d.falas[k] = d.falas[k] || []).push({ quem: (k === 'vitoria' ? d.herois[0] : d.inimigos[0]) || undefined, texto: '' }); this.mudou({ baixo: true }); }));
        col.appendChild(box);
      });
      c.appendChild(col);
    },
    baixoApresentacao(c) {
      const d = this.doc;
      c.appendChild(el('p', 'es-dica', 'No começo da luta, um de cada vez: a voz e a pose dele, e quanto tempo espera até o próximo. 🎬 Ensaiar abertura (barra de cima) mostra como fica.'));
      const fila = el('div', 'es-bat2-intro');
      (d.intro || []).forEach((x, i) => {
        const k = el('div', 'es-bat2-passo');
        k.appendChild(el('span', 'es-bat2-num', String(i + 1)));
        const cv = document.createElement('canvas'); cv.width = 44; cv.height = 44; this.rosto(cv, x.quem); k.appendChild(cv);
        const s = document.createElement('select');
        this.quemOpcoes().forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; s.appendChild(op); });
        if (x.quem && !this.quemOpcoes().some(o => o[0] === x.quem)) { const op = document.createElement('option'); op.value = x.quem; op.textContent = x.quem + ' (fora da luta)'; s.appendChild(op); }
        s.value = x.quem || ''; s.onchange = () => { this.antes(); x.quem = s.value; this.mudou({ baixo: true }); };
        k.appendChild(s);
        k.appendChild(E.botao(x.voz ? '🎤 ' + String(x.voz).split('/').pop() : '🎤 Voz', () => E.escolherSom(x.voz || '', (v) => { this.antes(); x.voz = v; this.mudou({ baixo: true }); }, true), 'Voz que ele fala'));
        if (x.voz) k.appendChild(E.botao('▶', () => FF.Audio.voice(x.voz), 'Ouvir'));
        // pose: animações do sprite da forma inicial
        const def = this.defsPers[x.quem];
        const ps = document.createElement('select');
        const opPose = [['', 'pose parada']];
        if (def) { const f = def.formas[def.formaInicial] || Object.values(def.formas)[0]; const set = FF.Assets.sprites[f.sprite]; if (set) Object.keys(set.def.anims).forEach(n => opPose.push([n, n])); }
        if (x.anim && !opPose.some(o => o[0] === x.anim)) opPose.push([x.anim, x.anim]);
        opPose.forEach(([v, t]) => { const op = document.createElement('option'); op.value = v; op.textContent = t; ps.appendChild(op); });
        ps.value = x.anim || ''; ps.title = 'Pose (animação) durante a voz';
        ps.onchange = () => { this.antes(); if (ps.value) x.anim = ps.value; else delete x.anim; this.mudou(); };
        k.appendChild(ps);
        const esp = document.createElement('input'); esp.type = 'number'; esp.step = 0.1; esp.min = 0; esp.value = x.esperar ?? ''; esp.placeholder = '1,5'; esp.title = 'Segundos até o próximo';
        esp.onchange = () => { this.antes(); x.esperar = esp.value === '' ? undefined : +esp.value; this.mudou(); };
        k.append(esp, el('span', 'es-dica', 's'));
        k.append(E.botao('↑', () => { if (i) { this.antes(); d.intro.splice(i - 1, 0, d.intro.splice(i, 1)[0]); this.mudou({ baixo: true }); } }, 'Antes'),
          E.botao('🗑', () => { this.antes(); d.intro.splice(i, 1); if (!d.intro.length) delete d.intro; this.mudou({ baixo: true }); }, 'Tirar'));
        fila.appendChild(k);
      });
      c.appendChild(fila);
      c.appendChild(E.botao('＋ Passo da apresentação', () => { this.antes(); (d.intro = d.intro || []).push({ quem: d.inimigos[0] || d.herois[0], esperar: 1.6 }); this.mudou({ baixo: true }); }));
    },
    // ---------------------------------------------------------------- ⚠ problemas
    problemas() {
      const d = this.doc; if (!d) return [];
      const p = [];
      const todos = new Set(d.herois.concat(d.inimigos));
      if (!d.herois.length) p.push({ txt: 'Nenhum herói: a luta acaba na hora.', sel: { tipo: 'batalha' } });
      if (!d.inimigos.length) p.push({ txt: 'Nenhum inimigo: a luta acaba na hora.', sel: { tipo: 'batalha' } });
      LADOS.forEach(([l]) => d[l].forEach((id, i) => {
        if (this.defsPers && !this.defsPers[id]) p.push({ txt: 'O personagem "' + id + '" não existe.', sel: { tipo: 'lutador', lado: l, i } });
        const f = ((d.formas || {})[l] || [])[i]; const def = this.defsPers && this.defsPers[id];
        if (f && def && !def.formas[f]) p.push({ txt: this.nomeP(id) + ' começa numa forma que não existe ("' + f + '").', sel: { tipo: 'lutador', lado: l, i } });
      }));
      if (!d.musica) p.push({ txt: 'Sem música.', sel: { tipo: 'cenario' } });
      (d.intro || []).forEach((x, i) => { if (!todos.has(x.quem)) p.push({ txt: 'Apresentação ' + (i + 1) + ': "' + this.nomeP(x.quem) + '" não está na luta.', aba: 'apresentacao' }); });
      Object.entries(d.falas || {}).forEach(([k, l]) => (l || []).forEach((x, i) => {
        if (x.quem && !todos.has(x.quem)) p.push({ txt: 'Fala de ' + ({ inicio: 'abertura', vitoria: 'vitória', derrota: 'derrota' }[k] || k) + ' ' + (i + 1) + ': "' + this.nomeP(x.quem) + '" não está na luta.', aba: 'falas' });
        if (!(x.texto || '').trim()) p.push({ txt: 'Fala vazia (' + ({ inicio: 'abertura', vitoria: 'vitória', derrota: 'derrota' }[k] || k) + ' ' + (i + 1) + ').', aba: 'falas' });
      }));
      (d.regras || []).forEach((r, i) => {
        const ids = [r.quando && r.quando.quem].concat((r.entao || []).map(a => a.quem)).filter(q => q && !['eu', 'inimigo', 'aliado', 'heroi', 'vilao', 'qualquer', 'sujeito'].includes(q));
        ids.forEach(q => { if (!todos.has(q)) p.push({ txt: 'Evento ' + (i + 1) + ' fala de "' + this.nomeP(q) + '", que não está na luta: nunca vai acontecer.', aba: 'eventos' }); });
        if (!(r.entao || []).length) p.push({ txt: 'Evento ' + (i + 1) + ' não faz nada (sem ação).', aba: 'eventos' });
      });
      return p;
    },
    baixoProblemas(c) {
      const p = this.problemas();
      if (!p.length) { c.appendChild(el('p', 'es-vazio', '✓ Nada a corrigir: a batalha deve funcionar no jogo.')); return; }
      const ul = el('ul', 'es-bat2-problemas');
      p.forEach(x => { const li = el('li', 'link', '⚠ ' + x.txt); li.onclick = () => { if (x.sel) this.escolher(x.sel); if (x.aba) this.irAba(x.aba); }; ul.appendChild(li); });
      c.appendChild(ul);
    },
    // ---------------------------------------------------------------- salvar
    valorParaSalvar() {
      const d = copia(this.doc);
      if (this.ehNova() || !FF.Assets.json['data/battles/' + this.id + '.json']) return { novo: true, def: d };
      const orig = FF.Assets.json['data/battles/' + this.id + '.json'] || {};
      const o = {};
      CAMPOS_BAT.forEach(k => { const v = d[k] === undefined ? null : d[k], ov = orig[k] === undefined ? null : orig[k]; if (JSON.stringify(v) !== JSON.stringify(ov)) o[k] = v; });
      return Object.keys(o).length ? o : null;
    },
    salvar() {
      const v = this.valorParaSalvar();
      E.salvarNoJogo(['batalhas', this.id], v, v ? '💾 Batalha "' + (this.doc.titulo || this.id) + '" salva.' : '💾 Igual ao original do jogo.');
      this.salvo = JSON.stringify(this.doc);
      E.rascunho.gravar('bat2_rasc_' + this.id, null);
      this.mudou();
    },
    async original() {
      if (!(await E.confirmar('Voltar ao original', 'Voltar esta batalha ao arquivo original do jogo?', '↺ Voltar', true))) return;
      E.salvarNoJogo(['batalhas', this.id], null, '↺ Batalha voltou ao original.');
      await this.abrir(this.id);
    },
    async apagar() {
      if (!(await E.confirmar('Apagar batalha', 'Apagar a batalha "' + (this.doc.titulo || this.id) + '"?', '🗑 Apagar', true))) return;
      E.salvarNoJogo(['batalhas', this.id], null, '🗑 Batalha apagada.');
      this.doc = null; this.id = null;
      this.renderProjeto(); await this.abrir(FF.Assets.listaBatalhas()[0]);
    },
    async nova(duplicar) {
      const base = duplicar && this.doc ? copia(this.doc) : { titulo: 'Nova batalha', saga: 'livre', cenario: 'campo', musica: 'tournament_theme', escala: 2.5, herois: ['goku'], inimigos: ['raditz'], posicoes: { herois: [170], inimigos: [915] } };
      const nome = await E.pedirTexto(duplicar ? '⧉ Duplicar batalha' : '＋ Nova batalha', 'Nome da batalha', duplicar ? base.titulo + ' (cópia)' : base.titulo);
      if (!nome) return;
      let id = E.idSeguro(nome), n = 2; while (FF.Assets.listaBatalhas().includes(id)) id = E.idSeguro(nome) + '_' + n++;
      base.titulo = nome; base.id = id; if (!duplicar) base.saga = 'livre';
      E.salvarNoJogo(['batalhas', id], { novo: true, def: base }, '⚔ Batalha "' + nome + '" criada.');
      await this.abrir(id);
    },
    // ▶ Jogar: abre o jogo com a batalha COMO ESTÁ AQUI (mesmo sem salvar — rascunho de teste no aparelho)
    jogar() {
      try { localStorage.setItem('ff_teste_batalha', JSON.stringify({ id: this.id, def: Object.assign(copia(this.doc), { id: this.id }), quando: Date.now() })); } catch (e) { /* sem espaço */ }
      if (this.sujo()) E.aviso('▶ Abrindo com as mudanças não salvas (só para testar — salve com Ctrl+S para valer no jogo).');
      window.open('index.html?batalha=' + encodeURIComponent(this.id) + '&teste=1', '_blank');
    },
  };
  E.registrarAba(B);
  E.Batalhas = B;
})();
