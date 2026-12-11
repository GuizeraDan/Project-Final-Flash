// Estúdio — ⚔ Batalhas e 📖 História (11/12): o jogo inteiro editável sem JSON.
//  Batalhas: lista (do jogo + criadas), "planta" do palco com os lutadores nas posições (arrastar muda a posição),
//    inspetor com Geral (título, cenário, música, tamanho), Lutadores (heróis e inimigos, ajustes de vida/ataque/defesa),
//    💬 Falas (abertura, vitória, derrota), 🎤 Abertura (voz e pose de cada um) e ⚙ Regras da batalha.
//    Grava em edicoes.batalhas[id] (campos que trocam os do arquivo) ou {novo: true, def} (batalha nova).
//  História: capítulos em sequência (↑↓, ＋, apagar), cada um com a batalha, as falas de antes e de depois
//    (quem fala + texto, com prévia do retrato) e quem pode falar (retrato e nome). Grava em edicoes.historia.
// O motor aplica as duas em FF.Assets.loadJSON (comEdicao). ▶ Jogar abre o jogo na batalha/capítulo.
window.FF = window.FF || {};

(function () {
  const E = FF.Estudio;
  const copia = (o) => o == null ? o : JSON.parse(JSON.stringify(o));
  const CAMPOS_BAT = ['titulo', 'saga', 'cenario', 'musica', 'escala', 'posicoes', 'herois', 'inimigos', 'ajustes', 'intro', 'falas', 'regras', 'ap', 'tutorial'];

  async function nomesPersonagens() {
    const ids = FF.Assets.listaPersonagens();
    const defs = await Promise.all(ids.map(id => FF.Assets.loadCharacter(id).catch(() => null)));
    return ids.map((id, i) => [id, (defs[i] && defs[i].nome) || id]).sort((a, b) => a[1].localeCompare(b[1], 'pt'));
  }
  function cenarios() {
    const l = Object.keys(window.FF_BUNDLE || {}).map(k => (/^data\/stages\/(.+)\.json$/.exec(k) || [])[1]).filter(Boolean);
    return l.map(id => [id, (window.FF_BUNDLE['data/stages/' + id + '.json'] || {}).nome || id]);
  }
  // pose parada de um personagem (para a planta e a prévia das falas)
  async function poseDe(id) {
    try {
      const def = await FF.Assets.loadCharacter(id);
      const f = def.formas[FF.Fighter && FF.Fighter.formaInicial ? FF.Fighter.formaInicial(def) : def.formaInicial] || Object.values(def.formas)[0];
      const set = await FF.Assets.loadSprite(f.sprite);
      const nome = (f.anims && f.anims.parado) || 'parado';
      const a = set.anim(nome) || Object.values(set.def.anims)[0];
      return { set, frame: a && a.frames[0], def };
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- ⚔ Batalhas
  const B = {
    id: 'batalhas', nome: 'Batalhas', icone: '⚔',
    montar(el) {
      this.el = el;
      el.classList.add('es-bat');
      const lado = E.el('aside', 'es-lado');
      const tit = E.el('div', 'es-titulo', 'Batalhas');
      tit.appendChild(E.botao('＋ Nova', () => this.nova(), 'Criar uma batalha nova', 'es-mais es-bt-ouro'));
      this.lista = E.el('div', 'es-rolar es-lista');
      lado.append(tit, this.lista);
      const centro = E.el('div', 'es-centro');
      this.barra = E.el('div', 'es-barra');
      this.planta = document.createElement('canvas'); this.planta.className = 'es-bat-planta'; this.planta.width = 1084; this.planta.height = 300;
      const dicaP = E.el('p', 'es-dica es-bat-dica', 'Arraste um lutador para mudar a posição dele na luta (de 0 a 1084, a tela antiga do jogo).');
      this.resumo = E.el('div', 'es-rolar es-bat-resumo');
      centro.append(this.barra, this.planta, dicaP, this.resumo);
      const dir = E.el('aside', 'es-lado dir');
      dir.appendChild(E.el('div', 'es-titulo', 'Propriedades da batalha'));
      this.insp = E.el('div', 'es-rolar');
      this.rodape = E.el('div', 'es-barra es-bat-rodape');
      dir.append(this.insp, this.rodape);
      el.append(lado, centro, dir);
      if (E.ladoRedimensionavel) { E.ladoRedimensionavel(lado, 'bat_esq', 'esq'); E.ladoRedimensionavel(dir, 'bat_dir', 'dir', 460); }
      this.arrastarPlanta();
    },
    async mostrar() {
      if (!this.nomes) this.nomes = await nomesPersonagens();
      this.renderLista();
      if (!this.doc) await this.abrir(E.rascunho.ler('bat_aberta') || FF.Assets.listaBatalhas()[0]);
      else this.render();
    },
    sujo() { return !!(this.doc && JSON.stringify(this.doc) !== this.salvo); },
    renderLista() {
      this.lista.innerHTML = '';
      const D = FF.Edicoes.dados().batalhas || {};
      FF.Assets.listaBatalhas().sort().forEach(id => {
        const ed = D[id];
        const titulo = ed && ed.novo ? (ed.def.titulo || id) : (ed && ed.titulo) || ((window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {}).titulo || id;
        const it = E.botao(titulo, () => this.confirmarTroca(() => this.abrir(id)), id, 'es-item' + (this.id === id ? ' sel' : ''));
        if (ed) it.appendChild(E.el('span', 'tag' + (ed.novo ? '' : ' alt'), ed.novo ? 'nova' : '✎'));
        it.dataset.bat = id;
        this.lista.appendChild(it);
      });
    },
    async confirmarTroca(fn) {
      if (this.sujo() && !(await E.confirmar('Trocar de batalha', 'A batalha aberta tem mudanças não salvas. Trocar mesmo assim (as mudanças se perdem)?', 'Trocar', true))) return;
      fn();
    },
    async abrir(id) {
      if (!id) return;
      this.id = id;
      E.rascunho.gravar('bat_aberta', id);
      const def = await FF.Assets.loadJSON('data/battles/' + id + '.json').catch(() => null);
      this.doc = copia(def || { id, titulo: id, cenario: 'campo', musica: 'tournament_theme', escala: 2.5, herois: ['goku'], inimigos: ['raditz'], posicoes: { herois: [170], inimigos: [915] } });
      this.normalizar();
      this.salvo = JSON.stringify(this.doc);
      this.renderLista(); this.render();
    },
    normalizar() {
      const d = this.doc;
      d.herois = d.herois || []; d.inimigos = d.inimigos || [];
      d.posicoes = d.posicoes || { herois: [], inimigos: [] };
      ['herois', 'inimigos'].forEach(l => { d.posicoes[l] = d.posicoes[l] || []; while (d.posicoes[l].length < d[l].length) d.posicoes[l].push(l === 'herois' ? 250 - d.posicoes[l].length * 100 : 830 + d.posicoes[l].length * 100); d.posicoes[l].length = d[l].length; });
    },
    ehNova() { const ed = (FF.Edicoes.dados().batalhas || {})[this.id]; return !!(ed && ed.novo); },
    mudou(rot) { this.render(false); if (rot) this.marcar = rot; },
    render(inspetor = true) {
      if (!this.doc) return;
      const d = this.doc;
      this.barra.innerHTML = '';
      const t = E.el('b', 'es-bat-tit'); t.textContent = (d.titulo || this.id) + (this.sujo() ? ' ●' : '');
      this.barra.append(t,
        E.botao('▶ Jogar esta batalha', () => this.jogar(), 'Abre o jogo nesta batalha (com o que está salvo; salve antes)', 'es-bt-ouro'),
        E.botao('🕘 Versões', () => FF.EstudioHistorico && FF.EstudioHistorico.abrir(['batalhas', this.id], { titulo: d.titulo || this.id, aoRestaurar: () => this.abrir(this.id) }), 'Versões anteriores salvas desta batalha'));
      this.desenharPlanta();
      this.renderResumo();
      if (inspetor) this.renderInspetor();
      this.renderRodape();
    },
    renderResumo() {
      const d = this.doc, nm = (id) => ((this.nomes || []).find(x => x[0] === id) || [id, id])[1];
      const r = this.resumo; r.innerHTML = '';
      const lin = (rot, txt) => { const p = E.el('p', 'es-bat-lin'); p.innerHTML = '<b></b> '; p.querySelector('b').textContent = rot; p.appendChild(document.createTextNode(txt)); r.appendChild(p); };
      lin('Heróis:', d.herois.map(nm).join(', ') || '—');
      lin('Inimigos:', d.inimigos.map(nm).join(', ') || '—');
      lin('Cenário e música:', (d.cenario || '—') + ' · ' + (d.musica || '—'));
      const f = d.falas || {};
      lin('Falas:', (f.inicio || []).length + ' de abertura · ' + (f.vitoria || []).length + ' na vitória · ' + (f.derrota || []).length + ' na derrota');
      lin('Regras:', (d.regras || []).length ? (d.regras || []).map(x => FF.EstudioRegras.frase(x, { personagens: this.nomes })).join(' · ') : 'nenhuma');
      const cap = (FF.Assets.json['data/historia.json'] ? (FF.Assets.comEdicao('data/historia.json', FF.Assets.json['data/historia.json']).capitulos || []) : []).filter(c => c.batalha === this.id);
      if (cap.length) lin('Na história:', cap.map(c => c.titulo).join(', '));
    },
    renderRodape() {
      const r = this.rodape; r.innerHTML = '';
      r.appendChild(E.botao('💾 Salvar no jogo', () => this.salvar(), 'Grava a batalha (vale no jogo todo)', 'es-bt-ouro'));
      if (this.ehNova()) r.appendChild(E.botao('🗑 Apagar', () => this.apagar(), 'Apagar esta batalha criada no Estúdio', 'es-bt-perigo'));
      else if ((FF.Edicoes.dados().batalhas || {})[this.id]) r.appendChild(E.botao('↺ Original', () => this.original(), 'Voltar ao arquivo original do jogo'));
      r.appendChild(E.botao('⧉', () => this.nova(true), 'Duplicar como batalha nova'));
    },
    renderInspetor() {
      const d = this.doc, g0 = this.insp;
      const top = g0.scrollTop;
      g0.innerHTML = '';
      const nomes = this.nomes || [];
      // Geral
      const geral = E.grupo('Geral');
      geral.append(
        E.campo('texto', 'Título', d.titulo, (v) => { d.titulo = v || ''; this.mudou('Título'); }),
        E.campo('select', 'Cenário', d.cenario, (v) => { d.cenario = v; this.mudou('Cenário'); }, { lista: cenarios() }),
        E.campo('numero', 'Tamanho dos lutadores', d.escala, (v) => { d.escala = v || 2.5; this.mudou('Tamanho'); }, { passo: 0.1, dica: '2,5 = luta 1×1; 2,2 = times de 3' }),
        E.campo('numero', 'AP de prêmio', d.ap, (v) => { d.ap = v; this.mudou('AP'); }, { min: 0 }));
      const mus = E.el('div', 'es-campo'); mus.appendChild(E.el('span', 'es-rot', 'Música'));
      mus.appendChild(E.botao('🎧 ' + (d.musica || 'escolher'), () => E.escolherSom(d.musica || '', (v) => { d.musica = v; this.render(); })));
      mus.appendChild(E.botao('▶', () => FF.Audio.play(d.musica, null, 0.8), 'Ouvir'));
      geral.appendChild(mus);
      g0.appendChild(geral);
      // Lutadores
      const lut = E.grupo('Lutadores');
      ['herois', 'inimigos'].forEach(l => {
        lut.appendChild(E.el('div', 'es-sub', l === 'herois' ? '🟦 Heróis (até 3)' : '🟥 Inimigos (até 3)'));
        d[l].forEach((id, i) => {
          const row = E.el('div', 'es-campo es-bat-lutador');
          const s = document.createElement('select');
          nomes.forEach(([v, n]) => { const op = document.createElement('option'); op.value = v; op.textContent = n; s.appendChild(op); });
          s.value = id; s.onchange = () => { d[l][i] = s.value; this.mudou('Lutador'); this.renderInspetor(); };
          row.append(s, E.botao('✕', () => { d[l].splice(i, 1); d.posicoes[l].splice(i, 1); this.mudou('Tirar lutador'); this.renderInspetor(); }, 'Tirar'));
          lut.appendChild(row);
          if (l === 'inimigos') {
            const aj = (d.ajustes = d.ajustes || {})[id] = d.ajustes[id] || {};
            const linhaAj = E.el('div', 'es-bat-ajustes');
            [['hp', 'Vida'], ['ataque', 'Ataque'], ['defesa', 'Defesa']].forEach(([k, n]) => linhaAj.appendChild(E.campo('numero', n, aj[k], (v) => { if (v == null) delete aj[k]; else aj[k] = v; if (!Object.keys(aj).length) delete d.ajustes[id]; this.mudou('Ajuste'); }, { placeholder: 'do personagem' })));
            if (!Object.keys(aj).length) delete d.ajustes[id];
            lut.appendChild(linhaAj);
          }
        });
        if (d[l].length < 3) lut.appendChild(E.botao('＋ ' + (l === 'herois' ? 'Herói' : 'Inimigo'), () => { d[l].push(nomes[0] ? nomes[0][0] : 'goku'); this.normalizar(); this.mudou('Lutador'); this.renderInspetor(); }));
      });
      g0.appendChild(lut);
      // Falas
      const fal = E.grupo('💬 Falas (balões na luta)');
      fal.appendChild(E.el('p', 'es-dica', 'Aparecem em balões sobre quem fala. Abertura: depois da apresentação, antes do "LUTE!". Vitória/derrota: no fim.'));
      const quemOp = [['', '📢 (sem ninguém — no meio da tela)']].concat(d.herois.concat(d.inimigos).filter((v, i, a) => a.indexOf(v) === i).map(id => [id, '👤 ' + ((nomes.find(x => x[0] === id) || [id, id])[1])]));
      [['inicio', 'Abertura'], ['vitoria', 'Vitória'], ['derrota', 'Derrota']].forEach(([k, n]) => {
        fal.appendChild(E.el('div', 'es-sub', n));
        this.editorFalas(fal, () => ((d.falas = d.falas || {})[k] = d.falas[k] || []), quemOp, () => { if (d.falas && !d.falas[k].length) delete d.falas[k]; if (d.falas && !Object.keys(d.falas).length) delete d.falas; });
      });
      g0.appendChild(fal);
      // Abertura (vozes/poses)
      const ab = E.grupo('🎤 Apresentação (voz e pose)');
      ab.appendChild(E.el('p', 'es-dica', 'Antes das falas: cada lutador faz a voz e a pose dele, um depois do outro.'));
      (d.intro = d.intro || []).forEach((x, i) => {
        const row = E.el('div', 'es-bat-intro');
        const s = document.createElement('select');
        quemOp.slice(1).forEach(([v, n]) => { const op = document.createElement('option'); op.value = v; op.textContent = n; s.appendChild(op); });
        s.value = x.quem; s.onchange = () => { x.quem = s.value; this.mudou('Apresentação'); };
        row.append(s,
          E.botao('🎧 ' + (x.voz ? x.voz.split('/').pop() : 'voz'), () => E.escolherSom(x.voz || '', (v) => { x.voz = v; this.renderInspetor(); })),
          E.campo('texto', 'Pose', x.anim, (v) => { x.anim = v; this.mudou('Pose'); }, { placeholder: 'parado' }),
          E.campo('numero', 'Espera (s)', x.esperar, (v) => { x.esperar = v; this.mudou('Espera'); }, { passo: 0.1, placeholder: '1,5' }),
          E.botao('✕', () => { d.intro.splice(i, 1); this.mudou('Apresentação'); this.renderInspetor(); }));
        ab.appendChild(row);
      });
      ab.appendChild(E.botao('＋ Apresentação', () => { d.intro.push({ quem: d.inimigos[0] || d.herois[0], esperar: 1.6 }); this.mudou('Apresentação'); this.renderInspetor(); }));
      if (!d.intro.length) delete d.intro;
      g0.appendChild(ab);
      // Regras
      const rg = E.grupo('⚙ Regras da batalha');
      const caixa = E.el('div', 'es-regras');
      rg.appendChild(caixa);
      const lista = Array.isArray(d.regras) ? d.regras : [];
      FF.EstudioRegras.editor(caixa, lista, { dono: false, personagens: nomes, golpes: [], buffs: [], aoMudar: () => { if (lista.length) d.regras = lista; else delete d.regras; this.mudou('Regras'); } });
      g0.appendChild(rg);
      g0.scrollTop = top;
    },
    editorFalas(pai, pegar, quemOp, limpar) {
      const box = E.el('div', 'es-falas');
      const desenhar = () => {
        box.innerHTML = '';
        const l = pegar();
        l.forEach((x, i) => {
          const row = E.el('div', 'es-fala');
          const s = document.createElement('select');
          quemOp.forEach(([v, n]) => { const op = document.createElement('option'); op.value = v; op.textContent = n; s.appendChild(op); });
          s.value = x.quem || ''; s.onchange = () => { x.quem = s.value || undefined; this.mudou('Fala'); };
          const tx = document.createElement('textarea'); tx.rows = 2; tx.value = x.texto || ''; tx.placeholder = 'O que ele fala…';
          tx.onchange = () => { x.texto = tx.value; this.mudou('Fala'); };
          row.append(s, tx,
            E.botao('↑', () => { if (i) { l.splice(i - 1, 0, l.splice(i, 1)[0]); this.mudou('Ordem'); desenhar(); } }, 'Subir'),
            E.botao('✕', () => { l.splice(i, 1); limpar(); this.mudou('Tirar fala'); desenhar(); }, 'Tirar'));
          box.appendChild(row);
        });
        box.appendChild(E.botao('＋ Fala', () => { pegar().push({ quem: quemOp[1] ? quemOp[1][0] : undefined, texto: '' }); this.mudou('Nova fala'); desenhar(); }));
        limpar();
      };
      desenhar();
      pai.appendChild(box);
    },
    // planta: o chão com os lutadores nas posições (heróis olham para a direita, inimigos para a esquerda)
    async desenharPlanta() {
      const d = this.doc, cv = this.planta, ctx = cv.getContext('2d');
      const vez = (this._vezPlanta = (this._vezPlanta || 0) + 1);
      const poses = await Promise.all(d.herois.concat(d.inimigos).map(id => poseDe(id)));
      if (vez !== this._vezPlanta) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#26304a'); g.addColorStop(0.62, '#3a4a6e'); g.addColorStop(0.63, '#4f7a3a'); g.addColorStop(1, '#2f4f22');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 0; x <= 1084; x += 100) ctx.fillRect(x, 0, 1, cv.height);
      const chao = 250;
      this._alvos = [];
      const escala = Math.min(1.6, (d.escala || 2.5) * 0.6);
      ['herois', 'inimigos'].forEach((l, li) => d[l].forEach((id, i) => {
        const p = poses[li ? d.herois.length + i : i], x = d.posicoes[l][i];
        if (p && p.frame) FF.drawFrame(ctx, p.set, p.frame, x, chao, escala * (p.set.def.escala || 1), l === 'inimigos');
        else { ctx.fillStyle = li ? '#e66' : '#6ae'; ctx.fillRect(x - 15, chao - 70, 30, 70); }
        ctx.fillStyle = li ? '#ff9a9a' : '#9ad0ff'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(((this.nomes || []).find(n => n[0] === id) || [id, id])[1] + ' · ' + Math.round(x), x, chao + 22);
        this._alvos.push({ l, i, x });
      }));
      ctx.textAlign = 'left';
    },
    arrastarPlanta() {
      const cv = this.planta;
      const px = (e) => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) * cv.width / r.width; };
      let pego = null;
      cv.addEventListener('pointerdown', (e) => {
        const x = px(e), a = (this._alvos || []).slice().sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
        if (a && Math.abs(a.x - x) < 60) { pego = a; cv.setPointerCapture(e.pointerId); }
      });
      cv.addEventListener('pointermove', (e) => {
        if (!pego || !this.doc) return;
        const x = Math.max(-98, Math.min(1182, Math.round(px(e))));
        this.doc.posicoes[pego.l][pego.i] = x;
        this.desenharPlanta();
      });
      const solta = () => { if (pego) { pego = null; this.mudou('Posição'); } };
      cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    },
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
      this.renderLista(); this.render(false);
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
      this.renderLista(); await this.abrir(FF.Assets.listaBatalhas()[0]);
    },
    async nova(duplicar) {
      const base = duplicar && this.doc ? copia(this.doc) : { titulo: 'Nova batalha', saga: 'livre', cenario: 'campo', musica: 'tournament_theme', escala: 2.5, herois: ['goku'], inimigos: ['raditz'], posicoes: { herois: [170], inimigos: [915] } };
      const nome = await E.pedirTexto(duplicar ? '⧉ Duplicar batalha' : '＋ Nova batalha', 'Nome da batalha', duplicar ? base.titulo + ' (cópia)' : base.titulo);
      if (!nome) return;
      let id = E.idSeguro(nome), n = 2; while (FF.Assets.listaBatalhas().includes(id)) id = E.idSeguro(nome) + '_' + n++;
      base.titulo = nome; base.id = id;
      E.salvarNoJogo(['batalhas', id], { novo: true, def: base }, '⚔ Batalha "' + nome + '" criada.');
      await this.abrir(id);
    },
    jogar() {
      if (this.sujo()) E.aviso('Salve antes: o jogo abre com a versão salva.', 'erro');
      window.open('index.html?batalha=' + encodeURIComponent(this.id), '_blank');
    },
  };
  E.registrarAba(B);
  E.Batalhas = B;

  // ---------------------------------------------------------------- 📖 História
  const H = {
    id: 'historia', nome: 'História', icone: '📖',
    montar(el) {
      this.el = el;
      el.classList.add('es-hist');
      const lado = E.el('aside', 'es-lado');
      const tit = E.el('div', 'es-titulo', 'Capítulos');
      tit.appendChild(E.botao('＋ Capítulo', () => this.novoCap(), 'Novo capítulo no fim', 'es-mais es-bt-ouro'));
      this.lista = E.el('div', 'es-rolar es-lista');
      lado.append(tit, this.lista);
      const centro = E.el('div', 'es-centro');
      this.barra = E.el('div', 'es-barra');
      this.corpo = E.el('div', 'es-rolar es-hist-corpo');
      centro.append(this.barra, this.corpo);
      const dir = E.el('aside', 'es-lado dir');
      dir.appendChild(E.el('div', 'es-titulo', 'Quem pode falar'));
      this.insp = E.el('div', 'es-rolar');
      this.rodape = E.el('div', 'es-barra');
      dir.append(this.insp, this.rodape);
      el.append(lado, centro, dir);
      if (E.ladoRedimensionavel) { E.ladoRedimensionavel(lado, 'hist_esq', 'esq'); E.ladoRedimensionavel(dir, 'hist_dir', 'dir', 420); }
    },
    async mostrar() {
      if (!this.doc) {
        const h = await FF.Assets.loadJSON('data/historia.json');
        this.doc = copia(h); this.doc.capitulos = this.doc.capitulos || []; this.doc.retratos = this.doc.retratos || {}; this.doc.nomes = this.doc.nomes || {};
        this.salvo = JSON.stringify(this.doc);
        this.sel = 0;
      }
      this.render();
    },
    sujo() { return !!(this.doc && JSON.stringify(this.doc) !== this.salvo); },
    mudou() { this.renderBarra(); this.renderLista(); },
    render() { this.renderLista(); this.renderBarra(); this.renderCap(); this.renderInsp(); this.renderRodape(); },
    renderLista() {
      this.lista.innerHTML = '';
      this.doc.capitulos.forEach((c, i) => {
        const it = E.botao((i + 1) + '. ' + (c.titulo || 'Capítulo') , () => { this.sel = i; this.render(); }, null, 'es-item' + (i === this.sel ? ' sel' : ''));
        it.dataset.cap = i;
        this.lista.appendChild(it);
      });
    },
    renderBarra() {
      const b = this.barra; b.innerHTML = '';
      const c = this.doc.capitulos[this.sel];
      const t = E.el('b', 'es-bat-tit'); t.textContent = (this.doc.titulo || 'História') + (this.sujo() ? ' ●' : '');
      b.appendChild(t);
      if (c) {
        b.append(
          E.botao('↑', () => this.mover(-1), 'Capítulo antes'), E.botao('↓', () => this.mover(1), 'Capítulo depois'),
          E.botao('▶ Jogar capítulo', () => { if (this.sujo()) E.aviso('Salve antes: o jogo abre com a versão salva.', 'erro'); window.open('index.html?historia=' + (this.sel + 1), '_blank'); }, null, 'es-bt-ouro'),
          E.botao('🗑 Apagar capítulo', () => this.apagarCap(), null, 'es-bt-perigo'));
      }
      b.appendChild(E.botao('🕘 Versões', () => FF.EstudioHistorico && FF.EstudioHistorico.abrir(['historia'], { titulo: 'História', aoRestaurar: () => { this.doc = null; this.mostrar(); } }), 'Versões anteriores salvas da história'));
    },
    renumerar() { this.doc.capitulos.forEach((c, i) => { c.id = i + 1; }); },
    mover(d) {
      const l = this.doc.capitulos, i = this.sel, j = i + d;
      if (j < 0 || j >= l.length) return;
      l.splice(j, 0, l.splice(i, 1)[0]); this.sel = j; this.renumerar(); this.render();
    },
    novoCap() {
      const l = this.doc.capitulos;
      l.push({ id: l.length + 1, titulo: 'Capítulo ' + (l.length + 1) + ' — Novo', batalha: FF.Assets.listaBatalhas()[0], antes: [], depois: [] });
      this.sel = l.length - 1; this.render();
    },
    async apagarCap() {
      const c = this.doc.capitulos[this.sel];
      if (!(await E.confirmar('Apagar capítulo', 'Apagar "' + c.titulo + '"? (só sai da história; a batalha continua existindo)', '🗑 Apagar', true))) return;
      this.doc.capitulos.splice(this.sel, 1); this.sel = Math.max(0, this.sel - 1); this.renumerar(); this.render();
    },
    quemOpcoes() { return Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)).map(k => [k, this.doc.nomes[k] || (k === 'narrador' ? '📜 Narrador' : k)]); },
    renderCap() {
      const corpo = this.corpo; corpo.innerHTML = '';
      const c = this.doc.capitulos[this.sel];
      if (!c) { corpo.appendChild(E.el('p', 'es-vazio', 'Nenhum capítulo. Clique em ＋ Capítulo.')); return; }
      const cab = E.el('div', 'es-hist-cab');
      cab.append(
        E.campo('texto', 'Título', c.titulo, (v) => { c.titulo = v || ''; this.mudou(); }),
        E.campo('select', 'Batalha', c.batalha, (v) => { c.batalha = v; this.mudou(); }, { lista: FF.Assets.listaBatalhas().map(id => [id, id]) }),
        E.botao('⚔ Abrir a batalha', () => { E.abrir('batalhas').then(() => E.Batalhas.confirmarTroca(() => E.Batalhas.abrir(c.batalha))); }));
      corpo.appendChild(cab);
      [['antes', '💬 Antes da luta'], ['depois', '🏆 Depois da vitória']].forEach(([k, n]) => {
        corpo.appendChild(E.el('h3', 'es-hist-sec', n));
        c[k] = c[k] || [];
        const box = E.el('div', 'es-falas es-hist-falas');
        const desenhar = () => {
          box.innerHTML = '';
          c[k].forEach((f, i) => {
            const row = E.el('div', 'es-fala es-hist-fala');
            const rt = document.createElement('canvas'); rt.width = 56; rt.height = 56; rt.className = 'es-hist-retrato';
            this.retrato(rt, f.quem);
            const s = document.createElement('select');
            this.quemOpcoes().forEach(([v, nn]) => { const op = document.createElement('option'); op.value = v; op.textContent = nn; s.appendChild(op); });
            s.value = f.quem; s.onchange = () => { f.quem = s.value; this.retrato(rt, f.quem); this.mudou(); };
            const tx = document.createElement('textarea'); tx.rows = 2; tx.value = f.texto || ''; tx.placeholder = 'O que ele fala…';
            tx.onchange = () => { f.texto = tx.value; this.mudou(); };
            row.append(rt, s, tx,
              E.botao('↑', () => { if (i) { c[k].splice(i - 1, 0, c[k].splice(i, 1)[0]); this.mudou(); desenhar(); } }, 'Subir'),
              E.botao('↓', () => { if (i < c[k].length - 1) { c[k].splice(i + 1, 0, c[k].splice(i, 1)[0]); this.mudou(); desenhar(); } }, 'Descer'),
              E.botao('✕', () => { c[k].splice(i, 1); this.mudou(); desenhar(); }, 'Tirar'));
            box.appendChild(row);
          });
          box.appendChild(E.botao('＋ Fala', () => { c[k].push({ quem: (c[k][c[k].length - 1] || {}).quem || 'narrador', texto: '' }); this.mudou(); desenhar(); }));
        };
        desenhar();
        corpo.appendChild(box);
      });
    },
    async retrato(cv, quem) {
      const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#11131a'; ctx.fillRect(0, 0, cv.width, cv.height);
      const sid = this.doc.retratos[quem];
      if (!sid) { ctx.fillStyle = '#a9aec2'; ctx.font = '26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('📜', cv.width / 2, cv.height / 2 + 9); return; }
      try {
        const set = await FF.Assets.loadSprite(sid);
        const a = set.anim('parado') || set.anim('Parado') || Object.values(set.def.anims)[0];
        const f = a.frames[0];
        const k = Math.min(cv.width / f[3], cv.height / f[4]) * 1.6;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cv.width, cv.height); ctx.clip();
        FF.drawFrame(ctx, set, f, cv.width / 2, cv.height * 1.35, k);
        ctx.restore();
      } catch (e) { /* sem retrato */ }
    },
    renderInsp() {
      const g = this.insp; g.innerHTML = '';
      g.appendChild(E.campo('texto', 'Título da saga', this.doc.titulo, (v) => { this.doc.titulo = v || ''; this.mudou(); }));
      g.appendChild(E.el('p', 'es-dica', 'Cada um que fala precisa de um nome e, se quiser, do sprite do retrato (o quadro parado dele aparece ao lado da fala).'));
      const sprites = FF.Assets.listaSprites ? FF.Assets.listaSprites().filter(id => !/^(bjus|kaw|ast|dw|dlz|lw|pw|twiss|spw|uh|mc|swz|zl3)_/.test(id)) : [];
      Object.keys(Object.assign({}, this.doc.retratos, this.doc.nomes)).forEach(k => {
        const row = E.el('div', 'es-hist-quem');
        row.append(E.el('code', '', k),
          E.campo('texto', 'Nome', this.doc.nomes[k], (v) => { this.doc.nomes[k] = v || ''; this.mudou(); }),
          E.campo('select', 'Retrato', this.doc.retratos[k] || '', (v) => { this.doc.retratos[k] = v || null; this.mudou(); this.renderCap(); }, { lista: [['', '— sem retrato —']].concat(sprites.map(s => [s, s])) }),
          E.botao('✕', () => { delete this.doc.retratos[k]; delete this.doc.nomes[k]; this.render(); }, 'Tirar'));
        g.appendChild(row);
      });
      g.appendChild(E.botao('＋ Quem fala', async () => {
        const id = E.idSeguro((await E.pedirTexto('＋ Quem fala', 'Id (ex.: kaio, bulma)', '') || '').trim());
        if (!id || id === 'item') return;
        this.doc.nomes[id] = id; this.doc.retratos[id] = null; this.render();
      }));
    },
    renderRodape() {
      const r = this.rodape; r.innerHTML = '';
      r.appendChild(E.botao('💾 Salvar no jogo', () => this.salvar(), 'Grava a história (vale no jogo todo)', 'es-bt-ouro'));
      if (Object.keys(FF.Edicoes.dados().historia || {}).length) r.appendChild(E.botao('↺ Original', () => this.original(), 'Voltar à história original do jogo'));
    },
    salvar() {
      this.renumerar();
      const orig = FF.Assets.json['data/historia.json'] || {};
      const o = {};
      ['titulo', 'retratos', 'nomes', 'capitulos'].forEach(k => { if (JSON.stringify(this.doc[k]) !== JSON.stringify(orig[k])) o[k] = copia(this.doc[k]); });
      E.salvarNoJogo(['historia'], Object.keys(o).length ? o : null, Object.keys(o).length ? '💾 História salva.' : '💾 Igual à original.');
      this.salvo = JSON.stringify(this.doc);
      this.render();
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
