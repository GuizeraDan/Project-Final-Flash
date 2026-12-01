// Estúdio Final Flash — 🖌 Editor de pixels (melhorias 052–058, 060, 061, 108).
// Abre a animação atual da aba Sprites em células do mesmo tamanho (a origem/pés no mesmo ponto, como o ⬇ Baixar),
// edita pixel a pixel e grava pelo mesmo caminho do ⬆ Trazer de volta (FF.EstudioIO.montar): desenhos iguais viram
// uma imagem só no atlas, duração, loop, origem e pontos de disparo continuam.
//
// Quadros: { img (FF.Imagem, tratada como imutável: editar cria cópia), dur, pontos, desenho (id do desenho) }.
// Dois quadros com o mesmo "desenho" são exposições do mesmo desenho (057): pintar num pinta nos dois, a menos que
// o alcance seja "Só este quadro" (o quadro ganha desenho próprio). Histórico: cada gesto = 1 passo; o passo guarda
// o estado inteiro (lista de quadros + origem), barato porque as imagens não são copiadas sem mudança (055).
//
// FF.EstudioPixel.abrir(ctx, i)   ctx = FF.Estudio.Sprites.ctxIO(), i = quadro inicial
(function () {
  'use strict';
  const E = FF.Estudio, I = FF.Imagem;
  const el = (t, c, h) => E.el(t, c, h);
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  const deHex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255]; };
  const copiaImg = (im) => ({ largura: im.largura, altura: im.altura, rgba: new Uint8ClampedArray(im.rgba) });
  let seqDesenho = 1;

  function abrir(ctx, i0) {
    if (!ctx || !ctx.anim || !ctx.anim.frames.length) { E.aviso('Abra uma animação com quadros primeiro.', 'erro'); return; }
    const IO = FF.EstudioIO, g = IO.geometria(ctx.anim);
    let cel;
    try { cel = IO.celulas(ctx, g); } catch (e) {
      E.aviso(/Security|tainted|insecure/i.test(String(e)) ? '❌ Abrindo por file:// o navegador não deixa ler os pixels. Use o Estúdio pelo site (GitHub Pages) ou um servidor local.' : '❌ ' + e.message, 'erro');
      return;
    }
    // desenhos compartilhados: quadros que apontam para o mesmo retângulo do mesmo atlas
    const porRet = new Map();
    const quadros = ctx.anim.frames.map((f, k) => {
      const ch = [f[0], f[1], f[2], f[3], f[4], f[5], f[6]].join(',');
      if (!porRet.has(ch)) porRet.set(ch, seqDesenho++);
      return { img: I.deCanvas(cel[k]), dur: f[7] || 1, pontos: f[8] ? JSON.parse(JSON.stringify(f[8])) : null, desenho: porRet.get(ch), ret: ch };
    });
    // outras animações do sprite que usam os mesmos desenhos (aviso do alcance)
    const usosFora = new Map();
    Object.entries(ctx.set.def.anims || {}).forEach(([n, a]) => { if (n === ctx.nome || !a || !a.frames) return; a.frames.forEach(f => { const ch = [f[0], f[1], f[2], f[3], f[4], f[5], f[6]].join(','); if (porRet.has(ch)) { const s = usosFora.get(ch) || new Set(); s.add(n); usosFora.set(ch, s); } }); });

    const S = {
      W: g.W, H: g.H, ax: g.ax, ay: g.ay, fps: ctx.anim.fps || 10, loop: !!ctx.anim.loop, repeatTo: ctx.anim.repeatTo || 0,
      q: quadros, i: Math.max(0, Math.min(i0 || 0, quadros.length - 1)), selQ: new Set(),
      zoom: Math.max(2, Math.min(16, Math.floor(Math.min(560 / g.W, 460 / g.H)) || 4)), panX: 0, panY: 0,
      grade: true, cebola: false, cebolaA: 0.3, ferr: 'lapis', cor: [255, 255, 255, 255], recentes: [], espelho: false,
      alcance: 'desenho', sel: null, flutuante: null, fundo: 'xadrez', tocando: true, faixa: null, escalaPrev: 1,
      sujo: false, trajeto: false, ref: null, refA: 0.4, espelharPrev: false,
      tags: JSON.parse(JSON.stringify(ctx.anim.tags || [])),   // 060: trechos nomeados [{nome, de, ate}]
      // 059: camadas (de baixo para cima). 'base' = o desenho do quadro (q.img); as outras ficam em q.cams[id].
      // Ver/ocultar e travar valem só no editor; ao aplicar, TODAS as camadas são juntadas (com a opacidade) num desenho só.
      camadas: [{ id: 'base', nome: 'Corpo', vis: true, alpha: 1, trava: false }], camAtiva: 'base',
    };
    const hist = [], refazer = [];
    const foto = () => ({
      q: S.q.map(x => ({ ...x })), ax: S.ax, ay: S.ay, i: S.i,
      fps: S.fps, loop: S.loop, repeatTo: S.repeatTo, camAtiva: S.camAtiva,
      camadas: S.camadas.map(c => ({ ...c })), tags: S.tags.map(t => ({ ...t })),
    });
    const voltarFoto = f => {
      S.q = f.q.map(x => ({ ...x })); S.ax = f.ax; S.ay = f.ay; S.i = f.i;
      S.fps = f.fps; S.loop = f.loop; S.repeatTo = f.repeatTo;
      S.camadas = f.camadas.map(c => ({ ...c })); S.camAtiva = f.camAtiva;
      S.tags = f.tags.map(t => ({ ...t })); S.selQ.clear(); S.faixa = null;
      S._renderTags(); renderCams(); btFaixa.classList.remove('on');
    };
    const passo = (rot) => { hist.push(Object.assign(foto(), { rot })); if (hist.length > 80) hist.shift(); refazer.length = 0; S.sujo = true; };
    const desfazer = () => { const h = hist.pop(); if (!h) return; refazer.push(Object.assign(foto(), { rot: h.rot })); voltarFoto(h); S.sel = null; S.flutuante = null; tudo(); info('↶ ' + h.rot); };
    const refaz = () => { const h = refazer.pop(); if (!h) return; hist.push(Object.assign(foto(), { rot: h.rot })); voltarFoto(h); tudo(); info('↷ ' + h.rot); };

    // ---------------------------------------------------------------- tela
    const focoAnterior = document.activeElement;
    const raiz = el('div', 'px-raiz');
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Editor de pixels');
    const topo = el('div', 'px-topo');
    const tit = el('b', null, '🖌 Pixels — ' + ctx.id + ' / ' + ctx.nome);
    const ferrs = el('div', 'px-ferrs');
    const FERR = [['lapis', '✏', 'Lápis 1 px (B)'], ['borracha', '⌫', 'Borracha (E)'], ['conta', '💧', 'Conta-gotas (I · ou Alt+clique)'], ['balde', '🪣', 'Preencher área contígua (G)'],
      ['linha', '╱', 'Linha (L)'], ['selecao', '⬚', 'Seleção retangular (M): arraste para marcar, arraste dentro para mover, Del apaga'], ['origem', '✥', 'Mover a origem (pés) de todos os quadros (O)'], ['ponto', '🎯', 'Ponto de disparo deste quadro (P): clique para pôr, Shift+clique tira']];
    const btF = {};
    FERR.forEach(([id, ic, dica]) => { const b = E.botao(ic, () => { S.ferr = id; marcarFerr(); }, dica, 'px-ferr'); b.setAttribute('aria-label', dica); btF[id] = b; ferrs.appendChild(b); });
    const btEsp = E.botao('⇋', () => { S.espelho = !S.espelho; btEsp.classList.toggle('on', S.espelho); }, 'Pintar espelhado na origem (X)', 'px-ferr');
    ferrs.appendChild(btEsp);
    const btFechar = E.botao('✕ Fechar', () => fechar(), 'Fechar (Esc)');
    const btAplicar = E.botao('✔ Aplicar na animação', () => aplicar(false), 'Troca os quadros desta animação pelos editados (salve na aba Sprites; Ctrl+Z lá desfaz)', 'es-bt-ouro');
    const btSalvar = E.botao('💾 Aplicar e salvar no jogo', () => aplicar(false, true), 'Aplica e já grava no jogo (o golpe que usa a animação já mostra a mudança)');
    const btVar = E.botao('＋ Variante…', () => aplicar(true), 'Grava como animação nova (a original fica igual)');
    topo.append(tit, ferrs, el('span', 'px-esp'), btVar, btAplicar, btSalvar, btFechar);

    const meio = el('div', 'px-meio');
    const area = el('div', 'px-area');
    const cv = document.createElement('canvas'); cv.className = 'px-cv'; cv.tabIndex = 0;
    area.appendChild(cv);
    const lado = el('div', 'px-lado');
    meio.append(area, lado);
    const status = el('div', 'px-status');
    const tira = el('div', 'px-tira');
    raiz.append(topo, meio, tira, status);

    // lado: cor, paleta, alcance, quadro, prévia 1×, transformações
    const gCor = el('div', 'px-grupo');
    const inCor = document.createElement('input'); inCor.type = 'color'; inCor.value = hex(...S.cor);
    inCor.oninput = () => { S.cor = deHex(inCor.value); };
    const recEl = el('div', 'px-pal'), palEl = el('div', 'px-pal');
    gCor.append(el('b', null, 'Cor'), inCor, el('small', null, 'Recentes'), recEl, el('small', null, 'Cores do sprite'), palEl);
    const btTroca = E.botao('🔁 Trocar uma cor…', () => trocarCor(), 'Clique depois numa cor do desenho: ela vira a cor atual (na seleção, no quadro ou em toda a animação)');
    gCor.appendChild(btTroca);
    const gAlc = el('div', 'px-grupo');
    const selAlc = E.campo('select', 'Alcance', S.alcance, (v) => { S.alcance = v; info(); }, { lista: [['desenho', 'O desenho (todas as exposições)'], ['quadro', 'Só este quadro']] , dica: 'Um desenho pode aparecer em vários quadros: escolha se a pintura vale para todos ou só para este' });
    const avisoAlc = el('div', 'es-dica');
    gAlc.append(selAlc, avisoAlc);
    const gVer = el('div', 'px-grupo');
    const checks = {};
    const ck = (txt, k, dica, depois) => { const l = el('label', 'px-ck'); l.title = dica || ''; const i = document.createElement('input'); i.type = 'checkbox'; i.checked = S[k]; checks[k] = i; i.onchange = () => { S[k] = i.checked; depois && depois(); desenhar(); }; l.append(i, document.createTextNode(' ' + txt)); return l; };
    const rgCebola = document.createElement('input'); rgCebola.type = 'range'; rgCebola.min = 0.05; rgCebola.max = 0.8; rgCebola.step = 0.05; rgCebola.value = S.cebolaA; rgCebola.oninput = () => { S.cebolaA = +rgCebola.value; desenhar(); };
    const selFundo = E.campo('select', 'Fundo', S.fundo, (v) => { S.fundo = v; desenhar(); prevDesenhar(true); }, { lista: [['xadrez', 'Xadrez'], ['escuro', 'Escuro'], ['claro', 'Claro'], ['cenario', 'Cenário (verde)']] });
    const zoomTxt = el('span', 'px-zoom');
    const zm = (d) => { S.zoom = Math.max(1, Math.min(48, S.zoom + d)); desenhar(); };
    const linhaZoom = el('div', 'px-linha'); linhaZoom.append(E.botao('−', () => zm(-1), 'Menos zoom (−)'), zoomTxt, E.botao('＋', () => zm(1), 'Mais zoom (+)'), E.botao('⤢', () => caber(), 'Caber na tela (0)'));
    gVer.append(el('b', null, 'Ver'), ck('Grade', 'grade', 'Grade de pixels (G com Shift)'), ck('Papel vegetal', 'cebola', 'Mostra o quadro anterior (vermelho) e o seguinte (azul)'), rgCebola, selFundo,
      linhaZoom);
    function caber() { S.zoom = Math.max(1, Math.min(48, Math.floor(Math.min((area.clientWidth - 30) / S.W, (area.clientHeight - 30) / S.H)))); S.panX = S.panY = 0; desenhar(); }
    const gPrev = el('div', 'px-grupo');
    const pcv = document.createElement('canvas'); pcv.className = 'px-prev';
    const selEsc = E.campo('select', 'Escala', '1', (v) => { S.escalaPrev = +v; prevDesenhar(true); }, { lista: [['1', '1× (pixels reais)'], ['2', '2×'], ['2.5', 'Escala do jogo (2,5×)']] });
    const btPlay = E.botao('⏸', () => { S.tocando = !S.tocando; btPlay.textContent = S.tocando ? '⏸' : '▶'; }, 'Tocar/pausar a prévia (com a duração real de cada quadro)');
    const btFaixa = E.botao('🔁 Só os marcados', () => { S.faixa = S.faixa ? null : (S.selQ.size > 1 ? [...S.selQ].sort((a, b) => a - b) : null); btFaixa.classList.toggle('on', !!S.faixa); if (!S.faixa && S.selQ.size < 2) info('Marque 2 ou mais quadros na tira (Shift+clique) para repetir só esse trecho.'); }, 'Repetir só os quadros marcados na tira');
    const btEspP = E.botao('⇋', () => { S.espelharPrev = !S.espelharPrev; btEspP.classList.toggle('on', S.espelharPrev); }, 'Prévia espelhada (lado do inimigo)');
    gPrev.append(el('b', null, 'Prévia'), pcv, selEsc, btPlay, btFaixa, btEspP);
    const gTr = el('div', 'px-grupo');
    gTr.append(el('b', null, 'Transformar (quadro)'),
      E.botao('⇆ Espelhar', () => transformar('h'), 'Espelha o desenho na origem; o ponto de disparo vai junto'),
      E.botao('⇅ Virar', () => transformar('v'), 'Vira de cabeça para baixo na altura da origem'),
      E.botao('⟳ 90°', () => transformar('r'), 'Gira 90° em volta da origem (o que sair da célula some)'),
      E.botao('×2', () => transformar('x2'), 'Dobra o tamanho (vizinho mais próximo) a partir da origem'),
      E.botao('½', () => transformar('meio'), 'Metade do tamanho (vizinho mais próximo) a partir da origem'),
      el('p', 'es-dica', 'Com Shift: vale para todos os quadros. Setas movem a seleção (ou o quadro inteiro) 1 px; Shift+setas 8 px.'));
    // 021: conferir pé, disparo e trajetória
    const gConf = el('div', 'px-grupo');
    const confRes = el('div', 'es-dica');
    gConf.append(el('b', null, 'Conferir'), ck('〰 Trajetória do pé e do disparo', 'trajeto', 'Liga os pontos de todos os quadros: verde = pé de apoio, rosa = disparo'),
      E.botao('🔍 Conferir agora', () => { const r = conferir(); confRes.textContent = r.avisos.length ? '⚠ ' + r.avisos.join(' · ') : '✔ Pé firme e disparos colados no desenho.'; }, 'Procura pé deslizando entre quadros e disparo nascendo longe do desenho'),
      confRes, el('p', 'es-dica', 'Para repetir espelhado ou em outra escala: ⇋ e Escala na Prévia.'));
    // 042: referência sobreposta
    const gRef = el('div', 'px-grupo');
    const rgRef = document.createElement('input'); rgRef.type = 'range'; rgRef.min = 0.1; rgRef.max = 0.9; rgRef.step = 0.05; rgRef.value = S.refA; rgRef.oninput = () => { S.refA = +rgRef.value; desenhar(); };
    const refTxt = el('small', null, 'Nenhuma');
    gRef.append(el('b', null, 'Referência'),
      E.botao('↺ O original deste quadro', () => { S.ref = { tipo: 'original' }; refTxt.textContent = 'Original (antes de editar)'; desenhar(); }, 'Compara com como o quadro estava quando o editor abriu (pé, mão, peito antes e depois)'),
      E.botao('🧍 Quadro de outro sprite…', () => E.escolherSprite({ titulo: 'Referência por baixo do desenho', inicio: ctx.id, aoEscolher: async (anim, id) => {
        const set = await FF.Assets.loadSprite(id || ctx.id); if (!set) return;
        S.ref = { tipo: 'sprite', set, anim, q: Math.floor(set.anim(anim).frames.length / 2), escala: 1, flip: false };
        refTxt.textContent = (id || ctx.id) + ' / ' + anim; desenhar();
      } }), 'Sobrepõe um quadro de qualquer sprite (outro personagem, a pose parada…) alinhado na origem'),
      E.botao('⇋', () => { if (S.ref && S.ref.tipo === 'sprite') { S.ref.flip = !S.ref.flip; desenhar(); } }, 'Espelhar a referência'),
      E.botao('◀▶ quadro', () => { if (S.ref && S.ref.set) { S.ref.q = (S.ref.q + 1) % S.ref.set.anim(S.ref.anim).frames.length; desenhar(); } }, 'Próximo quadro da referência'),
      E.botao('✕', () => { S.ref = null; refTxt.textContent = 'Nenhuma'; desenhar(); }, 'Tirar a referência'),
      refTxt, rgRef);
    // 060: trechos nomeados (guardados na animação: anim.tags)
    const gTag = el('div', 'px-grupo');
    const listaTags = el('div', 'px-tags');
    const renderTags = () => {
      listaTags.innerHTML = '';
      S.tags.forEach((t, k) => {
        const b = E.botao('🏷 ' + t.nome + ' (' + (t.de + 1) + '–' + (t.ate + 1) + ')', () => { S.selQ = new Set(); for (let i = t.de; i <= Math.min(t.ate, S.q.length - 1); i++) S.selQ.add(i); S.faixa = [...S.selQ]; btFaixa.classList.add('on'); S.i = t.de; tudo(); }, 'Marca e repete só este trecho na prévia');
        const x = E.botao('✕', () => { passo('Tirar trecho'); S.tags.splice(k, 1); renderTags(); }, 'Tirar este trecho');
        const ln = el('div', 'px-linha'); ln.append(b, x); listaTags.appendChild(ln);
      });
    };
    gTag.append(el('b', null, 'Trechos'), listaTags, E.botao('＋ Trecho dos marcados…', async () => {
      const m = S.selQ.size ? [...S.selQ].sort((a, b) => a - b) : [S.i];
      const nomes = ['parado', 'preparação', 'ataque', 'guarda', 'retorno'];
      const n = await E.perguntar('🏷 Trecho', 'Nome do trecho dos quadros ' + (m[0] + 1) + '–' + (m[m.length - 1] + 1) + ':', nomes[S.tags.length % nomes.length]);
      if (!n) return;
      passo('Trecho'); S.tags.push({ nome: String(n).trim(), de: m[0], ate: m[m.length - 1] }); renderTags();
    }, 'Dá nome a um trecho (parado, preparação, ataque, guarda, retorno). Fica guardado na animação.'),
      el('p', 'es-dica', 'Variantes: ＋ Variante grava uma animação nova; desenhos iguais viram uma imagem só no atlas.'));
    renderTags();
    S._renderTags = renderTags;
    // 059: camadas (corpo, arma, sombra, aura): ordem, ver, travar, opacidade; juntadas ao aplicar
    const gCam = el('div', 'px-grupo');
    const listaCam = el('div', 'px-cams');
    const renderCams = () => {
      listaCam.innerHTML = '';
      S.camadas.slice().reverse().forEach(c => {   // de cima para baixo, como num editor
        const ln = el('div', 'px-cam' + (c.id === S.camAtiva ? ' ativa' : ''));
        const nm = el('button', 'px-cam-nome'); nm.textContent = c.nome; nm.title = 'Desenhar nesta camada'; nm.onclick = () => { S.camAtiva = c.id; renderCams(); info('Camada ativa: ' + c.nome); };
        const v = E.botao(c.vis ? '👁' : '🙈', () => { c.vis = !c.vis; renderCams(); desenhar(); renderTira(); }, c.vis ? 'Ocultar (só no editor; ao aplicar entra igual)' : 'Mostrar');
        const t = E.botao(c.trava ? '🔒' : '🔓', () => { c.trava = !c.trava; renderCams(); }, c.trava ? 'Destravar' : 'Travar (não pinta por engano)');
        const up = E.botao('▲', () => { const i = S.camadas.indexOf(c); if (i < S.camadas.length - 1) { passo('Subir camada'); S.camadas.splice(i, 1); S.camadas.splice(i + 1, 0, c); renderCams(); desenhar(); renderTira(); } }, 'Subir');
        const dn = E.botao('▼', () => { const i = S.camadas.indexOf(c); if (i > 0) { passo('Descer camada'); S.camadas.splice(i, 1); S.camadas.splice(i - 1, 0, c); renderCams(); desenhar(); renderTira(); } }, 'Descer');
        const op = document.createElement('input'); op.type = 'range'; op.min = 0.1; op.max = 1; op.step = 0.05; op.value = c.alpha; op.title = 'Opacidade'; let ajustando = false;
        op.oninput = () => {
          if (!ajustando) { passo('Opacidade da camada'); ajustando = true; }
          c.alpha = +op.value; desenhar();
        };
        op.onchange = () => { ajustando = false; redesenharMinis(); };
        ln.append(nm, v, t, up, dn, op);
        if (c.id !== 'base') ln.appendChild(E.botao('✕', async () => {
          if (!(await E.confirmar('Apagar camada', 'Apagar a camada "' + c.nome + '" de todos os quadros?', 'Apagar', true))) return;
          passo('Apagar camada'); S.camadas = S.camadas.filter(x => x !== c); S.q = S.q.map(q => { if (!q.cams || !q.cams[c.id]) return q; const cams = Object.assign({}, q.cams); delete cams[c.id]; return Object.assign({}, q, { cams }); });
          if (S.camAtiva === c.id) S.camAtiva = 'base'; renderCams(); tudo();
        }, 'Apagar a camada'));
        listaCam.appendChild(ln);
      });
    };
    gCam.append(el('b', null, 'Camadas'), listaCam,
      E.botao('＋ Camada…', async () => {
        const nomes = ['Arma', 'Sombra', 'Aura', 'Efeito'];
        const n = await E.perguntar('＋ Camada', 'Nome da camada (fica por cima da ativa):', nomes[(S.camadas.length - 1) % nomes.length]);
        if (!n) return;
        const id = 'c' + Date.now().toString(36);
        const i = S.camadas.findIndex(c => c.id === S.camAtiva);
        passo('Criar camada');
        S.camadas.splice(i + 1, 0, { id, nome: String(n).trim(), vis: true, alpha: 1, trava: false });
        S.camAtiva = id; renderCams(); desenhar();
      }, 'Camada nova vazia em todos os quadros (exposições do mesmo desenho dividem a camada)'),
      E.botao('⤓ Juntar com a de baixo', () => {
        const i = S.camadas.findIndex(c => c.id === S.camAtiva); if (i <= 0) return;
        const de = S.camadas[i], para = S.camadas[i - 1];
        passo('Juntar camadas');
        S.q = S.q.map(q => {
          const cima = imgCam(q, de.id), baixo = imgCam(q, para.id);
          if (de.id !== 'base' && !cima && (!baixo || para.alpha === 1)) return q;
          const cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H;
          const x = cv.getContext('2d');
          if (baixo) { x.globalAlpha = para.alpha; x.drawImage(canv(baixo), 0, 0); }
          if (cima) { x.globalAlpha = de.alpha; x.drawImage(canv(cima), 0, 0); }
          const destino = de.id === 'base' ? 'base' : para.id;
          const r = comCam(q, destino, I.deCanvas(cv));
          const cams = { ...r.cams }; delete cams[de.id];
          if (de.id === 'base') delete cams[para.id];
          return { ...r, cams };
        });
        if (de.id === 'base') para.id = 'base';
        para.alpha = 1;
        S.camadas.splice(i, 1); S.camAtiva = para.id; renderCams(); tudo();
      }, 'Junta a camada ativa na de baixo (todos os quadros)'),
      el('p', 'es-dica', 'Ocultar e travar valem só aqui. Ao aplicar, as camadas são juntadas (com a opacidade) num desenho só — o jogo recebe um quadro por desenho, como antes.'));
    renderCams();
    lado.append(gCam, gCor, gAlc, gVer, gPrev, gConf, gRef, gTag, gTr);

    document.body.appendChild(raiz);
    E.atualizarFocoModal(); cv.focus();
    const ctx2 = cv.getContext('2d');

    // ---------------------------------------------------------------- utilidades de pixel
    const Q = () => S.q[S.i];
    const ler = (im, x, y) => { if (x < 0 || y < 0 || x >= im.largura || y >= im.altura) return null; const o = (y * im.largura + x) * 4, d = im.rgba; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; };
    const igual = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] || (a && b && a[3] === 0 && b[3] === 0);
    // copy-on-write: a 1ª mudança de um gesto copia a imagem do quadro (e das exposições, se o alcance for o desenho)
    let gesto = null;
    function comecarGesto(rot) { gesto = { rot, feitos: new Map() }; passo(rot); }
    // ---- 059: camadas
    let uid = 1;
    const idImg = (im) => im ? (im._uid || (im._uid = uid++)) : 0;
    const imgCam = (q, id) => id === 'base' ? q.img : (q.cams && q.cams[id]) || null;
    const comCam = (q, id, im) => id === 'base' ? Object.assign({}, q, { img: im }) : Object.assign({}, q, { cams: Object.assign({}, q.cams, { [id]: im }) });
    const camDe = (id) => S.camadas.find(c => c.id === id);
    // composição: soVisiveis = como aparece no editor; sem = o que vai para o jogo (todas, com a opacidade)
    function compCanvas(q, soVisiveis) {
      const lista = S.camadas.filter(c => (!soVisiveis || c.vis) && imgCam(q, c.id));
      if (lista.length === 1 && lista[0].alpha === 1) return canv(imgCam(q, lista[0].id));
      const chave = (soVisiveis ? 'v' : 't') + lista.map(c => c.id + ':' + c.alpha + ':' + idImg(imgCam(q, c.id)) + '.' + (imgCam(q, c.id)._ver || 0)).join('|');
      q._comp = q._comp || {};
      if (q._comp[soVisiveis ? 'v' : 't'] && q._comp[soVisiveis ? 'v' : 't'].chave === chave) return q._comp[soVisiveis ? 'v' : 't'].cv;
      const velho = q._comp[soVisiveis ? 'v' : 't'];
      const cv = velho && velho.cv.width === S.W && velho.cv.height === S.H ? velho.cv : document.createElement('canvas');
      if (cv.width !== S.W || cv.height !== S.H) { cv.width = S.W; cv.height = S.H; }
      cv._img = null;
      const x = cv.getContext('2d');
      x.globalAlpha = 1; x.clearRect(0, 0, S.W, S.H);
      lista.forEach(c => { x.globalAlpha = c.alpha; x.drawImage(canv(imgCam(q, c.id)), 0, 0); });
      x.globalAlpha = 1;
      q._comp[soVisiveis ? 'v' : 't'] = { chave, cv };
      return cv;
    }
    function comp(q) {   // FF.Imagem com todas as camadas (para aplicar, conferir e conta-gotas)
      if (S.camadas.length === 1 && S.camadas[0].alpha === 1) return q.img;
      const cv = compCanvas(q, false);
      if (cv._img && cv._img._de === cv) return cv._img;
      const im = I.deCanvas(cv); im._de = cv; cv._img = im; return im;
    }
    // nova versão da imagem; sem pixel marcado depois (sujar), o cache repõe a imagem inteira
    function tocar(im, parcial) { im._ver = (im._ver || 0) + 1; verPix++; if (!parcial) { im._inteira = true; im._suja = null; } }
    function imgEditavel(parcial) {
      const q = Q(), id = S.camAtiva, cam = camDe(id);
      if (cam && cam.trava) return null;
      if (gesto && gesto.feitos.has(S.i)) { const im = imgCam(q, id); if (im) tocar(im, parcial); return im; }
      const atual = imgCam(q, id) || I.criar(S.W, S.H);
      const nova = copiaImg(atual); tocar(nova, parcial);
      if (S.alcance === 'quadro') S.q[S.i] = Object.assign(comCam(q, id, nova), { desenho: seqDesenho++ });
      else S.q.forEach((x, k) => { if (x.desenho === q.desenho) { S.q[k] = comCam(x, id, nova); if (gesto) gesto.feitos.set(k, true); } });
      if (gesto) gesto.feitos.set(S.i, true);
      return nova;
    }
    function pintar(x, y, cor) {
      const im = imgEditavel(true);
      if (!im) { info('🔒 Camada travada'); return; }
      const pt = (px) => { if (px < 0 || y < 0 || px >= im.largura || y >= im.altura) return; sujar(im, px, y); const o = (y * im.largura + px) * 4; im.rgba[o] = cor[0]; im.rgba[o + 1] = cor[1]; im.rgba[o + 2] = cor[2]; im.rgba[o + 3] = cor[3]; };
      if (S.sel && !(x >= S.sel.x && y >= S.sel.y && x < S.sel.x + S.sel.w && y < S.sel.y + S.sel.h)) return;   // com seleção, só pinta dentro
      pt(x);
      if (S.espelho) pt(2 * S.ax - x - 1);
    }
    // traço contínuo: preenche o caminho entre dois eventos do ponteiro (sem buracos em traços rápidos)
    function linha(x0, y0, x1, y1, fn) {
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy, x = x0, y = y0;
      for (let n = 0; n < 4096; n++) { fn(x, y); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
    }
    function balde(x, y, cor) {
      const im0 = imgCam(Q(), S.camAtiva) || I.criar(S.W, S.H), alvo = ler(im0, x, y);
      if (!alvo || igual(alvo, cor)) return;
      const im = imgEditavel(); if (!im) return;
      const W = im.largura, H = im.altura, vis = new Uint8Array(W * H), pilha = [x, y];
      const dentro = (px, py) => !S.sel || (px >= S.sel.x && py >= S.sel.y && px < S.sel.x + S.sel.w && py < S.sel.y + S.sel.h);
      while (pilha.length) {
        const py = pilha.pop(), px = pilha.pop();
        if (px < 0 || py < 0 || px >= W || py >= H || vis[py * W + px] || !dentro(px, py)) continue;
        vis[py * W + px] = 1;
        if (!igual(ler(im, px, py), alvo)) continue;
        const o = (py * W + px) * 4; im.rgba[o] = cor[0]; im.rgba[o + 1] = cor[1]; im.rgba[o + 2] = cor[2]; im.rgba[o + 3] = cor[3];
        pilha.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
      }
    }
    function usarCor(c) {
      if (!c || c[3] === 0) return;
      S.cor = [c[0], c[1], c[2], 255]; inCor.value = hex(c[0], c[1], c[2]);
      const h = inCor.value; S.recentes = [h].concat(S.recentes.filter(x => x !== h)).slice(0, 12); renderPaleta();
    }

    // ---------------------------------------------------------------- desenho
    const offs = () => ({ ox: Math.round((cv.width - S.W * S.zoom) / 2 + S.panX), oy: Math.round((cv.height - S.H * S.zoom) / 2 + S.panY) });
    const xadrez = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#2a2638'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#3a3550'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); return c; })();
    const corFundo = () => ({ escuro: '#0d0a16', claro: '#e8e6f0', cenario: '#5d9a4a' })[S.fundo];
    const cache = new WeakMap();
    // ⚡ cache por imagem: a mesma imagem editada no lugar (traço) só repõe o retângulo que mudou
    const canv = (im) => {
      let c = cache.get(im);
      if (!c || c._v !== im.rgba) { c = I.paraCanvas(im); c._v = im.rgba; c._ver = im._ver || 0; im._suja = null; im._inteira = false; cache.set(im, c); return c; }
      if (c._ver !== (im._ver || 0)) {
        const x = c.getContext('2d'), r = im._suja, dados = new ImageData(im.rgba, im.largura, im.altura);
        if (r && !im._inteira) x.putImageData(dados, 0, 0, r.x0, r.y0, r.x1 - r.x0 + 1, r.y1 - r.y0 + 1); else x.putImageData(dados, 0, 0);
        c._ver = im._ver || 0; im._suja = null; im._inteira = false;
      }
      return c;
    };
    // marca a imagem como mudada (sem retângulo = inteira); verPix muda a cada edição (prévia, paleta)
    let verPix = 0;
    function sujar(im, x, y) {
      if (im._inteira) return;
      const r = im._suja;
      if (!r) im._suja = { x0: x, y0: y, x1: x, y1: y };
      else { if (x < r.x0) r.x0 = x; if (y < r.y0) r.y0 = y; if (x > r.x1) r.x1 = x; if (y > r.y1) r.y1 = y; }
    }
    let mouse = null;
    // ⚡ o tamanho da área só é lido quando ela muda (ler a cada desenho força o navegador a refazer o layout)
    let tamArea = null;
    if (window.ResizeObserver) new ResizeObserver(() => { tamArea = null; pedirDesenho(); }).observe(area);
    // ⚡ eventos do ponteiro chegam mais rápido que a tela: junta tudo num desenho por quadro
    let pedido = 0;
    function pedirDesenho() { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; if (document.body.contains(raiz)) desenhar(); }); }
    // casca de cebola tingida, refeita só quando o quadro vizinho muda
    const cebolas = new WeakMap();
    function cebolaDe(q, tom) {
      const base = compCanvas(q, true), chave = tom + idImg(q.img) + '.' + (q.img._ver || 0) + JSON.stringify(Object.entries(q.cams || {}).map(([k, v]) => k + (v ? idImg(v) + '.' + (v._ver || 0) : ''))) + S.camadas.map(c => c.id + c.vis + c.alpha).join();
      let m = cebolas.get(q); if (!m) { m = {}; cebolas.set(q, m); }
      if (m[tom] && m[tom].chave === chave) return m[tom].cv;
      const t = (m[tom] && m[tom].cv) || document.createElement('canvas'); t.width = S.W; t.height = S.H; const tx = t.getContext('2d');
      tx.drawImage(base, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = tom + '0.55)'; tx.fillRect(0, 0, S.W, S.H);
      m[tom] = { chave, cv: t };
      return t;
    }
    function desenhar() {
      if (pedido) { cancelAnimationFrame(pedido); pedido = 0; }
      if (!tamArea) { const r = area.getBoundingClientRect(); tamArea = { w: Math.max(50, Math.floor(r.width)), h: Math.max(50, Math.floor(r.height)) }; }
      if (cv.width !== tamArea.w || cv.height !== tamArea.h) { cv.width = tamArea.w; cv.height = tamArea.h; }
      const c = ctx2, z = S.zoom, { ox, oy } = offs();
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#100c1c'; c.fillRect(0, 0, cv.width, cv.height);
      if (S.fundo === 'xadrez') { c.save(); c.fillStyle = c.createPattern(xadrez, 'repeat'); c.fillRect(ox, oy, S.W * z, S.H * z); c.restore(); }
      else { c.fillStyle = corFundo(); c.fillRect(ox, oy, S.W * z, S.H * z); }
      if (S.cebola) {
        const ant = S.q[S.i - 1] || (S.loop ? S.q[S.q.length - 1] : null), seg = S.q[S.i + 1] || (S.loop ? S.q[0] : null);
        [[ant, 'rgba(255,60,60,'], [seg, 'rgba(60,140,255,']].forEach(([q, tom]) => {
          if (!q || q === Q()) return;
          const t = cebolaDe(q, tom);
          c.globalAlpha = S.cebolaA; c.drawImage(t, ox, oy, S.W * z, S.H * z); c.globalAlpha = 1;
        });
      }
      // 042: referência por baixo (o original deste quadro ou um quadro de outro sprite), alinhada na origem
      if (S.ref) {
        c.globalAlpha = S.refA;
        if (S.ref.tipo === 'original') { const o = quadrosIni[S.i]; if (o) c.drawImage(canv(o), ox, oy, S.W * z, S.H * z); }
        else if (S.ref.set) { const fr = S.ref.set.anim(S.ref.anim).frames[Math.min(S.ref.q, S.ref.set.anim(S.ref.anim).frames.length - 1)]; if (fr) FF.drawFrame(c, S.ref.set, fr, ox + S.ax * z, oy + S.ay * z, z * (S.ref.escala || 1), !!S.ref.flip); }
        c.globalAlpha = 1;
      }
      c.drawImage(compCanvas(Q(), true), ox, oy, S.W * z, S.H * z);
      if (S.trajeto) desenharTrajeto(c, ox, oy, z);
      if (S.flutuante) c.drawImage(canv(S.flutuante.img), ox + S.flutuante.x * z, oy + S.flutuante.y * z, S.flutuante.img.largura * z, S.flutuante.img.altura * z);
      if (S.grade && z >= 6) {
        c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; c.beginPath();
        for (let x = 0; x <= S.W; x++) { c.moveTo(ox + x * z + 0.5, oy); c.lineTo(ox + x * z + 0.5, oy + S.H * z); }
        for (let y = 0; y <= S.H; y++) { c.moveTo(ox, oy + y * z + 0.5); c.lineTo(ox + S.W * z, oy + y * z + 0.5); }
        c.stroke();
      }
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.strokeRect(ox - 0.5, oy - 0.5, S.W * z + 1, S.H * z + 1);
      // origem (pés) e pontos de disparo (061: sempre à vista, mudam junto com as transformações)
      const oxp = ox + S.ax * z, oyp = oy + S.ay * z;
      c.strokeStyle = '#ffd84a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(oxp - 8, oyp); c.lineTo(oxp + 8, oyp); c.moveTo(oxp, oyp - 8); c.lineTo(oxp, oyp + 8); c.stroke();
      (Q().pontos || []).forEach((p, k) => { const px = oxp + p[0] * z, py = oyp + p[1] * z; c.strokeStyle = '#ff5ad0'; c.beginPath(); c.arc(px, py, 5, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#ff5ad0'; c.font = '10px sans-serif'; c.fillText('🎯' + (k ? k + 1 : ''), px + 6, py - 6); });
      if (S.sel) { c.setLineDash([4, 3]); c.strokeStyle = '#7dffb0'; c.strokeRect(ox + S.sel.x * z + 0.5, oy + S.sel.y * z + 0.5, S.sel.w * z, S.sel.h * z); c.setLineDash([]); }
      if (lin) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(ox + (lin.x0 + 0.5) * z, oy + (lin.y0 + 0.5) * z); c.lineTo(ox + (lin.x1 + 0.5) * z, oy + (lin.y1 + 0.5) * z); c.stroke(); }
      // cursor: o pixel exato que vai mudar (052)
      if (mouse && mouse.x >= 0 && mouse.y >= 0 && mouse.x < S.W && mouse.y < S.H) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(ox + mouse.x * z + 0.5, oy + mouse.y * z + 0.5, z - 1, z - 1); }
      zoomTxt.textContent = z + '×';
      statusTxt();
    }
    // 021: pé de apoio (meio dos pixels da linha mais baixa) e disparo de cada quadro, relativos à origem
    const cachePontos = new WeakMap();
    function pontosDe(q) {
      const im0 = comp(q), chave = (im0._ver || 0) + ':' + S.ax + ',' + S.ay + ':' + JSON.stringify(q.pontos || null), c0 = cachePontos.get(im0);
      if (c0 && c0.chave === chave) return c0.r;
      const r = pontosDe0(q, im0); cachePontos.set(im0, { chave, r }); return r;
    }
    function pontosDe0(q, im) {
      const W = im.largura, H = im.altura, d = im.rgba;
      let pe = null;
      for (let y = H - 1; y >= 0 && !pe; y--) { let soma = 0, n = 0; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { soma += x; n++; } if (n) pe = [soma / n - S.ax, y - S.ay]; }
      const disp = q.pontos && q.pontos[0] ? q.pontos[0] : null;
      let distMao = null;
      if (disp) {   // distância do disparo até o pixel opaco mais perto
        const px = S.ax + disp[0], py = S.ay + disp[1]; let best = 1e9;
        for (let y = Math.max(0, py - 24); y < Math.min(H, py + 25); y++) for (let x = Math.max(0, px - 24); x < Math.min(W, px + 25); x++) if (d[(y * W + x) * 4 + 3] > 40) best = Math.min(best, Math.hypot(x - px, y - py));
        distMao = best === 1e9 ? 25 : Math.round(best);
      }
      return { pe, disp, distMao };
    }
    function conferir() {
      const pts = S.q.map(pontosDe), avisos = [];
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1].pe, b = pts[k].pe;
        if (a && b && Math.abs(a[1]) < 3 && Math.abs(b[1]) < 3 && Math.abs(b[0] - a[0]) > 2.5) avisos.push('pé desliza ' + Math.round(Math.abs(b[0] - a[0])) + ' px do quadro ' + k + ' para o ' + (k + 1));
      }
      pts.forEach((p, k) => { if (p.distMao != null && p.distMao > 6) avisos.push('disparo do quadro ' + (k + 1) + ' nasce a ' + p.distMao + ' px do desenho'); });
      return { pts, avisos };
    }
    function desenharTrajeto(c, ox, oy, z) {
      const { pts } = conferir();
      const linha = (sel, cor) => {
        c.strokeStyle = cor; c.lineWidth = 1.5; c.beginPath(); let ok = false;
        pts.forEach((p) => { const v = p[sel]; if (!v) return; const x = ox + (S.ax + v[0]) * z, y = oy + (S.ay + v[1]) * z; if (!ok) { c.moveTo(x, y); ok = true; } else c.lineTo(x, y); });
        c.stroke();
        pts.forEach((p, k) => { const v = p[sel]; if (!v) return; const x = ox + (S.ax + v[0]) * z, y = oy + (S.ay + v[1]) * z; c.fillStyle = k === S.i ? '#fff' : cor; c.beginPath(); c.arc(x, y, k === S.i ? 4 : 2.5, 0, Math.PI * 2); c.fill(); });
      };
      linha('pe', '#7dffb0'); linha('disp', '#ff5ad0');
    }
    // ⚡ cor debaixo do cursor sem montar a imagem inteira de todas as camadas
    function lerVisto(q, x, y) {
      if (x < 0 || y < 0 || x >= S.W || y >= S.H) return null;
      if (S.camadas.length === 1 && S.camadas[0].alpha === 1 && S.camadas[0].vis) return ler(q.img, x, y);
      const d = compCanvas(q, true).getContext('2d').getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2], d[3]];
    }
    function statusTxt(extra) {
      const q = Q(), c = mouse && lerVisto(q, mouse.x, mouse.y);
      status.textContent = 'Quadro ' + (S.i + 1) + '/' + S.q.length + ' · célula ' + S.W + '×' + S.H + ' px · origem ' + S.ax + ',' + S.ay +
        (mouse ? ' · x ' + (mouse.x - S.ax) + ', y ' + (mouse.y - S.ay) + ' (pixel ' + mouse.x + ',' + mouse.y + ')' + (c ? ' ' + (c[3] ? hex(c[0], c[1], c[2]) : 'transparente') : '') : '') +
        ' · ' + (q.dur) + ' tempo(s) a ' + S.fps + ' fps = ' + Math.round(q.dur / S.fps * 1000) + ' ms' + (extra ? ' · ' + extra : '');
    }
    let infoT = null;
    function info(t) {
      const q = Q(), exp = S.q.filter(x => x.desenho === q.desenho).length, fora = usosFora.get(q.ret);
      avisoAlc.textContent = (exp > 1 ? 'Este desenho aparece em ' + exp + ' quadros desta animação. ' : 'Desenho só deste quadro. ') + (fora && q.img === quadrosOrig.get(q.ret) ? 'Também é usado em: ' + [...fora].join(', ') + ' (essas não mudam: a edição grava uma imagem nova).' : '');
      if (t) { statusTxt(t); clearTimeout(infoT); infoT = setTimeout(() => statusTxt(), 2500); }
    }
    const quadrosOrig = new Map(quadros.map(q => [q.ret, q.img]));
    const quadrosIni = quadros.map(q => q.img);

    // tira de quadros (040): índice, duração, desenhos compartilhados, marcar vários
    function renderTira() {
      tira.innerHTML = '';
      const cores = new Map(); let k = 0;
      S.q.forEach(q => { if (S.q.filter(x => x.desenho === q.desenho).length > 1 && !cores.has(q.desenho)) cores.set(q.desenho, 'hsl(' + ((k++ * 67) % 360) + ',80%,60%)'); });
      S.q.forEach((q, n) => {
        const b = el('div', 'px-q' + (n === S.i ? ' atual' : '') + (S.selQ.has(n) ? ' marcado' : ''));
        const c = document.createElement('canvas'); const lado = 48, s = Math.min(lado / S.W, lado / S.H);
        c.width = Math.max(1, Math.round(S.W * s)); c.height = Math.max(1, Math.round(S.H * s));
        const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(compCanvas(q, true), 0, 0, c.width, c.height); c._q = n;
        const n1 = el('span', 'px-qn', String(n + 1)), d = el('span', 'px-qd', q.dur + 't');
        b.append(c, n1, d);
        if (cores.has(q.desenho)) { const m = el('i', 'px-qlig'); m.style.background = cores.get(q.desenho); m.title = 'Mesmo desenho de outros quadros com esta cor'; b.appendChild(m); }
        b.title = 'Quadro ' + (n + 1) + ' · ' + q.dur + ' tempo(s) · clique: editar · Shift+clique: marcar vários · duplo clique: duração';
        b.onclick = (e) => {
          if (e.shiftKey) { if (S.selQ.has(n)) S.selQ.delete(n); else S.selQ.add(n); }
          else { S.selQ.clear(); S.i = n; S.sel = null; soltarFlutuante(); }
          tudo();
        };
        b.ondblclick = () => duracao();
        tira.appendChild(b);
      });
      const bar = el('div', 'px-tira-bts');
      bar.append(
        E.botao('＋ Vazio', () => { passo('Quadro vazio'); S.q.splice(S.i + 1, 0, { img: I.criar(S.W, S.H), dur: 1, pontos: null, desenho: seqDesenho++ }); S.i++; tudo(); }, 'Quadro transparente depois do atual (pausa/sumir)'),
        E.botao('⧉ Duplicar', () => { passo('Duplicar desenho'); const q = Q(); S.q.splice(S.i + 1, 0, Object.assign({}, q, { img: copiaImg(q.img), cams: Object.fromEntries(Object.entries(q.cams || {}).map(([k, v]) => [k, v && copiaImg(v)])), desenho: seqDesenho++, pontos: q.pontos && JSON.parse(JSON.stringify(q.pontos)) })); S.i++; tudo(); }, 'Copia os pixels: um desenho novo, independente'),
        E.botao('↻ Repetir', () => { passo('Repetir exposição'); const q = Q(); S.q.splice(S.i + 1, 0, Object.assign({}, q)); S.i++; tudo(); }, 'Mostra o mesmo desenho mais uma vez (não ocupa espaço novo no atlas)'),
        E.botao('◀', () => mover(-1), 'Mover o quadro para a esquerda'),
        E.botao('▶', () => mover(1), 'Mover o quadro para a direita'),
        E.botao('⏱ Duração…', () => duracao(), 'Duração do quadro atual ou dos marcados (em tempos: 1 tempo = 1/fps s)'),
        E.botao('🗑', () => { if (S.q.length < 2) return; passo('Apagar quadro'); const alvo = S.selQ.size ? [...S.selQ] : [S.i]; S.q = S.q.filter((_, k) => !alvo.includes(k)); if (!S.q.length) S.q = [{ img: I.criar(S.W, S.H), dur: 1, desenho: seqDesenho++ }]; S.selQ.clear(); S.i = Math.min(S.i, S.q.length - 1); tudo(); }, 'Apagar o quadro (ou os marcados)'),
      );
      const fpsEl = E.campo('numero', 'fps', S.fps, (v, digitando) => {
        if (digitando) return;
        const fps = Number.isFinite(v) ? Math.max(1, Math.min(60, Math.round(v))) : S.fps;
        fpsEl._inp.value = fps;
        if (fps !== S.fps) { passo('FPS'); S.fps = fps; info(); }
      }, { min: 1, max: 60, passo: 1 });
      const loopEl = E.campo('check', 'Repetir (loop)', S.loop, (v) => { passo('Loop'); S.loop = v; });
      bar.append(fpsEl, loopEl);
      tira.appendChild(bar);
    }
    // ⚡ depois de um traço: só redesenha as miniaturas (sem refazer a tira inteira)
    function redesenharMinis() {
      const cs = tira.querySelectorAll('.px-q canvas');
      if (cs.length !== S.q.length) { renderTira(); return; }
      cs.forEach((c, n) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; x.drawImage(compCanvas(S.q[n], true), 0, 0, c.width, c.height); });
    }
    function mover(d) { const j = S.i + d; if (j < 0 || j >= S.q.length) return; passo('Mover quadro'); const t = S.q[S.i]; S.q[S.i] = S.q[j]; S.q[j] = t; S.i = j; tudo(); }
    async function duracao() {
      const alvo = S.selQ.size ? [...S.selQ] : [S.i];
      const v = await E.perguntar('⏱ Duração', 'Duração em tempos (1 tempo = 1/' + S.fps + ' s) para ' + alvo.length + ' quadro(s):', String(Q().dur));
      const n = parseFloat(String(v || '').replace(',', '.'));
      if (!(n > 0)) return;
      passo('Duração'); alvo.forEach(k => { S.q[k] = Object.assign({}, S.q[k], { dur: Math.round(n * 1000) / 1000 }); }); tudo();
    }

    // ⚡ cores de cada desenho contadas uma vez (números inteiros, sem montar texto para cada pixel)
    const cachoCores = new WeakMap();
    function contarCores(im) {
      const c = cachoCores.get(im); if (c && c.ver === (im._ver || 0)) return c.mapa;
      const d = im.rgba, num = new Map();
      for (let o = 0; o < d.length; o += 4) if (d[o + 3] > 0) { const k = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2]; num.set(k, (num.get(k) || 0) + 1); }
      const mapa = new Map(); num.forEach((n, k) => mapa.set('#' + k.toString(16).padStart(6, '0'), n));
      cachoCores.set(im, { ver: im._ver || 0, mapa }); return mapa;
    }
    let paletaT = 0;
    function paletaDepois() { clearTimeout(paletaT); paletaT = setTimeout(() => { if (document.body.contains(raiz)) renderPaleta(); }, 350); }
    function renderPaleta() {
      recEl.innerHTML = ''; S.recentes.forEach(h => { const b = el('button', 'px-cor'); b.style.background = h; b.title = h; b.onclick = () => usarCor(deHex(h)); recEl.appendChild(b); });
      palEl.innerHTML = '';
      const cont = new Map(), vistas = new Set();
      S.q.forEach(q => { const im = comp(q); if (vistas.has(im)) return; vistas.add(im); contarCores(im).forEach((n, h) => cont.set(h, (cont.get(h) || 0) + n)); });
      [...cont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 48).forEach(([h]) => { const b = el('button', 'px-cor'); b.style.background = h; b.title = h; b.onclick = () => usarCor(deHex(h)); palEl.appendChild(b); });
    }

    // ---------------------------------------------------------------- seleção flutuante
    function soltarFlutuante() {
      if (!S.flutuante) return;
      const f = S.flutuante; S.flutuante = null;
      const im = imgEditavel(); if (!im) return;
      for (let y = 0; y < f.img.altura; y++) for (let x = 0; x < f.img.largura; x++) {
        const tx = f.x + x, ty = f.y + y; if (tx < 0 || ty < 0 || tx >= im.largura || ty >= im.altura) continue;
        const so = (y * f.img.largura + x) * 4; if (!f.img.rgba[so + 3]) continue;
        im.rgba.set(f.img.rgba.subarray(so, so + 4), (ty * im.largura + tx) * 4);
      }
      gesto = null;
    }
    function levantarSelecao() {
      if (S.flutuante || !S.sel) return;
      comecarGesto('Mover seleção');
      const im = imgEditavel(), r = S.sel; if (!im) { info('🔒 Camada travada'); return; }
      S.flutuante = { img: I.recortar(im, r), x: r.x, y: r.y };
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (x >= 0 && y >= 0 && x < im.largura && y < im.altura) im.rgba.fill(0, (y * im.largura + x) * 4, (y * im.largura + x) * 4 + 4);
    }
    function moverTudo(dx, dy) {
      if (S.sel) { levantarSelecao(); if (!S.flutuante) return; S.flutuante.x += dx; S.flutuante.y += dy; S.sel.x += dx; S.sel.y += dy; desenhar(); return; }
      comecarGesto('Mover quadro');
      const im = imgEditavel(); if (!im) { gesto = null; info('🔒 Camada travada'); return; }
      const src = copiaImg(im);
      im.rgba.fill(0);
      for (let y = 0; y < im.altura; y++) for (let x = 0; x < im.largura; x++) { const sx = x - dx, sy = y - dy; if (sx < 0 || sy < 0 || sx >= im.largura || sy >= im.altura) continue; im.rgba.set(src.rgba.subarray((sy * im.largura + sx) * 4, (sy * im.largura + sx) * 4 + 4), (y * im.largura + x) * 4); }
      gesto = null; tudo();
    }

    // ---------------------------------------------------------------- transformações (061)
    function transformarQuadro(k, tipo) {
      // 059: todas as camadas do quadro mudam juntas (continuam alinhadas)
      const q = S.q[k];
      const tImg = (src) => {
      const W = S.W, H = S.H, out = I.criar(W, H), ax = S.ax, ay = S.ay;
      const mapa = { h: (x, y) => [2 * ax - x - 1, y], v: (x, y) => [x, 2 * ay - y - 1], r: (x, y) => [ax - (y - ay) - 1, ay + (x - ax)] };
      if (tipo === 'x2' || tipo === 'meio') {
        const f = tipo === 'x2' ? 2 : 0.5;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = Math.floor(ax + (x - ax) / f), sy = Math.floor(ay + (y - ay) / f); const c = ler(src, sx, sy); if (c && c[3]) out.rgba.set(c, (y * W + x) * 4); }
      } else {
        const m = mapa[tipo];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = ler(src, x, y); if (!c || !c[3]) continue; const [tx, ty] = m(x, y); if (tx >= 0 && ty >= 0 && tx < W && ty < H) out.rgba.set(c, (ty * W + tx) * 4); }
      }
      return out;
      };
      const out = tImg(q.img), cams = {};
      Object.entries(q.cams || {}).forEach(([id, im]) => { if (im) cams[id] = tImg(im); });
      const pt = (p) => tipo === 'h' ? [-p[0], p[1]] : tipo === 'v' ? [p[0], -p[1]] : tipo === 'r' ? [-p[1], p[0]] : tipo === 'x2' ? [p[0] * 2, p[1] * 2] : [Math.round(p[0] / 2), Math.round(p[1] / 2)];
      S.q[k] = Object.assign({}, q, { img: out, cams, pontos: q.pontos ? q.pontos.map(pt) : null });
      return q.desenho;
    }
    function transformar(tipo, todos) {
      todos = todos || (window.event && window.event.shiftKey);
      soltarFlutuante(); S.sel = null;
      passo('Transformar ' + tipo + (todos ? ' (todos)' : ''));
      if (todos) { const feitos = new Map(); S.q.forEach((q, k) => { if (feitos.has(q.desenho)) { S.q[k] = Object.assign({}, q, { img: feitos.get(q.desenho).img, cams: feitos.get(q.desenho).cams, pontos: feitos.get(q.desenho).pontos }); return; } transformarQuadro(k, tipo); feitos.set(q.desenho, S.q[k]); }); }
      else {
        const d = Q().desenho; transformarQuadro(S.i, tipo);
        if (S.alcance === 'desenho') S.q.forEach((q, k) => { if (k !== S.i && q.desenho === d) S.q[k] = Object.assign({}, q, { img: Q().img, cams: Q().cams, pontos: Q().pontos }); });
        else Q().desenho = seqDesenho++;
      }
      tudo();
    }

    function trocarCor() {
      info('Clique na cor do desenho que vai virar ' + hex(S.cor[0], S.cor[1], S.cor[2]) + '…');
      S.ferr = 'troca'; marcarFerr();
    }
    async function fazerTroca(de) {
      const esc = await E.escolha('🔁 Trocar cor', 'Trocar ' + hex(de[0], de[1], de[2]) + ' por ' + hex(S.cor[0], S.cor[1], S.cor[2]) + ' em:', [{ txt: S.sel ? 'Só na seleção' : 'Só neste quadro', valor: 'q' }, { txt: 'Toda a animação', valor: 'a', cls: 'es-bt-ouro' }]);
      S.ferr = 'lapis'; marcarFerr();
      if (!esc) return;
      passo('Trocar cor');
      const troca = (im, r) => { const n = copiaImg(im); for (let y = 0; y < n.altura; y++) for (let x = 0; x < n.largura; x++) { if (r && !(x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h)) continue; const o = (y * n.largura + x) * 4; if (n.rgba[o + 3] && n.rgba[o] === de[0] && n.rgba[o + 1] === de[1] && n.rgba[o + 2] === de[2]) { n.rgba[o] = S.cor[0]; n.rgba[o + 1] = S.cor[1]; n.rgba[o + 2] = S.cor[2]; } } return n; };
      // 059: troca só na camada ativa
      const id = S.camAtiva;
      if (camDe(id) && camDe(id).trava) { info('🔒 Camada travada'); return; }
      if (esc === 'a') { const feitos = new Map(); S.q = S.q.map(q => { const im = imgCam(q, id); if (!im) return q; if (!feitos.has(im)) feitos.set(im, troca(im)); return comCam(q, id, feitos.get(im)); }); }
      else { const d = Q().desenho, im0 = imgCam(Q(), id); if (!im0) { tudo(); return; } const n = troca(im0, S.sel); S.q = S.q.map((q, k) => (k === S.i || (S.alcance === 'desenho' && q.desenho === d)) ? comCam(q, id, n) : q); }
      tudo();
    }

    // ---------------------------------------------------------------- ponteiro
    const pixelDe = (e) => { const r = cv.getBoundingClientRect(), { ox, oy } = offs(); return { x: Math.floor((e.clientX - r.left - ox) / S.zoom), y: Math.floor((e.clientY - r.top - oy) / S.zoom) }; };
    let arr = null, lin = null;
    cv.addEventListener('pointerdown', (e) => {
      cv.focus(); cv.setPointerCapture(e.pointerId);
      const p = pixelDe(e);
      if (e.button === 1 || e.button === 2 || espaco) { arr = { pan: true, x: e.clientX, y: e.clientY, px: S.panX, py: S.panY }; return; }
      const f = e.altKey ? 'conta' : S.ferr;
      if (f === 'conta') { usarCor(lerVisto(Q(), p.x, p.y)); return; }
      if (f === 'troca') { const c = ler(imgCam(Q(), S.camAtiva) || comp(Q()), p.x, p.y); if (c && c[3]) fazerTroca(c); return; }
      if (f === 'origem') { comecarGesto('Mover origem'); arr = { origem: true, x0: p.x, y0: p.y, ax: S.ax, ay: S.ay }; return; }
      if (f === 'ponto') { passo(e.shiftKey ? 'Tirar ponto' : 'Ponto de disparo'); const q = Q(); const pts = (q.pontos || []).slice(); if (e.shiftKey) pts.pop(); else pts[0] = [p.x - S.ax, p.y - S.ay]; S.q[S.i] = Object.assign({}, q, { pontos: pts.length ? pts : null }); tudo(); return; }
      if (f === 'selecao') {
        if (S.sel && p.x >= S.sel.x && p.y >= S.sel.y && p.x < S.sel.x + S.sel.w && p.y < S.sel.y + S.sel.h) { levantarSelecao(); arr = { moverSel: true, x0: p.x, y0: p.y, fx: S.flutuante.x, fy: S.flutuante.y, sx: S.sel.x, sy: S.sel.y }; return; }
        soltarFlutuante(); S.sel = null; arr = { sel: true, x0: p.x, y0: p.y }; return;
      }
      soltarFlutuante();
      if (f === 'balde') { comecarGesto('Preencher'); balde(p.x, p.y, S.cor); gesto = null; tudo(); return; }
      if (f === 'linha') { lin = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; arr = { linha: true }; desenhar(); return; }
      const cor = f === 'borracha' ? [0, 0, 0, 0] : S.cor;
      comecarGesto(f === 'borracha' ? 'Borracha' : 'Lápis');
      pintar(p.x, p.y, cor);
      arr = { pinta: true, cor, ult: p };
      pedirDesenho();
    });
    cv.addEventListener('pointermove', (e) => {
      const p = pixelDe(e); mouse = p;
      if (!arr) { pedirDesenho(); return; }
      if (arr.pan) { S.panX = arr.px + e.clientX - arr.x; S.panY = arr.py + e.clientY - arr.y; }
      else if (arr.pinta) { linha(arr.ult.x, arr.ult.y, p.x, p.y, (x, y) => pintar(x, y, arr.cor)); arr.ult = p; }
      else if (arr.linha) { lin.x1 = p.x; lin.y1 = p.y; }
      else if (arr.sel) { const x = Math.min(arr.x0, p.x), y = Math.min(arr.y0, p.y); S.sel = { x: Math.max(0, x), y: Math.max(0, y), w: Math.min(S.W, Math.abs(p.x - arr.x0) + 1), h: Math.min(S.H, Math.abs(p.y - arr.y0) + 1) }; }
      else if (arr.moverSel) { const dx = p.x - arr.x0, dy = p.y - arr.y0; S.flutuante.x = arr.fx + dx; S.flutuante.y = arr.fy + dy; S.sel.x = arr.sx + dx; S.sel.y = arr.sy + dy; }
      else if (arr.origem) { S.ax = arr.ax + p.x - arr.x0; S.ay = arr.ay + p.y - arr.y0; }
      pedirDesenho();
    });
    const fim = () => {
      if (arr && arr.linha && lin) { comecarGesto('Linha'); linha(lin.x0, lin.y0, lin.x1, lin.y1, (x, y) => pintar(x, y, S.cor)); lin = null; }
      if (arr && arr.origem) {
        // a origem é a mesma para todas as células: os pontos de disparo (relativos à origem) se ajustam para não sair do lugar
        const dx = S.ax - arr.ax, dy = S.ay - arr.ay;
        if (dx || dy) S.q = S.q.map(q => q.pontos ? Object.assign({}, q, { pontos: q.pontos.map(pp => [pp[0] - dx, pp[1] - dy]) }) : q);
      }
      if (arr && (arr.pinta || arr.linha || arr.origem)) { gesto = null; redesenharMinis(); paletaDepois(); info(); }
      arr = null; desenhar();
    };
    cv.addEventListener('pointerup', fim);
    cv.addEventListener('pointercancel', fim);
    cv.addEventListener('pointerleave', () => { mouse = null; pedirDesenho(); });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey || !e.shiftKey) {
        // zoom inteiro no cursor: o pixel debaixo do ponteiro continua no lugar
        const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, { ox, oy } = offs();
        const px = (mx - ox) / S.zoom, py = (my - oy) / S.zoom, z0 = S.zoom;
        S.zoom = Math.max(1, Math.min(48, S.zoom + (e.deltaY < 0 ? 1 : -1) * Math.max(1, Math.round(S.zoom / 6))));
        if (S.zoom !== z0) { S.panX += (px * z0 - px * S.zoom); S.panY += (py * z0 - py * S.zoom); }
      } else S.panX -= e.deltaY;
      pedirDesenho();
    }, { passive: false });

    let espaco = false;
    const tecla = (e) => {
      if (!document.body.contains(raiz) || document.querySelector('.es-modal')) return;
      if (e.target.closest?.('input, select, textarea, [contenteditable=true]')) return;
      e.stopPropagation();
      const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if (e.type === 'keyup') { if (e.code === 'Space') espaco = false; return; }
      if (e.code === 'Space' && e.target.closest?.('button,input,summary')) return;
      if (e.code === 'Space') { espaco = true; e.preventDefault(); return; }
      if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); desfazer(); return; }
      if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); refaz(); return; }
      if (ctrl && k === 's') { e.preventDefault(); aplicar(false, true); return; }
      if (e.key === 'Escape') { if (S.sel || S.flutuante) { soltarFlutuante(); S.sel = null; tudo(); } else fechar(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { if (S.flutuante) { S.flutuante = null; gesto = null; tudo(); } else if (S.sel) { comecarGesto('Apagar seleção'); const im = imgEditavel(), r = S.sel; if (!im) { gesto = null; return; } for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) im.rgba.fill(0, (y * im.largura + x) * 4, (y * im.largura + x) * 4 + 4); gesto = null; tudo(); } e.preventDefault(); return; }
      const setas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (setas) { e.preventDefault(); const n = e.shiftKey ? 8 : 1; moverTudo(setas[0] * n, setas[1] * n); return; }
      if (k === ',' || k === '<') { S.i = (S.i - 1 + S.q.length) % S.q.length; soltarFlutuante(); S.sel = null; tudo(); return; }
      if (k === '.' || k === '>') { S.i = (S.i + 1) % S.q.length; soltarFlutuante(); S.sel = null; tudo(); return; }
      if (k === '+' || k === '=') { zm(1); return; } if (k === '-') { zm(-1); return; }
      if (k === '0') { caber(); return; }
      const atal = { b: 'lapis', e: 'borracha', i: 'conta', g: 'balde', l: 'linha', m: 'selecao', o: 'origem', p: 'ponto' }[k];
      if (atal && !ctrl) { if (k === 'g' && e.shiftKey) { checks.grade.click(); return; } S.ferr = atal; marcarFerr(); return; }
      if (k === 'x' && !ctrl) { btEsp.click(); return; }
      if (k === 'n' && !ctrl) { checks.cebola.click(); }
    };
    window.addEventListener('keydown', tecla, true);
    window.addEventListener('keyup', tecla, true);

    function marcarFerr() { Object.entries(btF).forEach(([id, b]) => b.classList.toggle('on', id === S.ferr)); cv.style.cursor = S.ferr === 'conta' ? 'copy' : S.ferr === 'origem' ? 'move' : 'crosshair'; }

    // ---------------------------------------------------------------- prévia 1× com a duração real de cada quadro (041/056)
    let pq = 0, pt = 0, ultimo = performance.now(), raf = 0;
    let chavePrev = '';
    function prevDesenhar(forcar) {
      const chave = pq + '|' + S.escalaPrev + '|' + S.fundo + '|' + S.espelharPrev + '|' + verPix + '|' + S.q.length + '|' + (S.faixa || []).join() + '|' + S.camadas.map(c => c.id + c.alpha).join();
      if (!forcar && chave === chavePrev) return; chavePrev = chave;
      const s = S.escalaPrev, W = Math.ceil(S.W * s), H = Math.ceil(S.H * s);
      if (pcv.width !== W || pcv.height !== H) { pcv.width = W; pcv.height = H; }
      const x = pcv.getContext('2d'); x.imageSmoothingEnabled = false;
      if (S.fundo === 'xadrez') { x.fillStyle = x.createPattern(xadrez, 'repeat'); x.fillRect(0, 0, W, H); } else { x.fillStyle = corFundo(); x.fillRect(0, 0, W, H); }
      const q = quadroPrevia(pq);
      const cq = compCanvas(q, false); if (S.espelharPrev) { x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(cq, 0, 0, W, H); x.restore(); } else x.drawImage(cq, 0, 0, W, H);
    }
    function quadroPrevia(indice) {
      const faixa = S.faixa;
      const pos = faixa?.length ? faixa[indice % faixa.length] : indice % S.q.length;
      return S.q[pos] || Q();
    }
    function laco(t) {
      if (!document.body.contains(raiz)) return;
      const dt = Math.min(0.1, (t - ultimo) / 1000); ultimo = t;
      if (S.tocando && !document.hidden && !raiz.inert) {
        pt += dt;
        const n = S.faixa?.length || S.q.length;
        let duracao = Math.max(1, quadroPrevia(pq).dur || 1) / S.fps;
        while (pt >= duracao) {
          pt -= duracao;
          pq = (pq + 1) % n;
          duracao = Math.max(1, quadroPrevia(pq).dur || 1) / S.fps;
        }
      }
      prevDesenhar();
      raf = requestAnimationFrame(laco);
    }

    // ---------------------------------------------------------------- aplicar (grava pelo caminho do ⬆ Trazer de volta)
    async function aplicar(nova, salvar) {
      soltarFlutuante();
      let nome = null;
      if (nova) {
        nome = await E.perguntar('＋ Variante', 'Nome da animação nova (a original fica igual):', ctx.nome + '_v2');
        if (!nome) return; nome = String(nome).trim().replace(/\s+/g, '_');
        if (ctx.set.def.anims[nome] && !(await E.confirmar('Já existe', '"' + nome + '" já existe. Substituir?', 'Substituir', true))) return;
      }
      const r = {
        meta: { final_flash_anim: 1, tags: S.tags.filter(t => t.de < S.q.length).map(t => ({ nome: t.nome, de: t.de, ate: Math.min(t.ate, S.q.length - 1) })), fps: S.fps, loop: S.loop, repeatTo: Math.min(S.repeatTo, S.q.length - 1), n: S.q.length, quadros: S.q.map(q => ({ dur: q.dur, pontos: q.pontos || undefined })) },
        g: { W: S.W, H: S.H, ax: S.ax, ay: S.ay },
        lidos: S.q.map(q => ({ img: comp(q) })),   // 059: camadas juntadas num desenho só
      };
      [btAplicar, btSalvar, btVar].forEach(b => { b.disabled = true; });
      info('⏳ Montando o atlas…');
      try {
        const res = await FF.EstudioIO.montar(ctx, r);
        // quadros totalmente transparentes viram 1×1 transparente no atlas (a pausa continua)
        if (nova) ctx.criar(nome, res.anim, res.set);
        else { ctx.substituir(res.anim, res.set); if (salvar && E.Sprites && E.Sprites.salvar) E.Sprites.salvar(); }
        S.sujo = false;
        FF.EstudioPixel.ultimo = { quadros: res.anim.frames.length, fps: res.anim.fps };
        fechar(true);
      } catch (e) { info('❌ ' + (e.message || e)); [btAplicar, btSalvar, btVar].forEach(b => { b.disabled = false; }); }
    }

    async function fechar(ja) {
      if (!ja && S.sujo && !(await E.confirmar('Fechar o editor', 'As mudanças nos pixels ainda não foram aplicadas. Fechar e perder?', 'Fechar', true))) return;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', tecla, true);
      window.removeEventListener('keyup', tecla, true);
      window.removeEventListener('resize', desenhar);
      raiz.remove(); E.atualizarFocoModal();
      if (focoAnterior?.isConnected) focoAnterior.focus({ preventScroll: true });
      FF.EstudioPixel.aberto = null;
    }
    function tudo() { verPix++; renderTira(); renderPaleta(); desenhar(); info(); }

    window.addEventListener('resize', desenhar);
    marcarFerr();
    requestAnimationFrame(() => { caber(); tudo(); raf = requestAnimationFrame(laco); });
    FF.EstudioPixel.aberto = { S, desfazer, refaz, aplicar, fechar, pintar: (x, y, c) => { comecarGesto('teste'); pintar(x, y, c || S.cor); gesto = null; tudo(); }, transformar, hist, raiz };
    return FF.EstudioPixel.aberto;
  }

  FF.EstudioPixel = { abrir, aberto: null };
})();
