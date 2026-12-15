// 📖 Tocador das cenas da história (11/12, no estilo das "timelines" do Dialogic/Godot). O MESMO código toca no jogo
// (#dialogo, entre as lutas do modo história) e na prévia da aba História do Estúdio — o que se monta é o que aparece.
//
// Uma cena é uma lista de eventos (capítulo.antes / capítulo.depois). Formato de cada evento:
//   {quem, texto, expr?, voz?}          💬 fala (sem "tipo" = fala; formato antigo continua valendo). expr = animação do
//                                        sprite do retrato ("expressão"); quem fala entra sozinho se ainda não está na cena
//   {tipo:'narra', texto}               📜 narração (sem retrato, em itálico) — quem: "narrador" também vale
//   {tipo:'entra', quem, lado, expr?}   ➡ personagem entra (lado: esq | meio | dir)
//   {tipo:'sai', quem}                  ⬅ sai (quem vazio = todos saem)
//   {tipo:'expr', quem, expr}           🙂 troca a expressão (animação) sem falar
//   {tipo:'ajustar', quem, …}           🧍 muda o personagem sem falar (sprite, animação, lugar, tamanho…)
//   (15/12) fala, entra, expr e ajustar aceitam também:
//     sprite: id de QUALQUER sprite da biblioteca (vazio = o do Elenco); expr = animação desse sprite
//     pos: {x (0–1 da largura; sem = pelo lado), y (0–1 da altura acima do chão), esc (× tamanho), flip (true/false; sem = pelo lado),
//           camada ('atras'|'frente'), lado ('esq'|'meio'|'dir', volta para o lado e esquece o x), mov ('desliza' = anda até lá)}
//           — valor null apaga o campo (volta ao padrão). Vale daqui em diante; numa fala com so: true vale só durante ela.
//   {tipo:'fundo', cen?, cor?}          🖼 fundo: cen = nº do cenário do Z Legends 3 (sprite cenarios_preview), cor = cor lisa
//   {tipo:'musica', id}                 🎵 música (vazio = para)  ·  {tipo:'som', id} 🔊 som
//   {tipo:'esperar', s}                 ⏱ pausa  ·  {tipo:'tremer', s, forca} 💥  ·  {tipo:'flash', cor} ⚪
//   {tipo:'titulo', texto, s}           🏷 letreiro grande no meio da tela
//   {tipo:'escolha', pergunta?, opcoes:[{texto, ir}]}   🔀 o jogador escolhe; "ir" = nome de um marcador
//   {tipo:'marcador', nome}  ·  {tipo:'ir', marcador}  ·  {tipo:'fim'}     📍 ↪ ⏹ (desvios dentro da cena)
// A história guarda o elenco: retratos[id] = sprite, nomes[id], cores[id] (cor do nome), lados[id] (lado padrão).
window.FF = window.FF || {};

FF.Dialogo = {
  W: 1280, H: 720,
  CHAO: 0.9,    // linha do chão das cenas (fração da altura; 15/12: 0,74 → 0,9 a pedido do usuário — pés na areia/chão do cenário, podem ficar atrás da caixa de fala)
  HEROIS_ESQ: ['goku', 'piccolo', 'krillin', 'gohan', 'tienshinhan', 'yamcha', 'chaos', 'bulma', 'kame', 'narrador'],
  TIPOS: {
    fala: { ic: '💬', nome: 'Fala' }, narra: { ic: '📜', nome: 'Narração' }, entra: { ic: '➡', nome: 'Entra' }, sai: { ic: '⬅', nome: 'Sai' },
    expr: { ic: '🙂', nome: 'Expressão' }, ajustar: { ic: '🧍', nome: 'Mover/Ajustar' }, fundo: { ic: '🖼', nome: 'Fundo' }, musica: { ic: '🎵', nome: 'Música' }, som: { ic: '🔊', nome: 'Som' },
    esperar: { ic: '⏱', nome: 'Esperar' }, tremer: { ic: '💥', nome: 'Tremer' }, flash: { ic: '⚪', nome: 'Clarão' }, titulo: { ic: '🏷', nome: 'Letreiro' },
    escolha: { ic: '🔀', nome: 'Escolha' }, marcador: { ic: '📍', nome: 'Marcador' }, ir: { ic: '↪', nome: 'Ir para' }, fim: { ic: '⏹', nome: 'Fim da cena' },
  },
  // cor clara? (para escolher a letra da etiqueta do nome)
  clara(cor) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(cor || '').trim()); if (!m) return true;
    let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const [r, g, b] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
  },
  tipo(ev) { return (ev && ev.tipo) || (ev && ev.quem === 'narrador' ? 'narra' : 'fala'); },

  // jogo: toca uma cena inteira no #dialogo (API antiga: show(título, falas, história))
  async show(cap, falas, historia) {
    const el = document.getElementById('dialogo');
    const p = this.criar(el, historia, { jogo: true });
    el.classList.add('open');
    try { await p.tocar(falas || [], { titulo: cap }); } finally { el.classList.remove('open'); p.destruir(); }
  },

  criar(el, hist, o) { return new FF.Dialogo.Palco(el, hist || {}, o || {}); },

  // sprites/fichas que a cena usa (carregados antes de tocar)
  async preparar(eventos, hist) {
    const quem = new Set();
    const extra = new Set();
    (eventos || []).forEach(ev => { if (ev && ev.quem) quem.add(ev.quem); if (ev && ev.sprite) extra.add(ev.sprite); });
    const pend = [this.fundos(), FF.Assets.loadSprite('retratos').catch(() => null)];
    extra.forEach(sid => pend.push(FF.Assets.loadSprite(sid).catch(() => null)));
    quem.forEach(q => {
      const sid = (hist.retratos || {})[q];
      if (sid) pend.push(FF.Assets.loadSprite(sid).catch(() => null));
      if (FF.Assets.listaPersonagens && FF.Assets.listaPersonagens().includes(q)) pend.push(FF.Assets.loadCharacter(q).then(d => FF.Dialogo._defs[q] = d).catch(() => null));
    });
    await Promise.all(pend);
  },
  _defs: {},
  // 🖼 fundos = os 32 cenários do Z Legends 3 (data/sprites/cenarios_preview.json do jogo, lido direto do arquivo:
  // o sprite pode ter sido mexido no Estúdio e perdido a animação "cenarios")
  fundos() {
    if (this._fundos) return this._fundos;
    const def = (window.FF_BUNDLE || {})['data/sprites/cenarios_preview.json'];
    const fr = def && def.anims && def.anims.cenarios ? (def.anims.cenarios.frames || def.anims.cenarios) : [];
    const imgs = [];
    this._fundosProntos = { frames: fr, imgs };
    this._fundos = Promise.all(((def && def.atlases) || []).map((a, k) => FF.Assets.loadImage(a).then(im => { imgs[k] = im; }).catch(() => null))).then(() => this._fundosProntos);
    return this._fundos;
  },
  // desenha o fundo nº n cobrindo (x, y, w, h); false se ainda não carregou
  desenharFundo(ctx, n, x, y, w, h) {
    const F = this._fundosProntos; if (!F) { this.fundos(); return false; }
    const f = F.frames[n], im = f && F.imgs[f[0]];
    if (!im) return false;
    ctx.drawImage(im, f[1], f[2], f[3], f[4], x, y, w, h);
    return true;
  },
};

FF.Dialogo.Palco = class {
  constructor(el, hist, o) {
    this.el = el; this.hist = hist; this.o = o;
    el.classList.add('ff-dlg');
    el.innerHTML = '';
    const mk = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };
    this.cv = mk('canvas', 'ff-dlg-cena'); this.cv.width = FF.Dialogo.W; this.cv.height = FF.Dialogo.H;
    this.ctx = this.cv.getContext('2d');
    this.letreiro = mk('div', 'ff-dlg-titulo');
    this.cap = mk('div', 'ff-dlg-cap');
    this.caixa = mk('div', 'ff-dlg-caixa');
    this.rosto = mk('canvas', 'ff-dlg-rosto'); this.rosto.width = 120; this.rosto.height = 120;
    const corpo = mk('div', 'ff-dlg-corpo');
    this.nome = mk('div', 'ff-dlg-nome'); this.texto = mk('div', 'ff-dlg-texto');
    corpo.append(this.nome, this.texto);
    this.caixa.append(this.rosto, corpo);
    this.escolhas = mk('div', 'ff-dlg-escolhas');
    this.dica = mk('div', 'ff-dlg-dica'); this.dica.textContent = o.jogo ? 'toque / Enter para continuar · Esc para pular' : 'clique / Enter para continuar · Esc para parar';
    el.append(this.cv, this.cap, this.letreiro, this.caixa, this.escolhas, this.dica);
    this.zerar();
    this.vivo = true;
    let ult = performance.now();
    const laco = (t) => { if (!this.vivo) return; const dt = Math.min(0.05, (t - ult) / 1000); ult = t; this.passo(dt); this.desenhar(); this.raf = requestAnimationFrame(laco); };
    this.raf = requestAnimationFrame(laco);
  }
  destruir() { this.vivo = false; cancelAnimationFrame(this.raf); this.cancelar && this.cancelar(true); this.el.classList.remove('ff-dlg', 'falando', 'sem-caixa', 'narra'); }

  // ---------------------------------------------------------------- estado
  zerar() {
    this.fundo = null;          // {cen} | {cor}
    this.pers = [];             // [{id, lado, expr, anim, a (0→1 entrando), saindo, sprite?, pos?}]
    this._so = null;
    this.falando = null;
    this.tremor = 0; this.forcaTremor = 0; this.clarao = 0; this.corClarao = '#fff';
    this.letreiroT = 0;
    this.mostrarCaixa(false);
    this.letreiro.textContent = ''; this.letreiro.classList.remove('on');
    this.escolhas.innerHTML = '';
  }
  ladoPadrao(id) {
    const L = this.hist.lados || {};
    if (L[id]) return L[id];
    return FF.Dialogo.HEROIS_ESQ.includes(id) ? 'esq' : 'dir';
  }
  spriteDe(id) { const sid = (this.hist.retratos || {})[id]; return sid ? FF.Assets.sprites[sid] : null; }
  // sprite que o personagem está usando agora (o escolhido numa cena ou o do Elenco)
  sidDe(p) { return (p && p.sprite) || (this.hist.retratos || {})[p && p.id] || null; }
  setDe(p) { const sid = this.sidDe(p); return sid ? FF.Assets.sprites[sid] : null; }
  // aplica sprite/pos de um evento no personagem (daqui em diante)
  vestir(p, ev) {
    if (!p || !ev) return;
    let mudouSprite = false;
    if ('sprite' in ev) { const n = ev.sprite || null; if (n !== (p.sprite || null)) { p.sprite = n; mudouSprite = true; } }
    if (ev.pos) {
      p.pos = Object.assign({}, p.pos);
      Object.keys(ev.pos).forEach(k => { if (k === 'mov') return; if (ev.pos[k] == null) delete p.pos[k]; else p.pos[k] = ev.pos[k]; });
      if (ev.pos.lado) { p.lado = ev.pos.lado; delete p.pos.x; delete p.pos.lado; }
      p.desliza = ev.pos.mov === 'desliza';
    }
    if (mudouSprite || ev.expr !== undefined) this.trocarExpr(p, ev.expr !== undefined ? ev.expr : p.expr, mudouSprite);
  }
  foto(p) { return { sprite: p.sprite, pos: p.pos ? Object.assign({}, p.pos) : undefined, expr: p.expr, lado: p.lado }; }
  voltarFoto(p, f) { p.sprite = f.sprite; p.pos = f.pos; p.lado = f.lado; this.trocarExpr(p, f.expr, true); }
  animDe(set, expr) {
    if (!set) return null;
    return (expr && set.anim(expr)) || set.anim('parado') || set.anim('Parado') || set.anim(Object.keys(set.def.anims)[0]);
  }
  entrar(id, lado, expr, rapido, ev) {
    let p = this.pers.find(x => x.id === id && !x.saindo);
    if (!p) { p = { id, lado: lado || this.ladoPadrao(id), a: rapido ? 1 : 0 }; this.pers.push(p); }
    if (lado) p.lado = lado;
    if (ev) {
      if ('sprite' in ev) p.sprite = ev.sprite || null;
      this.trocarExpr(p, expr, true);
      const resto = Object.assign({}, ev); delete resto.sprite; delete resto.expr;
      this.vestir(p, resto);
    }
    else this.trocarExpr(p, expr);
    return p;
  }
  trocarExpr(p, expr, forcar) {
    const set = this.setDe(p);
    if (!set) return;
    if (p.anim && p.expr === expr && !forcar && p._sid === this.sidDe(p)) return;
    p._sid = this.sidDe(p);
    p.expr = expr || null;
    const a = this.animDe(set, expr);
    if (!a) return;
    p.anim = new FF.Animator(set);
    const nome = Object.keys(set.def.anims).find(k => set.def.anims[k] === a) || expr;
    p.anim.play(nome, { loop: true });
  }
  sair(id, rapido) {
    this.pers.forEach(p => { if (!id || p.id === id) { p.saindo = true; if (rapido) p.a = 0; } });
    if (rapido) this.pers = this.pers.filter(p => !p.saindo);
  }
  mostrarCaixa(v) { this.caixa.classList.toggle('on', !!v); this.dica.classList.toggle('on', !!v); }

  // aplica um evento que não espera (fundo, entra, música…). rapido = para a prévia (sem som, sem transição)
  aplicar(ev, rapido) {
    const t = FF.Dialogo.tipo(ev);
    switch (t) {
      case 'entra': if (ev.quem) this.entrar(ev.quem, ev.lado, ev.expr, rapido, ev); break;
      case 'sai': this.sair(ev.quem, rapido); break;
      case 'expr': case 'ajustar': {
        const p = this.pers.find(x => x.id === ev.quem && !x.saindo) || (ev.quem ? this.entrar(ev.quem, null, null, rapido, { sprite: ev.sprite }) : null);
        if (p) { this.vestir(p, ev); if (t === 'expr') this.trocarExpr(p, ev.expr); }
        break;
      }
      case 'fundo': this.fundo = ev.cor ? { cor: ev.cor } : ev.cen != null && ev.cen !== '' ? { cen: +ev.cen } : null; break;
      case 'musica': if (!rapido && FF.Audio) { if (ev.id) FF.Audio.music(ev.id); else if (FF.Audio.music) FF.Audio.music(null); } this.musica = ev.id || null; break;
      case 'som': if (!rapido && ev.id && FF.Audio) FF.Audio.play(ev.id); break;
      case 'tremer': if (!rapido) { this.tremor = ev.s || 0.5; this.forcaTremor = ev.forca || 10; } break;
      case 'flash': if (!rapido) { this.clarao = 1; this.corClarao = ev.cor || '#fff'; } break;
    }
  }
  // mostra uma fala/narração já escrita (prévia) ou prepara para escrever
  prepararFala(ev) {
    const narra = FF.Dialogo.tipo(ev) === 'narra';
    this.el.classList.toggle('narra', narra);
    this.falando = narra ? null : ev.quem;
    if (!narra) this.vestirFala(ev, false);
    const nomes = this.hist.nomes || {};
    this.nome.textContent = narra ? '' : (nomes[ev.quem] != null ? nomes[ev.quem] : ev.quem || '');
    // etiqueta do nome (15/12): fundo na cor do personagem, letra escura em cor clara e clara em cor escura
    const cor = ((this.hist.cores || {})[ev.quem]) || '';
    this.nome.style.background = cor;
    this.nome.style.color = cor ? (FF.Dialogo.clara(cor) ? '#1a1030' : '#fff') : '';
    this.mostrarCaixa(true);
  }
  // quem fala entra sozinho (se tem sprite) e veste o que a fala pede; "só nesta fala" guarda como estava para voltar depois
  vestirFala(ev, rapido, semSo) {
    if (!ev.quem) return null;
    let p = this.pers.find(x => x.id === ev.quem && !x.saindo);
    if (!p && (this.spriteDe(ev.quem) || ev.sprite)) p = this.entrar(ev.quem, null, null, rapido, ev.sprite ? { sprite: ev.sprite } : null);
    if (!p) return null;
    if (ev.so && !semSo) { this._so = { p, foto: this.foto(p) }; }
    if (!ev.so || !semSo) this.vestir(p, ev);
    return p;
  }
  desfazerSo() { if (this._so) { const { p, foto } = this._so; this._so = null; if (this.pers.includes(p)) this.voltarFoto(p, foto); } }
  desenharRosto(id) {
    const cx = this.rosto.getContext('2d');
    cx.clearRect(0, 0, 120, 120); cx.imageSmoothingEnabled = false;
    this.caixa.classList.toggle('sem-rosto', !id);
    if (!id) return;
    const def = FF.Dialogo._defs[id];
    if (def && FF.Retrato && FF.Assets.sprites.retratos) {
      try { FF.Retrato.desenhar(cx, def, (FF.Fighter && FF.Fighter.formaInicial) ? FF.Fighter.formaInicial(def) : def.formaInicial, 'retrato', 0, 0, 120, 120, { fundo: false, espelhar: this.ladoPadrao(id) === 'dir' }); return; } catch (e) { /* cai no sprite */ }
    }
    const set = this.spriteDe(id), a = this.animDe(set, null);
    if (!set || !a) { this.caixa.classList.add('sem-rosto'); return; }
    const f = a.frames[0];
    FF.drawFrame(cx, set, f, 60, 168, Math.min(3.2, 150 / (f[4] || 60) * 1.6), this.ladoPadrao(id) === 'dir', {});
  }
  // prévia do Estúdio: como a cena está no evento i (aplica os anteriores na hora, em ordem)
  estadoEm(eventos, i) {
    this.cancelar && this.cancelar(true);
    this.zerar();
    for (let k = 0; k < i && k < eventos.length; k++) {
      const ev = eventos[k], t = FF.Dialogo.tipo(ev);
      if (t === 'fala') this.vestirFala(ev, true, true);   // "só nesta fala" das falas de antes já voltou
      else if (t !== 'narra') this.aplicar(ev, true);
    }
    this.pers.forEach(p => { p.a = 1; });
    const ev = eventos[i];
    if (!ev) return;
    const t = FF.Dialogo.tipo(ev);
    if (t === 'fala' || t === 'narra') { this.prepararFala(ev); this.pers.forEach(p => { p.a = 1; }); this.texto.textContent = ev.texto || ''; }
    else if (t === 'titulo') { this.letreiro.textContent = ev.texto || ''; this.letreiro.classList.add('on'); }
    else if (t === 'escolha') this.mostrarEscolhas(ev, () => {});
    else this.aplicar(ev, true);
  }

  // ---------------------------------------------------------------- tocar
  // tocar(eventos, {de, titulo}) → Promise (resolve no fim ou quando o jogador pula com Esc)
  async tocar(eventos, op = {}) {
    await FF.Dialogo.preparar(eventos, this.hist);
    if (!this.vivo) return;
    if (op.de) this.estadoEm(eventos, op.de);   // (antes de armar o "parar" desta vez: estadoEm cancela o que estiver tocando)
    else { this.cancelar && this.cancelar(true); this.zerar(); }
    let parar = false;
    this.cancelar = (sem) => { parar = true; if (this._acordar) this._acordar(sem ? 'parar' : 'pular'); };
    if (op.titulo) { this.cap.textContent = op.titulo; this.cap.classList.add('on'); }
    const marcadores = {};
    eventos.forEach((ev, k) => { if (ev && ev.tipo === 'marcador' && ev.nome) marcadores[ev.nome] = k; });
    let i = op.de || 0, guarda = 0, primeiraFala = true;
    while (i < eventos.length && !parar && guarda++ < 5000) {
      const ev = eventos[i] || {}, t = FF.Dialogo.tipo(ev);
      if (op.aoEvento) op.aoEvento(i);
      if (t === 'fala' || t === 'narra') {
        this.prepararFala(ev);
        if (ev.voz && FF.Audio) FF.Audio.voice(ev.voz);
        const r = await this.escrever(ev.texto || '');
        this.desfazerSo();
        if (r === 'pular' || r === 'parar') break;
        if (primeiraFala) { this.cap.classList.remove('on'); primeiraFala = false; }
      } else if (t === 'esperar') {
        this.mostrarCaixa(false);
        if (await this.esperar(+ev.s || 1) !== 'ok') break;
      } else if (t === 'titulo') {
        this.mostrarCaixa(false);
        this.letreiro.textContent = ev.texto || ''; this.letreiro.classList.add('on');
        const r = await this.esperar(+ev.s || 2, true);
        this.letreiro.classList.remove('on');
        if (r !== 'ok') break;
      } else if (t === 'escolha') {
        const ir = await new Promise(res => { this._acordar = (x) => res({ fora: x }); this.mostrarEscolhas(ev, (op2) => res(op2)); });
        this.escolhas.innerHTML = '';
        if (ir && ir.fora) break;
        if (ir && ir.ir != null && marcadores[ir.ir] != null) { i = marcadores[ir.ir] + 1; continue; }
      } else if (t === 'ir') {
        if (marcadores[ev.marcador] != null) { i = marcadores[ev.marcador] + 1; continue; }
      } else if (t === 'fim') break;
      else if (t === 'tremer') { this.aplicar(ev); if (await this.esperar(Math.min(0.4, ev.s || 0.5)) !== 'ok') break; }
      else if (t === 'flash') { this.aplicar(ev); if (await this.esperar(0.25) !== 'ok') break; }
      else if (t === 'entra' || t === 'sai') { this.aplicar(ev); if (await this.esperar(0.18) !== 'ok') break; }
      else this.aplicar(ev);
      i++;
    }
    this.mostrarCaixa(false); this.cap.classList.remove('on');
    this.cancelar = null;
  }
  mostrarEscolhas(ev, escolher) {
    this.escolhas.innerHTML = '';
    if (ev.pergunta) { const q = document.createElement('div'); q.className = 'ff-dlg-pergunta'; q.textContent = ev.pergunta; this.escolhas.appendChild(q); }
    (ev.opcoes || []).forEach((op, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ff-dlg-opcao';
      b.textContent = (k + 1) + '. ' + (op.texto || '…');
      b.onclick = (e) => { e.stopPropagation(); if (FF.Audio) FF.Audio.play('decide_charasel', 0.6); escolher(op); };
      this.escolhas.appendChild(b);
    });
    const tecla = (e) => { if (e.code === 'Escape' && this._acordar) { e.preventDefault(); this._acordar('pular'); return; } const n = +e.key; if (n >= 1 && n <= (ev.opcoes || []).length && this.escolhas.children.length) { e.preventDefault(); escolher(ev.opcoes[n - 1]); } };
    window.addEventListener('keydown', tecla, true);
    const fim = () => window.removeEventListener('keydown', tecla, true);
    const obs = new MutationObserver(() => { if (!this.escolhas.querySelector('.ff-dlg-opcao')) { fim(); obs.disconnect(); } });
    obs.observe(this.escolhas, { childList: true });
  }
  // espera s segundos (clique adianta só se pulavel); Esc para
  esperar(s, pulavel) {
    return new Promise(res => {
      const fim = (r) => { clearTimeout(to); window.removeEventListener('keydown', key, true); this.el.removeEventListener('click', clk); this._acordar = null; res(r); };
      const to = setTimeout(() => fim('ok'), s * 1000);
      const key = (e) => { if (e.code === 'Escape') { e.preventDefault(); fim('pular'); } else if (pulavel && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); fim('ok'); } };
      const clk = () => { if (pulavel) fim('ok'); };
      window.addEventListener('keydown', key, true); this.el.addEventListener('click', clk);
      this._acordar = (r) => fim(r || 'pular');
    });
  }
  // máquina de escrever; 1º toque completa, 2º avança; Esc pula a cena inteira
  escrever(texto) {
    return new Promise(resolve => {
      let n = 0, cheio = false;
      const box = this.texto;
      box.textContent = '';
      const tick = setInterval(() => { n += 2; box.textContent = texto.slice(0, n); if (n >= texto.length) { cheio = true; clearInterval(tick); } }, 30);
      const avancar = (e) => {
        if (e && e.target && e.target.closest && e.target.closest('button')) return;
        if (!cheio) { cheio = true; clearInterval(tick); box.textContent = texto; return; }
        fim('ok');
      };
      const key = (e) => {
        if (e.code === 'Escape') { e.preventDefault(); fim('pular'); }
        else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); avancar(); }
      };
      const fim = (r) => {
        clearInterval(tick);
        this.el.removeEventListener('click', avancar);
        window.removeEventListener('keydown', key, true);
        this._acordar = null;
        if (r === 'ok' && FF.Audio) FF.Audio.play('tap_sound', 0.5);
        resolve(r);
      };
      this.el.addEventListener('click', avancar);
      window.addEventListener('keydown', key, true);
      this._acordar = (r) => fim(r || 'pular');
    });
  }

  // ---------------------------------------------------------------- desenho
  passo(dt) {
    this.pers.forEach(p => {
      if (p.anim) p.anim.update(dt);
      p.a = p.saindo ? Math.max(0, p.a - dt * 5) : Math.min(1, p.a + dt * 5);
    });
    this.pers = this.pers.filter(p => !(p.saindo && p.a <= 0));
    if (this.tremor > 0) this.tremor -= dt;
    if (this.clarao > 0) this.clarao = Math.max(0, this.clarao - dt * 2.5);
  }
  desenhar() {
    const ctx = this.ctx, W = FF.Dialogo.W, H = FF.Dialogo.H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (this.tremor > 0) ctx.translate((Math.random() - 0.5) * this.forcaTremor, (Math.random() - 0.5) * this.forcaTremor);
    // fundo
    const f = this.fundo;
    if (f && f.cen != null && FF.Dialogo.desenharFundo(ctx, f.cen, -20, -20, W + 40, H + 40)) { ctx.fillStyle = 'rgba(5,3,15,0.28)'; ctx.fillRect(0, 0, W, H); }
    else if (f && f.cor) { ctx.fillStyle = f.cor; ctx.fillRect(-20, -20, W + 40, H + 40); }
    else {
      const g = ctx.createRadialGradient(W / 2, H * 0.3, 40, W / 2, H * 0.3, W * 0.7);
      g.addColorStop(0, 'rgba(70,50,140,1)'); g.addColorStop(1, 'rgba(5,3,15,1)');
      ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    // personagens (de corpo inteiro, em pé no chão da cena; quem fala fica claro, os outros escurecem um pouco)
    // (15/12) cada um pode ter lugar livre (pos.x/y), tamanho (pos.esc), lado para onde olha (pos.flip) e camada
    const porLado = { esq: [], meio: [], dir: [] };
    this.pers.forEach(p => { if (!p.pos || p.pos.x == null) (porLado[p.lado] || porLado.dir).push(p); });
    const base = { esq: 0.22, meio: 0.5, dir: 0.78 }, passoX = { esq: -0.13, meio: 0.13, dir: 0.13 };
    const chao = H * FF.Dialogo.CHAO;
    const ordem = { atras: -1, frente: 1 };
    const lista = this.pers.slice().sort((a, b) => (ordem[(a.pos || {}).camada] || 0) - (ordem[(b.pos || {}).camada] || 0));
    lista.forEach(p => {
      const set = this.setDe(p), fr = p.anim && p.anim.frame();
      p._box = null;
      if (!set || !fr) return;
      const pos = p.pos || {};
      const alt = Math.max(30, fr[4]);
      const auto = Math.min(5.2, (H * 0.52) / alt) * (set.def.escala || 1);
      const esc = auto * (+pos.esc || 1);
      const lado = porLado[p.lado] ? p.lado : 'dir';
      const k = Math.max(0, (porLado[lado] || []).indexOf(p));
      const tx = pos.x != null ? W * pos.x : W * (base[lado] + passoX[lado] * k);
      const ty = chao - (+pos.y || 0) * H;
      if (p._cx == null || !p.desliza) { p._cx = tx; p._cy = ty; } else { p._cx += (tx - p._cx) * 0.14; p._cy += (ty - p._cy) * 0.14; }
      const x = p._cx + (1 - p.a) * (lado === 'esq' ? -60 : 60), y = p._cy;
      const flip = pos.flip != null ? !!pos.flip : lado === 'dir';
      ctx.save();
      ctx.globalAlpha = p.a;
      const apagado = this.falando && this.falando !== p.id;
      if (apagado) { if ('filter' in ctx) ctx.filter = 'brightness(0.55)'; else ctx.globalAlpha = p.a * 0.7; }
      FF.drawFrame(ctx, set, fr, x, y, esc, flip, {});
      ctx.restore();
      // caixa do desenho (para o Estúdio escolher e arrastar na prévia), em pixels da tela 1280×720
      const w = fr[3] * esc, h = fr[4] * esc, ax = (flip ? fr[3] - fr[5] : fr[5]) * esc, ay = fr[6] * esc;
      p._box = { x: x - ax, y: y - ay, w, h, pe: { x, y }, auto, esc, flip, lado };
    });
    if (this.clarao > 0) { ctx.globalAlpha = this.clarao; ctx.fillStyle = this.corClarao; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
};
