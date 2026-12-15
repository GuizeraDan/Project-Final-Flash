// Estúdio — 📖 aba História (refeita em 11/12, a partir de como o Godot + Dialogic e o Construct organizam isso):
//  • À esquerda, a ÁRVORE da saga (como o painel Cena do Godot): 🗺 Mapa · 👥 Elenco · cada capítulo com
//    💬 Antes / ⚔ Batalha / 🏆 Depois. Ícone ⚠ onde há problema.
//  • No meio, a vista do que está escolhido:
//      🗺 Mapa da saga — os capítulos em sequência, como cartões ligados por setas (arraste para mudar a ordem).
//      🎬 Cena — em cima a PRÉVIA (o mesmo tocador do jogo, js/ui/dialogo.js), embaixo a LINHA DO TEMPO de eventos
//         (como a do Dialogic): fala, narração, entra/sai, expressão, fundo, música, som, esperar, tremer, clarão,
//         letreiro, escolha, marcador, ir para, fim. Clicar num evento mostra a cena naquele ponto; arrastar muda a
//         ordem; ▶ Tocar daqui toca com som e tempo de verdade.
//      👥 Elenco — quem aparece na história (como os "Characters" do Dialogic): nome, cor do nome, lado padrão,
//         sprite do retrato e as expressões (animações) dele.
//      📘 Capítulo — título, a batalha (com prévia e atalho para a aba Batalhas) e as duas cenas.
//  • À direita, o INSPETOR do que está escolhido (evento, capítulo, personagem).
//  • Desfazer/refazer (Ctrl+Z / Ctrl+Y), ↑/↓ entre eventos, Delete apaga, Ctrl+D duplica.
// Grava em edicoes.historia (só os campos que mudaram em relação a data/historia.json).
window.FF = window.FF || {};

(function () {
  const E = FF.Estudio, D = FF.Dialogo;
  const copia = (o) => o == null ? o : JSON.parse(JSON.stringify(o));
  const CAMPOS = ['titulo', 'retratos', 'nomes', 'cores', 'lados', 'capitulos'];
  const NCEN = 29;   // cenários do Z Legends 3 usáveis como fundo (os 3 últimos quadros são "aleatório")
  const PALETA = ['fala', 'narra', 'entra', 'sai', 'expr', 'fundo', 'musica', 'som', 'esperar', 'tremer', 'flash', 'titulo', 'escolha', 'marcador', 'ir', 'fim'];
  const COR_TIPO = { fala: '#e9b949', narra: '#b9a6ff', entra: '#6fd08c', sai: '#6fd08c', expr: '#6fd08c', fundo: '#5fb7e8', musica: '#e88a5f', som: '#e88a5f',
    esperar: '#9aa0b4', tremer: '#ff6b6b', flash: '#ff6b6b', titulo: '#e9b949', escolha: '#d77be8', marcador: '#d77be8', ir: '#d77be8', fim: '#9aa0b4' };
  const el = (t, c, txt) => E.el(t, c, txt);
  const secao = (titulo) => { const s = el('section', 'es-insp-secao'); s.appendChild(el('h4', 'es-insp-cab', titulo)); return s; };

  const H = {
    id: 'historia', nome: 'História', icone: '📖',
    montar(raiz) {
      this.raiz = raiz;
      raiz.classList.add('es-hist2');
      // esquerda: árvore
      const lado = el('aside', 'es-lado');
      const tit = el('div', 'es-titulo', 'Saga');
      tit.appendChild(E.botao('＋ Capítulo', () => this.novoCap(), 'Novo capítulo no fim', 'es-mais'));
      this.arvore = el('div', 'es-rolar es-hist-arvore');
      lado.append(tit, this.arvore);
      // meio
      const centro = el('div', 'es-centro es-hist-centro');
      this.barra = el('div', 'es-barra es-hist-barra');
      this.vista = el('div', 'es-hist-vista');
      centro.append(this.barra, this.vista);
      // direita: inspetor
      const dir = el('aside', 'es-lado dir');
      this.inspTit = el('div', 'es-titulo'); this.inspNome = el('span', '', 'Inspetor'); this.inspTit.appendChild(this.inspNome);
      this.insp = el('div', 'es-rolar es-hist-insp');
      this.rodape = el('div', 'es-barra es-hist-rodape');
      dir.append(this.inspTit, this.insp, this.rodape);
      raiz.append(lado, centro, dir);
      if (E.ladoRedimensionavel) { E.ladoRedimensionavel(lado, 'hist2_esq', 'esq'); E.ladoRedimensionavel(dir, 'hist2_dir', 'dir', 420); }
      if (E.colunasCompactas) E.colunasCompactas(raiz, [['Saga', lado], ['Cena', centro], ['Inspetor', dir]], 1);
      this.teclas = (e) => this.tecla(e);
      document.addEventListener('keydown', this.teclas);
    },
    async mostrar() {
      if (!this.doc) await this.carregar();
      this.render();
    },
    esconder() { if (this.palco) { this.palco.destruir(); this.palco = null; } },
    antesDeSair() { if (this.doc && this.sujo()) E.rascunho.gravar('hist2_rasc', { doc: this.doc, quando: Date.now() }); },
    async carregar() {
      const h = await FF.Assets.loadJSON('data/historia.json');
      this.doc = copia(h);
      const d = this.doc;
      d.capitulos = d.capitulos || []; d.retratos = d.retratos || {}; d.nomes = d.nomes || {}; d.cores = d.cores || {}; d.lados = d.lados || {};
      this.salvo = JSON.stringify(d);
      this.pilha = []; this.refazer = [];
      const rasc = E.rascunho.ler('hist2_rasc');
      if (rasc && rasc.doc && JSON.stringify(rasc.doc) !== this.salvo) {
        const quando = new Date(rasc.quando || Date.now()).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        if (await E.confirmar('Rascunho encontrado', 'A história tem mudanças que não foram salvas (de ' + quando + '). Continuar de onde parou?', 'Recuperar o rascunho')) { this.pilha.push(this.salvo); this.doc = rasc.doc; ['retratos', 'nomes', 'cores', 'lados'].forEach(k => { this.doc[k] = this.doc[k] || {}; }); this.doc.capitulos = this.doc.capitulos || []; }
        else E.rascunho.gravar('hist2_rasc', null);
      }
      const v = E.rascunho.ler('hist2_sel');
      this.sel = v && (v.cap == null || v.cap < this.doc.capitulos.length) ? v : { vista: 'mapa' };
      await D.preparar([].concat(...this.doc.capitulos.map(c => (c.antes || []).concat(c.depois || []))), this.doc);
    },
    sujo() { return !!(this.doc && JSON.stringify(this.doc) !== this.salvo); },
    // ---------------------------------------------------------------- desfazer
    antes() { this.pilha.push(JSON.stringify(this.doc)); if (this.pilha.length > 80) this.pilha.shift(); this.refazer = []; },
    guardarRascunho() {
      clearTimeout(this._tRasc);
      this._tRasc = setTimeout(() => { if (this.doc) E.rascunho.gravar('hist2_rasc', this.sujo() ? { doc: this.doc, quando: Date.now() } : null); }, 400);
    },
    mudou(o = {}) { this.guardarRascunho(); if (o.tudo) this.render(); else { this.renderArvore(); this.renderBarra(); this.renderRodape(); if (o.vista) this.renderVista(); if (o.insp) this.renderInsp(); } },
    desfazer(volta) {
      const de = volta ? this.refazer : this.pilha, para = volta ? this.pilha : this.refazer;
      if (!de.length) return;
      para.push(JSON.stringify(this.doc));
      this.doc = JSON.parse(de.pop());
      if (this.sel.cap != null && this.sel.cap >= this.doc.capitulos.length) this.sel = { vista: 'mapa' };
      this.render();
      E.aviso(volta ? '↷ Refeito' : '↶ Desfeito');
    },
    tecla(e) {
      if (!E.ativa || E.ativa.id !== 'historia' || document.querySelector('.es-modal-fundo')) return;
      const emCampo = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z' && !emCampo) { e.preventDefault(); this.desfazer(e.shiftKey); return; }
      if (ctrl && e.key.toLowerCase() === 'y' && !emCampo) { e.preventDefault(); this.desfazer(true); return; }
      if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); this.salvar(); return; }
      if (emCampo || this.sel.vista !== 'cena') return;
      const l = this.eventos(); if (!l) return;
      const i = this.sel.ev;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this.escolherEv(Math.max(0, Math.min(l.length - 1, (i == null ? -1 : i) + (e.key === 'ArrowDown' ? 1 : -1)))); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && i != null) { e.preventDefault(); this.apagarEv(i); }
      else if (ctrl && e.key.toLowerCase() === 'd' && i != null) { e.preventDefault(); this.duplicarEv(i); }
    },
    // ---------------------------------------------------------------- seleção
    escolher(sel) { this.sel = sel; E.rascunho.gravar('hist2_sel', sel); this.render(); },
    cap() { return this.sel.cap != null ? this.doc.capitulos[this.sel.cap] : null; },
    eventos() { const c = this.cap(); return c && this.sel.cena ? (c[this.sel.cena] = c[this.sel.cena] || []) : null; },
    // ---------------------------------------------------------------- problemas
    problemas(c) {
      const p = [];
      const elenco = new Set(Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)));
      if (!c.batalha || !FF.Assets.listaBatalhas().includes(c.batalha)) p.push({ onde: 'batalha', txt: 'A batalha "' + (c.batalha || '—') + '" não existe.' });
      ['antes', 'depois'].forEach(k => {
        const l = c[k] || [];
        const marc = new Set(l.filter(x => x.tipo === 'marcador').map(x => x.nome));
        l.forEach((ev, i) => {
          const t = D.tipo(ev);
          if ((t === 'fala' || t === 'entra' || t === 'expr') && ev.quem && !elenco.has(ev.quem)) p.push({ onde: k, i, txt: '"' + ev.quem + '" não está no Elenco.' });
          if (t === 'fala' && !(ev.texto || '').trim()) p.push({ onde: k, i, txt: 'Fala sem texto.' });
          if (t === 'ir' && !marc.has(ev.marcador)) p.push({ onde: k, i, txt: 'Marcador "' + (ev.marcador || '—') + '" não existe nesta cena.' });
          if (t === 'escolha') (ev.opcoes || []).forEach(o => { if (o.ir && !marc.has(o.ir)) p.push({ onde: k, i, txt: 'Opção leva a um marcador que não existe ("' + o.ir + '").' }); });
        });
      });
      // (15/12) a Ilha do Mestre abre no marcador "ilha_mestre" do capítulo 1: sem ele o mapa some sem aviso
      if (c.id === 1 && c.batalha === 'ilha_raditz' && !(c.antes || []).some(x => x.tipo === 'marcador' && x.nome === 'ilha_mestre')) {
        p.push({ onde: 'antes', txt: 'Falta o marcador "ilha_mestre": é nele que o mapa da Ilha do Mestre abre. Sem ele o jogo pula o mapa e a luta do lobo.' });
      }
      return p;
    },
    // ---------------------------------------------------------------- desenho geral
    render() {
      if (!this.doc) return;
      this.renderArvore(); this.renderBarra(); this.renderVista(); this.renderInsp(); this.renderRodape();
    },
    renderArvore() {
      const a = this.arvore; const top = a.scrollTop; a.innerHTML = '';
      const no = (txt, sel, nivel, extra) => {
        const b = E.botao('', () => this.escolher(sel), null, 'es-hist-no n' + nivel + (this.igual(sel) ? ' sel' : ''));
        b.innerHTML = ''; b.appendChild(document.createTextNode(txt));
        if (extra) { const s = el('span', 'es-hist-no-extra', extra); b.appendChild(s); }
        a.appendChild(b); return b;
      };
      no('🗺 ' + (this.doc.titulo || 'Saga'), { vista: 'mapa' }, 0);
      no('👥 Elenco', { vista: 'elenco' }, 0, String(Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)).length));
      this.doc.capitulos.forEach((c, i) => {
        const pr = this.problemas(c);
        const [num, nome] = String(c.titulo || ('Capítulo ' + (i + 1))).split(/\s+—\s+/);
        no('📘 ' + (nome ? (i + 1) + '. ' + nome : num), { vista: 'capitulo', cap: i }, 0, pr.length ? '⚠ ' + pr.length : '');
        no('💬 Antes da luta', { vista: 'cena', cap: i, cena: 'antes' }, 1, String((c.antes || []).length));
        no('⚔ ' + this.nomeBatalha(c.batalha), { vista: 'capitulo', cap: i, foco: 'batalha' }, 1);
        no('🏆 Depois da vitória', { vista: 'cena', cap: i, cena: 'depois' }, 1, String((c.depois || []).length));
      });
      a.scrollTop = top;
    },
    igual(s) { const t = this.sel; return t.vista === s.vista && (t.cap ?? null) === (s.cap ?? null) && (t.cena ?? null) === (s.cena ?? null) && (t.foco ?? null) === (s.foco ?? null); },
    nomeBatalha(id) {
      const ed = (FF.Edicoes.dados().batalhas || {})[id];
      const t = ed && ed.novo ? ed.def.titulo : (ed && ed.titulo) || ((window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {}).titulo;
      return (t || id || '—').replace(/^Saga \w+ — /, '');
    },
    renderBarra() {
      const b = this.barra; b.innerHTML = '';
      const t = el('b', 'es-bat-tit');
      const c = this.cap();
      t.textContent = (this.doc.titulo || 'História') + (c ? ' › ' + (c.titulo || '') : '') + (this.sel.cena ? ' › ' + (this.sel.cena === 'antes' ? 'Antes da luta' : 'Depois da vitória') : '') + (this.sujo() ? ' ●' : '');
      b.appendChild(t);
      const vistas = [['mapa', '🗺 Mapa'], ['elenco', '👥 Elenco']];
      const seg = el('div', 'es-seg');
      vistas.forEach(([v, n]) => { const x = E.botao(n, () => this.escolher({ vista: v }), null, this.sel.vista === v ? 'sel' : ''); seg.appendChild(x); });
      b.appendChild(seg);
      b.append(E.botao('↶', () => this.desfazer(), 'Desfazer (Ctrl+Z)'), E.botao('↷', () => this.desfazer(true), 'Refazer (Ctrl+Y)'));
      if (c) b.appendChild(E.botao('▶ Jogar capítulo', () => this.jogar(), 'Abre o jogo neste capítulo (com o que está salvo)'));
    },
    renderRodape() {
      const r = this.rodape; r.innerHTML = '';
      r.appendChild(E.botao('💾 Salvar no jogo', () => this.salvar(), 'Grava a história (Ctrl+S)', 'es-bt-ouro'));
      if (Object.keys(FF.Edicoes.dados().historia || {}).length) r.appendChild(E.botao('↺ Original', () => this.original(), 'Voltar à história original do jogo'));
      r.appendChild(E.botao('🕘', () => FF.EstudioHistorico && FF.EstudioHistorico.abrir(['historia'], { titulo: 'História', aoRestaurar: () => { this.doc = null; this.mostrar(); } }), 'Versões anteriores salvas da história'));
    },
    renderVista() {
      if (this.palco && this.sel.vista !== 'cena') { this.palco.destruir(); this.palco = null; }
      const v = this.vista; v.innerHTML = '';
      v.dataset.vista = this.sel.vista;
      if (this.sel.vista === 'mapa') return this.vistaMapa(v);
      if (this.sel.vista === 'elenco') return this.vistaElenco(v);
      if (this.sel.vista === 'capitulo') return this.vistaCapitulo(v);
      if (this.sel.vista === 'cena') return this.vistaCena(v);
    },
    // ---------------------------------------------------------------- 🗺 mapa
    vistaMapa(v) {
      v.appendChild(el('p', 'es-dica', 'A saga em sequência: cada capítulo tem a cena de antes, a batalha e a cena depois da vitória. Arraste um cartão para mudar a ordem; clique numa parte para abrir.'));
      const trilho = el('div', 'es-hist-mapa');
      this.doc.capitulos.forEach((c, i) => {
        const k = el('div', 'es-hist-cartao'); k.dataset.cap = i; k.draggable = true;
        const pr = this.problemas(c);
        const [num, nome] = String(c.titulo || ('Capítulo ' + (i + 1))).split(/\s+—\s+/);
        const cab = el('div', 'es-hist-cartao-cab'); cab.innerHTML = '<b></b><span></span>';
        cab.firstChild.textContent = num; cab.lastChild.textContent = nome || '';
        if (pr.length) { const w = el('i', 'es-hist-aviso', '⚠ ' + pr.length); w.title = pr.map(x => x.txt).join('\n'); cab.appendChild(w); }
        cab.onclick = () => this.escolher({ vista: 'capitulo', cap: i });
        const parte = (ic, txt, sub, sel) => { const p = E.botao('', () => this.escolher(sel), null, 'es-hist-parte'); p.innerHTML = '<span class="ic"></span><span class="t"></span><small></small>'; p.children[0].textContent = ic; p.children[1].textContent = txt; p.children[2].textContent = sub; return p; };
        const bat = parte('⚔', this.nomeBatalha(c.batalha), '', { vista: 'capitulo', cap: i, foco: 'batalha' });
        const cv = document.createElement('canvas'); cv.width = 220; cv.height = 70; cv.className = 'es-hist-mini';
        bat.appendChild(cv); this.miniBatalha(cv, c.batalha);
        k.append(cab,
          parte('💬', 'Antes da luta', (c.antes || []).length + ' eventos', { vista: 'cena', cap: i, cena: 'antes' }),
          bat,
          parte('🏆', 'Depois da vitória', (c.depois || []).length + ' eventos', { vista: 'cena', cap: i, cena: 'depois' }));
        k.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', 'cap:' + i); k.classList.add('arrastando'); });
        k.addEventListener('dragend', () => k.classList.remove('arrastando'));
        k.addEventListener('dragover', (e) => { e.preventDefault(); k.classList.add('alvo'); });
        k.addEventListener('dragleave', () => k.classList.remove('alvo'));
        k.addEventListener('drop', (e) => {
          e.preventDefault(); k.classList.remove('alvo');
          const m = /^cap:(\d+)$/.exec(e.dataTransfer.getData('text/plain')); if (!m) return;
          const de = +m[1]; if (de === i) return;
          this.antes();
          const l = this.doc.capitulos; l.splice(i, 0, l.splice(de, 1)[0]); this.renumerar();
          this.mudou({ vista: true });
        });
        trilho.appendChild(k);
        if (i < this.doc.capitulos.length - 1) trilho.appendChild(el('div', 'es-hist-seta', '➜'));
      });
      const novo = E.botao('＋\nNovo capítulo', () => this.novoCap(), null, 'es-hist-cartao novo');
      trilho.appendChild(novo);
      v.appendChild(trilho);
    },
    // mini prévia de uma batalha: rostos dos heróis × inimigos
    async miniBatalha(cv, id) {
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#141826'; ctx.fillRect(0, 0, cv.width, cv.height);
      const def = await FF.Assets.loadJSON('data/battles/' + id + '.json').catch(() => null);
      if (!def) { ctx.fillStyle = '#ff8080'; ctx.font = '13px system-ui'; ctx.fillText('batalha não encontrada', 10, 40); return; }
      await FF.Assets.loadSprite('retratos').catch(() => null);
      const lado = async (ids, x0, dir) => {
        for (let k = 0; k < ids.length; k++) {
          const d = await FF.Assets.loadCharacter(ids[k]).catch(() => null); if (!d) continue;
          await FF.Assets.loadSprite(d.formas[d.formaInicial] ? d.formas[d.formaInicial].sprite : Object.values(d.formas)[0].sprite).catch(() => null);
          try { FF.Retrato.desenhar(ctx, d, FF.Fighter.formaInicial ? FF.Fighter.formaInicial(d) : d.formaInicial, 'retrato', x0 + dir * k * 34, 8, 32, 46, { espelhar: dir < 0 }); } catch (e) { /* nada */ }
        }
      };
      await lado(def.herois || [], 6, 1);
      await lado(def.inimigos || [], cv.width - 38, -1);
      ctx.fillStyle = '#ffd84a'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('VS', cv.width / 2, 38); ctx.textAlign = 'left';
    },
    // ---------------------------------------------------------------- 📘 capítulo
    vistaCapitulo(v) {
      const c = this.cap(); if (!c) return;
      const i = this.sel.cap;
      const box = el('div', 'es-hist-capitulo');
      const h = el('h3', '', c.titulo || ''); box.appendChild(h);
      const fluxo = el('div', 'es-hist-fluxo');
      const bloco = (ic, tit, desc, abrir, cls) => {
        const b = el('div', 'es-hist-bloco ' + (cls || ''));
        b.appendChild(el('div', 'es-hist-bloco-ic', ic));
        const t = el('div', 'es-hist-bloco-t'); t.appendChild(el('b', '', tit)); t.appendChild(el('span', '', desc)); b.appendChild(t);
        b.appendChild(E.botao(abrir[0], abrir[1]));
        return b;
      };
      const resumo = (l) => { const f = (l || []).filter(x => D.tipo(x) === 'fala' || D.tipo(x) === 'narra'); return (l || []).length + ' eventos · ' + f.length + ' falas' + (f[0] ? ' — "' + String(f[0].texto || '').slice(0, 60) + '…"' : ''); };
      fluxo.append(
        bloco('💬', 'Antes da luta', resumo(c.antes), ['🎬 Abrir cena', () => this.escolher({ vista: 'cena', cap: i, cena: 'antes' })]),
        el('div', 'es-hist-seta v', '⬇'),
        bloco('⚔', this.nomeBatalha(c.batalha), c.batalha || '—', ['⚔ Abrir na aba Batalhas', () => E.abrir('batalhas').then(() => E.Batalhas && E.Batalhas.abrirId(c.batalha))], 'bat' + (this.sel.foco === 'batalha' ? ' foco' : '')),
        el('div', 'es-hist-seta v', '⬇'),
        bloco('🏆', 'Depois da vitória', resumo(c.depois), ['🎬 Abrir cena', () => this.escolher({ vista: 'cena', cap: i, cena: 'depois' })]),
        el('div', 'es-hist-seta v', '⬇'),
        el('div', 'es-hist-prox', i < this.doc.capitulos.length - 1 ? '➜ ' + (this.doc.capitulos[i + 1].titulo || 'próximo capítulo') : '🏁 Fim da saga'));
      box.appendChild(fluxo);
      const cv = document.createElement('canvas'); cv.width = 440; cv.height = 70; cv.className = 'es-hist-mini grande';
      fluxo.querySelector('.bat').appendChild(cv); this.miniBatalha(cv, c.batalha);
      const pr = this.problemas(c);
      if (pr.length) {
        const ul = el('ul', 'es-hist-problemas');
        pr.forEach(p => { const li = el('li', '', '⚠ ' + (p.onde === 'antes' ? 'Antes: ' : p.onde === 'depois' ? 'Depois: ' : '') + p.txt); if (p.i != null) { li.classList.add('link'); li.onclick = () => { this.sel = { vista: 'cena', cap: i, cena: p.onde, ev: p.i }; this.render(); }; } ul.appendChild(li); });
        box.appendChild(ul);
      }
      v.appendChild(box);
    },
    // ---------------------------------------------------------------- 🎬 cena
    vistaCena(v) {
      const l = this.eventos(); if (!l) return;
      // prévia (o tocador do jogo)
      const prev = el('div', 'es-hist-prev');
      const tela = el('div', 'es-hist-tela');
      prev.appendChild(tela);
      const barraP = el('div', 'es-barra es-hist-prev-barra');
      this.btTocar = E.botao('▶ Tocar daqui', () => this.tocar(this.sel.ev || 0), 'Toca a cena com som e tempo de verdade a partir do evento escolhido (Esc para)', 'es-bt-ouro');
      barraP.append(this.btTocar, E.botao('⏮ Do começo', () => this.tocar(0), 'Toca a cena inteira'), E.botao('⏹', () => this.parar(), 'Parar'));
      barraP.appendChild(el('span', 'es-dica', 'Clique num evento para ver a cena naquele ponto.'));
      prev.appendChild(barraP);
      if (this.palco) this.palco.destruir();
      const alvo = el('div', ''); tela.appendChild(alvo);   // o tocador vira .ff-dlg (absoluto, cobre a tela 16:9)
      this.palco = D.criar(alvo, this.doc, {});
      // linha do tempo
      const lt = el('div', 'es-hist-linha');
      const pal = el('div', 'es-hist-paleta');
      PALETA.forEach(t => { const b = E.botao(D.TIPOS[t].ic + ' ' + D.TIPOS[t].nome, () => this.inserir(t), 'Inserir depois do evento escolhido', 'es-hist-pal'); b.style.setProperty('--cor', COR_TIPO[t]); pal.appendChild(b); });
      this.lista = el('div', 'es-rolar es-hist-eventos');
      lt.append(pal, this.lista);
      v.append(prev, lt);
      this.renderEventos();
      this.mostrarNoPalco();
    },
    resumoEv(ev) {
      const t = D.tipo(ev), N = this.doc.nomes, nm = (q) => (N[q] != null && N[q] !== '' ? N[q] : q) || '—';
      const lado = { esq: 'à esquerda', meio: 'no meio', dir: 'à direita' };
      switch (t) {
        case 'entra': return nm(ev.quem) + ' entra ' + (lado[ev.lado] || 'no lado dele') + (ev.expr ? ' (' + ev.expr + ')' : '');
        case 'sai': return ev.quem ? nm(ev.quem) + ' sai' : 'Todos saem de cena';
        case 'expr': return nm(ev.quem) + ' → ' + (ev.expr || 'normal');
        case 'fundo': return ev.cor ? 'Fundo de cor ' + ev.cor : ev.cen != null && ev.cen !== '' ? 'Cenário nº ' + (+ev.cen + 1) : 'Fundo padrão';
        case 'musica': return ev.id ? '♪ ' + String(ev.id).split('/').pop() : 'Parar a música';
        case 'som': return ev.id ? String(ev.id).split('/').pop() : '(escolha o som)';
        case 'esperar': return (ev.s || 1) + ' s';
        case 'tremer': return (ev.s || 0.5) + ' s, força ' + (ev.forca || 10);
        case 'flash': return 'cor ' + (ev.cor || '#fff');
        case 'titulo': return '"' + (ev.texto || '') + '"';
        case 'escolha': return (ev.pergunta ? ev.pergunta + ' — ' : '') + (ev.opcoes || []).map(o => o.texto + (o.ir ? ' → 📍' + o.ir : '')).join(' | ');
        case 'marcador': return ev.nome || '(sem nome)';
        case 'ir': return '→ 📍 ' + (ev.marcador || '?');
        case 'fim': return 'A cena termina aqui';
      }
      return '';
    },
    renderEventos() {
      const l = this.eventos(), box = this.lista; if (!l || !box) return;
      const top = box.scrollTop; box.innerHTML = '';
      const pr = this.problemas(this.cap()).filter(p => p.onde === this.sel.cena);
      if (!l.length) box.appendChild(el('p', 'es-vazio', 'Cena vazia. Use os botões acima para pôr falas, entradas, fundo, música…'));
      l.forEach((ev, i) => {
        const t = D.tipo(ev);
        const row = el('div', 'es-hist-ev t-' + t + (i === this.sel.ev ? ' sel' : ''));
        row.style.setProperty('--cor', COR_TIPO[t]); row.dataset.i = i; row.draggable = true;
        const alca = el('span', 'es-hist-alca', '⋮⋮'); alca.title = 'Arraste para mudar a ordem';
        const num = el('span', 'es-hist-num', String(i + 1));
        const ic = el('span', 'es-hist-ic', D.TIPOS[t].ic); ic.title = D.TIPOS[t].nome;
        row.append(alca, num, ic);
        if (t === 'fala' || t === 'narra') {
          if (t === 'fala') {
            const rosto = document.createElement('canvas'); rosto.width = 40; rosto.height = 40; rosto.className = 'es-hist-rosto';
            this.desenharRosto(rosto, ev.quem); row.appendChild(rosto);
            const s = this.selQuem(ev.quem, (q) => { this.antes(); ev.quem = q; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); });
            s.className = 'es-hist-quem'; row.appendChild(s);
          } else row.appendChild(el('span', 'es-hist-quem narra', 'Narrador'));
          const tx = document.createElement('textarea'); tx.className = 'es-hist-texto'; tx.rows = 1; tx.value = ev.texto || ''; tx.placeholder = t === 'fala' ? 'O que ele fala…' : 'Texto do narrador…';
          const ajustar = () => { tx.style.height = 'auto'; tx.style.height = Math.min(140, tx.scrollHeight) + 'px'; };
          tx.addEventListener('focus', () => { if (this.sel.ev !== i) this.escolherEv(i, true); tx._snap = JSON.stringify(this.doc); tx._antes = tx.value; });
          tx.addEventListener('input', () => { ajustar(); ev.texto = tx.value; this.mostrarNoPalco(); });
          tx.addEventListener('change', () => { if (tx._antes !== tx.value && tx._snap) { this.pilha.push(tx._snap); this.refazer = []; tx._snap = JSON.stringify(this.doc); tx._antes = tx.value; } this.mudou({ insp: true }); });
          row.appendChild(tx); requestAnimationFrame(ajustar);
        } else {
          row.appendChild(el('span', 'es-hist-tipo', D.TIPOS[t].nome));
          row.appendChild(el('span', 'es-hist-res', this.resumoEv(ev)));
        }
        const p = pr.find(x => x.i === i);
        if (p) { const w = el('span', 'es-hist-aviso', '⚠'); w.title = p.txt; row.appendChild(w); }
        const acoes = el('span', 'es-hist-acoes');
        acoes.append(E.botao('⧉', (e) => { e.stopPropagation(); this.duplicarEv(i); }, 'Duplicar (Ctrl+D)'), E.botao('🗑', (e) => { e.stopPropagation(); this.apagarEv(i); }, 'Apagar (Delete)'));
        row.appendChild(acoes);
        row.addEventListener('click', (e) => { if (e.target.closest('textarea,select,button')) return; this.escolherEv(i); });
        row.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('textarea')) { e.preventDefault(); return; } e.dataTransfer.setData('text/plain', 'ev:' + i); row.classList.add('arrastando'); });
        row.addEventListener('dragend', () => row.classList.remove('arrastando'));
        row.addEventListener('dragover', (e) => { e.preventDefault(); const r = row.getBoundingClientRect(); row.classList.toggle('alvo-cima', e.clientY < r.top + r.height / 2); row.classList.toggle('alvo-baixo', e.clientY >= r.top + r.height / 2); });
        row.addEventListener('dragleave', () => row.classList.remove('alvo-cima', 'alvo-baixo'));
        row.addEventListener('drop', (e) => {
          e.preventDefault();
          const baixo = row.classList.contains('alvo-baixo'); row.classList.remove('alvo-cima', 'alvo-baixo');
          const m = /^ev:(\d+)$/.exec(e.dataTransfer.getData('text/plain')); if (!m) return;
          this.moverEv(+m[1], i + (baixo ? 1 : 0));
        });
        box.appendChild(row);
      });
      box.scrollTop = top;
    },
    selQuem(valor, mudar, comTodos) {
      const s = document.createElement('select');
      const ops = Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)).filter(k => k !== 'narrador').map(k => [k, this.doc.nomes[k] || k]);
      if (comTodos) ops.unshift(['', '— todos —']);
      if (valor && !ops.some(o => o[0] === valor)) ops.push([valor, valor + ' (fora do Elenco)']);
      ops.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; s.appendChild(o); });
      s.value = valor || '';
      s.onchange = () => mudar(s.value || undefined);
      return s;
    },
    async desenharRosto(cv, quem) {
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#1b1f2e'; ctx.fillRect(0, 0, cv.width, cv.height);
      if (!quem) return;
      const def = FF.Dialogo._defs[quem];
      if (def && FF.Assets.sprites.retratos) { try { FF.Retrato.desenhar(ctx, def, FF.Fighter.formaInicial ? FF.Fighter.formaInicial(def) : def.formaInicial, 'retrato', 0, 0, cv.width, cv.height, { fundo: false }); return; } catch (e) { /* sprite */ } }
      const sid = this.doc.retratos[quem];
      if (!sid) { ctx.fillStyle = '#7a8098'; ctx.font = (cv.width * 0.5) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('?', cv.width / 2, cv.height * 0.7); return; }
      const set = FF.Assets.sprites[sid] || await FF.Assets.loadSprite(sid).catch(() => null);
      if (!set) return;
      const a = set.anim('parado') || set.anim('Parado') || set.anim(Object.keys(set.def.anims)[0]), f = a && a.frames[0];
      if (f) FF.drawFrame(ctx, set, f, cv.width / 2, cv.height * 1.45, Math.min(cv.width / f[3], cv.height / f[4]) * 1.7, false, {});
    },
    escolherEv(i, semFoco) {
      this.sel.ev = i; E.rascunho.gravar('hist2_sel', this.sel);
      if (this.lista) {
        this.lista.querySelectorAll('.es-hist-ev').forEach(r => r.classList.toggle('sel', +r.dataset.i === i));
        const r = this.lista.querySelector('.es-hist-ev[data-i="' + i + '"]'); if (r && !semFoco) r.scrollIntoView({ block: 'nearest' });
      }
      this.renderInsp(); this.mostrarNoPalco();
    },
    mostrarNoPalco() {
      if (!this.palco || this.tocando) return;
      const l = this.eventos() || [];
      D.preparar(l, this.doc).then(() => { if (this.palco && !this.tocando) this.palco.estadoEm(l, Math.min(this.sel.ev == null ? 0 : this.sel.ev, Math.max(0, l.length - 1))); });
    },
    async tocar(de) {
      if (!this.palco) return;
      this.tocando = true;
      this.btTocar && this.btTocar.classList.add('tocando');
      try { await this.palco.tocar(this.eventos() || [], { de, aoEvento: (i) => { if (this.lista) this.lista.querySelectorAll('.es-hist-ev').forEach(r => r.classList.toggle('tocando', +r.dataset.i === i)); } }); }
      finally {
        this.tocando = false;
        if (FF.Audio && FF.Audio.music) FF.Audio.music(null);
        if (this.lista) this.lista.querySelectorAll('.tocando').forEach(r => r.classList.remove('tocando'));
        this.btTocar && this.btTocar.classList.remove('tocando');
        this.mostrarNoPalco();
      }
    },
    parar() { if (this.palco && this.palco.cancelar) this.palco.cancelar(); },
    novoEv(t) {
      const l = this.eventos() || [];
      const ultFala = [...l].reverse().find(x => D.tipo(x) === 'fala');
      const q = ultFala ? ultFala.quem : Object.keys(this.doc.nomes).find(k => k !== 'narrador');
      switch (t) {
        case 'fala': return { quem: q, texto: '' };
        case 'narra': return { tipo: 'narra', texto: '' };
        case 'entra': return { tipo: 'entra', quem: q, lado: 'esq' };
        case 'sai': return { tipo: 'sai', quem: q };
        case 'expr': return { tipo: 'expr', quem: q, expr: '' };
        case 'fundo': return { tipo: 'fundo', cen: 0 };
        case 'musica': return { tipo: 'musica', id: '' };
        case 'som': return { tipo: 'som', id: '' };
        case 'esperar': return { tipo: 'esperar', s: 1 };
        case 'tremer': return { tipo: 'tremer', s: 0.5, forca: 12 };
        case 'flash': return { tipo: 'flash', cor: '#ffffff' };
        case 'titulo': return { tipo: 'titulo', texto: 'Enquanto isso…', s: 2 };
        case 'escolha': return { tipo: 'escolha', pergunta: 'O que fazer?', opcoes: [{ texto: 'Lutar', ir: '' }, { texto: 'Conversar', ir: '' }] };
        case 'marcador': { let n = 1; while (l.some(x => x.tipo === 'marcador' && x.nome === 'parte' + n)) n++; return { tipo: 'marcador', nome: 'parte' + n }; }
        case 'ir': return { tipo: 'ir', marcador: (l.find(x => x.tipo === 'marcador') || {}).nome || '' };
        case 'fim': return { tipo: 'fim' };
      }
    },
    inserir(t) {
      const l = this.eventos(); if (!l) return;
      this.antes();
      const i = this.sel.ev == null ? l.length : this.sel.ev + 1;
      l.splice(i, 0, this.novoEv(t));
      this.sel.ev = i;
      this.mudou(); this.renderEventos(); this.renderInsp(); this.mostrarNoPalco();
      const tx = this.lista.querySelector('.es-hist-ev[data-i="' + i + '"] textarea'); if (tx) tx.focus();
    },
    apagarEv(i) { const l = this.eventos(); this.antes(); l.splice(i, 1); this.sel.ev = l.length ? Math.min(i, l.length - 1) : null; this.mudou(); this.renderEventos(); this.renderInsp(); this.mostrarNoPalco(); },
    duplicarEv(i) { const l = this.eventos(); this.antes(); l.splice(i + 1, 0, copia(l[i])); this.sel.ev = i + 1; this.mudou(); this.renderEventos(); this.renderInsp(); this.mostrarNoPalco(); },
    moverEv(de, para) {
      const l = this.eventos(); if (de === para || de + 1 === para) return;
      this.antes();
      const x = l.splice(de, 1)[0]; if (para > de) para--; l.splice(para, 0, x);
      this.sel.ev = para; this.mudou(); this.renderEventos(); this.renderInsp(); this.mostrarNoPalco();
    },
    // ---------------------------------------------------------------- 👥 elenco
    vistaElenco(v) {
      v.appendChild(el('p', 'es-dica', 'Quem aparece na história. O id é o mesmo do personagem do jogo quando existe (assim o rosto da caixa de fala vem do retrato do jogo). O sprite dá o corpo inteiro na cena e as expressões (cada animação dele é uma expressão).'));
      const barra = el('div', 'es-barra');
      barra.append(E.botao('＋ Personagem do jogo', () => this.addDoJogo(), 'Põe no elenco um personagem do jogo'), E.botao('＋ Outro (nome livre)', () => this.addLivre(), 'Narrador, figurante, alguém sem ficha no jogo'));
      v.appendChild(barra);
      const grade = el('div', 'es-hist-elenco');
      Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)).forEach(id => {
        const k = el('div', 'es-hist-pers' + (this.sel.pers === id ? ' sel' : ''));
        const cv = document.createElement('canvas'); cv.width = 120; cv.height = 120;
        this.desenharCorpo(cv, id);
        const nome = el('b', '', this.doc.nomes[id] || id); if (this.doc.cores[id]) nome.style.color = this.doc.cores[id];
        k.append(cv, nome, el('code', '', id));
        const usos = this.doc.capitulos.reduce((n, c) => n + (c.antes || []).concat(c.depois || []).filter(x => x.quem === id).length, 0);
        k.appendChild(el('small', '', usos + ' falas/eventos'));
        k.onclick = () => { this.sel = { vista: 'elenco', pers: id }; this.renderVista(); this.renderInsp(); };
        grade.appendChild(k);
      });
      v.appendChild(grade);
    },
    async desenharCorpo(cv, id) {
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#141826'; ctx.fillRect(0, 0, cv.width, cv.height);
      const sid = this.doc.retratos[id];
      if (!sid) { ctx.fillStyle = '#7a8098'; ctx.font = '40px system-ui'; ctx.textAlign = 'center'; ctx.fillText(id === 'narrador' ? '📜' : '?', 60, 76); return; }
      const set = await FF.Assets.loadSprite(sid).catch(() => null); if (!set) return;
      const a = set.anim('parado') || set.anim('Parado') || set.anim(Object.keys(set.def.anims)[0]), f = a && a.frames[0];
      if (f) FF.drawFrame(ctx, set, f, 60, 112, Math.min(100 / f[4], 100 / f[3]) * (set.def.escala || 1), false, {});
    },
    async addDoJogo() {
      const ids = FF.Assets.listaPersonagens().filter(id => !(id in this.doc.nomes) && !(id in this.doc.retratos));
      const defs = await Promise.all(ids.map(id => FF.Assets.loadCharacter(id).catch(() => null)));
      const c = el('div', 'es-hist-escolher');
      const m = E.modal('＋ Personagem do jogo', c);
      ids.forEach((id, k) => {
        const d = defs[k]; if (!d) return;
        const b = E.botao(d.nome || id, () => {
          this.antes();
          const f = d.formas[d.formaInicial] || Object.values(d.formas)[0];
          this.doc.nomes[id] = d.nome || id; this.doc.retratos[id] = f.sprite;
          FF.Dialogo._defs[id] = d;
          m.fechar(); this.sel = { vista: 'elenco', pers: id }; this.mudou({ vista: true, insp: true });
        });
        c.appendChild(b);
      });
      if (!c.children.length) c.appendChild(el('p', 'es-vazio', 'Todos os personagens do jogo já estão no elenco.'));
    },
    async addLivre() {
      const nome = await E.pedirTexto('＋ Personagem', 'Nome (ex.: Bulma, Mestre Kame)', '');
      if (!nome) return;
      let id = E.idSeguro(nome), n = 2; while (id in this.doc.nomes) id = E.idSeguro(nome) + n++;
      this.antes(); this.doc.nomes[id] = nome; this.doc.retratos[id] = null;
      this.sel = { vista: 'elenco', pers: id }; this.mudou({ vista: true, insp: true });
    },
    // ---------------------------------------------------------------- inspetor
    renderInsp() {
      const g = this.insp; const top = g.scrollTop; g.innerHTML = '';
      const s = this.sel;
      if (s.vista === 'cena' && s.ev != null && this.eventos() && this.eventos()[s.ev]) { this.inspNome.textContent = 'Evento'; this.inspEvento(g, this.eventos()[s.ev]); }
      else if (s.vista === 'elenco' && s.pers) { this.inspNome.textContent = 'Personagem'; this.inspPers(g, s.pers); }
      else if (s.cap != null && this.cap()) { this.inspNome.textContent = 'Capítulo'; this.inspCap(g, this.cap()); }
      else { this.inspNome.textContent = 'Saga'; this.inspSaga(g); }
      g.scrollTop = top;
    },
    campo(pai, tipo, rot, valor, mudar, opts) {
      const c = E.campo(tipo, rot, valor, (v, ao) => { if (!ao) this.antes(); mudar(v); this.mudou(); if (this.sel.vista === 'cena') { this.renderEventos(); this.mostrarNoPalco(); } }, opts);
      pai.appendChild(c); return c;
    },
    inspSaga(g) {
      const s = secao('📖 Saga'); g.appendChild(s);
      this.campo(s, 'texto', 'Título', this.doc.titulo, (v) => { this.doc.titulo = v || ''; });
      const est = secao('📊 Resumo'); g.appendChild(est);
      const n = this.doc.capitulos.length, ev = this.doc.capitulos.reduce((a, c) => a + (c.antes || []).length + (c.depois || []).length, 0);
      est.appendChild(el('p', 'es-dica', n + ' capítulos · ' + ev + ' eventos · ' + this.doc.capitulos.reduce((a, c) => a + this.problemas(c).length, 0) + ' problema(s)'));
    },
    inspCap(g, c) {
      const s = secao('📘 Capítulo ' + (this.sel.cap + 1)); g.appendChild(s);
      this.campo(s, 'texto', 'Título', c.titulo, (v) => { c.titulo = v || ''; });
      const ops = FF.Assets.listaBatalhas().map(id => [id, this.nomeBatalha(id) + ' (' + id + ')']);
      this.campo(s, 'select', 'Batalha', c.batalha, (v) => { c.batalha = v; this.renderVista(); }, { lista: ops });
      const ac = secao('Ações'); g.appendChild(ac);
      ac.append(
        E.botao('↑ Antes', () => this.moverCap(-1), 'Mover para antes'), E.botao('↓ Depois', () => this.moverCap(1), 'Mover para depois'),
        E.botao('⧉ Duplicar', () => { this.antes(); this.doc.capitulos.splice(this.sel.cap + 1, 0, copia(c)); this.renumerar(); this.sel = { vista: 'capitulo', cap: this.sel.cap + 1 }; this.render(); }),
        E.botao('🗑 Apagar capítulo', () => this.apagarCap(), null, 'es-bt-perigo'));
    },
    inspPers(g, id) {
      const d = this.doc;
      const s = secao('👤 ' + (d.nomes[id] || id)); g.appendChild(s);
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 160; cv.className = 'es-hist-pers-grande'; s.appendChild(cv); this.desenharCorpo(cv, id);
      this.campo(s, 'texto', 'Nome na caixa', d.nomes[id], (v) => { d.nomes[id] = v || ''; this.renderVista(); });
      this.campo(s, 'cor', 'Cor do nome', d.cores[id] || '#ffd84a', (v) => { if (!v || v === '#ffd84a') delete d.cores[id]; else d.cores[id] = v; this.renderVista(); });
      const ld = el('div', 'es-campo'); ld.appendChild(el('span', 'es-rot', 'Lado padrão'));
      const seg = el('div', 'es-seg');
      [['esq', '⬅ Esquerda'], ['meio', 'Meio'], ['dir', 'Direita ➡']].forEach(([v, n]) => seg.appendChild(E.botao(n, () => { this.antes(); if ((FF.Dialogo.HEROIS_ESQ.includes(id) ? 'esq' : 'dir') === v) delete d.lados[id]; else d.lados[id] = v; this.mudou({ insp: true }); }, null, ((d.lados[id] || (FF.Dialogo.HEROIS_ESQ.includes(id) ? 'esq' : 'dir')) === v) ? 'sel' : '')));
      ld.appendChild(seg); s.appendChild(ld);
      const sp = secao('🖼 Sprite e expressões'); g.appendChild(sp);
      const linha = el('div', 'es-campo'); linha.appendChild(el('span', 'es-rot', 'Sprite'));
      linha.appendChild(E.botao(d.retratos[id] ? '🖼 ' + d.retratos[id] : '🖼 Escolher sprite', () => E.escolherSprite({ titulo: 'Sprite de ' + (d.nomes[id] || id), inicio: d.retratos[id] || 'cat:personagens', atual: d.retratos[id] ? { sprite: d.retratos[id] } : null, aoEscolher: (anim, sid) => { this.antes(); d.retratos[id] = sid; this.mudou({ vista: true, insp: true }); } })));
      if (d.retratos[id]) linha.appendChild(E.botao('✕', () => { this.antes(); d.retratos[id] = null; this.mudou({ vista: true, insp: true }); }, 'Sem sprite'));
      sp.appendChild(linha);
      if (d.retratos[id]) this.gradeExpr(sp, id, null, null);
      const pe = secao('Ações'); g.appendChild(pe);
      pe.appendChild(E.botao('🗑 Tirar do elenco', async () => {
        if (!(await E.confirmar('Tirar do elenco', 'Tirar "' + (d.nomes[id] || id) + '" do elenco? As falas dele continuam, mas ficam marcadas com ⚠.', 'Tirar', true))) return;
        this.antes(); delete d.nomes[id]; delete d.retratos[id]; delete d.cores[id]; delete d.lados[id]; this.sel = { vista: 'elenco' }; this.mudou({ vista: true, insp: true });
      }, null, 'es-bt-perigo'));
    },
    // grade de expressões (animações do sprite do retrato), com prévia; escolher chama mudar(nome)
    gradeExpr(pai, quem, atual, mudar) {
      const sid = this.doc.retratos[quem];
      if (!sid) { pai.appendChild(el('p', 'es-dica', 'Sem sprite no Elenco: escolha um em 👥 Elenco para ter expressões.')); return; }
      const grade = el('div', 'es-hist-expr');
      pai.appendChild(grade);
      FF.Assets.loadSprite(sid).then(set => {
        const nomes = Object.keys(set.def.anims);
        const add = (nome, rot) => {
          const b = E.botao('', () => mudar && mudar(nome), mudar ? 'Usar esta expressão' : nome, 'es-hist-expr-it' + ((atual || '') === (nome || '') && mudar ? ' sel' : ''));
          const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
          const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
          const a = nome ? set.anim(nome) : (set.anim('parado') || set.anim('Parado') || set.anim(nomes[0])), f = a && a.frames[Math.floor(a.frames.length / 2)];
          if (f) FF.drawFrame(ctx, set, f, 32, 60, Math.min(56 / f[4], 56 / f[3]), false, {});
          b.append(cv, el('span', '', rot || nome));
          grade.appendChild(b);
        };
        if (mudar) add('', 'normal');
        nomes.slice(0, 80).forEach(n => add(n));
      }).catch(() => grade.appendChild(el('p', 'es-dica', 'Não consegui abrir o sprite ' + sid + '.')));
    },
    inspEvento(g, ev) {
      const t = D.tipo(ev);
      const s = secao(D.TIPOS[t].ic + ' ' + D.TIPOS[t].nome); g.appendChild(s);
      const quem = (rot, comTodos) => { const c = el('div', 'es-campo'); c.appendChild(el('span', 'es-rot', rot || 'Quem')); c.appendChild(this.selQuem(ev.quem, (q) => { this.antes(); ev.quem = q; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }, comTodos)); s.appendChild(c); };
      const expr = () => { const sx = secao('🙂 Expressão'); g.appendChild(sx); this.gradeExpr(sx, ev.quem, ev.expr, (n) => { this.antes(); if (n) ev.expr = n; else delete ev.expr; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }); };
      const lado = () => {
        const c = el('div', 'es-campo'); c.appendChild(el('span', 'es-rot', 'Lado'));
        const seg = el('div', 'es-seg');
        [['esq', '⬅ Esquerda'], ['meio', 'Meio'], ['dir', 'Direita ➡']].forEach(([v, n]) => seg.appendChild(E.botao(n, () => { this.antes(); ev.lado = v; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }, null, (ev.lado || '') === v ? 'sel' : '')));
        c.appendChild(seg); s.appendChild(c);
      };
      const som = (rot, chave) => {
        const c = el('div', 'es-campo'); c.appendChild(el('span', 'es-rot', rot));
        c.appendChild(E.botao(ev[chave] ? '🎧 ' + String(ev[chave]).split('/').pop() : '🎧 Escolher', () => E.escolherSom(ev[chave] || '', (v) => { this.antes(); ev[chave] = v; this.mudou({ insp: true }); this.renderEventos(); })));
        if (ev[chave]) { c.appendChild(E.botao('▶', () => FF.Audio.play(ev[chave]), 'Ouvir')); c.appendChild(E.botao('✕', () => { this.antes(); ev[chave] = chave === 'voz' ? undefined : ''; if (chave === 'voz') delete ev.voz; this.mudou({ insp: true }); this.renderEventos(); }, 'Tirar')); }
        s.appendChild(c);
      };
      switch (t) {
        case 'fala':
          quem('Quem fala');
          this.campo(s, 'area', 'Texto', ev.texto, (v) => { ev.texto = v || ''; }, { linhas: 4 });
          som('Voz (opcional)', 'voz');
          expr();
          break;
        case 'narra': this.campo(s, 'area', 'Texto', ev.texto, (v) => { ev.texto = v || ''; }, { linhas: 4 }); break;
        case 'entra': quem(); lado(); expr(); break;
        case 'sai': quem('Quem sai', true); break;
        case 'expr': quem(); expr(); break;
        case 'fundo': {
          const grade = el('div', 'es-hist-fundos');
          const opt = (cls, desenhar, ativo, fn, tit) => { const b = E.botao('', fn, tit, 'es-hist-fundo ' + cls + (ativo ? ' sel' : '')); const cv = document.createElement('canvas'); cv.width = 96; cv.height = 54; desenhar(cv.getContext('2d')); b.appendChild(cv); grade.appendChild(b); };
          opt('padrao', (c) => { const gr = c.createRadialGradient(48, 16, 4, 48, 16, 60); gr.addColorStop(0, '#46328c'); gr.addColorStop(1, '#05030f'); c.fillStyle = gr; c.fillRect(0, 0, 96, 54); }, ev.cen == null && !ev.cor, () => { this.antes(); delete ev.cen; delete ev.cor; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }, 'Fundo padrão');
          for (let k = 0; k < NCEN; k++) opt('', (c) => { if (!FF.Dialogo.desenharFundo(c, k, 0, 0, 96, 54)) FF.Dialogo.fundos().then(() => FF.Dialogo.desenharFundo(c, k, 0, 0, 96, 54)); }, +ev.cen === k && ev.cen !== '' && ev.cen != null && !ev.cor, () => { this.antes(); ev.cen = k; delete ev.cor; this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }, 'Cenário ' + (k + 1));
          s.appendChild(grade);
          this.campo(s, 'cor', 'Ou uma cor lisa', ev.cor || '#000000', (v) => { if (v) { ev.cor = v; delete ev.cen; } });
          break;
        }
        case 'musica': som('Música', 'id'); s.appendChild(el('p', 'es-dica', 'Sem música escolhida = para a música.')); break;
        case 'som': som('Som', 'id'); break;
        case 'esperar': this.campo(s, 'numero', 'Segundos', ev.s, (v) => { ev.s = v; }, { passo: 0.1, min: 0 }); break;
        case 'tremer': this.campo(s, 'numero', 'Segundos', ev.s, (v) => { ev.s = v; }, { passo: 0.1, min: 0 }); this.campo(s, 'numero', 'Força', ev.forca, (v) => { ev.forca = v; }, { min: 1 }); break;
        case 'flash': this.campo(s, 'cor', 'Cor', ev.cor || '#ffffff', (v) => { ev.cor = v; }); break;
        case 'titulo': this.campo(s, 'texto', 'Texto', ev.texto, (v) => { ev.texto = v || ''; }); this.campo(s, 'numero', 'Segundos na tela', ev.s, (v) => { ev.s = v; }, { passo: 0.1, min: 0.3 }); break;
        case 'marcador': this.campo(s, 'texto', 'Nome', ev.nome, (v) => { const ant = ev.nome; ev.nome = E.idSeguro(v || 'parte'); (this.eventos() || []).forEach(x => { if (x.tipo === 'ir' && x.marcador === ant) x.marcador = ev.nome; (x.opcoes || []).forEach(o => { if (o.ir === ant) o.ir = ev.nome; }); }); }); s.appendChild(el('p', 'es-dica', 'Um ponto da cena para onde "Ir para" e as opções de uma Escolha podem pular.')); break;
        case 'ir': this.campo(s, 'select', 'Pular para', ev.marcador, (v) => { ev.marcador = v; }, { lista: this.marcadores() }); break;
        case 'fim': s.appendChild(el('p', 'es-dica', 'A cena acaba aqui (útil depois de um desvio de uma Escolha).')); break;
        case 'escolha': {
          this.campo(s, 'texto', 'Pergunta', ev.pergunta, (v) => { ev.pergunta = v || undefined; });
          const os = secao('Opções'); g.appendChild(os);
          (ev.opcoes = ev.opcoes || []).forEach((o, k) => {
            const row = el('div', 'es-hist-opcao');
            const tx = document.createElement('input'); tx.value = o.texto || ''; tx.placeholder = 'Texto da opção';
            tx.onchange = () => { this.antes(); o.texto = tx.value; this.mudou(); this.renderEventos(); this.mostrarNoPalco(); };
            const sel = document.createElement('select');
            [['', '→ continua']].concat(this.marcadores()).forEach(([v, n]) => { const op = document.createElement('option'); op.value = v; op.textContent = v ? '→ 📍 ' + n : n; sel.appendChild(op); });
            sel.value = o.ir || ''; sel.onchange = () => { this.antes(); o.ir = sel.value; this.mudou(); this.renderEventos(); };
            row.append(tx, sel, E.botao('✕', () => { this.antes(); ev.opcoes.splice(k, 1); this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }, 'Tirar opção'));
            os.appendChild(row);
          });
          os.appendChild(E.botao('＋ Opção', () => { this.antes(); ev.opcoes.push({ texto: 'Nova opção', ir: '' }); this.mudou({ insp: true }); this.renderEventos(); this.mostrarNoPalco(); }));
          os.appendChild(el('p', 'es-dica', 'Cada opção pode pular para um 📍 Marcador da cena. Sem marcador, a cena continua no próximo evento.'));
          break;
        }
      }
      // trocar o tipo do evento (como o "jeito" das trilhas): fala ↔ narração, entra ↔ sai…
      const tr = secao('Ações'); g.appendChild(tr);
      const i = this.sel.ev;
      tr.append(E.botao('⧉ Duplicar', () => this.duplicarEv(i)), E.botao('🗑 Apagar', () => this.apagarEv(i), null, 'es-bt-perigo'), E.botao('▶ Tocar daqui', () => this.tocar(i)));
    },
    marcadores() { return (this.eventos() || []).filter(x => x.tipo === 'marcador' && x.nome).map(x => [x.nome, x.nome]); },
    // ---------------------------------------------------------------- capítulos
    renumerar() { this.doc.capitulos.forEach((c, i) => { c.id = i + 1; }); },
    novoCap() {
      this.antes();
      const l = this.doc.capitulos;
      l.push({ id: l.length + 1, titulo: 'Capítulo ' + (l.length + 1) + ' — Novo', batalha: FF.Assets.listaBatalhas()[0], antes: [{ tipo: 'fundo', cen: 0 }, { tipo: 'narra', texto: '' }], depois: [] });
      this.escolher({ vista: 'capitulo', cap: l.length - 1 });
    },
    moverCap(d) {
      const l = this.doc.capitulos, i = this.sel.cap, j = i + d;
      if (j < 0 || j >= l.length) return;
      this.antes(); l.splice(j, 0, l.splice(i, 1)[0]); this.renumerar(); this.sel.cap = j; this.render();
    },
    async apagarCap() {
      const c = this.cap();
      if (!(await E.confirmar('Apagar capítulo', 'Apagar "' + c.titulo + '"? (só sai da história; a batalha continua existindo)', '🗑 Apagar', true))) return;
      this.antes(); this.doc.capitulos.splice(this.sel.cap, 1); this.renumerar(); this.escolher({ vista: 'mapa' });
    },
    // ▶ Jogar capítulo: com a história COMO ESTÁ AQUI (mesmo sem salvar — rascunho de teste no aparelho)
    jogar() {
      this.renumerar();
      try { localStorage.setItem('ff_teste_historia', JSON.stringify({ def: copia(this.doc), quando: Date.now() })); } catch (e) { /* sem espaço */ }
      if (this.sujo()) E.aviso('▶ Abrindo com as mudanças não salvas (só para testar — salve com Ctrl+S para valer no jogo).');
      window.open('index.html?historia=' + ((this.sel.cap || 0) + 1) + '&teste=1', '_blank');
    },
    salvar() {
      this.renumerar();
      const orig = FF.Assets.json['data/historia.json'] || {};
      const o = {};
      CAMPOS.forEach(k => {
        let v = this.doc[k];
        if ((k === 'cores' || k === 'lados') && v && !Object.keys(v).length) v = undefined;
        if (JSON.stringify(v === undefined ? null : v) !== JSON.stringify(orig[k] === undefined ? null : orig[k])) o[k] = v === undefined ? null : copia(v);
      });
      E.salvarNoJogo(['historia'], Object.keys(o).length ? o : null, Object.keys(o).length ? '💾 História salva.' : '💾 Igual à original.');
      this.salvo = JSON.stringify(this.doc);
      E.rascunho.gravar('hist2_rasc', null);
      this.renderBarra(); this.renderRodape();
    },
    async original() {
      if (!(await E.confirmar('Voltar ao original', 'Voltar a história à original do jogo? Os capítulos e falas editados se perdem.', '↺ Voltar', true))) return;
      E.salvarNoJogo(['historia'], null, '↺ História voltou à original.');
      this.doc = null; await this.mostrar();
    },
  };
  E.registrarAba(H);
  E.Historia = H;
})();
