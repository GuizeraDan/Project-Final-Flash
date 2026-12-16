// Estúdio — 📖 aba História → 🏝 Mapas (15/12, modelo 2 aprovado pelo usuário): editor visual dos mapas de exploração
// (16/12: o 1º é o mapa-múndi, tipo "mundo"). Tudo que o js/ui/ilha_mestre.js lê do arquivo do mapa se mexe aqui, sem código:
//   • no mapa: ✥ arrastar as bolinhas do caminho, as áreas de clique (elipse + quadradinhos) e os personagens;
//     ＋ Ponto do caminho (clique no mapa), 〰 Ligar caminho (clique numa bolinha e depois na outra), 🧍 Personagem (da biblioteca);
//   • no inspetor: o mapa (nome, onde o jogador começa, quem anda, missão, botão "Ir"), cada destino (lugar, texto,
//     atividade: nada | 🎣 pesca | ⚔ luta | ➡ seguir a história, prêmio, quando aparece), cada personagem e cada ponto;
//   • ▶ Testar mapa abre o mapa de verdade (o mesmo do jogo) sem gravar progresso.
// Grava em edicoes.mapas[id] só os campos diferentes do arquivo (data/mapas/<id>.json); desfazer próprio (Ctrl+Z / Ctrl+Y).
window.FF = window.FF || {};

(function () {
  const E = FF.Estudio, H = E.Historia;
  if (!H) return;
  const el = (t, c, txt) => E.el(t, c, txt);
  const copia = (o) => o == null ? o : JSON.parse(JSON.stringify(o));
  const secao = (titulo) => { const s = el('section', 'es-insp-secao es-mp-secao'); s.appendChild(el('h4', 'es-insp-cab', titulo)); return s; };
  const TIPOS_ATV = [['nada', 'Nada', 'Só mostra o texto ao chegar'], ['pesca', '🎣 Pesca'], ['luta', '⚔ Luta'], ['historia', '➡ Seguir a história'], ['mapa', '🗺 Entrar num mapa', 'Abre outro mapa (ex.: a Kame House) com botão para voltar a este']];
  const ARTES = [['assets/img/atlas/terra.png', '🌐 Terra (mapa-múndi)'], ['assets/img/atlas/kame.png', '🏝 Ilha do Mestre (Kame House)'], ['assets/img/atlas/karin.png', '🗼 Torre de Karin'], ['assets/img/atlas/templo.png', '⛩ Templo de Kami'], ['assets/img/pesca/cachoeira.png', '💧 Cachoeira'], ['assets/img/gruta_ilha.webp', '🕳 Gruta']];
  const ARTE_DA_VISTA = { ilha: 'assets/img/atlas/kame.png', torre: 'assets/img/atlas/karin.png' };
  const ATRIBUTOS = [['kiInicial', 'Ki inicial'], ['ataque', 'Ataque'], ['hp', 'Vida'], ['defesa', 'Defesa'], ['velocidade', 'Velocidade'], ['kiPorTurno', 'Ki por turno']];

  Object.assign(H, {
    // ---------------------------------------------------------------- árvore, barra, rodapé
    // o mapa-múndi primeiro, depois os outros pelo nome
    idsMapas() {
      const ids = (FF.Assets.listaMapas ? FF.Assets.listaMapas() : []).slice(), nome = (id) => (this.docMapa(id).nome || id);
      return ids.sort((a, b) => ((this.docMapa(b).tipo === 'mundo') - (this.docMapa(a).tipo === 'mundo')) || nome(a).localeCompare(nome(b), 'pt-BR'));
    },
    arvoreMapas(no) {
      const ids = this.idsMapas();
      if (!ids.length) return;
      no('🏝 Mapas', { vista: 'mapas', mapa: ids[0] }, 0, String(ids.length));
      ids.forEach(id => { const m = this.mapas && this.mapas[id]; no('🗺 ' + ((m && m.doc && m.doc.nome) || this.nomeMapa(id)), { vista: 'mapas', mapa: id }, 1, m && m.sujo && m.sujo() ? '●' : ''); });
    },
    nomeMapa(id) { const b = (window.FF_BUNDLE || {})['data/mapas/' + id + '.json']; const ed = (FF.Edicoes.dados().mapas || {})[id]; return (ed && (ed.nome || (ed.def && ed.def.nome))) || (b && b.nome) || id; },
    mp() { const id = this.sel.mapa; return id && this.mapas && this.mapas[id]; },
    // 16/12: ficha de um mapa sem abrir no editor (arquivo do jogo + edições salvas; o aberto no editor vale mais)
    docMapa(id) {
      const m = this.mapas && this.mapas[id]; if (m) return m.doc;
      const b = (window.FF_BUNDLE || {})['data/mapas/' + id + '.json'], ed = (FF.Edicoes.dados().mapas || {})[id];
      if (ed && ed.novo) return ed.def || {};
      return Object.assign({}, b || {}, ed || {});
    },
    // mapas que têm um lugar que entra neste ([{id, nome, i (destino), lugar}])
    mapasDeFora(id) {
      const r = [];
      (FF.Assets.listaMapas() || []).forEach(pid => { if (pid === id) return; const d = this.docMapa(pid); (d.destinos || []).forEach((x, i) => { const A = x.atividade || {}; if (A.tipo === 'mapa' && A.mapa === id) r.push({ id: pid, nome: d.nome || pid, i, lugar: x.nome }); }); });
      return r;
    },
    abrirMapaEm(id, sel) { this.escolher({ vista: 'mapas', mapa: id }); if (sel) this.carregarMapa(id).then(mm => { mm.sel = sel; if (this.sel.mapa === id) { this.desenharMapa(); this.renderInsp(); this.resumoMapa(); } }); },
    barraMapa(b) {
      const m = this.mp();
      const velho = b.querySelector('.es-bat-tit'); if (velho) velho.remove();   // (o título da saga não vale aqui)
      // 16/12: trocar de mapa direto na barra (a lista da coluna da esquerda pode estar recolhida)
      const t = el('label', 'es-bat-tit es-mp-qual'); t.title = 'Trocar de mapa';
      t.appendChild(el('span', '', '🗺'));
      const se = document.createElement('select');
      this.idsMapas().forEach(id => { const op = document.createElement('option'); const mm = this.mapas && this.mapas[id]; op.value = id; op.textContent = ((mm && mm.doc.nome) || this.nomeMapa(id)) + (mm && mm.sujo() ? ' ●' : ''); se.appendChild(op); });
      se.value = this.sel.mapa || ''; se.onchange = () => this.escolher({ vista: 'mapas', mapa: se.value });
      t.appendChild(se);
      b.insertBefore(t, b.firstChild);
      const fora = this.sel.mapa ? this.mapasDeFora(this.sel.mapa) : [];
      if (fora.length) b.insertBefore(E.botao('↩ ' + fora[0].nome, () => this.abrirMapaEm(fora[0].id, { tipo: 'destino', i: fora[0].i }), 'Voltar ao mapa de fora (' + fora[0].nome + ' → ' + fora[0].lugar + ')', 'es-mp-fora'), t.nextSibling);
      b.append(E.botao('↶', () => this.desfazerMapa(), 'Desfazer (Ctrl+Z)'), E.botao('↷', () => this.desfazerMapa(true), 'Refazer (Ctrl+Y)'));
      if (m) b.appendChild(E.botao('▶ Testar mapa', () => this.testarMapa(), 'Abre o mapa como no jogo (não grava progresso)'));
      b.appendChild(E.botao('＋ Novo mapa', () => this.novoMapa(), 'Cria um mapa novo (caminhos, pontos e lugares como em qualquer mapa)'));
    },
    // 16/12: mapa novo com uma das artes do jogo (linhas, pontos e lugares habilitados como em todos os mapas)
    // ligar = {d: destino do mapa aberto} → o lugar passa a entrar no mapa novo (e o mapa aberto é salvo com a ligação)
    async novoMapa(ligar) {
      const nome = await E.pedirTexto('Novo mapa', 'Nome do mapa', ligar ? ligar.d.nome : 'Novo mapa'); if (!nome) return;
      const sugerida = ligar && ARTE_DA_VISTA[ligar.d.vista];
      const ops = ARTES.slice().sort((a, b) => (b[0] === sugerida) - (a[0] === sugerida));
      const fundo = await E.escolha('Arte do mapa', 'Escolha a imagem de fundo do mapa "' + nome + '":', ops.map(([v, t]) => ({ txt: t, valor: v })).concat([{ txt: 'Cancelar', valor: null }]));
      if (!fundo) return;
      const base = (E.idSeguro ? E.idSeguro(nome) : nome.toLowerCase().replace(/[^a-z0-9]+/g, '_')) || 'mapa', ids = FF.Assets.listaMapas();
      let id = base, n = 2; while (ids.includes(id)) id = base + '_' + n++;
      const def = { nome, fundo, tamanho: [1672, 941], inicio: 0, jogador: { sprite: 'gokubase', anim: 'Parado', animAndar: 'MovimentoParaFrente', esc: 1.05, perspectiva: 0.0007, velocidade: 315 }, personagens: [], pontos: [[836, 470]], pais: [-1], destinos: [], missao: { titulo: '', objetivos: [] } };
      E.salvarNoJogo(['mapas', id], { novo: true, def }, '🗺 Mapa "' + nome + '" criado.');
      if (ligar && this.mp()) {
        this.mapaAntes();
        ligar.d.atividade = { tipo: 'mapa', mapa: id, botao: 'Entrar ▶' };
        this.salvarMapa();
        E.aviso('🗺 "' + ligar.d.nome + '" agora entra no mapa "' + nome + '" (o mapa de fora foi salvo com a ligação).', 'ok');
      }
      this.escolher({ vista: 'mapas', mapa: id });
    },
    rodapeMapa(r) {
      r.appendChild(E.botao('💾 Salvar mapa no jogo', () => this.salvarMapa(), 'Grava o mapa (Ctrl+S)', 'es-bt-ouro'));
      const id = this.sel.mapa;
      if (id && (FF.Edicoes.dados().mapas || {})[id]) r.appendChild(E.botao('↺ Original', () => this.originalMapa(), 'Voltar o mapa ao original do jogo'));
    },
    teclaMapa(e, emCampo, ctrl) {
      const k = e.key.toLowerCase();
      if (ctrl && k === 'z' && !emCampo) { e.preventDefault(); this.desfazerMapa(e.shiftKey); return true; }
      if (ctrl && k === 'y' && !emCampo) { e.preventDefault(); this.desfazerMapa(true); return true; }
      if (ctrl && k === 's') { e.preventDefault(); this.salvarMapa(); return true; }
      if (!emCampo && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); this.apagarSel(); return true; }
      if (!emCampo && e.key === 'Escape' && this.mp()) { this.mp().ligarDe = null; this.mp().sel = { tipo: 'mapa' }; this.desenharMapa(); this.renderInsp(); return true; }
      return emCampo ? false : true;
    },
    // ---------------------------------------------------------------- carregar / salvar / desfazer
    async carregarMapa(id) {
      this.mapas = this.mapas || {};
      if (this.mapas[id]) return this.mapas[id];
      const doc = copia(await FF.Mapas.carregar(id));
      delete doc.id;
      doc.pontos = doc.pontos || []; doc.pais = doc.pais || []; doc.destinos = doc.destinos || []; doc.personagens = doc.personagens || [];
      doc.jogador = Object.assign({ sprite: 'gokubase', anim: 'Parado', animAndar: 'MovimentoParaFrente', esc: 1.05, perspectiva: 0.0007, velocidade: 315 }, doc.jogador);
      doc.missao = doc.missao || { titulo: '', objetivos: [] };
      const m = { id, doc, salvo: JSON.stringify(doc), pilha: [], refazer: [], ferramenta: 'mover', ver: { caminhos: true, areas: true }, sel: { tipo: 'mapa' }, sets: {} };
      m.sujo = () => JSON.stringify(m.doc) !== m.salvo;
      const rasc = E.rascunho.ler('mapa_rasc_' + id);
      if (rasc && rasc.doc && JSON.stringify(rasc.doc) !== m.salvo && await E.confirmar('Rascunho do mapa', 'O mapa "' + (doc.nome || id) + '" tem mudanças que não foram salvas. Continuar de onde parou?', 'Recuperar o rascunho')) { m.pilha.push(m.salvo); m.doc = rasc.doc; }
      else if (rasc) E.rascunho.gravar('mapa_rasc_' + id, null);
      this.mapas[id] = m;
      return m;
    },
    mapaAntes() { const m = this.mp(); if (!m) return; m.pilha.push(JSON.stringify(m.doc)); if (m.pilha.length > 80) m.pilha.shift(); m.refazer = []; },
    mapaMudou(o = {}) {
      const m = this.mp(); if (!m) return;
      clearTimeout(this._tRascMapa);
      this._tRascMapa = setTimeout(() => E.rascunho.gravar('mapa_rasc_' + m.id, m.sujo() ? { doc: m.doc, quando: Date.now() } : null), 400);
      this.carregarSpritesMapa(m).then(() => this.desenharMapa());
      this.desenharMapa(); this.resumoMapa();
      if (o.insp) this.renderInsp();
      this.renderArvore(); this.renderBarra();
    },
    desfazerMapa(volta) {
      const m = this.mp(); if (!m) return;
      const de = volta ? m.refazer : m.pilha, para = volta ? m.pilha : m.refazer;
      if (!de.length) return;
      para.push(JSON.stringify(m.doc)); m.doc = JSON.parse(de.pop());
      if (m.sel.i != null && !this.itemSel(m)) m.sel = { tipo: 'mapa' };
      this.mapaMudou({ insp: true });
      E.aviso(volta ? '↷ Refeito' : '↶ Desfeito');
    },
    salvarMapa() {
      const m = this.mp(); if (!m) return;
      const base = (window.FF_BUNDLE || {})['data/mapas/' + m.id + '.json'];
      let v;
      if (!base) v = { novo: true, def: copia(m.doc) };
      else {
        v = {};
        Object.keys(Object.assign({}, base, m.doc)).forEach(k => { if (JSON.stringify(m.doc[k] === undefined ? null : m.doc[k]) !== JSON.stringify(base[k] === undefined ? null : base[k])) v[k] = m.doc[k] === undefined ? null : copia(m.doc[k]); });
        if (!Object.keys(v).length) v = null;
      }
      E.salvarNoJogo(['mapas', m.id], v, v ? '💾 Mapa salvo.' : '💾 Igual ao original.');
      if (FF.Assets.json) delete FF.Assets.json['data/mapas/' + m.id + '.json'];
      m.salvo = JSON.stringify(m.doc);
      E.rascunho.gravar('mapa_rasc_' + m.id, null);
      this.renderArvore(); this.renderBarra();
    },
    async originalMapa() {
      const m = this.mp(); if (!m) return;
      if (!(await E.confirmar('Voltar ao original', 'Voltar o mapa "' + (m.doc.nome || m.id) + '" ao original do jogo? O que foi mudado se perde.', '↺ Voltar', true))) return;
      E.salvarNoJogo(['mapas', m.id], null, '↺ Mapa voltou ao original.');
      if (FF.Assets.json) delete FF.Assets.json['data/mapas/' + m.id + '.json'];
      delete this.mapas[m.id]; E.rascunho.gravar('mapa_rasc_' + m.id, null);
      this.render();
    },
    // versão do motor dos mapas que este editor espera (js/ui/ilha_mestre.js → FF.Mapas.VERSAO)
    VERSAO_MAPAS: 4,
    versaoOk() {
      if (FF.Mapas && FF.Mapas.VERSAO === this.VERSAO_MAPAS) return true;
      E.aviso('⚠ Parte do Estúdio ficou com uma cópia antiga no navegador (acontece logo depois de uma atualização). Aperte Ctrl+Shift+R para recarregar.', 'erro');
      return false;
    },
    // 16/12: o teste nunca deixa o Estúdio preso — um só por vez, erro vira aviso e janelas que sobrarem são fechadas
    async testarMapa() {
      const m = this.mp(); if (!m || this._testando) return;
      if (!this.versaoOk()) return;
      this._testando = true;
      const doc = Object.assign({ id: m.id }, copia(m.doc));
      let r = null;
      try {
        r = doc.tipo === 'mundo' && FF.viajarMundo ? await FF.viajarMundo(doc, {}, { teste: true }) : await FF.explorarMapa(doc, {}, { teste: true });
        if (r && r.tipo === 'mapa' && FF.entrarMapa) { const A = FF.Mapas.atividade(r.destino); r = await FF.entrarMapa(A.mapa, {}, { teste: true }, '↩ ' + (doc.nome || m.id)); }
        if (r && r.tipo === 'voltar') r = null;
      } catch (e) {
        console.error('Testar mapa:', e);
        E.aviso('⚠ O teste do mapa deu erro: ' + (e && e.message || e), 'erro');
        r = null;
      } finally {
        this._testando = false;
        document.querySelectorAll('body > dialog#ilha-mestre, body > dialog#atlas-terra, body > dialog#dialogo-pesca').forEach(d => { try { d.close(); } catch (x) { /* já fechada */ } d.remove(); });
        if (FF.Musica) FF.Musica.parar(0.4);
      }
      if (r && r.destino) E.aviso(r.tipo === 'luta' ? '⚔ No jogo começaria a luta "' + this.nomeBatalha(r.destino.atividade.batalha) + '".' : '➡ No jogo a história seguiria daqui.', 'ok');
    },
    // ---------------------------------------------------------------- vista
    vistaMapas(v) {
      const id = this.sel.mapa || this.idsMapas()[0];
      if (!id) { v.appendChild(el('p', 'es-vazio', 'Nenhum mapa ainda.')); return; }
      this.sel.mapa = id;
      const m = this.mapas && this.mapas[id];
      if (!m) { v.appendChild(el('p', 'es-dica', 'Abrindo o mapa…')); this.carregarMapa(id).then(() => { if (this.sel.vista === 'mapas') this.render(); }); return; }
      const ferr = el('div', 'es-barra es-mp-ferr');
      [['mover', '✥ Mover', 'Escolher e arrastar pontos, áreas e personagens'], ['ponto', '＋ Ponto do caminho', 'Clique no mapa para pôr uma bolinha (liga na bolinha escolhida ou na mais perto)'], ['ligar', '〰 Ligar caminho', 'Clique numa bolinha e depois em outra: a segunda passa a sair da primeira'], ['pers', '🧍 Personagem', 'Clique no mapa para pôr um personagem da biblioteca']].forEach(([f, n, d]) => {
        ferr.appendChild(E.botao(n, () => { m.ferramenta = f; m.ligarDe = null; this.renderVista(); }, d, m.ferramenta === f ? 'sel' : ''));
      });
      ferr.appendChild(el('span', 'es-esp'));
      [['caminhos', '👁 Caminhos'], ['areas', '👁 Áreas']].forEach(([k, n]) => ferr.appendChild(E.botao(n, () => { m.ver[k] = !m.ver[k]; this.renderVista(); }, 'Mostrar/esconder', m.ver[k] ? 'sel' : '')));
      v.appendChild(ferr);
      const caixa = el('div', 'es-mp-caixa');
      const cv = document.createElement('canvas'); cv.className = 'es-mp-cv';
      const tam = m.doc.tamanho || [1672, 941];
      cv.width = tam[0]; cv.height = tam[1];
      caixa.appendChild(cv); v.appendChild(caixa);
      this.mpCv = cv;
      this.resumoBox = el('div', 'es-mp-resumo'); v.appendChild(this.resumoBox);
      this.ligarMapa(cv, m);
      FF.Assets.loadImage(m.doc.fundo).then(im => { m.img = im; this.desenharMapa(); }).catch(() => { m.img = null; this.desenharMapa(); });
      this.carregarSpritesMapa(m).then(() => this.desenharMapa());
      this.desenharMapa(); this.resumoMapa();
    },
    async carregarSpritesMapa(m) {
      const J = m.doc.jogador || {};
      const ids = [J.sprite, J.spriteAndar].concat(m.doc.personagens.map(p => p.sprite), (J.acompanhantes || []).flatMap(a => [a.sprite, a.spriteAndar])).filter(id => id && !m.sets[id]);
      await Promise.all([...new Set(ids)].map(id => FF.Assets.loadSprite(id).then(s => { m.sets[id] = s; }).catch(() => { m.sets[id] = null; })));
    },
    // quadro 0 da animação (ou da 1ª que existir)
    quadroSprite(set, anim) { if (!set) return null; const a = (anim && set.anim(anim)) || set.anim('Parado') || set.anim('parado') || set.anim(Object.keys(set.def.anims)[0]); return a && a.frames[0]; },
    caixaPers(m, p, k) {
      const set = m.sets[p.sprite], f = this.quadroSprite(set, p.anim); if (!f) return { x: p.x - 20, y: p.y - 60, w: 40, h: 60 };
      const esc = +p.esc || 1, ax = (p.flip ? f[3] - f[5] : f[5]) * esc, pe = FF.Mapas.visivel(set, p.anim).pe * esc;
      return { x: p.x - ax, y: p.y - pe - f[6] * esc, w: f[3] * esc, h: f[4] * esc };
    },
    // quem anda (no ponto de começo) e quem anda junto (atrás, pelo caminho) — 👁 Ver andando mostra a animação de andar
    jogadorNoMapa(m) {
      const J = m.doc.jogador, ini = m.doc.inicio || 0, pt = m.doc.pontos[ini] || [0, 0], andar = !!m.verAndar, persp = (y) => (+J.perspectiva || 0) * y;
      const e0 = (+J.esc || 1) + persp(pt[1]);
      const r = [{ sprite: (andar && J.spriteAndar) || J.sprite, anim: andar ? J.animAndar : J.anim, x: pt[0], y: pt[1], esc: e0 * (andar ? (+J.escAndar || 1) : 1), escSombra: e0, flip: true, ritmo: J.ritmo, sombra: J.sombra, sombraDe: [J.sprite, J.anim], _jog: true }];
      const A = (J.acompanhantes || []).filter(a => a && a.sprite);
      FF.Mapas.trilhaInicial(m.doc, ini, A.length, +J.distancia || 70).forEach(([x, y], k) => { const a = A[k], e = (+a.esc || +J.esc || 1) + persp(y); r.push({ sprite: (andar && a.spriteAndar) || a.sprite, anim: andar ? (a.animAndar || a.anim) : a.anim, x, y, esc: e * (andar ? (+a.escAndar || 1) : 1), escSombra: e, flip: x >= pt[0], ritmo: a.ritmo, sombra: a.sombra != null ? a.sombra : J.sombra, sombraDe: [a.sprite, a.anim], _acomp: k }); });
      return r;
    },
    // 16/12: o mapa do editor anima os bonecos (mesmo relógio do jogo: FF.Mapas.quadroEm) e as prévias dos cartões
    quadro(dt) {
      if (this.sel.vista !== 'mapas') return;
      if (this._testando || document.querySelector('body > dialog[open]')) return;   // teste aberto por cima: o editor espera
      const m = this.mp(); if (!m) return;
      m.tempo = (m.tempo || 0) + dt;
      this._acumMapa = (this._acumMapa || 0) + dt;
      if (this._acumMapa < 1 / 30) return;
      this._acumMapa = 0;
      if (this.mpCv && this.mpCv.isConnected && !m.arrastando) this.desenharMapa();
      (this._previasMapa || []).forEach(pv => { if (pv.cv.isConnected) this.desenharPrevia(pv, m); });
      this._previasMapa = (this._previasMapa || []).filter(pv => pv.cv.isConnected);
    },
    desenharMapa() {
      const m = this.mp(), cv = this.mpCv; if (!m || !cv || !cv.isConnected) return;
      const g = cv.getContext('2d'), D = m.doc, k = cv.getBoundingClientRect().width / cv.width || 0.6, u = 1 / k;
      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      if (m.img) g.drawImage(m.img, 0, 0, cv.width, cv.height); else { g.fillStyle = '#0b3a66'; g.fillRect(0, 0, cv.width, cv.height); }
      g.fillStyle = 'rgba(8,10,16,.22)'; g.fillRect(0, 0, cv.width, cv.height);
      const sel = m.sel;
      // personagens e quem anda (no ponto de começo)
      const todos = D.personagens.map((p, i) => Object.assign({ _i: i }, p)).concat(this.jogadorNoMapa(m)).sort((a, b) => a.y - b.y);
      todos.forEach(p => {
        const set = m.sets[p.sprite], f = FF.Mapas.quadroEm(set, p.anim, m.tempo || 0, p.ritmo); if (!f) return;
        // o mesmo desenho do jogo: sombra do tamanho do boneco (medida do parado) e sprite encolhido suavizado
        const sd = p.sombraDe ? m.sets[p.sombraDe[0]] : set;
        FF.Mapas.desenharSombra(g, sd || set, p.sombraDe ? p.sombraDe[1] : p.anim, p.x, p.y, p.escSombra || p.esc, p.sombra);
        FF.Mapas.desenharQuadro(g, set, f, p.x, p.y, p.esc, p.flip ? -1 : 1, p.anim);
        g.imageSmoothingEnabled = false;
        const ehSel = p._jog || p._acomp != null ? sel.tipo === 'jogador' : sel.tipo === 'pers' && sel.i === p._i;
        if (p._jog || p._acomp != null) { if (ehSel) { g.strokeStyle = '#f2c14e'; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(p.x, p.y, 22 * p.esc, 6 * p.esc, 0, 0, 7); g.stroke(); } return; }
        if (ehSel || m.ferramenta === 'mover') { const b = p._jog ? null : this.caixaPers(m, p); if (b) { g.setLineDash(ehSel ? [] : [5 * u, 4 * u]); g.strokeStyle = ehSel ? '#f2c14e' : 'rgba(127,227,224,.7)'; g.lineWidth = (ehSel ? 2.5 : 1.5) * u; g.strokeRect(b.x, b.y, b.w, b.h); g.setLineDash([]); } }
      });
      // caminhos
      if (m.ver.caminhos) {
        g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3.5 * u;
        D.pais.forEach((p, i) => { if (p < 0 || !D.pontos[p] || !D.pontos[i]) return; g.beginPath(); g.moveTo(D.pontos[i][0], D.pontos[i][1]); g.lineTo(D.pontos[p][0], D.pontos[p][1]); g.stroke(); });
        const chegadas = new Set(D.destinos.map(d => d.ponto));
        D.pontos.forEach(([x, y], i) => {
          const s = sel.tipo === 'ponto' && sel.i === i, lig = m.ligarDe === i;
          const dest = sel.tipo === 'destino' && D.destinos[sel.i] && D.destinos[sel.i].ponto === i;
          g.beginPath(); g.arc(x, y, (s || lig ? 9 : 7) * u, 0, 7);
          if (i === (D.inicio || 0) && !s && !lig && !dest) { g.strokeStyle = '#111'; g.lineWidth = 4.2 * u; g.stroke(); g.strokeStyle = '#7fd88f'; g.lineWidth = 2.6 * u; g.stroke(); return; }   // começo = anel: os pés e a sombra continuam à vista
          g.fillStyle = lig ? '#7fe3e0' : s || dest ? '#f2c14e' : chegadas.has(i) ? '#ffe9a8' : '#fff';
          g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.6 * u; g.stroke();
        });
      }
      // áreas de clique
      if (m.ver.areas) D.destinos.forEach((d, i) => {
        const [x, y, rx, ry] = d.area || [0, 0, 40, 30], s = sel.tipo === 'destino' && sel.i === i;
        g.beginPath(); g.ellipse(x, y, Math.max(4, rx), Math.max(4, ry), 0, 0, 7);
        g.setLineDash(s ? [] : [7 * u, 5 * u]); g.strokeStyle = s ? '#f2c14e' : 'rgba(242,193,78,.75)'; g.lineWidth = (s ? 3 : 2) * u; g.stroke(); g.setLineDash([]);
        if (s) { g.fillStyle = 'rgba(242,193,78,.12)'; g.fill(); this.alcasArea(d).forEach(([hx, hy]) => { g.fillStyle = '#f2c14e'; g.fillRect(hx - 6 * u, hy - 6 * u, 12 * u, 12 * u); g.strokeStyle = '#000'; g.lineWidth = u; g.strokeRect(hx - 6 * u, hy - 6 * u, 12 * u, 12 * u); }); }
        const txt = (d.icone ? d.icone + ' ' : '') + (d.nome || '?'); g.font = 'bold ' + Math.round(14 * u) + 'px system-ui, sans-serif';
        const w = g.measureText(txt).width + 14 * u, ty = y - ry - 26 * u;
        g.fillStyle = '#081932ee'; g.fillRect(x - w / 2, ty, w, 21 * u); g.fillStyle = s ? '#f2c14e' : '#fff'; g.fillText(txt, x - w / 2 + 7 * u, ty + 15 * u);
      });
    },
    alcasArea(d) { const [x, y, rx, ry] = d.area; return [[x + rx, y, 'rx'], [x - rx, y, 'rx'], [x, y + ry, 'ry'], [x, y - ry, 'ry']]; },
    // ---------------------------------------------------------------- mouse no mapa
    ligarMapa(cv, m) {
      const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height, u: cv.width / r.width }; };
      const achar = (q) => {
        const D = m.doc, tol = 11 * q.u;
        if (m.sel.tipo === 'destino' && D.destinos[m.sel.i] && m.ver.areas) { const h = this.alcasArea(D.destinos[m.sel.i]).find(([hx, hy]) => Math.abs(q.x - hx) <= tol && Math.abs(q.y - hy) <= tol); if (h) return { tipo: 'alca', i: m.sel.i, eixo: h[2] }; }
        if (m.ver.caminhos) { let melhor = -1, dm = tol; D.pontos.forEach(([x, y], i) => { const d = Math.hypot(q.x - x, q.y - y); if (d <= dm) { dm = d; melhor = i; } }); if (melhor >= 0) return { tipo: 'ponto', i: melhor }; }
        for (let i = D.personagens.length - 1; i >= 0; i--) { const b = this.caixaPers(m, D.personagens[i]); if (q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h) return { tipo: 'pers', i }; }
        // quem anda e quem anda junto (todos abrem o painel "Quem anda"); desenhados por cima, vêm antes das áreas
        for (const j of this.jogadorNoMapa(m)) { const b = this.caixaPers(m, j); if (q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h) return { tipo: 'jogador' }; }
        if (m.ver.areas) { const i = D.destinos.findIndex(d => d.area && Math.hypot((q.x - d.area[0]) / Math.max(4, d.area[2]), (q.y - d.area[1]) / Math.max(4, d.area[3])) <= 1); if (i >= 0) return { tipo: 'destino', i }; }
        return null;
      };
      let arr = null;
      cv.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const q = pt(e), D = m.doc, alvo = achar(q);
        if (m.ferramenta === 'ponto') {
          this.mapaAntes();
          const pai = m.sel.tipo === 'ponto' ? m.sel.i : D.pontos.length ? D.pontos.reduce((b, p, i) => Math.hypot(q.x - p[0], q.y - p[1]) < Math.hypot(q.x - D.pontos[b][0], q.y - D.pontos[b][1]) ? i : b, 0) : -1;
          D.pontos.push([Math.round(q.x), Math.round(q.y)]); D.pais.push(pai);
          m.sel = { tipo: 'ponto', i: D.pontos.length - 1 };
          this.mapaMudou({ insp: true }); return;
        }
        if (m.ferramenta === 'ligar') {
          if (!alvo || alvo.tipo !== 'ponto') { E.aviso('Clique numa bolinha do caminho.'); return; }
          if (m.ligarDe == null) { m.ligarDe = alvo.i; m.sel = { tipo: 'ponto', i: alvo.i }; this.desenharMapa(); this.renderInsp(); E.aviso('Agora clique na bolinha que vai sair desta.'); return; }
          const a = m.ligarDe, b = alvo.i; m.ligarDe = null;
          if (a === b) { this.desenharMapa(); return; }
          if (this.ancestrais(D, a).includes(b)) { E.aviso('Não dá: isso faria um caminho em círculo. Ligue no outro sentido.', 'erro'); this.desenharMapa(); return; }
          this.mapaAntes(); D.pais[b] = a; m.sel = { tipo: 'ponto', i: b }; this.mapaMudou({ insp: true }); return;
        }
        if (m.ferramenta === 'pers') {
          const x = Math.round(q.x), y = Math.round(q.y);
          E.escolherSprite({ titulo: 'Personagem no mapa', inicio: 'cat:personagens', aoEscolher: (anim, sid) => { this.mapaAntes(); D.personagens.push({ nome: FF.Assets.nomeSprite ? FF.Assets.nomeSprite(sid) || sid : sid, sprite: sid, anim: anim || 'Parado', x, y, esc: 1.4, flip: false }); m.sel = { tipo: 'pers', i: D.personagens.length - 1 }; m.ferramenta = 'mover'; this.mapaMudou({ insp: true }); this.renderVista(); } });
          return;
        }
        // mover
        if (!alvo) { m.sel = { tipo: 'mapa' }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); return; }
        if (alvo.tipo !== 'alca') { m.sel = { tipo: alvo.tipo, i: alvo.i }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); }
        if (alvo.tipo === 'jogador') return;
        const it = alvo.tipo === 'ponto' ? D.pontos[alvo.i] : alvo.tipo === 'pers' ? D.personagens[alvo.i] : D.destinos[alvo.i].area;
        arr = { alvo, ini: q, x0: Array.isArray(it) ? it[0] : it.x, y0: Array.isArray(it) ? it[1] : it.y, a0: alvo.tipo !== 'pers' && alvo.tipo !== 'ponto' ? D.destinos[alvo.i].area.slice() : null, movido: false };
        cv.setPointerCapture(e.pointerId); e.preventDefault();
      });
      cv.addEventListener('pointermove', (e) => {
        const q = pt(e);
        if (!arr) { const a = m.ferramenta === 'mover' ? achar(q) : null; cv.style.cursor = m.ferramenta !== 'mover' ? 'crosshair' : !a ? 'default' : a.tipo === 'alca' ? (a.eixo === 'rx' ? 'ew-resize' : 'ns-resize') : 'move'; return; }
        const dx = q.x - arr.ini.x, dy = q.y - arr.ini.y;
        if (!arr.movido) { if (Math.hypot(dx, dy) < 3 * q.u) return; this.mapaAntes(); arr.movido = true; }
        const D = m.doc, a = arr.alvo;
        if (a.tipo === 'ponto') D.pontos[a.i] = [Math.round(arr.x0 + dx), Math.round(arr.y0 + dy)];
        else if (a.tipo === 'pers') { D.personagens[a.i].x = Math.round(arr.x0 + dx); D.personagens[a.i].y = Math.round(arr.y0 + dy); }
        else if (a.tipo === 'destino') { const ar = D.destinos[a.i].area; ar[0] = Math.round(arr.a0[0] + dx); ar[1] = Math.round(arr.a0[1] + dy); }
        else if (a.tipo === 'alca') { const ar = D.destinos[a.i].area; if (a.eixo === 'rx') ar[2] = Math.max(10, Math.round(Math.abs(q.x - ar[0]))); else ar[3] = Math.max(10, Math.round(Math.abs(q.y - ar[1]))); }
        this.desenharMapa();
      });
      const fim = () => { if (!arr) return; const mv = arr.movido; arr = null; if (mv) this.mapaMudou({ insp: true }); };
      cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
      if (this._roMapa) this._roMapa.disconnect();
      this._roMapa = new ResizeObserver(() => this.desenharMapa()); this._roMapa.observe(cv);
    },
    ancestrais(D, i) { const l = []; for (let n = 0; i >= 0 && n < 999; i = D.pais[i], n++) l.push(i); return l; },
    itemSel(m) { const s = m.sel, D = m.doc; return s.tipo === 'destino' ? D.destinos[s.i] : s.tipo === 'pers' ? D.personagens[s.i] : s.tipo === 'ponto' ? D.pontos[s.i] : s.tipo === 'jogador' ? D.jogador : D; },
    async apagarSel() {
      const m = this.mp(); if (!m) return; const s = m.sel, D = m.doc;
      if (s.tipo === 'pers') { this.mapaAntes(); D.personagens.splice(s.i, 1); }
      else if (s.tipo === 'destino') {
        if (!(await E.confirmar('Apagar destino', 'Apagar o destino "' + (D.destinos[s.i].nome || '') + '" deste mapa?', 'Apagar', true))) return;
        this.mapaAntes(); const id = D.destinos[s.i].id; D.destinos.splice(s.i, 1); if (D.irPara === id) delete D.irPara;
      } else if (s.tipo === 'ponto') {
        if (D.destinos.some(d => d.ponto === s.i)) { E.aviso('Este ponto é a chegada de um destino: escolha outra chegada antes de apagar.', 'erro'); return; }
        if (D.pais[s.i] < 0) { E.aviso('Este é o ponto de partida dos caminhos (a raiz): não dá para apagar.', 'erro'); return; }
        this.mapaAntes();
        const pai = D.pais[s.i];
        D.pais = D.pais.map(p => p === s.i ? pai : p);   // quem saía dele passa a sair do pai
        D.pontos.splice(s.i, 1); D.pais.splice(s.i, 1);
        D.pais = D.pais.map(p => p > s.i ? p - 1 : p);
        D.destinos.forEach(d => { if (d.ponto > s.i) d.ponto--; });
        if ((D.inicio || 0) > s.i) D.inicio--; else if (D.inicio === s.i) D.inicio = 0;
      } else return;
      m.sel = { tipo: 'mapa' }; this.mapaMudou({ insp: true });
    },
    // faixa embaixo do mapa: o que acontece no destino escolhido (como no jogo)
    resumoMapa() {
      const m = this.mp(), box = this.resumoBox; if (!m || !box) return; box.innerHTML = '';
      const s = m.sel;
      if (s.tipo !== 'destino' || !m.doc.destinos[s.i]) {
        box.appendChild(el('span', 'es-dica', { mapa: 'Clique num destino (elipse), numa bolinha do caminho ou num personagem para mexer. Delete apaga o escolhido.', ponto: 'Bolinha ' + s.i + ': arraste para mudar o caminho. Verde = onde o jogador começa.', pers: 'Arraste o personagem; no inspetor troque sprite, animação, tamanho e lado.', jogador: 'Quem anda pelo mapa (começa na bolinha verde).' }[s.tipo] || ''));
        return;
      }
      const d = m.doc.destinos[s.i], A = FF.Mapas.atividade(d);
      if (FF.pescaDiario(A)) {
        const Lp = FF.Pesca.dados().locais[FF.Pesca.local(A)] || {};
        box.appendChild(el('b', 'es-dica', (Lp.nome || 'Pesca') + ' • ' + FF.Pesca.dados().fish.filter(f => (f.local || 'cachoeira') === FF.Pesca.local(A)).length + ' espécies • ' + (Lp.zonas || []).map(z => z.nome).join(', ') + ' • Um bônus de Goku por vez'));
      } else if (A.tipo === 'pesca') {
        const f = A.faixa || [57, 81];
        const pv = el('div', 'es-mp-pesca'); pv.appendChild(el('b', '', 'Puxe na faixa dourada'));
        const bar = el('div', 'es-mp-pesca-bar'); bar.style.background = `linear-gradient(90deg,#30789f ${f[0]}%,#ffc532 ${f[0]}% ${f[1]}%,#30789f ${f[1]}%)`; pv.appendChild(bar);
        box.appendChild(pv);
      }
      const t = el('div', 'es-mp-resumo-tx');
      const nomeAtv = { nada: 'Só texto', pesca: 'Pesca', luta: 'Luta: ' + this.nomeBatalha(A.batalha), historia: 'Segue a história' }[A.tipo] || A.tipo;
      t.appendChild(el('b', '', 'Ao chegar em ' + (d.nome || '?') + ' · ' + nomeAtv));
      t.appendChild(el('div', '', '“' + (d.texto || '') + '”'));
      if (!FF.pescaDiario(A) && A.premio && A.premio.quem) t.appendChild(el('div', '', '🎁 ' + (this.doc.nomes[A.premio.quem] || A.premio.quem) + ' +' + (A.premio.valor || 0) + ' de ' + ((ATRIBUTOS.find(a => a[0] === A.premio.atributo) || [0, A.premio.atributo])[1]) + (A.premio.vale && A.premio.vale !== 'ilha' ? ' (só em ' + this.nomeBatalha(A.premio.vale) + ')' : ' (lutas do mapa)')));
      box.appendChild(t);
    },
    // ---------------------------------------------------------------- inspetor
    campoMapa(pai, tipo, rot, valor, mudar, opts) {
      pai.appendChild(E.campo(tipo, rot, valor, (v, vivo) => { this.mapaAntes(); mudar(v); if (!vivo) this.mapaMudou(); else this.desenharMapa(); }, opts));
    },
    chipsMapa(pai, rot, ops, atual, mudar) {
      const c = el('div', 'es-campo es-mp-chips'); c.appendChild(el('span', 'es-rot', rot));
      const seg = el('div', 'es-seg');
      ops.forEach(([v, n, dica]) => seg.appendChild(E.botao(n, () => { this.mapaAntes(); mudar(v); this.mapaMudou({ insp: true }); }, dica, atual === v ? 'sel' : '')));
      c.appendChild(seg); pai.appendChild(c);
    },
    botaoSprite(pai, rot, alvo, chaveSprite, chaveAnim) {
      const c = el('div', 'es-campo'); c.appendChild(el('span', 'es-rot', rot));
      c.appendChild(E.botao('🎞 ' + (alvo[chaveSprite] || 'Escolher') + (alvo[chaveAnim] ? ' · ' + alvo[chaveAnim] : ''), () => E.escolherSprite({ titulo: rot, inicio: alvo[chaveSprite] || 'cat:personagens', atual: alvo[chaveSprite] ? { sprite: alvo[chaveSprite], anim: alvo[chaveAnim] } : null, aoEscolher: (anim, sid) => { this.mapaAntes(); alvo[chaveSprite] = sid; if (anim) alvo[chaveAnim] = anim; this.mapaMudou({ insp: true }); } }), 'Qualquer sprite da biblioteca'));
      pai.appendChild(c);
    },
    animsDe(m, sid) { const s = m.sets[sid]; return s ? Object.keys(s.def.anims).map(a => [a, a]) : []; },
    // ---- 16/12: cartão de animação (estilo AnimatedSprite do Godot): prévia que toca + escolher em qualquer sprite ----
    // alvo[chaveSprite]/alvo[chaveAnim]; spriteBase = sprite usado quando chaveSprite está vazio (ex.: Andando sem sprite próprio)
    desenharPrevia(pv, m) {
      const cv = pv.cv, g = cv.getContext('2d'), sid = pv.sprite(), set = m.sets[sid];
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
      if (!set) { g.fillStyle = '#7d8597'; g.font = '12px system-ui'; g.textAlign = 'center'; g.fillText(sid ? '…' : '—', cv.width / 2, cv.height / 2); return; }
      const a = FF.Mapas.animDe(set, pv.anim()); if (!a) return;
      let L = 1, R = 1, T = 1, B = 1;
      a.frames.forEach(f => { L = Math.max(L, f[5]); R = Math.max(R, f[3] - f[5]); T = Math.max(T, f[6]); B = Math.max(B, f[4] - f[6]); });
      const k = Math.min(4, (cv.width - 10) / (L + R), (cv.height - 10) / (T + B));
      const f = FF.Mapas.quadroEm(set, pv.anim(), m.tempo || 0, pv.ritmo ? pv.ritmo() : 1); if (!f) return;
      const ox = (cv.width - (L + R) * k) / 2 + L * k, oy = (cv.height - (T + B) * k) / 2 + T * k;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(ox, oy, 14 * k, 3 * k, 0, 0, 7); g.fill();
      g.drawImage(set.images[f[0]], f[1], f[2], f[3], f[4], ox - f[5] * k, oy - f[6] * k, f[3] * k, f[4] * k);
    },
    cartaoAnim(pai, m, titulo, alvo, chaveSprite, chaveAnim, o = {}) {
      const sprite = () => alvo[chaveSprite] || o.spriteBase || '', anim = () => alvo[chaveAnim] || '';
      const c = el('div', 'es-mp-slot');
      const cv = document.createElement('canvas'); cv.width = 120; cv.height = 120; cv.className = 'es-mp-slot-cv'; cv.title = 'Clique para escolher outra animação (qualquer sprite da biblioteca)';
      const info = el('div', 'es-mp-slot-info');
      info.appendChild(el('b', '', titulo));
      info.appendChild(el('span', 'es-mp-slot-nome', (anim() || '—') + (sprite() ? ' · ' + sprite() : '')));
      const escolher = () => E.escolherSprite({ titulo: o.tituloSel || ('Animação: ' + titulo), inicio: sprite() || 'cat:personagens', atual: sprite() ? { sprite: sprite(), anim: anim() } : null,
        aoEscolher: async (an, sid) => {
          this.mapaAntes();
          const antes = this.fotoParado(m, alvo, o.escPadrao);
          if (o.aoEscolher) o.aoEscolher(an, sid); else { if (o.spriteBase && sid === o.spriteBase) delete alvo[chaveSprite]; else alvo[chaveSprite] = sid; if (an) alvo[chaveAnim] = an; }
          if (chaveSprite === 'sprite') await this.depoisDoParado(m, alvo, antes, o); else await this.ajustarAndar(m, alvo);
          this.mapaMudou({ insp: true });
        } });
      cv.onclick = escolher;
      info.appendChild(E.botao('🎞 Biblioteca', escolher, 'Escolher qualquer animação de qualquer sprite'));
      if (m.sets[sprite()]) {
        const se = document.createElement('select'); se.className = 'es-mp-slot-sel'; se.title = 'Outras animações deste sprite';
        this.animsDe(m, sprite()).forEach(([v]) => { const op = document.createElement('option'); op.value = v; op.textContent = v; se.appendChild(op); });
        se.value = anim(); se.onchange = async () => {
          this.mapaAntes(); const antes = this.fotoParado(m, alvo, o.escPadrao); alvo[chaveAnim] = se.value;
          if (chaveSprite === 'sprite') await this.depoisDoParado(m, alvo, antes, o); else await this.ajustarAndar(m, alvo);
          this.mapaMudou({ insp: true });
        };
        info.appendChild(se);
      } else if (sprite()) this.carregarSpritesMapa(m).then(() => { if (this.mp() === m) this.renderInsp(); });
      if (o.extra) o.extra(info);
      c.append(cv, info); pai.appendChild(c);
      (this._previasMapa = this._previasMapa || []).push({ cv, sprite, anim, ritmo: () => +alvo.ritmo || 1 });
      this.desenharPrevia(this._previasMapa[this._previasMapa.length - 1], m);
      return c;
    },
    // trocar o boneco inteiro: parado escolhido + andar adivinhado no mesmo sprite (senão continua o andar de antes)
    async setDe(m, sid) { let set = m.sets[sid]; if (set === undefined) { try { set = m.sets[sid] = await FF.Assets.loadSprite(sid); } catch (e) { set = m.sets[sid] = null; } } return set; },
    // altura (px no mapa) do boneco parado
    alturaNoMapa(m, alvo, escPadrao) { const set = m.sets[alvo.sprite]; return set ? FF.Mapas.medida(set, alvo.anim).h * (+alvo.esc || escPadrao || 1) : 0; },
    // 16/12: depois de trocar o sprite, o tamanho é ajustado para ficar da mesma altura (sprites de resoluções diferentes)
    async ajustarAltura(m, alvo, altura, escPadrao) {
      const set = await this.setDe(m, alvo.sprite); if (!set || !(altura > 0)) return;
      const h = FF.Mapas.medida(set, alvo.anim).h; if (!(h > 0)) return;
      const esc = Math.max(0.05, Math.min(4, Math.round(altura / h * 100) / 100));
      if (Math.abs(esc - (+alvo.esc || escPadrao || 1)) > 0.02) { alvo.esc = esc; E.aviso('📏 Tamanho ajustado para ' + Math.round(esc * 100) + '% (mesma altura do anterior). Mude em "Tamanho" se quiser.'); }
    },
    // andar com resolução diferente da do parado (outro sprite, ou arte grande dentro do mesmo sprite): escala própria
    // para ficar da mesma altura. Diferença pequena é pose (agachado, inclinado) e não muda nada.
    async ajustarAndar(m, alvo) {
      const [a, b] = await Promise.all([this.setDe(m, alvo.sprite), this.setDe(m, alvo.spriteAndar || alvo.sprite)]); if (!a || !b) return;
      const ha = FF.Mapas.medida(a, alvo.anim).h, hb = FF.Mapas.medida(b, alvo.animAndar || alvo.anim).h, r = hb > 0 ? ha / hb : 1;
      if (r > 1.6 || r < 0.625) alvo.escAndar = Math.round(r * 100) / 100; else delete alvo.escAndar;
    },
    // parado trocado: outro sprite, ou animação com resolução bem diferente no mesmo sprite → mesma altura de antes
    async depoisDoParado(m, alvo, antes, o = {}) {
      const set = await this.setDe(m, alvo.sprite);
      const h = set ? FF.Mapas.medida(set, alvo.anim).h : 0, r = antes.h > 0 && h > 0 ? h / antes.h : 1;
      if (antes.altura && (antes.sprite !== alvo.sprite || r > 1.6 || r < 0.625)) await this.ajustarAltura(m, alvo, antes.altura, o.escPadrao);
      await this.ajustarAndar(m, alvo);
    },
    fotoParado(m, alvo, escPadrao) { const set = m.sets[alvo.sprite]; return { sprite: alvo.sprite, h: set ? FF.Mapas.medida(set, alvo.anim).h : 0, altura: this.alturaNoMapa(m, alvo, escPadrao) }; },
    // 📏 altura sugerida: ~11% da altura do mapa (o Goku do jogo na Kame House)
    tamanhoSugerido(m, alvo) {
      const set = m.sets[alvo.sprite]; if (!set) return;
      const h = FF.Mapas.medida(set, alvo.anim).h, alvoH = 0.11 * ((m.doc.tamanho || [1672, 941])[1]);
      this.mapaAntes(); alvo.esc = Math.max(0.05, Math.min(4, Math.round(alvoH / h * 100) / 100)); this.mapaMudou({ insp: true });
      E.aviso('📏 Tamanho ' + Math.round(alvo.esc * 100) + '% (' + Math.round(alvoH) + ' px de altura no mapa).');
    },
    async trocarBoneco(m, alvo, an, sid, o = {}) {
      const velhoAndar = alvo.spriteAndar || alvo.sprite;
      const altura = o.altura || this.alturaNoMapa(m, alvo, o.escPadrao);
      alvo.sprite = sid; if (an) alvo.anim = an;
      const set = await this.setDe(m, sid);
      const andar = FF.Mapas.adivinhar(set, 'andar');
      if (andar) { delete alvo.spriteAndar; alvo.animAndar = andar; E.aviso('🚶 Andando: usei "' + andar + '" do mesmo sprite (troque no cartão Andando se quiser).'); }
      else if (velhoAndar && velhoAndar !== sid) alvo.spriteAndar = velhoAndar;
      if (!an) alvo.anim = FF.Mapas.adivinhar(set, 'parado') || alvo.anim;
      if (altura) await this.ajustarAltura(m, alvo, altura, o.escPadrao);
      await this.ajustarAndar(m, alvo);
    },
    marcas(m) { const s = new Set(); m.doc.destinos.forEach(d => { const A = FF.Mapas.atividade(d); if (A.marca) s.add(A.marca); }); return [...s]; },
    inspMapa(g) {
      const m = this.mp();
      if (!m) { this.inspNome.textContent = 'Mapa'; g.appendChild(el('p', 'es-dica', 'Abrindo…')); return; }
      const s = m.sel, D = m.doc;
      // 16/12 (pedido do usuário): sempre um jeito de voltar às opções do mapa (também Esc ou clicar no vazio)
      if (s.tipo !== 'mapa' && (s.tipo === 'jogador' || (s.tipo === 'destino' && D.destinos[s.i]) || (s.tipo === 'pers' && D.personagens[s.i]) || (s.tipo === 'ponto' && D.pontos[s.i]))) {
        const vb = E.botao('← Opções do mapa "' + (D.nome || m.id) + '"', () => { m.ligarDe = null; m.sel = { tipo: 'mapa' }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); }, 'Voltar às opções gerais do mapa (Esc)', 'es-mp-voltar');
        g.appendChild(vb);
      }
      if (s.tipo === 'destino' && D.destinos[s.i]) return this.inspDestino(g, m, D.destinos[s.i]);
      if (s.tipo === 'pers' && D.personagens[s.i]) return this.inspPersMapa(g, m, D.personagens[s.i], s.i);
      if (s.tipo === 'ponto' && D.pontos[s.i]) return this.inspPonto(g, m, s.i);
      if (s.tipo === 'jogador') return this.inspJogador(g, m);
      this.inspNome.textContent = 'Mapa';
      const a = secao('🗺 ' + (D.nome || m.id)); g.appendChild(a);
      const fora = this.mapasDeFora(m.id);
      if (fora.length) {
        a.appendChild(el('p', 'es-dica', '↩ Este mapa fica dentro de: ' + fora.map(f => f.nome + ' → ' + f.lugar).join(', ') + '. No jogo, um botão volta para lá.'));
        fora.forEach(f => a.appendChild(E.botao('↩ Abrir ' + f.nome + ' (' + f.lugar + ')', () => this.abrirMapaEm(f.id, { tipo: 'destino', i: f.i }), null, 'es-mp-item')));
      }
      this.campoMapa(a, 'texto', 'Nome', D.nome, (v) => { D.nome = v || m.id; });
      this.campoMapa(a, 'select', 'Começa em', D.inicio || 0, (v) => { D.inicio = +v; }, { lista: D.pontos.map((p, i) => [i, 'bolinha ' + i + (D.destinos.find(d => d.ponto === i) ? ' (' + D.destinos.find(d => d.ponto === i).nome + ')' : '')]) });
      a.appendChild(el('p', 'es-dica', 'Arte: ' + (D.fundo || '—') + ' · ' + (D.tamanho || [1672, 941]).join(' × ')));
      if (D.atlas) {
        if (D.tipo === 'mundo') a.appendChild(el('p', 'es-dica', '🌐 Este é o mapa-múndi do jogo: cada destino é um lugar do mapa (nome, descrição, vista ao pousar e atividade). Pesca = 🎣 no lugar; luta ou história = botão ao pousar.'));
        const config = D.atlas, painel = secao('🌐 Mapa-múndi e ambiente');
        g.appendChild(painel);
        this.botaoSprite(painel,'Líder em voo',config,'lider','animLider');
        this.botaoSprite(painel,'Parceiro',config,'parceiro','animParceiro');
        for (const [k, nome, min, max] of [['aves','Pássaros (%)',0,100], ['mar','Ondas (%)',0,100], ['vento','Vento em viagem (%)',0,100], ['escala','Tamanho em voo (%)',40,160], ['rastro','Rastro (%)',0,200]]) {
          this.campoMapa(painel, 'numero', nome, config[k], v => { config[k] = Math.max(min, Math.min(max, Number(v)||0)); }, { min, max, passo: 5 });
        }
        painel.appendChild(el('p','es-dica','Em Sons → Trilha sonora, escolha as músicas de Mapa, Mapa-múndi e Acima das nuvens. Para experimentar, use Testar mapa → Mapa-múndi.'));
      }
      const ds = secao('📍 Destinos'); g.appendChild(ds);
      D.destinos.forEach((d, i) => { const A = FF.Mapas.atividade(d); const b = E.botao((d.icone || '📍') + ' ' + (d.nome || '?'), () => { m.sel = { tipo: 'destino', i }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); }, null, 'es-mp-item'); b.appendChild(el('small', '', A.tipo === 'mapa' ? '🗺 ' + this.nomeMapa(A.mapa) : ({ nada: 'Só texto', pesca: 'Pesca', luta: 'Luta', historia: 'História' }[A.tipo] || ''))); ds.appendChild(b); });
      ds.appendChild(E.botao('＋ Destino', () => {
        this.mapaAntes();
        const usados = new Set(D.destinos.map(d => d.ponto)); const livre = D.pontos.findIndex((p, i) => !usados.has(i));
        const pt = D.pontos[livre >= 0 ? livre : 0] || [400, 400]; let n = 1; while (D.destinos.some(d => d.id === 'destino' + n)) n++;
        D.destinos.push({ id: 'destino' + n, ponto: livre >= 0 ? livre : 0, nome: 'Novo destino', icone: '📍', area: [pt[0], pt[1] - 40, 90, 60], texto: '', atividade: { tipo: 'nada' } });
        m.sel = { tipo: 'destino', i: D.destinos.length - 1 }; this.mapaMudou({ insp: true });
      }));
      const ps = secao('🧍 Na ilha'); g.appendChild(ps);
      ps.appendChild(E.botao('🎮 Quem anda: ' + (D.jogador.sprite || '?'), () => { m.sel = { tipo: 'jogador' }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); }, null, 'es-mp-item'));
      D.personagens.forEach((p, i) => { const b = E.botao('🧍 ' + (p.nome || p.sprite), () => { m.sel = { tipo: 'pers', i }; this.desenharMapa(); this.renderInsp(); this.resumoMapa(); }, null, 'es-mp-item'); b.appendChild(el('small', '', p.sprite + ' · ' + (p.anim || ''))); ps.appendChild(b); });
      ps.appendChild(E.botao('＋ Personagem da biblioteca', () => { m.ferramenta = 'pers'; this.renderVista(); E.aviso('Clique no mapa onde ele vai ficar.'); }));
      const ms = secao('🎯 Missão'); g.appendChild(ms);
      D.missao = D.missao || { titulo: '', objetivos: [] };
      this.campoMapa(ms, 'texto', 'Título', D.missao.titulo, (v) => { D.missao.titulo = v || ''; });
      const marcas = [['', '— até o fim —']].concat(this.marcas(m).map(x => [x, 'até fazer: ' + x]));
      (D.missao.objetivos = D.missao.objetivos || []).forEach((o, i) => {
        const row = el('div', 'es-mp-obj');
        const tx = document.createElement('input'); tx.value = o.texto || ''; tx.placeholder = 'Objetivo ' + (i + 1); tx.onchange = () => { this.mapaAntes(); o.texto = tx.value; this.mapaMudou(); };
        const se = document.createElement('select'); marcas.forEach(([v, n]) => { const op = document.createElement('option'); op.value = v; op.textContent = n; se.appendChild(op); }); se.value = o.ate || ''; se.onchange = () => { this.mapaAntes(); if (se.value) o.ate = se.value; else delete o.ate; this.mapaMudou(); };
        row.append(tx, se, E.botao('✕', () => { this.mapaAntes(); D.missao.objetivos.splice(i, 1); this.mapaMudou({ insp: true }); }, 'Tirar'));
        ms.appendChild(row);
      });
      ms.appendChild(E.botao('＋ Objetivo', () => { this.mapaAntes(); D.missao.objetivos.push({ texto: '' }); this.mapaMudou({ insp: true }); }));
      ms.appendChild(el('p', 'es-dica', 'Aparece o primeiro objetivo cuja tarefa ainda não foi feita.'));
      const bi = secao('➡ Botão nos lugares sem atividade'); g.appendChild(bi);
      this.campoMapa(bi, 'select', 'Leva até', D.irPara || '', (v) => { if (v) D.irPara = v; else delete D.irPara; }, { lista: [['', '— nenhum —']].concat(D.destinos.map(d => [d.id, d.nome])) });
      this.campoMapa(bi, 'texto', 'Texto do botão', D.botaoIr, (v) => { if (v) D.botaoIr = v; else delete D.botaoIr; });
    },
    inspDestino(g, m, d) {
      this.inspNome.textContent = 'Destino';
      const D = m.doc, A = d.atividade = d.atividade || { tipo: 'nada' };
      const l = secao('📍 Lugar'); g.appendChild(l);
      this.campoMapa(l, 'texto', 'Nome', d.nome, (v) => { d.nome = v || ''; });
      this.campoMapa(l, 'texto', 'Ícone', d.icone, (v) => { if (v) d.icone = v; else delete d.icone; });
      this.campoMapa(l, 'select', 'Chegada', d.ponto, (v) => { d.ponto = +v; }, { lista: D.pontos.map((p, i) => [i, 'bolinha ' + i]) });
      this.campoMapa(l, 'area', 'Texto ao chegar', d.texto, (v) => { d.texto = v || ''; }, { linhas: 2 });
      l.appendChild(el('p', 'es-dica', 'Área de clique: arraste a elipse e os quadradinhos no mapa.'));
      if (D.tipo === 'mundo') {
        this.chipsMapa(l, 'Nome no mapa', [['1', '⬇ Embaixo'], ['-1', '⬆ Em cima']], String(d.lado || 1), v => { d.lado = +v; });
        this.chipsMapa(l, 'Ao pousar', [['', 'Fica no mapa'], ['ilha', '🏝 Ilha'], ['cidade', '🏙 Cidade'], ['torre', '🗼 Torre']], d.vista || '', v => { if (v) d.vista = v; else delete d.vista; });
      }
      const at = secao('🎯 O que acontece aqui'); g.appendChild(at);
      this.chipsMapa(at, 'Atividade', TIPOS_ATV, A.tipo || 'nada', (v) => { A.tipo = v; if (v === 'mapa') { A.botao = A.botao || 'Entrar ▶'; A.mapa = A.mapa || (FF.Assets.listaMapas().find(x => x !== m.id) || ''); } if (v === 'pesca') { A.modalidade ||= 'diario'; A.faixa = A.faixa || [57, 81]; A.volta = A.volta || 1.35; A.botao = A.botao || 'Pescar'; A.marca = A.marca || d.id; } if (v === 'luta') { A.botao = A.botao || 'Lutar'; A.marca = A.marca || d.id; A.batalha = A.batalha || FF.Assets.listaBatalhas()[0]; } });
      if (A.tipo === 'pesca' || A.tipo === 'luta' || A.tipo === 'historia' || A.tipo === 'mapa') this.campoMapa(at, 'texto', 'Botão', A.botao, (v) => { if (v) A.botao = v; else delete A.botao; });
      if (A.tipo === 'mapa') {
        // 16/12: o lugar abre outro mapa (pontos, caminhos, lugares e personagens próprios); no jogo um botão volta para cá
        const outros = (FF.Assets.listaMapas() || []).filter(x => x !== m.id);
        this.campoMapa(at, 'select', 'Mapa', A.mapa || '', (v) => { A.mapa = v; }, { lista: [['', '— escolha —']].concat(outros.map(x => [x, this.nomeMapa(x)])) });
        const lin = el('div', 'es-mp-acoes-mapa');
        if (A.mapa && outros.includes(A.mapa)) lin.appendChild(E.botao('✎ Editar o mapa "' + this.nomeMapa(A.mapa) + '"', () => { if (m.sujo()) E.aviso('Lembre de salvar este mapa também (●).'); this.escolher({ vista: 'mapas', mapa: A.mapa }); }, 'Abre o mapa de dentro no editor', 'es-bt-ouro'));
        lin.appendChild(E.botao('＋ Criar mapa para este lugar', () => this.novoMapa({ d }), 'Cria um mapa novo e liga a este lugar'));
        at.appendChild(lin);
        at.appendChild(el('p', 'es-dica', 'No jogo: ao chegar aqui aparece o botão; dentro do mapa, "' + (D.tipo === 'mundo' ? '🌐 Mapa-múndi' : '↩ ' + (D.nome || m.id)) + '" volta para cá. O progresso (pesca, peixe, tarefas) é o mesmo dos dois mapas.'));
      }
      if (A.tipo === 'historia' && D.tipo === 'mundo') this.campoMapa(at, 'area', 'Texto ao pousar', A.textoFeito, (v) => { if (v) A.textoFeito = v; else delete A.textoFeito; }, { linhas: 2 });
      if (A.tipo === 'pesca' || A.tipo === 'luta') {
        this.campoMapa(at, 'texto', 'Botão depois de feito', A.botaoFeito, (v) => { if (v) A.botaoFeito = v; else delete A.botaoFeito; });
        this.campoMapa(at, 'texto', 'Nome da tarefa', A.marca, (v) => { A.marca = E.idSeguro ? E.idSeguro(v || d.id) : (v || d.id); }, { dica: 'Fica guardado no progresso; objetivos e "quando aparece" usam este nome' });
        this.campoMapa(at, 'area', 'Texto depois de feito', A.textoFeito, (v) => { if (v) A.textoFeito = v; else delete A.textoFeito; }, { linhas: 2 });
      }
      if (A.tipo === 'pesca') {
        this.chipsMapa(at, 'Pescaria', [['diario', 'Linha tensa e diário'], ['classica', 'Faixa dourada']], A.modalidade || 'classica', v => { A.modalidade = v; });
      }
      if (FF.pescaDiario(A)) {
        // 15/12: lugar da pesca (data/pesca.json → locais): cenário, zonas da água e as espécies de lá
        const locais = Object.entries(FF.Pesca.dados().locais || {}).map(([k, L]) => [k, L.nome.replace(/^Pesca (na|no) /, '').replace(/^./, c => c.toUpperCase())]);
        this.chipsMapa(at, 'Lugar da pesca', locais, FF.Pesca.local(A), v => { A.local = v; });
        at.appendChild(el('p', 'es-dica', 'Use Testar mapa para pescar com 100 Z de teste. O progresso do jogo fica intacto.'));
      } else if (A.tipo === 'pesca') {
        const f = A.faixa = A.faixa || [57, 81];
        this.faixaMapa(at, 'Faixa dourada', Math.round(f[1] - f[0]), 5, 60, (v) => { const meio = (f[0] + f[1]) / 2; A.faixa = [Math.max(0, Math.round(meio - v / 2)), Math.min(100, Math.round(meio + v / 2))]; }, v => v + '%');
        this.faixaMapa(at, 'Onde fica', Math.round((f[0] + f[1]) / 2), 10, 90, (v) => { const w = f[1] - f[0]; A.faixa = [Math.max(0, Math.round(v - w / 2)), Math.min(100, Math.round(v + w / 2))]; }, v => v + '%');
        this.faixaMapa(at, 'Velocidade', Math.round((+A.volta || 1.35) * 100), 50, 300, (v) => { A.volta = v / 100; }, v => (v / 100).toFixed(2).replace('.', ',') + ' s', 'Tempo da boia de um lado ao outro (menos = mais difícil)');
        this.campoMapa(at, 'texto', 'Se pegar', A.msgOk, (v) => { if (v) A.msgOk = v; else delete A.msgOk; });
        this.campoMapa(at, 'texto', 'Se errar', A.msgFalha, (v) => { if (v) A.msgFalha = v; else delete A.msgFalha; });
      }
      if (A.tipo === 'luta') {
        this.campoMapa(at, 'select', 'Batalha', A.batalha || '', (v) => { A.batalha = v; }, { lista: FF.Assets.listaBatalhas().map(id => [id, this.nomeBatalha(id) + ' (' + id + ')']) });
        at.appendChild(E.campo('check', 'Depois de vencer, segue a história', A.depois === 'historia', (v) => { this.mapaAntes(); if (v) A.depois = 'historia'; else delete A.depois; this.mapaMudou({ insp: true }); }));
        if (A.depois === 'historia') this.campoMapa(at, 'texto', 'Botão para seguir', A.botaoDepois, (v) => { if (v) A.botaoDepois = v; else delete A.botaoDepois; });
        this.campoMapa(at, 'texto', 'Objetivo depois', A.objetivoFeito, (v) => { if (v) A.objetivoFeito = v; else delete A.objetivoFeito; }, { dica: 'Objetivo mostrado neste lugar depois de feito' });
        this.campoMapa(at, 'texto', 'Título se vencer', A.tituloVitoria, (v) => { if (v) A.tituloVitoria = v; else delete A.tituloVitoria; });
        this.campoMapa(at, 'texto', 'Texto se vencer', A.msgVitoria, (v) => { if (v) A.msgVitoria = v; else delete A.msgVitoria; });
        this.campoMapa(at, 'texto', 'Título se perder', A.tituloDerrota, (v) => { if (v) A.tituloDerrota = v; else delete A.tituloDerrota; });
        this.campoMapa(at, 'texto', 'Texto se perder', A.msgDerrota, (v) => { if (v) A.msgDerrota = v; else delete A.msgDerrota; });
      }
      if (A.tipo === 'pesca' || A.tipo === 'luta') {
        const pr = secao('🎁 Prêmio'); g.appendChild(pr);
        const P = A.premio;
        this.chipsMapa(pr, 'Tem prêmio', [['', 'Não'], ['sim', 'Sim']], P ? 'sim' : '', (v) => { if (v) A.premio = { quem: 'goku', atributo: 'kiInicial', valor: 10, vale: 'ilha' }; else delete A.premio; });
        if (P) {
          const pers = (FF.Assets.listaPersonagens ? FF.Assets.listaPersonagens() : []).map(id => [id, (this.doc.nomes[id] || id)]);
          this.campoMapa(pr, 'select', 'Quem', P.quem, (v) => { P.quem = v; }, { lista: pers });
          this.chipsMapa(pr, 'Ganha', ATRIBUTOS, P.atributo, (v) => { P.atributo = v; });
          this.campoMapa(pr, 'numero', 'Quanto', P.valor, (v) => { P.valor = v || 0; }, { passo: 1 });
          this.campoMapa(pr, 'select', 'Vale em', P.vale || 'ilha', (v) => { P.vale = v; }, { lista: [['ilha', 'Todas as lutas deste mapa']].concat(FF.Assets.listaBatalhas().map(id => [id, 'Só: ' + this.nomeBatalha(id)])) });
          this.chipsMapa(pr, 'Repetir', [['', 'Não acumula'], ['sim', 'Acumula', 'Cada vez que fizer de novo, soma mais um prêmio']], P.acumula ? 'sim' : '', (v) => { if (v) P.acumula = true; else delete P.acumula; });
        }
      }
      const qa = secao('🔒 Quando aparece'); g.appendChild(qa);
      const marcas = this.marcas(m).filter(x => x !== A.marca);
      this.chipsMapa(qa, 'Liberado', [['', 'Sempre']].concat(marcas.map(x => [x, 'Depois de: ' + x])), (d.liberado && d.liberado.depois) || '', (v) => { if (v) d.liberado = { depois: v }; else delete d.liberado; });
      const ac = secao('Ações'); g.appendChild(ac);
      ac.append(E.botao('▶ Testar mapa', () => this.testarMapa()), E.botao('🗑 Apagar destino', () => this.apagarSel(), null, 'es-bt-perigo'));
    },
    faixaMapa(pai, rot, valor, min, max, mudar, fmt, dica) {
      const row = el('label', 'es-campo es-hist-faixa es-mp-faixa'); if (dica) row.title = dica;
      row.appendChild(el('span', 'es-rot', rot));
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = 1; inp.value = valor;
      const v = el('span', 'es-hist-faixa-v', fmt(+valor)); let snap = false;
      inp.oninput = () => { if (!snap) { this.mapaAntes(); snap = true; } v.textContent = fmt(+inp.value); mudar(+inp.value); this.resumoMapa(); };
      inp.onchange = () => { snap = false; this.mapaMudou(); };
      row.append(inp, v); pai.appendChild(row);
    },
    inspPersMapa(g, m, p, i) {
      this.inspNome.textContent = 'Personagem no mapa';
      const s = secao('🧍 ' + (p.nome || p.sprite)); g.appendChild(s);
      this.campoMapa(s, 'texto', 'Nome', p.nome, (v) => { p.nome = v || ''; });
      this.cartaoAnim(s, m, '🧍 Animação', p, 'sprite', 'anim', { tituloSel: 'Animação de ' + (p.nome || 'personagem') });
      this.faixaMapa(s, 'Velocidade da animação', Math.round((+p.ritmo || 1) * 100), 25, 300, (v) => { if (v === 100) delete p.ritmo; else p.ritmo = v / 100; }, v => v + '%');
      this.faixaMapa(s, 'Tamanho', Math.round((+p.esc || 1) * 100), 5, 400, (v) => { p.esc = v / 100; this.desenharMapa(); }, (v) => v + '%' + (m.sets[p.sprite] ? ' · ' + Math.round(FF.Mapas.medida(m.sets[p.sprite], p.anim).h * v / 100) + ' px' : ''), 'Altura do boneco no mapa');
      s.appendChild(E.botao('📏 Tamanho sugerido', () => this.tamanhoSugerido(m, p), 'Deixa o boneco com ~11% da altura do mapa'));
      this.faixaMapa(s, 'Sombra', Math.round((p.sombra == null ? 1 : +p.sombra) * 100), 0, 200, (v) => { if (v === 100) delete p.sombra; else p.sombra = v / 100; this.desenharMapa(); }, v => v ? v + '%' : 'sem sombra', 'Tamanho da sombra no chão (0 = sem)');
      this.chipsMapa(s, 'Virado para', [['', '→ Direita'], ['esq', '← Esquerda']], p.flip ? 'esq' : '', (v) => { p.flip = !!v; });
      s.appendChild(el('p', 'es-dica', 'Arraste o personagem no mapa para mudar o lugar.'));
      const ac = secao('Ações'); g.appendChild(ac);
      ac.appendChild(E.botao('🗑 Tirar do mapa', () => this.apagarSel(), null, 'es-bt-perigo'));
    },
    inspJogador(g, m) {
      this.inspNome.textContent = 'Quem anda';
      const D = m.doc, J = D.jogador, s = secao('🎮 Quem anda pelo mapa'); g.appendChild(s);
      if (D.tipo === 'mundo') s.appendChild(el('p', 'es-dica', '🌐 No mapa-múndi quem voa é o Líder e o Parceiro (opções do mapa → "Mapa-múndi e ambiente"). Isto vale nos mapas de dentro, como a Kame House.'));
      // boneco inteiro (parado + andar adivinhado) e os dois estados, cada um de qualquer sprite
      const bt = E.botao('🔄 Trocar o personagem…', () => E.escolherSprite({ titulo: 'Quem anda: escolha a animação parado', inicio: J.sprite || 'cat:personagens', atual: { sprite: J.sprite, anim: J.anim },
        aoEscolher: async (an, sid) => { this.mapaAntes(); await this.trocarBoneco(m, J, an, sid); this.mapaMudou({ insp: true }); } }), 'Escolhe o parado, procura sozinho a animação de andar do mesmo sprite e ajusta o tamanho para a mesma altura');
      s.appendChild(bt);
      const slots = el('div', 'es-mp-slots'); s.appendChild(slots);
      this.cartaoAnim(slots, m, '⏸ Parado', J, 'sprite', 'anim', { tituloSel: 'Quem anda: animação parado' });
      this.cartaoAnim(slots, m, '🚶 Andando', J, 'spriteAndar', 'animAndar', { spriteBase: J.sprite, tituloSel: 'Quem anda: animação andando (pode ser de outro sprite)' });
      const ver = E.botao(m.verAndar ? '⏸ Ver parado no mapa' : '👁 Ver andando no mapa', () => { m.verAndar = !m.verAndar; this.desenharMapa(); this.renderInsp(); }, 'Mostra no mapa a animação de andar (e a dos acompanhantes)', m.verAndar ? 'sel' : '');
      s.appendChild(ver);
      this.faixaMapa(s, 'Velocidade da animação', Math.round((+J.ritmo || 1) * 100), 25, 300, (v) => { if (v === 100) delete J.ritmo; else J.ritmo = v / 100; }, v => v + '%', 'Mais rápida ou mais lenta que a do sprite (parado e andando)');
      this.faixaMapa(s, 'Tamanho', Math.round((+J.esc || 1) * 100), 5, 400, (v) => { J.esc = v / 100; this.desenharMapa(); }, (v) => v + '%' + (m.sets[J.sprite] ? ' · ' + Math.round(FF.Mapas.medida(m.sets[J.sprite], J.anim).h * v / 100) + ' px' : ''), 'Altura do boneco no mapa (ao trocar o personagem, ajusta sozinho para a mesma altura)');
      s.appendChild(E.botao('📏 Tamanho sugerido', () => this.tamanhoSugerido(m, J), 'Deixa o boneco com ~11% da altura do mapa (como o Goku da Kame House)'));
      this.faixaMapa(s, 'Sombra', Math.round((J.sombra == null ? 1 : +J.sombra) * 100), 0, 200, (v) => { if (v === 100) delete J.sombra; else J.sombra = v / 100; this.desenharMapa(); }, v => v ? v + '%' : 'sem sombra', 'Tamanho da sombra no chão (0 = sem; acompanhantes usam a mesma)');
      this.faixaMapa(s, 'Velocidade no caminho', Math.round(+J.velocidade || 315), 80, 800, (v) => { J.velocidade = v; }, v => v + ' px/s');
      this.faixaMapa(s, 'Cresce embaixo', Math.round((+J.perspectiva || 0) * 10000), 0, 30, (v) => { J.perspectiva = v / 10000; this.desenharMapa(); }, v => v ? '+' + v : 'não', 'Quanto maior quando está mais embaixo no mapa (perto da câmera)');
      // acompanhantes
      const ac = secao('👥 Quem anda junto'); g.appendChild(ac);
      const L = J.acompanhantes = J.acompanhantes || [];
      if (!L.length) ac.appendChild(el('p', 'es-dica', 'Ninguém. Acompanhantes seguem quem anda pelo caminho, como um grupo de RPG, e param olhando para ele.'));
      L.forEach((a, k) => {
        const box = el('div', 'es-mp-acomp'); ac.appendChild(box);
        const cab = el('div', 'es-mp-acomp-cab'); cab.appendChild(el('b', '', (k + 1) + 'º · ' + a.sprite));
        cab.appendChild(E.botao('🔄', () => E.escolherSprite({ titulo: 'Acompanhante: animação parado', inicio: a.sprite, atual: { sprite: a.sprite, anim: a.anim }, aoEscolher: async (an, sid) => { this.mapaAntes(); await this.trocarBoneco(m, a, an, sid, { escPadrao: +J.esc || 1 }); this.mapaMudou({ insp: true }); } }), 'Trocar o personagem'));
        if (k > 0) cab.appendChild(E.botao('↑', () => { this.mapaAntes(); [L[k - 1], L[k]] = [L[k], L[k - 1]]; this.mapaMudou({ insp: true }); }, 'Mais perto de quem anda'));
        cab.appendChild(E.botao('✕', () => { this.mapaAntes(); L.splice(k, 1); this.mapaMudou({ insp: true }); }, 'Tirar do grupo'));
        box.appendChild(cab);
        const sl = el('div', 'es-mp-slots'); box.appendChild(sl);
        this.cartaoAnim(sl, m, '⏸ Parado', a, 'sprite', 'anim', { tituloSel: 'Acompanhante: animação parado', escPadrao: +J.esc || 1 });
        this.cartaoAnim(sl, m, '🚶 Andando', a, 'spriteAndar', 'animAndar', { spriteBase: a.sprite, tituloSel: 'Acompanhante: animação andando' });
        this.faixaMapa(box, 'Tamanho', Math.round((+a.esc || +J.esc || 1) * 100), 5, 400, (v) => { a.esc = v / 100; this.desenharMapa(); }, (v) => v + '%' + (m.sets[a.sprite] ? ' · ' + Math.round(FF.Mapas.medida(m.sets[a.sprite], a.anim).h * v / 100) + ' px' : ''));
      });
      ac.appendChild(E.botao('＋ Acompanhante', () => E.escolherSprite({ titulo: 'Quem anda junto: escolha a animação parado', inicio: 'cat:personagens',
        aoEscolher: async (an, sid) => { this.mapaAntes(); const a = { sprite: sid, anim: an }; await this.trocarBoneco(m, a, an, sid, { altura: this.alturaNoMapa(m, J) }); if (!a.animAndar) a.animAndar = a.anim; L.push(a); this.mapaMudou({ insp: true }); } }), 'Escolha o parado; a animação de andar do mesmo sprite é achada sozinha'));
      if (L.length) this.faixaMapa(ac, 'Distância entre eles', Math.round(+J.distancia || 70), 30, 220, (v) => { J.distancia = v; this.desenharMapa(); }, v => v + ' px');
    },
    inspPonto(g, m, i) {
      this.inspNome.textContent = 'Ponto do caminho';
      const D = m.doc, s = secao('● Bolinha ' + i); g.appendChild(s);
      this.campoMapa(s, 'select', 'Sai de', D.pais[i], (v) => { v = +v; if (v >= 0 && this.ancestrais(D, v).includes(i)) { E.aviso('Isso faria um caminho em círculo.', 'erro'); return; } D.pais[i] = v; }, { lista: [[-1, '— começo dos caminhos —']].concat(D.pontos.map((p, k) => [k, 'bolinha ' + k]).filter(([k]) => k !== i)) });
      const dest = D.destinos.filter(d => d.ponto === i).map(d => d.nome).join(', ');
      if (dest) s.appendChild(el('p', 'es-dica', 'Chegada de: ' + dest));
      s.appendChild(E.campo('check', 'O jogador começa aqui', (D.inicio || 0) === i, (v) => { this.mapaAntes(); if (v) D.inicio = i; else if ((D.inicio || 0) === i) D.inicio = D.pais.findIndex(p => p < 0) || 0; this.mapaMudou({ insp: true }); }));
      s.appendChild(el('p', 'es-dica', 'Arraste a bolinha no mapa. Com 〰 Ligar caminho: clique numa bolinha e depois em outra.'));
      const ac = secao('Ações'); g.appendChild(ac);
      ac.appendChild(E.botao('🗑 Apagar bolinha', () => this.apagarSel(), null, 'es-bt-perigo'));
    },
  });
})();
