// Linha do tempo (Estúdio Final Flash): um passo de roteiro em que tudo acontece em tempos absolutos,
// organizado em trilhas, como num editor de vídeo.
//   {"linha": {"duracao": 2.4, "trilhas": [ {id, tipo, nome, quem?, oculta?, clipes: [...]}, ... ]}}
//
// Tipos de trilha → clipes aceitos (todo clipe tem "t" = início em segundos; "d" = duração quando faz sentido):
//  lutador  (quem: "atacante" | "alvo" | id de um parceiro, ex.: "piccolo")
//     {tipo:"anim", anim, sprite? (animação de outro sprite), de?, ate? (trecho de quadros), fps?, d?, loop?, segurar? (s parado no 1º quadro), dx?, dy?, escala?, rot? (°), alpha?, flip?,
//      empurrao? (desliza para trás), voltarNormal? (fica parado no fim)}
//     {tipo:"mover", d, para: "alvo"|"casa"|"frente"|"x", dist?, x?, y?, animMov?, suave?, arco? (px, curva para cima), girar? (voltas)}
//     {tipo:"teleporte", para: "alvo"|"casa"|"frente"|"x", dist?, x?, y?, animMov?, escala?, rot?}   (mover também aceita escala/rot: tamanho e giro na chegada)
//     para "x" = qualquer ponto da tela: x em pixels da tela antiga (0 a 1084 = miolo; a tela de 1280 vai de -98 a 1182), y = altura em relação ao chão (negativo = no ar)
//     {tipo:"visivel", alpha}
//  (efeito, projétil e camada aceitam atras: true = desenhado atrás dos lutadores; anim aceita camada: "frente"|"atras")
//  caminho  {tipo:"caminho", d, pontos:[{x, y, rot, esc}], ritmo:""|"suave"|"freia", animMov, girarCaminho, virar, reto, flip, girar (voltas), manterGiro}
//           (rot/esc de cada ponto: giro e tamanho ali, suave entre os pontos; rot0/esc0 = pose na saída;
//            escala/rot no clipe = jeito antigo, só na chegada)
//           (curva suave do lugar atual do lutador passando pelos pontos; x na tela antiga, y = altura a partir do chão)
//  (mover aceita reto: true = começa sem o giro/tamanho/espelhar herdados da animação anterior; mover/teleporte aceitam flip)
//  (efeito aceita junto: true = fica junto do lutador na perspectiva (sem diagonal/inclinação); padrão = seguir)
//  (efeito aceita fixar: true = o ponto "em" é o do começo do golpe — não muda se o clipe andar na trilha)
//  (efeito, projétil e camada aceitam prof: "quem"|"alvo" = na profundidade de quem solta / do alvo — com perspectiva,
//   entra entre os lutadores pela altura de chão: quem está mais à frente cobre; sem perspectiva = na frente de todos)
//  (efeito, projétil e camada aceitam ordem: "baixo"|"cima" = por baixo/por cima dos outros efeitos, camadas e
//   projéteis da mesma faixa; sem ordem = normal, e entre efeitos fica por cima o que começou depois)
//  efeitos  {tipo:"efeito", fx, sprite?, em: "atacante"|"peito"|"disparo"|"alvo"|"alvoPes"|"tela", dx, dy, escala, rot?, alpha?, flip?, fps?, d?,
//            seguir? (anda junto com o lutador em que está preso), ateAlvo? ("cortar" | "esticar": raio termina no peito do alvo)}
//  projeteis {tipo:"projetil", fx, sprite?, ...todos os campos do projétil do motor, deDx?, deDy?, alvoDx?, alvoDy?,
//            centro? (meio do desenho no caminho, em vez da origem do sprite), spriteDx?, spriteDy? (desenho deslocado do caminho),
//            rot? (giro fixo do desenho, °), cor? (matiz 0–359: pinta o projétil), corForca? (0–2, padrão 1),
//            corModo? ("brilho"|"tingir"|"matiz"; FF.Pintura — efeito, camada e raio aceitam cor/corModo/corForca também),
//            espera? (s parado no ponto de saída, carregando no ar, antes de voar), d? (s do clipe = espera + voo; manda no lugar da velocidade)}
//  raio     {tipo:"raio", d, base:{fx,sprite}, corpo:{fx,sprite}, ponta:{fx,sprite}, corpoModo:"repetir"|"esticar",
//            alcance:"atravessar"|"alvo"|"dist", dist, crescer (s), sumir (s), espessura, pulsar, escala, alpha, dx, dy,
//            atras, ordem, prof}  (⚡ raio de energia montado sozinho da mão até o alvo/borda; FF.Raio)
//  camadas  {tipo:"camada", d, sprite, anim, ancora, x, y, escala, alpha, rot, flip, fps, loop, chaves:[{t,x,y,escala,alpha,rot}]}
//  sons     {tipo:"som", som} | {tipo:"voz", voz}   (texto ou lista para sortear)
//           {tipo:"voz", vozTipo: "dano"|"lancado"|..., quem: "atacante"|"alvo"}  (a voz do próprio personagem)
//  acertos  {tipo:"acerto", fracao, forca, lanca?, empurrao?, fx?, dx?, dy?, fxEscala?, anel?}
//           anel: true = abre um anel de guarda/crítico novo; false = usa o anel do acerto anterior;
//           sem o campo: anel novo quando o acerto anterior foi há mais de 0,6 s.
//  tela     {tipo:"tremer", forca, d?} | {tipo:"flash", forca, d?} | {tipo:"mensagem", texto, d?}   (d = duração: segura a força até o fim; sem d = só o impacto)
//           {tipo:"escurecer", d, forca} | {tipo:"linhas", d} | {tipo:"faixa", d, texto} ("{golpe}" = nome do golpe)
//           {tipo:"flash", forca, d, cor} | {tipo:"corte"} (entrada/saída da cena) | {tipo:"retrato", d, quem, de, cor}
//           {tipo:"anuncio", d, modo?: "auto"|"cartao"|"recorte"|"nome"|"nenhum", texto?, lado?, y?, estilo?, esperar?}
//           {tipo:"cartao", d, lado, y, estilo} (🪪 cartão de ataque com a arte do golpe/personagem)
//           {tipo:"camera", d, zoom, foco: "centro"|"atacante"|"alvo"|"entre", dx?, dy?}
//  acoes    {tipo:"acao", passo: {qualquer passo de roteiro: transformar, aplicar, ki, curar, atordoar, objeto,
//           lancarObjeto, autoNocaute, removerBuff, vozTipo...}}
// Posições dx/dy em pixels da tela (dx positivo = para a frente de quem solta).
window.FF = window.FF || {};

FF.Linha = {
  LEAD: 0.55,

  // ---------- utilidades ----------
  // combinação de fileiras de quem solta e do alvo (luta em diagonal): "frente>meio", "fundo>fundo"…
  // 🎭 trilha do Alvo por personagem: tr.porAlvo[<id do alvo>] = clipes próprios (sem versão própria = a base).
  // target = quem leva o golpe (sem target: a base). tr._ver = o Estúdio já trocou os clipes (palco)
  desenharCutscene(ctx, batalha) {
    let cena = null;
    for (const viva of batalha.cenasVivas || []) {
      if (viva.cutscenes?.length) cena = viva.cutscenes.at(-1);
    }
    const quadro = cena?.animador.frame();
    if (!quadro) return false;
    const [atlas, sx, sy, w, h] = quadro;
    const img = cena.set.images[atlas];
    if (!img) return false;
    const W = FF.W, H = FF.H;
    const ajustar = cena.c.ajuste === 'ajustar' ? Math.min : Math.max;
    const escala = ajustar(W / cena.largura, H / cena.altura);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, sx, sy, w, h, (W - w * escala) / 2, (H - h * escala) / 2, w * escala, h * escala);
    ctx.restore();
    return true;
  },

  // 🧩 pedaços reutilizáveis (11/12): clipe {tipo: "trecho", trecho: id} vira os clipes guardados em edicoes.trechos[id]
  // ({nome, duracao, trilhas: [{tipo, quem, clipes}]}), cada um na trilha do mesmo tipo (e mesmo "quem") do golpe,
  // deslocado para o tempo do clipe. Mudou o pedaço = muda em todos os golpes que usam (o Estúdio edita como uma cena).
  pedaco(id) {   // 🧩 pedaço reutilizável (edicoes.trechos[id]); "trecho(set, …)" mais abaixo é o pedaço de uma animação
  const D = FF.Edicoes && FF.Edicoes.dados ? FF.Edicoes.dados() : null; return (D && D.trechos && D.trechos[id]) || null; },
  expandirTrechos(pares, linha, nivel) {
    if (!pares.some(x => x.c && x.c.tipo === 'trecho')) return pares;
    const out = [];
    for (const x of pares) {
      if (!x.c || x.c.tipo !== 'trecho') { out.push(x); continue; }
      const T = this.pedaco(x.c.trecho);
      if (!T || (nivel || 0) > 3) continue;
      const dentro = [];
      (T.trilhas || []).forEach(tt => {
        let tr = (linha.trilhas || []).find(o => o.tipo === tt.tipo && (tt.tipo !== 'lutador' || (o.quem || 'atacante') === (tt.quem || 'atacante')));
        if (!tr) tr = { id: 'trecho_' + tt.tipo + (tt.quem ? '_' + tt.quem : ''), tipo: tt.tipo, quem: tt.quem, clipes: [] };
        (tt.clipes || []).forEach(k => dentro.push({ tr, c: Object.assign({}, k, { t: (x.c.t || 0) + (k.t || 0), id: x.c.id + '__' + (k.id || Math.random().toString(36).slice(2)) }) }));
      });
      this.expandirTrechos(dentro, linha, (nivel || 0) + 1).forEach(y => out.push(y));
    }
    return out;
  },
  clipes(linha, target, todas) {
    const l = [], id = target && target.def && target.def.id;
    (linha.trilhas || []).forEach(tr => {
      if (tr.oculta) return;
      const proprio = tr.porAlvo && !tr._ver && id && tr.porAlvo[id];
      (proprio || tr.clipes || []).forEach(c => l.push({ tr, c }));
      if (todas && tr.porAlvo) Object.values(tr.porAlvo).forEach(cs => (cs || []).forEach(c => l.push({ tr, c })));
    });
    return l;
  },

  ehAnuncio(c) {
    return c.tipo === 'anuncio' || c.tipo === 'cartao' ||
      (c.tipo === 'faixa' && String(c.texto ?? '{golpe}').includes('{golpe}'));
  },

  primeiraCamera(linha) {
    return this.clipes(linha).reduce((primeira, { c }) =>
      c.tipo === 'camera' && (!primeira || (c.t || 0) < (primeira.t || 0)) ? c : primeira, null);
  },

  // ✸ RAJADA DE HITS: um acerto com hits > 1 vira vários hits dentro da barra dele (c.t até c.t + c.d), dividindo o
  // dano (fracao = total da rajada). ritmo "igual" = espaçados por igual; "animacao" = um hit cada vez que a animação de
  // quem solta (o clipe de animação debaixo da barra, ou c.sincAnim = {sprite?, anim}) chega no quadro do golpe
  // (c.quadroHit, ou automático = o quadro que vai mais para a frente). Devolve os instantes (s, tempo da linha).
  temposRajada(c, linha, actor) {
    const n = Math.max(1, Math.round(+c.hits || 1)), t0 = c.t || 0;
    if (c.ritmo === 'animacao') { const ts = this.temposPelaAnim(c, linha, actor); if (ts && ts.length) return ts; }
    if (n === 1) return [t0];
    const d = c.d > 0 ? c.d : 0.06 * (n - 1);
    return Array.from({ length: n }, (_, k) => Math.round((t0 + d * k / (n - 1)) * 1000) / 1000);
  },
  // animação usada para sincronizar a rajada: { a (anim já com o trecho), fps, loop, inicio (s), fim (s) }
  animDaRajada(c, linha, actor) {
    const t0 = c.t || 0;
    let set = actor && actor.sprite, nome = null, fps, loop = true, inicio = t0, fim = Infinity, de, ate;
    if (c.sincAnim && c.sincAnim.anim) {
      set = (c.sincAnim.sprite && FF.Assets.sprites[c.sincAnim.sprite]) || set; nome = c.sincAnim.anim; fps = c.sincAnim.fps;
    } else {
      const tr = (linha.trilhas || []).find(x => x.tipo === 'lutador' && (x.quem || 'atacante') === 'atacante');
      const anims = ((tr && tr.clipes) || []).filter(k => k.tipo === 'anim');
      let cand = anims.filter(k => (k.t || 0) <= t0 + 0.001).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
      // a que está tocando no começo da barra; se não tem (ou já acabou), a primeira que começa dentro dela
      if (!cand || (cand.d != null && (cand.t || 0) + cand.d + (cand.segurar || 0) < t0)) cand = anims.filter(k => (k.t || 0) > t0 && (k.t || 0) <= t0 + (c.d > 0 ? c.d : 1)).sort((a, b) => (a.t || 0) - (b.t || 0))[0] || null;
      if (!cand) return null;
      const emp = cand.sprite && FF.Assets.sprites[cand.sprite];
      set = emp || set; nome = emp ? cand.anim : (actor && actor.animName ? actor.animName(cand.anim) : cand.anim);
      fps = cand.fps; loop = cand.loop != null ? !!cand.loop : !!cand.d; inicio = cand.t || 0; de = cand.de; ate = cand.ate;
      if (cand.d != null) fim = inicio + cand.d + (cand.segurar || 0);
    }
    const a0 = set && set.has && set.has(nome) ? set.anim(nome) : null;
    if (!a0 || !a0.frames.length) return null;
    const n = a0.frames.length, d0 = Math.max(0, Math.min(n - 1, de || 0)), t1 = Math.max(d0, Math.min(n - 1, ate != null ? ate : n - 1));
    const a = de != null || ate != null ? Object.assign({}, a0, { frames: a0.frames.slice(d0, t1 + 1), repeatTo: 0 }) : a0;
    let f = fps || a.fps; if (!f) f = 10;
    return { a, fps: f, loop, inicio, fim, nome };
  },
  // quadro do golpe na animação: o que mais avança para a frente (largura depois da origem)
  quadroDoGolpe(a) {
    let best = 0, bv = -Infinity;
    a.frames.forEach((q, i) => { const v = q[3] - q[5]; if (v > bv + 0.5) { bv = v; best = i; } });
    return best;
  },
  temposPelaAnim(c, linha, actor) {
    const R = this.animDaRajada(c, linha, actor);
    if (!R) return null;
    const { a, fps, loop, inicio } = R, L = a.frames.length;
    const q = c.quadroHit != null && c.quadroHit !== '' ? Math.max(0, Math.min(L - 1, Math.round(+c.quadroHit))) : this.quadroDoGolpe(a);
    const t0 = c.t || 0, ate = Math.min(R.fim, t0 + (c.d > 0 ? c.d : 1)) + 1e-6, out = [];
    let t = inicio, i = 0, guarda = 0;
    while (t <= ate && guarda++ < 5000) {
      if (i === q && t >= t0 - 1e-6) out.push(Math.round(t * 1000) / 1000);
      t += (a.frames[i][7] || 1) / fps; i++;
      if (i >= L) { if (!loop) break; i = Math.min(L - 1, a.repeatTo || 0); }
    }
    return out.slice(0, 99);
  },
  // troca cada acerto com hits > 1 pelos hits dele (dano dividido; anel só no 1º; lançar só no último)
  expandirRajadas(lista, linha, actor) {
    const out = [];
    lista.forEach(c => {
      if (c.tipo !== 'acerto' || !(+c.hits > 1 || c.ritmo === 'animacao')) { out.push(c); return; }
      const ts = this.temposRajada(c, linha, actor), n = ts.length, todos = c.fxTodos !== false;
      ts.forEach((t, k) => {
        const ult = k === n - 1;
        out.push(Object.assign({}, c, { t, fracao: (c.fracao != null ? +c.fracao : 1) / n, anel: k === 0 ? c.anel : false, lanca: ult ? c.lanca : false, empurrao: ult ? c.empurrao : undefined,
          semFx: !todos && !ult, rajada: n > 1 && !ult, hits: undefined, d: undefined, _rajada: c, _k: k }));
      });
    });
    return out.sort((a, b) => (a.t || 0) - (b.t || 0));
  },

  // tempo total de uma animação (s) com um fps
  duracaoAnim(a, fps) {
    if (!a) return 0;
    let f = fps != null ? fps : a.fps;
    if (!f && a.frames.length > 1) f = 10;
    if (!f) return 0.1;
    return a.frames.reduce((s, q) => s + (q[7] || 1) / f, 0);
  },
  tempoQuadro(a, fps, k) {
    let f = fps != null ? fps : a.fps;
    if (!f && a.frames.length > 1) f = 10;
    let t = 0;
    for (let i = 0; i < k && i < a.frames.length; i++) t += f > 0 ? (a.frames[i][7] || 1) / f : 0;
    return t;
  },

  // trecho de uma animação (de/ate, índices inclusive), igual ao passo "anim" do roteiro
  // 🔋 CARREGAR SEGURANDO (estilo Sparking/BT3): clipe anim de quem solta com c.carga = {de, ate, zona: [a, b], vel, max}
  // (quadros da animação inteira, 0-based). Quando a animação chega no quadro "ate", a cena para (viva.pausado) e o
  // trecho de..ate repete enquanto o jogador segura Espaço/clique; ao soltar, a animação segue do quadro seguinte e o
  // dano do golpe é multiplicado (Battle.desafio 'carga': zona verde = potência máxima). Só heróis no jogo e no
  // "Testar na batalha" do Estúdio (Battle.cargaLiberada); IA e palco tocam direto, sem parar.
  vigiarCarga(b, viva, f, c, nome) {
    const cg = c.carga, base = c.de || 0, an = f.anim;
    const a = f.sprite.anim(nome); if (!a) return;
    const n = a.frames.length, fimClipe = Math.min(n - 1, c.ate ?? n - 1);
    const ate = Math.max(base, Math.min(fimClipe, cg.ate ?? fimClipe));
    const de = Math.max(base, Math.min(ate, cg.de ?? ate));
    viva.ativos.push(() => {
      if (f.anim !== an || viva.acabou) return false;
      if (an.i + base < ate) return;
      viva.pausado = true;
      const fps = c.fps || undefined;
      f.anim.play(this.trecho(f.sprite, nome, de, ate), { fps, loop: true });
      const proximaPose = Math.min(viva.dur, ...c._tr.clipes.filter(x => x.tipo === 'anim' && x.t > c.t).map(x => x.t));
      const candidatos = viva.clipes.filter(x => x.tipo === 'efeito' && x.t >= c.t && x.t < proximaPose);
      const energia = cg.efeito ? candidatos.find(x => x.id === cg.efeito) : candidatos.length === 1 ? candidatos[0] : null;
      // 11/12: enquanto segura, o TEMPO DA CENA PARA — nenhum efeito da cena pode vencer (antes a poeira embaixo do
      // lutador sumia no meio da carga e não voltava). Os efeitos que já estão na tela ficam repetindo; os da preparação
      // que iam aparecer logo depois deste ponto (até 0,4 s) aparecem já; o escurecer/linhas da tela também esperam.
      // Ao soltar, cada um continua pelo tempo que ainda tinha na trilha.
      const congelados = [], t0p = FF.Clock.t;
      const congelar = (x, e) => { if (!e || congelados.some(k => k.e === e)) return; congelados.push({ x, e, ate: e.ate, loop: e.a && e.a.loop }); if (e.a) e.a.loop = true; e.ate = Infinity; };
      viva.clipes.forEach(x => { if (x.tipo === 'efeito' && x._efeito && b.fxList.includes(x._efeito)) congelar(x, x._efeito); });
      candidatos.forEach(x => {
        if (x !== energia && x.t > viva.t + 0.4) return;
        let e = x._efeito;
        if (!e || !b.fxList.includes(e)) e = this.disparar(b, viva, x);
        if (e) { x._emCarga = true; congelar(x, e); }
      });
      const fx = energia ? (congelados.find(k => k.x === energia) || {}).e : null;
      const tela = b.efTela ? ['escuro', 'linhas'].map(k => b.efTela[k]).filter(Boolean) : [];
      b.desafio(f, 'carga', cg).then(m => {
        const dp = FF.Clock.t - t0p;
        congelados.forEach(k => {
          if (!b.fxList.includes(k.e)) return;
          if (k.x.d != null) {   // continua pelo que ainda tinha na trilha (a energia some quando a pose de soltar começa)
            const fim = k.x === energia ? Math.min(proximaPose, k.x.t + k.x.d) : k.x.t + k.x.d;
            k.e.ate = FF.Clock.t + Math.max(0, fim - viva.t);
          } else if (k.x === energia) {
            k.e.ate = FF.Clock.t + Math.max(0, proximaPose - viva.t);
          } else { k.e.ate = k.ate != null && isFinite(k.ate) ? k.ate + dp : k.ate; if (k.e.a) k.e.a.loop = k.loop; }
        });
        tela.forEach(o => { if (o.t0 != null) o.t0 += dp; });
        f.desafioMult = m; f.cargaMult = m;
        if (!f.ko) {
          const fim = c.ate != null ? Math.min(n - 1, c.ate) : n - 1;
          f.anim.play(this.trecho(f.sprite, nome, Math.min(ate + 1, fim), fim), { fps, loop: ate + 1 <= fim && c.loop != null ? !!c.loop : false });
        }
        viva.pausado = false;
      });
      return false;
    });
  },
  temCarga(move) {
    return !!(move && (move.roteiro || []).some(p => p && p.linha && (p.linha.trilhas || []).some(tr => (tr.clipes || []).some(c => c && c.carga))));
  },

  trecho(set, name, de, ate) {
    const a = set && set.anim(name);
    if (!a || (de == null && ate == null)) return name;
    const n = a.frames.length, d = Math.max(0, Math.min(n - 1, de || 0)), t = Math.max(d, Math.min(n - 1, ate != null ? ate : n - 1));
    const sub = name + '#' + d + '-' + t;
    if (!set.has(sub)) set.def.anims[sub] = Object.assign({}, a, { frames: a.frames.slice(d, t + 1), repeatTo: 0 });
    return sub;
  },

  // sprites que a linha usa (camadas, efeitos e projéteis de sprites importados)
  spritesUsados(linha) {
    const s = new Set();
    const add = (o) => { if (!o) return; ['sprite', 'spriteMov', 'disparoSprite', 'impactoSprite'].forEach(k => { if (o[k]) s.add(o[k]); }); };
    this.expandirTrechos(this.clipes(linha, null, true), linha).forEach(({ c }) => {   // 🧩 com os clipes de dentro dos pedaços
      add(c); add(c.acerto); add(c.base); add(c.corpo); add(c.ponta);   // ⚡ peças do raio
      [].concat(c.acertos || [], c.impacto && typeof c.impacto === 'object' ? c.impacto : []).forEach(add);
    });
    return [...s];
  },
  pronta(linha) { return this.spritesUsados(linha).every(id => FF.Assets.sprites[id]); },
  async preparar(linha) {
    await Promise.all(this.spritesUsados(linha).map(id => FF.Assets.loadSprite(id).catch(() => null)));
  },

  // quem é o lutador de uma trilha
  lutadorDe(b, actor, target, quem) {
    if (!quem || quem === 'atacante') return actor;
    if (quem === 'alvo') return target;
    return b.all.find(f => f.id === quem && f !== actor && !f.ko) || null;
  },

  // ---------- execução (passo de roteiro) ----------
  async tocar(b, actor, target, move, linha) {
    if (!this.pronta(linha)) await this.preparar(linha);
    const viva = this.iniciar(b, actor, target, move, linha);
    await viva.fim;
  },

  // começa a tocar e devolve o objeto "vivo" (tick a cada quadro pela batalha). Síncrono: o Estúdio usa
  // para simular até um instante qualquer (arrastar o cursor do tempo).
  // opts.ko: cena de KO (js/battle/ko.js) — o alvo já está nocauteado e anima mesmo assim; ao terminar só mexe nele
  iniciar(b, actor, target, move, linha, opts) {
    const ehKO = !!(opts && opts.ko);
    const dur = linha.duracao || 1;
    const lista = this.expandirRajadas(this.expandirTrechos(this.clipes(linha, target), linha).map(x => Object.assign({ t: 0 }, x.c, { _tr: x.tr })).filter(c => !(ehKO && c.tipo === 'acerto')), linha, actor);
    // anéis de guarda/crítico: agrupa os acertos e abre cada anel LEAD s antes do 1º acerto do grupo
    const mode = target ? b.qteMode(actor, target) : null;
    const acertos = lista.filter(c => c.tipo === 'acerto');
    const grupos = [];
    let ult = null;
    for (const h of acertos) {
      const novo = !grupos.length || h.anel === true || (h.anel !== false && h.t - ult > 0.6);
      if (novo) grupos.push({ t: h.t, hits: [] });
      grupos[grupos.length - 1].hits.push(h);
      h._g = grupos[grupos.length - 1];
      ult = h.t;
    }
    // palco "🛡 Defendido": os acertos do último anel (o grupo do último acerto, ex.: uma rajada inteira) contam como defendidos
    if (grupos.length) grupos[grupos.length - 1].hits.forEach(h => { h._defFinal = true; });
    // se o primeiro acerto vier cedo demais, a linha toda espera (o lutador fica no 1º quadro)
    const atraso = mode && grupos.length && target && !target.ko ? Math.max(0, this.LEAD - grupos[0].t) : 0;
    const eventos = [];
    grupos.forEach((g, i) => {
      const prev = i ? grupos[i - 1].hits[grupos[i - 1].hits.length - 1].t : -atraso;
      const ini = Math.max(prev, g.t - this.LEAD, -atraso);
      if (mode) eventos.push({ t: ini, ordem: -1, fn: () => { if (!target.ko) g.qte = b.addQte(mode, target, g.t - viva.t); } });
    });
    const viva = { clipes: lista, linha, actor, target, move, t: -atraso, cena: { camadas: [] }, cutscenes: [], dur, ativos: [], lutadores: new Set(), ko: ehKO, proprio: !!(opts && opts.proprio) };
    // foto do começo do golpe: efeitos com "fixar" usam estes pontos (não mudam se o clipe andar na trilha)
    viva.foto = { actor: this.foto(actor), target: this.foto(target) };
    let fimRes;
    viva.fim = new Promise(r => (fimRes = r));
    const estado = new Map();     // alpha original de quem a linha mexe
    const guardar = (f) => { if (f && !estado.has(f)) estado.set(f, { alpha: f.alpha }); };

    lista.forEach(c => {
      if (c.tipo === 'camada') {   // desenhada pela batalha junto com as cenas livres
        viva.cena.camadas.push(Object.assign({}, c, { inicio: c.t, fim: c.t + (c.d != null ? c.d : 1) }));
        return;
      }
      // animações que começam no 0 seguram o 1º quadro durante o atraso do anel
      const t0 = c.t <= 0 && c.tipo === 'anim' ? -atraso : c.t;
      // acertos antes dos outros clipes do mesmo instante (a regra da defesa precisa saber se o último foi defendido)
      eventos.push({ t: t0, ordem: c.tipo === 'acerto' ? -0.5 : 0, fn: () => {
        if (this.pularPorDefesa(viva, c)) return;
        const n0 = viva.ativos.length;
        this.disparar(b, viva, c, c.t <= 0 && c.tipo === 'anim' ? atraso : 0, guardar);
        for (let k = n0; k < viva.ativos.length; k++) viva.ativos[k]._clipe = c;   // para a defesa poder cortar o que já começou
        if (c === viva.ultAcerto && c.tipo === 'acerto') this.conferirDefesa(b, viva);   // projétil: confere quando chega (disparar)
      } });
    });
    eventos.sort((a, c) => a.t - c.t || a.ordem - c.ordem);
    viva.eventos = eventos;
    // 🛡 último acerto (ou o único): se for defendido, a queda/lançado/bater na parede do alvo não toca (pularPorDefesa)
    // projéteis com dano também contam (Rajada de Ki etc.): o último que causa dano decide; a defesa é conferida quando ele chega
    const fontes = lista.filter(c => c.tipo === 'acerto' || (c.tipo === 'projetil' && !c.semAcerto));
    viva.ultAcerto = fontes.length ? fontes[fontes.length - 1] : null;
    if (viva.ultAcerto && viva.ultAcerto.tipo === 'projetil') viva.ultAcerto._defFinal = true;   // 🛡 Defendido do Estúdio vale também quando o último dano é um projétil

    // lutadores com animação na linha ficam "ocupados" (na frente, sem reação automática), menos o alvo
    lista.filter(c => c._tr.tipo === 'lutador' && c._tr.quem !== 'alvo' && !ehKO).forEach(c => {
      const f = this.lutadorDe(b, actor, target, c._tr.quem);
      if (f) { f.busy = true; viva.lutadores.add(f); }
    });

    viva.tick = (dt) => {
      if (viva.acabou) return true;
      if (viva.pausado) return false;   // 🔋 carregando o golpe: a cena espera o botão ser solto (vigiarCarga)
      viva.t += dt;
      while (eventos.length && eventos[0].t <= viva.t) eventos.shift().fn();
      viva.ativos = viva.ativos.filter(a => a(dt, viva.t) !== false);
      if (viva.t >= dur) {
        while (eventos.length) eventos.shift().fn();
        viva.acabou = true;
        this.encerrar(b, viva, estado);
        viva.parar();
        fimRes();
        return true;
      }
      return false;
    };
    b.cenasVivas = b.cenasVivas || [];
    b.cenasVivas.push(viva);
    viva.parar = () => { b.cenasVivas = b.cenasVivas.filter(v => v !== viva); };
    return viva;
  },

  // 🛡 REGRA DA DEFESA: o último acerto do golpe (ou o único) foi defendido → depois dele não tocam a trilha do Alvo
  // (lançado, quedas, bater na parede, movimentos) nem efeitos/camadas presos no alvo; o alvo fica na guarda, é
  // empurrado um pouco e volta. Cada clipe pode mudar isso: c.seDefender = 'tocar' | 'pular' (sem = automático)
  pulaSeDefender(c) {
    if (c.seDefender === 'tocar') return false;
    if (c.seDefender === 'pular') return true;
    if (c.tipo === 'acerto') return false;
    if (c._tr && c._tr.tipo === 'lutador' && c._tr.quem === 'alvo') return true;
    if (c.tipo === 'efeito') return c.em === 'alvo' || c.em === 'alvoPes';
    if (c.tipo === 'camada') return c.ancora === 'alvo';
    return false;
  },
  pularPorDefesa(viva, c) { return !!(viva.defendido && viva.ultAcerto && c !== viva.ultAcerto && (c.t || 0) >= (viva.ultAcerto.t || 0) && this.pulaSeDefender(c)); },
  conferirDefesa(b, viva) {
    const ua = b.ultimoAcerto, alvo = viva.target;
    const def = !!(alvo && !alvo.ko && ((ua && ua.def === alvo && ua.guarda) || b.forcarDefesa));
    if (!def) return;
    viva.defendido = true;
    const t0 = viva.ultAcerto.t || 0;
    viva.cena.camadas = viva.cena.camadas.filter(k => !((k.inicio || 0) >= t0 && this.pulaSeDefender(k)));
    // o que já tinha começado depois dele (ex.: o lançado agendado antes de o projétil chegar) para aqui
    viva.ativos = viva.ativos.filter(a => !(a._clipe && a._clipe !== viva.ultAcerto && (a._clipe.t || 0) >= t0 && this.pulaSeDefender(a._clipe)));
    this.devolverSprite(alvo); alvo.offY = 0; alvo.escExtra = 1; alvo.contornoExtra = null; alvo.flipExtra = false; alvo.rotExtra = 0; alvo.y = alvo.groundY;
    // o alvo segura a guarda, recua um pouco (sem voar) e volta para o lugar no fim do golpe
    alvo.react = null; alvo.semReagirAte = 0;
    alvo.vx = -alvo.dir * 220; alvo.voando = false;
    alvo.reagir && alvo.reagir('guarda', 0.45);
  },
  // 🎨🖊 campos de cor e contorno do clipe (FF.Pintura)
  camposCor(c) { const o = {}; for (const k in c) if (/^(cor|contorno)/.test(k)) o[k] = c[k]; return o; },
  // animação de outro sprite durante um Mover/Teleporte/Caminho (spriteMov): troca o desenho até o próximo clipe
  emprestar(f, sid) {
    const s = sid && FF.Assets.sprites[sid];
    if (!f || !s || s === f.sprite) return false;
    if (!f._spriteOrig) f._spriteOrig = { sprite: f.sprite, anim: f.anim };
    f.sprite = s; f.anim = new FF.Animator(s);
    return true;
  },
  devolverSprite(f) {
    if (!f || !f._spriteOrig) return;
    f.sprite = f._spriteOrig.sprite; f.anim = f._spriteOrig.anim; delete f._spriteOrig;
  },

  encerrar(b, viva, estado) {
    if (viva.ko) {   // cena de KO: tocou junto com o golpe; devolve só o derrotado
      const f = viva.target;
      if (f) { this.devolverSprite(f); f.offX = 0; f.offY = 0; f.escExtra = 1; f.contornoExtra = null; f.flipExtra = false; f.rotExtra = 0; f.camadaExtra = 0; f.y = f.groundY; }
      for (const [g, e] of estado) g.alpha = e.alpha;
      if (b.cam && this.clipes(viva.linha).some(({ c }) => c.tipo === 'camera')) b.camAlvo = { zoom: 1, x: 0, y: 0, d: 0.3, t: 0, de: Object.assign({}, b.cam) };
      return;
    }
    for (const f of b.all) this.devolverSprite(f);
    for (const [f, e] of estado) f.alpha = e.alpha;
    for (const f of b.all) { f.offX = 0; f.offY = 0; f.escExtra = 1; f.contornoExtra = null; f.flipExtra = false; f.rotExtra = 0; f.camadaExtra = 0; f.y = f.groundY; }
    viva.lutadores.forEach(f => { if (f !== viva.actor) { f.busy = false; if (!f.ko) f.idle(); } });
    if (b.cam && (b.cam.zoom !== 1 || b.cam.x || b.cam.y)) b.camAlvo = { zoom: 1, x: 0, y: 0, d: 0.3, t: 0, de: Object.assign({}, b.cam) };
  },

  // 📱 tela mais larga que 1280 (celular deitado, monitor largo): dentro da cena as posições na horizontal se espalham
  // na mesma proporção — o que encosta na borda no palco do Estúdio encosta na borda em qualquer tela
  esticar(b) { return b && b.cena && FF.W > FF.BW ? FF.W / FF.BW : 1; },
  telaX(b, x) { const k = this.esticar(b); return k === 1 ? x : FF.W / 2 + (x - FF.W / 2) * k; },
  // ↔ golpe montado com quem solta à esquerda: quando ele ataca da direita (dir < 0), o que é fixo na tela
  // (Mover/Teleporte para x, pontos do Caminho, efeitos e camadas presos na tela) espelha no meio da tela.
  // Clipe com naoEspelhar: true fica igual dos dois lados (texto, clarão no meio…).
  ladoTela(actor, c) { return actor && actor.dir < 0 && !(c && c.naoEspelhar) ? -1 : 1; },
  xTela(x, lado) { return lado < 0 ? 1084 - x : x; },   // x na tela antiga (1084): 542 = meio
  destino(b, f, outro, c, actor) {
    const dist = (c.dist != null ? c.dist : 22) * f.scale;
    if (c.para === 'casa') return f.homeX;
    if (c.para === 'x') return c.x != null ? this.telaX(b, this.xTela(c.x, this.ladoTela(actor, c)) + FF.legado().x) : f.x;
    if (c.para === 'frente') return f.x + f.dir * dist;
    if (c.para === 'tras') return f.x - f.dir * dist;
    return outro ? outro.x - f.dir * dist : f.x;
  },

  disparar(b, viva, c, segurar, guardar) {
    const { actor, target } = viva;
    const move = viva.move || {};
    const tr = c._tr;
    switch (c.tipo) {
      case 'vaporizar': {   // o lutador se desfaz em faíscas de cima para baixo e some (cena de KO do supremo)
        const f = this.lutadorDe(b, actor, target, tr.quem);
        if (!f) return;
        f.vapor = { t0: FF.Clock.t, d: Math.max(0.2, c.d || 1.2), semente: 7 + Math.floor((f.x || 0) % 97) };
        f.vaporizado = true;
        return;
      }
      case 'anim': case 'mover': case 'teleporte': case 'visivel': case 'caminho': {
        const f = this.lutadorDe(b, actor, target, tr.quem);
        if (!f || (f.ko && tr.quem !== 'atacante' && !(viva.ko && f === target))) return;
        const outro = f === actor ? target : actor;
        if (c.tipo === 'visivel') { guardar(f); f.alpha = c.alpha != null ? c.alpha : 1; return; }
        if (c.tipo === 'anim') {
          f.react = null; f.semReagirAte = 0;
          // animação emprestada de outro sprite (ex.: Kuririn com uma pose do Bills): troca o desenho até o próximo clipe
          const emprestado = c.sprite && FF.Assets.sprites[c.sprite];
          if (emprestado && emprestado !== f.sprite) { if (!f._spriteOrig) f._spriteOrig = { sprite: f.sprite, anim: f.anim }; f.sprite = emprestado; f.anim = new FF.Animator(emprestado); }
          else if (!emprestado) this.devolverSprite(f);
          const kf = b.fov || 1; f.offX = (c.dx || 0) * f.dir * kf; f.offY = (c.dy || 0) * kf; f.escExtra = c.escala || 1; f.flipExtra = !!c.flip; f.rotExtra = (c.rot || 0) * f.dir;
          f.camadaExtra = c.camada === 'frente' ? 1 : c.camada === 'atras' ? -1 : 0;   // na frente / atrás dos outros lutadores
          f.contornoExtra = FF.Pintura.contorno(c);   // 🖊 contorno no lutador até a próxima animação dele
          if (c.alpha != null) { guardar(f); f.alpha = c.alpha; }
          const loop = c.carga ? false : c.loop != null ? !!c.loop : !!c.d;
          f.anim.play(this.trecho(f.sprite, emprestado ? c.anim : f.animName(c.anim), c.de, c.ate), { fps: c.fps || undefined, loop, hold: (c.segurar || 0) + (segurar || 0) });
          if (c.empurrao) { f.vx = -f.dir * c.empurrao; f.voando = true; }
          if (c.carga && f === actor && b.cargaLiberada && b.cargaLiberada(actor, target, viva)) this.vigiarCarga(b, viva, f, c, emprestado ? c.anim : f.animName(c.anim));
          // volta ao normal no fim do clipe: marcado no clipe, ou automático no ÚLTIMO clipe de animação de quem
          // não é o alvo (senão uma animação com duração fica repetindo até o fim da cena — ex.: pose com raio)
          const ultimo = tr.quem !== 'alvo' && !(tr.clipes || []).some(o => o !== c && (o.tipo === 'anim' || o.tipo === 'mover' || o.tipo === 'teleporte' || o.tipo === 'caminho') && o.t > c.t);
          if (c.voltarNormal || (ultimo && !c.segurarFim)) {
            const nm = f.anim.name, an = f.anim;
            const fimT = c.t + (c.d != null ? c.d : this.duracaoAnim(f.sprite.anim(nm), c.fps || undefined) + (c.segurar || 0));
            viva.ativos.push((dt, t) => { if (t >= fimT) { if (!f.ko && f.anim === an && an.name === nm) { this.devolverSprite(f); f.offX = 0; f.offY = 0; f.escExtra = 1; f.rotExtra = 0; f.flipExtra = false; f.contornoExtra = null; f.idle(); } return false; } });
          }
          return;
        }
        if (c.tipo === 'caminho') { this.andarCaminho(b, viva, f, c); return; }
        this.devolverSprite(f);
        this.emprestar(f, c.spriteMov);
        let dest = this.destino(b, f, outro, c, actor);
        if (c.para === 'x' && c.x != null) dest = this.mapaPersp(b, actor, target, dest, b.groundY, true).x;
        // ponto da tela: também muda a altura (sem "y" = volta ao chão). Altura medida a partir do chão do lutador:
        // na perspectiva o chão muda de fileira durante o movimento (vai para a fileira do alvo e volta)
        const alt0 = f.groundY - f.y, altDest = c.para === 'x' ? -(c.y || 0) : alt0;
        // espelhar: o lutador fica virado para o outro lado (no movimento desde o começo; no teleporte ao reaparecer)
        // até o próximo clipe de animação desse lutador (que decide o próprio "Espelhar") ou o fim do golpe
        // começar reto: desfaz o giro, o tamanho e o espelhar que vieram da animação anterior
        if (c.tipo === 'mover' && c.reto) { f.rotExtra = 0; f.escExtra = 1; f.flipExtra = false; }
        if (c.tipo === 'mover' && c.flip != null) f.flipExtra = !!c.flip;
        if (c.tipo === 'mover') {
          const x0 = f.x, d = Math.max(0.01, c.d || 0.22), t0 = viva.t;
          // tamanho e giro no destino (alças no palco): vão mudando durante o movimento
          const e0 = f.escExtra || 1, e1 = c.escala != null ? c.escala : e0;
          const r0 = f.rotExtra || 0, r1 = c.rot != null ? c.rot * f.dir : r0;
          if (c.animMov !== '') {
            f.play(c.animMov || (dest * f.dir >= x0 * f.dir ? 'avancar' : 'recuar'), { loop: true });
            // a animação do movimento manda até o próximo clipe de animação/movimento desse lutador: cancela a
            // reação de um acerto anterior (senão o "volta ao normal" do dano trocava para a pose parada no meio do
            // voo) e acertos depois disso não trocam a animação (continua na pose de lançado). Segurança: 3 s depois
            // do fim do movimento as reações voltam (e idle() também libera)
            f.react = null; f.semReagirAte = FF.Clock.t + d + 3;
          }
          viva.ativos.push((dt, t) => {
            const k = Math.min(1, (t - t0) / d);
            const e = c.suave === false ? k : 1 - Math.pow(1 - k, 2);
            f.x = x0 + (dest - x0) * e;
            // arco: sobe (ou desce, se negativo) no meio do caminho, como algo arremessado
            f.y = f.groundY - (alt0 + (altDest - alt0) * e) - (c.arco || 0) * Math.sin(Math.PI * e);
            // girar: voltas durante o movimento (ex.: inimigo arremessado rodando)
            f.escExtra = e0 + (e1 - e0) * e;
            f.rotExtra = r0 + (r1 - r0) * e + (c.girar ? c.girar * 360 * e * f.dir : 0);
            if (k >= 1) { if (c.girar && !c.manterGiro) f.rotExtra = r1; return false; }
          });
          return;
        }
        // teleporte: some no meio da animação e aparece no destino
        const nome = f.animName(c.animMov || 'teleporte');
        const a = f.sprite.anim(nome);
        // o teleporte desfaz giro/tamanho que vieram de um movimento anterior: some e reaparece "em pé"
        // (Tamanho/Giro na chegada do próprio teleporte valem ao reaparecer)
        f.rotExtra = 0; f.escExtra = 1; f.offX = 0; f.offY = 0;
        let chegou = false;
        const chegar = () => { if (chegou) return; chegou = true; f.x = dest; f.y = f.groundY - altDest; if (c.escala != null) f.escExtra = c.escala; if (c.rot != null) f.rotExtra = c.rot * f.dir; if (c.flip != null) f.flipExtra = !!c.flip; };
        if (!a) { chegar(); return; }
        const meio = Math.floor(a.frames.length / 2);
        // ao terminar, volta à pose parada (se nada mais trocou a animação nesse meio tempo)
        f.react = null;
        f.anim.play(nome, { onFrame: (i) => { if (i === meio) chegar(); } });
        const animTp = f.anim;
        viva.ativos.push(() => {
          // outra animação entrou antes do meio do teleporte: chega na hora (antes o lutador ficava onde estava)
          if (f.anim !== animTp || f.anim.name !== nome) { chegar(); return false; }
          if (f.anim.done) { if (!f.ko) f.idle(); return false; }
        });
        return;
      }
      case 'cutscene': {
        const set = FF.Assets.sprites[c.sprite];
        const anim = set?.anim(c.anim);
        if (!anim?.frames.length) return;
        const animador = new FF.Animator(set);
        animador.play(c.anim, { fps: c.fps || undefined, loop: !!c.loop });
        const cena = { set, animador, c, largura: 1, altura: 1 };
        for (const quadro of anim.frames) {
          cena.largura = Math.max(cena.largura, quadro[3]);
          cena.altura = Math.max(cena.altura, quadro[4]);
        }
        viva.cutscenes.push(cena);
        viva.ativos.push((dt, t) => {
          const decorrido = t - c.t;
          if (decorrido >= (c.d || 2)) {
            viva.cutscenes = viva.cutscenes.filter(item => item !== cena);
            return false;
          }
          // No primeiro passo, avança apenas o tempo desde o início do clipe.
          animador.update(Math.max(0, Math.min(dt, decorrido)));
          return true;
        });
        return;
      }
      case 'raio': { const r = FF.Raio.criar(b, viva, actor, target, c); if (r && c.mistura) r.mistura = c.mistura; return; }
      // ✨ partículas (11/12): emissor no ponto do clipe, a mesma conta de posição dos efeitos
      case 'particulas': {
        if (!FF.Particulas) return;
        const P = this.posEfeito(b, this.fotoEfeito(b, viva, actor, target, c), c);
        const f = c.em === 'alvo' || c.em === 'alvoPes' ? target : c.em === 'tela' ? null : actor;
        const em = FF.Particulas.criar(b, c, P, f);
        if (em) { em._clipe = c.id; em.prof = !c.atras && c.prof ? (c.prof === 'alvo' ? target : actor) : null; c._efeito = em; }
        return;
      }
      case 'efeito': {
        if (c._emCarga) return;
        // 📍 posição: a MESMA conta das alças e do ⚓ apoio no Estúdio (fotoEfeito + posEfeito)
        const P = this.posEfeito(b, this.fotoEfeito(b, viva, actor, target, c), c);
        const dir = P.dir, kp = P.kp, ex = P.x, ey = P.y;
        let inclina = 0;   // "Ficar junto do lutador" (efeitoJunto) não inclina: vem em P.persp
        if (P.persp) {   // mesma condição da diagonal (antes repetida aqui)
          // raios e rajadas presos na mão inclinam na direção do alvo (fileiras em alturas diferentes)
          if (c.em !== 'tela' && target && actor && target !== actor && target.homeG != null && actor.homeG != null) { const bx = actor.base ? actor.base.x : actor.homeX, bg = actor.base ? actor.base.g - 4 : actor.homeG; if (Math.abs(target.homeX - bx) > 20) inclina = Math.atan2(target.homeG - bg, Math.abs(target.homeX - bx)) * 180 / Math.PI; }
        }
        const e = b.spawnFx(c.fx, ex, ey, (dir < 0) !== !!c.flip, (c.escala || 1) * kp,
          { duracao: c.d, fps: c.fps, alpha: c.alpha, sprite: c.sprite, atras: c.atras, ordem: c.ordem, prof: !c.atras && c.prof ? (c.prof === 'alvo' ? target : actor) : null,
            ...FF.Linha.camposCor(c) });
        if (e && (c.rot || inclina)) e.rot = ((c.rot || 0) + inclina) * dir;
        // 📈 pontos-chave (escala, transparência, giro, deslocamento ao longo do clipe) e ➕ mistura aditiva (11/12)
        if (e && c.chaves && c.chaves.length) { e.chaves = c.chaves; e.curva = c.curva; e.t0 = FF.Clock.t; e.kdir = dir; }
        if (e && c.mistura) e.mistura = c.mistura;
        // até o alvo (raios, rajadas): o desenho termina no peito do alvo — "cortar" esconde o que passa dele,
        // "esticar" estica/encolhe o comprimento para chegar nele (a distância muda com a fileira e a tela)
        if (e && c.ateAlvo && target && target !== actor) {
          const tp = target.peito(), fc = e.flip ? -1 : 1;
          const dist = Math.hypot(tp.x - e.x, tp.y - e.y) * ((tp.x - e.x) * fc >= 0 ? 1 : -1);
          if (c.ateAlvo === 'esticar') {
            // a ponta de trás fica onde está (na mão); só a da frente vai até o alvo
            let frente = 0, tras = 0;
            try { e.set.anim(c.fx).frames.forEach(fr => { frente = Math.max(frente, fr[3] - fr[5]); tras = Math.max(tras, fr[5]); }); } catch (err) { frente = 0; }
            frente *= e.scale; tras *= e.scale;
            if (frente + tras > 4 && dist > 4) { e.kx = Math.max(0.15, Math.min(4, (dist + tras) / (frente + tras))); e.kxBase = tras; }
          } else e.corte = Math.max(0, dist);
        }
        // 📱 tela larga: efeitos que cobrem a tela (fundos, linhas de velocidade — 60% da largura ou mais) esticam na
        // horizontal junto com a cena, para continuar cobrindo (c.largaEsticar: true = sempre, false = nunca)
        const kl2 = this.esticar(b);
        if (e && kl2 !== 1 && !e.kx && c.largaEsticar !== false) {
          let wq = 0; try { e.set.anim(c.fx).frames.forEach(fr => { wq = Math.max(wq, fr[3]); }); } catch (err) { wq = 0; }
          if (c.largaEsticar === true || wq * e.scale >= FF.BW * 0.6) { e.kx = kl2; e.kxBase = 0; }
        }
        // seguir: o efeito anda junto com o lutador em que está preso (aura, rastro durante um avanço…)
        const f = c.em === 'alvo' || c.em === 'alvoPes' ? target : c.em === 'tela' ? null : actor;
        if (e && c.seguir && f) e.segue = { f, x0: f.x, y0: f.y, ex: e.x, ey: e.y };
        c._efeito = e;
        return e;
      }
      case 'projetil': if (target && actor) b.spawnProjectile(actor, target, move, c, c === viva.ultAcerto ? () => this.conferirDefesa(b, viva) : null); return;
      case 'som': (b.audio || FF.Audio).play(FF.Script.pick(c.som), null, FF.Audio.pct(c.vol)); return;
      case 'voz': {
        // vozTipo: a voz do próprio personagem (dano, lancado, ...) de quem está na trilha "quem"
        if (c.vozTipo) { const f = this.lutadorDe(b, actor, target, c.quem); if (f) f.voz(c.vozTipo, FF.Audio.pct(c.vol)); return; }
        (b.audio || FF.Audio).voice(FF.Script.pick(c.voz), FF.Audio.pct(c.vol)); return;
      }
      case 'acerto': if (target && actor) b.applyHit(actor, target, move, c, c._g && c._g.qte); return;
      // abertura do Supremo (e qualquer golpe): tela escura com quem solta aceso, linhas de velocidade, faixa com texto
      case 'escurecer': (b.efTela = b.efTela || {}).escuro = { t0: FF.Clock.t, d: c.d || 1.5, forca: c.forca != null ? c.forca : 0.65, actor }; return;
      case 'linhas': (b.efTela = b.efTela || {}).linhas = { t0: FF.Clock.t, d: c.d || 1.5 }; return;
      case 'anuncio': b.anunciarGolpe(actor, move, c); return;
      case 'faixa': {
        const modelo = String(c.texto ?? '{golpe}');
        const nomeDoGolpe = modelo.includes('{golpe}');
        if (nomeDoGolpe && (move?.anuncio === false || (move && b._anuncioFeito === (move._origem || move)))) return;
        const nome = move?.nomeFaixa || move?.nome || '';
        if (nomeDoGolpe && move) b._anuncioFeito = move._origem || move;
        const recorte = nomeDoGolpe ? b.recorteDoGolpe(actor, move) : null;
        b.faixaGolpe(modelo.replace(/\{golpe\}/g, () => nome), c.d || 1.5, recorte);
        return;
      }
      case 'tremer': b.shake(c.forca || 6, c.d); return;
      case 'flash': b.flash(c.forca || 0.5, c.d, c.cor); return;
      // 🪪 cartão de ataque (arte de quem solta + nome do golpe): d = tempo parado; lado, y, estilo
      case 'cartao': {
        if (!actor || !b.cartao || !FF.Cartao || !FF.Cartao.exibir(move) || (move && b._anuncioFeito === (move._origem || move))) return;
        if (move) b._anuncioFeito = move._origem || move;
        const dur = move && move.tempoCartao > 0 ? move.tempoCartao : (c.d || (move && move.supremo ? 2.0 : 1.3));
        b.cartao(actor, move, b.textoGolpe ? b.textoGolpe(actor, move) : (move && move.nome) || '', dur, { lado: c.lado, y: c.y, estilo: c.estilo });
        return;
      }
      // ✂ corte para a cena (entrada/saída da cena do golpe): quem toca a linha decide o que acontece
      case 'corte': if (b._corte) b._corte(); return;
      // 🖼 retrato: a arte (banner) de quem solta ou do alvo passa pela tela
      case 'retrato': { const f = c.quem === 'alvo' ? target : actor; if (f) (b.efTela = b.efTela || {}).retrato = { t0: FF.Clock.t, d: c.d || 1.2, f, de: c.de || (f.isHero ? 'esquerda' : 'direita'), cor: c.cor || null }; return; }
      case 'mensagem': b.banner(c.texto || '', c.d || 1.3); return;
      case 'camera': {
        b.cam = b.cam || { zoom: 1, x: 0, y: 0 };
        const foco = this.foco(b, actor, target, c);
        b.camAlvo = { zoom: c.zoom || 1, x: foco.x, y: foco.y, d: c.d || 0, t: 0, de: Object.assign({}, b.cam), curva: c.curva };
        return;
      }
      case 'acao': {
        if (!c.passo) return;
        const p = FF.Script.step(b, actor, target, move, c.passo);
        if (p && p.then) b.paralelos.push(p);
        return;
      }
    }
  },

  // deslocamento da câmera (a partir do centro da tela) para um foco
  foco(b, actor, target, c) {
    const cx = FF.W / 2, cy = FF.H / 2;
    let x = cx, y = cy;
    const pa = actor && actor.peito(), pt = target && target.peito();
    if (c.foco === 'atacante' && pa) { x = pa.x; y = pa.y; }
    else if (c.foco === 'alvo' && pt) { x = pt.x; y = pt.y; }
    else if (c.foco === 'entre' && pa && pt) { x = (pa.x + pt.x) / 2; y = (pa.y + pt.y) / 2; }
    return { x: x - cx + (c.dx || 0) * (actor ? actor.dir : 1), y: y - cy + (c.dy || 0) };
  },

  // perspectiva diagonal: os golpes foram montados na visão lateral (quem solta e o alvo na mesma altura, a uma
  // distância fixa). Um ponto calculado a partir de quem solta (ou da tela) é levado para a perspectiva esticando
  // a linha lateral "quem solta → alvo" até a linha real entre os dois (posição e altura). Assim um especial que
  // explode "no meio do campo" ou "em cima do inimigo" continua indo para lá. absoluto = x/y já são da visão lateral.
  mapaPersp(b, actor, target, x, y, absoluto) {
    if (!b || !actor || !target || actor === target || actor.latX == null || target.latX == null) return { x, y };
    const Al = { x: actor.latX, y: actor.latG }, Ap = actor.base ? { x: actor.base.x, y: actor.base.g } : { x: actor.homeX, y: actor.homeG };
    const Tl = { x: target.latX, y: target.latG }, Tp = { x: target.homeX, y: target.homeG };
    const lx = absoluto ? x : x - (Ap.x - Al.x), ly = absoluto ? y : y - (Ap.y - Al.y);
    const den = Tl.x - Al.x;
    if (Math.abs(den) < 1) return { x: lx + (Ap.x - Al.x), y: ly + (Ap.y - Al.y) };
    const u = Math.max(-0.8, Math.min(1.8, (lx - Al.x) / den));
    return { x: Ap.x + (lx - Al.x) * ((Tp.x - Ap.x) / den), y: ly + (Ap.y - Al.y) + u * ((Tp.y - Tl.y) - (Ap.y - Al.y)) };
  },

  // ---------- 〰 Caminho: o lutador percorre uma curva suave que passa por vários pontos ----------
  // pontos: [{x, y}] — x na tela antiga (como o "x" do Mover), y = altura a partir do chão do lutador (negativo = no ar)
  pontosCaminho(b, actor, target, f, c) {
    const lx = FF.legado().x;
    return (c.pontos || []).map(q => {
      let x = this.telaX(b, this.xTela(q.x != null ? q.x : 542, this.ladoTela(actor, c)) + lx);
      if (b && actor && target) x = this.mapaPersp(b, actor, target, x, b.groundY, true).x;
      return { x, y: f.groundY + (q.y || 0) };
    });
  },
  // curva Catmull-Rom (centrípeta) pelos pontos, medida pelo comprimento: at(u 0..1) → {x, y, tx, ty}
  curva(pts) {
    if (pts.length < 2) { const p = pts[0] || { x: 0, y: 0 }; return { L: 0, at: () => ({ x: p.x, y: p.y, tx: 1, ty: 0 }) }; }
    const P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
    const seg = (i, t) => {
      const p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3];
      const t2 = t * t, t3 = t2 * t;
      const f = (a, b2, c2, d) => 0.5 * ((2 * b2) + (-a + c2) * t + (2 * a - 5 * b2 + 4 * c2 - d) * t2 + (-a + 3 * b2 - 3 * c2 + d) * t3);
      return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
    };
    const N = 24, amostras = [];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= N; k++) { if (i && !k) continue; amostras.push(seg(i, k / N)); }
    const acc = [0];
    for (let i = 1; i < amostras.length; i++) acc.push(acc[i - 1] + Math.hypot(amostras[i].x - amostras[i - 1].x, amostras[i].y - amostras[i - 1].y));
    const L = acc[acc.length - 1];
    const at = (u) => {
      const alvo = Math.max(0, Math.min(1, u)) * L;
      let i = 1; while (i < acc.length - 1 && acc[i] < alvo) i++;
      const a = amostras[i - 1], b2 = amostras[i], len = (acc[i] - acc[i - 1]) || 1, k = (alvo - acc[i - 1]) / len;
      return { x: a.x + (b2.x - a.x) * k, y: a.y + (b2.y - a.y) * k, tx: b2.x - a.x, ty: b2.y - a.y };
    };
    // onde cada ponto cai no caminho (0..1 pelo comprimento): o ponto i é a amostra i*N
    const nos = pts.map((_, i) => (L ? acc[Math.min(acc.length - 1, i * N)] / L : i / Math.max(1, pts.length - 1)));
    return { L, at, amostras, nos };
  },
  // poses nos pontos do caminho: giro e tamanho de cada ponto (sem valor = mantém o do ponto anterior).
  // índice 0 = a saída (o que o lutador já tem). Giro em graus "de tela" (já com o lado), como rotExtra.
  // girarCaminho: o giro de cada ponto é um ajuste somado à inclinação do caminho (começa em 0).
  posesCaminho(f, c, r0, e0) {
    const pts = c.pontos || [], n = pts.length;
    const temRot = pts.some(q => q.rot != null), temEsc = pts.some(q => q.esc != null);
    // saída (ponto 0): giro/tamanho próprios do clipe (rot0/esc0) ou o que o lutador já tinha
    const rots = [c.rot0 != null ? (c.girarCaminho ? c.rot0 : c.rot0 * f.dir) : (c.girarCaminho ? 0 : r0)], escs = [c.esc0 != null ? c.esc0 : e0];
    const temRot0 = c.rot0 != null, temEsc0 = c.esc0 != null;
    pts.forEach((q, i) => {
      const ult = i === n - 1;
      let r = rots[i], e = escs[i];
      if (q.rot != null) r = c.girarCaminho ? q.rot : q.rot * f.dir;
      else if (ult && !temRot && c.rot != null) r = c.girarCaminho ? c.rot : c.rot * f.dir;   // "Giro na chegada" antigo
      if (q.esc != null) e = q.esc;
      else if (ult && !temEsc && c.escala != null) e = c.escala;
      rots.push(r); escs.push(e);
    });
    // sem giro/tamanho nos pontos (clipes antigos): vão mudando pelo caminho todo, como antes
    return { rots, escs, porPonto: { rot: temRot || temRot0, esc: temEsc || temEsc0 } };
  },
  andarCaminho(b, viva, f, c) {
    const { actor, target } = viva;
    this.devolverSprite(f);
    this.emprestar(f, c.spriteMov);
    // o deslocamento da animação anterior vira posição (sem pulo no começo)
    f.x += f.offX || 0; f.y += f.offY || 0; f.offX = 0; f.offY = 0;
    if (c.reto) { f.rotExtra = 0; f.escExtra = 1; f.flipExtra = false; }
    if (c.flip != null) f.flipExtra = !!c.flip;
    const pts = [{ x: f.x, y: f.y }].concat(this.pontosCaminho(b, actor, target, f, c));
    const cv = this.curva(pts);
    const d = Math.max(0.01, c.d || 0.6), t0 = viva.t;
    const P = this.posesCaminho(f, c, f.rotExtra || 0, f.escExtra || 1);
    const nos = cv.nos || [0, 1];
    // valor num ponto u do caminho: entre dois pontos, suave (smoothstep); sem valores por ponto: do início ao fim
    const valor = (arr, porPonto, u) => {
      if (!porPonto) return arr[0] + (arr[arr.length - 1] - arr[0]) * u;
      let i = 1; while (i < nos.length - 1 && nos[i] < u) i++;
      const a = nos[i - 1], b2 = nos[i], k = b2 > a ? Math.max(0, Math.min(1, (u - a) / (b2 - a))) : 1, s = k * k * (3 - 2 * k);
      return arr[i - 1] + (arr[i] - arr[i - 1]) * s;
    };
    if (c.animMov !== '') { f.play(c.animMov || 'avancar', { loop: true }); f.react = null; f.semReagirAte = FF.Clock.t + d + 3; }
    const ritmo = c.ritmo || '';
    const easing = (k) => ritmo === 'suave' ? (1 - Math.cos(Math.PI * k)) / 2 : ritmo === 'freia' ? 1 - Math.pow(1 - k, 2) : k;
    viva.ativos.push((dt, t) => {
      const k = Math.min(1, (t - t0) / d), u = easing(k);
      const q = cv.at(u);
      f.x = q.x; f.y = q.y;
      f.escExtra = valor(P.escs, P.porPonto.esc, u);
      // virar sozinho: olha para o lado em que está indo
      if (c.virar && Math.abs(q.tx) > 0.3) f.flipExtra = (q.tx < 0) !== (f.dir < 0);
      const voltas = c.girar ? c.girar * 360 * u * f.dir : 0;   // piruetas no caminho
      if (c.girarCaminho) {
        // inclina na direção do caminho (a frente do desenho aponta para onde ele vai) + ajuste de cada ponto
        const vira = (f.dir < 0) !== !!f.flipExtra;
        let ang = Math.atan2(q.ty, q.tx) * 180 / Math.PI;
        if (vira) ang = ang - 180;
        while (ang > 180) ang -= 360; while (ang < -180) ang += 360;
        f.rotExtra = ang + valor(P.rots, P.porPonto.rot, u) * (vira ? -1 : 1) + voltas;
      } else f.rotExtra = valor(P.rots, P.porPonto.rot, u) + voltas;
      if (k >= 1) {
        if (!c.manterGiro) { if (c.girarCaminho) f.rotExtra = 0; else if (c.girar) f.rotExtra = P.rots[P.rots.length - 1]; }
        return false;
      }
    });
  },

  // efeito que fica junto do lutador (não vai pela diagonal até o alvo nem inclina sozinho)
  // 📍 posição de um efeito (fase 3, 10/12): UMA conta para o motor (onde nasce), as alças do Estúdio, o ⚓ apoio,
  // o arrastar e o trocar "Preso em". fotoEfeito = o instante em que ele nasce (pontos de apoio, perspectiva, câmera);
  // posEfeito = onde ele fica com um dx/dy (e o "em" do clipe); acharDeslocamento = o dx/dy que põe ele num ponto da tela.
  fotoEfeito(b, viva, actor, target, c, todos) {
    const fx = c.fixar && viva && viva.foto ? viva.foto : null;
    const A0 = fx ? fx.actor || actor : actor, T0 = fx ? fx.target || target : target;
    const copia = (f) => f ? { latX: f.latX, latG: f.latG, homeX: f.homeX, homeG: f.homeG, base: f.base ? { x: f.base.x, g: f.base.g } : null, scale: f.scale } : null;
    const pt = (em) => { try { return Object.assign({}, fx ? this.pontoFoto(fx, em, b) : this.ponto(b, actor, target, em)); } catch (e) { return null; } };
    const pontos = {};
    (todos ? ['atacante', 'peito', 'disparo', 'boca', 'alvo', 'alvoPes', 'tela'] : [c.em || 'atacante']).forEach(em => { const q = pt(em); if (q) pontos[em] = q; });
    return { pontos, A: copia(A0), T: copia(T0), dir: actor ? actor.dir : 1, proprio: !!(viva && viva.proprio), bs: b.scale, fov: b.fov || 1, kl: this.esticar(b), outro: !!(A0 && T0 && A0 !== T0) };
  },
  posEfeito(b, s, c, dx, dy) {
    const em = c.em || 'atacante', tela = em === 'tela';
    if (dx == null) dx = c.dx || 0; if (dy == null) dy = c.dy || 0;
    const p = s.pontos[em] || s.pontos.atacante || { x: FF.W / 2, y: b ? b.groundY : FF.H / 2 };
    // na tela: o lado vem de ladoTela (posição, espelho e giro; "↔ Não espelhar" fica igual dos dois lados)
    const dir = tela ? (s.dir < 0 && !c.naoEspelhar ? -1 : 1) : s.dir;
    // perspectiva: efeito preso em alguém acompanha o tamanho dele (fileira de trás = menor)
    const dono = tela ? null : (em === 'alvo' || em === 'alvoPes') ? s.T : s.A;
    const kp = dono && dono.scale && s.bs ? dono.scale / s.bs : 1;
    // ⚡ cena do próprio lutador (Sparking): a distância também encolhe com ele, para cair no mesmo ponto do corpo em qualquer fileira
    const kf = tela ? 1 : s.proprio ? kp : s.fov;
    // 📱 tela larga: a distância na horizontal (dx) se espalha junto com os lutadores — o efeito cai no mesmo ponto
    // relativo da cena (ex.: preso no alvo com dx -599 = na frente de quem solta, em qualquer largura)
    const junto = this.efeitoJunto(c), kl = tela || junto ? 1 : s.kl;
    let x = p.x + (tela ? this.xTela(dx, dir) : dx * dir * kf * kl), y = p.y + dy * kf;
    if (tela) x = this.telaX(b, x);
    // perspectiva: efeitos presos em quem solta ou na tela vão para o lugar certo entre ele e o alvo
    // (os de tela bem no alto, como faixas e brilhos de tela cheia, ficam onde estão)
    const persp = !junto && !s.proprio && em !== 'alvo' && em !== 'alvoPes' && !(tela && y < 140) && s.outro;
    if (persp) ({ x, y } = this.mapaPersp(b, s.A, s.T, x, y, tela));
    return { x, y, dir, kp, persp, ancora: p };
  },
  // o dx/dy que leva o efeito até (x, y) na tela (a conta é linear por partes: 3 passos de Newton bastam)
  acharDeslocamento(b, s, c, x, y, dx0, dy0) {
    let dx = dx0 != null ? dx0 : c.dx || 0, dy = dy0 != null ? dy0 : c.dy || 0;
    for (let i = 0; i < 4; i++) {
      const h = 8, q = this.posEfeito(b, s, c, dx, dy), qx = this.posEfeito(b, s, c, dx + h, dy), qy = this.posEfeito(b, s, c, dx, dy + h);
      const a = (qx.x - q.x) / h, bb = (qy.x - q.x) / h, cc = (qx.y - q.y) / h, d = (qy.y - q.y) / h, det = a * d - bb * cc;
      const ex = x - q.x, ey = y - q.y;
      if (Math.abs(ex) < 0.05 && Math.abs(ey) < 0.05) break;
      if (!isFinite(det) || Math.abs(det) < 1e-6) break;
      dx += (d * ex - bb * ey) / det; dy += (-cc * ex + a * ey) / det;
    }
    return { dx, dy };
  },
  efeitoJunto(c) { return c.em !== 'tela' && (c.junto != null ? !!c.junto : !!c.seguir); },

  // foto de um lutador no começo do golpe (posição, pontos do quadro, dados da perspectiva)
  foto(f) {
    if (!f) return null;
    let peito = null, disparo = null;
    try { peito = f.peito(); } catch (e) { peito = { x: f.x, y: f.groundY - 40 }; }
    try { disparo = f.pontoDisparo(); } catch (e) { disparo = peito; }
    let boca = null; try { boca = f.boca ? f.boca() : peito; } catch (e) { boca = peito; }
    return { x: f.x, groundY: f.groundY, peito, disparo, boca, scale: f.scale, dir: f.dir, latX: f.latX, latG: f.latG, homeX: f.homeX, homeG: f.homeG, base: f.base ? { x: f.base.x, g: f.base.g } : null };
  },
  pontoFoto(foto, em, b) {
    const a = foto.actor, t = foto.target;
    if (em === 'tela') return FF.legado();
    if (em === 'alvo' && t) return Object.assign({}, t.peito);
    if (em === 'alvoPes' && t) return { x: t.x, y: t.groundY };
    if (em === 'disparo' && a) return Object.assign({}, a.disparo);
    if (em === 'boca' && a) return Object.assign({}, a.boca || a.peito);
    if (em === 'peito' && a) return Object.assign({}, a.peito);
    if (a) return { x: a.x, y: a.groundY };
    return { x: FF.W / 2, y: b ? b.groundY : FF.H / 2 };
  },

  // pontos de referência usados por efeitos (e pelo Estúdio para posicionar)
  ponto(b, actor, target, em) {
    if (em === 'tela') return FF.legado();   // pontos de tela dos golpes: tela antiga (1084×580) centralizada
    if (em === 'alvo' && target) return target.peito();
    if (em === 'alvoPes' && target) return { x: target.x, y: target.groundY };
    if (em === 'disparo' && actor) return actor.pontoDisparo();
    if (em === 'peito' && actor) return actor.peito();
    if (em === 'boca' && actor) return actor.boca();
    if (actor) return { x: actor.x, y: actor.groundY };
    return { x: FF.W / 2, y: b.groundY };
  },

  // ---------- conversão de um roteiro antigo (lista de passos) para linha do tempo ----------
  // ctx: { sprite (SpriteSet da forma), anims (mapa da forma), spriteDe(quem) → SpriteSet, animsDe(quem) }
  converter(roteiro, ctx) {
    const tr = {
      atacante: { id: 'atacante', tipo: 'lutador', quem: 'atacante', nome: 'Quem solta', clipes: [] },
      alvo: { id: 'alvo', tipo: 'lutador', quem: 'alvo', nome: 'Alvo', clipes: [] },
      efeitos: { id: 'efeitos', tipo: 'efeitos', nome: 'Efeitos', clipes: [] },
      projeteis: { id: 'projeteis', tipo: 'projeteis', nome: 'Projéteis', clipes: [] },
      camadas: { id: 'camadas', tipo: 'camadas', nome: 'Camadas livres', clipes: [] },
      sons: { id: 'sons', tipo: 'sons', nome: 'Sons e vozes', clipes: [] },
      acertos: { id: 'acertos', tipo: 'acertos', nome: 'Acertos', clipes: [] },
      tela: { id: 'tela', tipo: 'tela', nome: 'Tela (tremor, flash, câmera)', clipes: [] },
      acoes: { id: 'acoes', tipo: 'acoes', nome: 'Ações (ki, buff, transformar…)', clipes: [] },
    };
    const parceiros = {};
    const trilhaLut = (quem) => {
      if (quem === 'atacante' || quem === 'alvo') return tr[quem];
      if (!parceiros[quem]) parceiros[quem] = { id: 'p_' + quem, tipo: 'lutador', quem, nome: 'Parceiro: ' + quem, clipes: [] };
      return parceiros[quem];
    };
    const r3 = (x) => Math.round(x * 1000) / 1000;
    const add = (t, c) => { c.t = r3(c.t); t.clipes.push(c); return c; };
    const evento = (e, t, quem) => {
      const T = r3(t);
      if (e.som) add(tr.sons, { tipo: 'som', t: T, som: e.som });
      if (e.voz) add(tr.sons, { tipo: 'voz', t: T, voz: e.voz });
      if (e.tremer) add(tr.tela, { tipo: 'tremer', t: T, forca: e.tremer });
      if (e.flash) add(tr.tela, { tipo: 'flash', t: T, forca: e.flash });
      if (e.efeito) add(tr.efeitos, Object.assign({ tipo: 'efeito', t: T, em: e.efeito.em || 'atacante' }, e.efeito, quem === 'alvo' ? { _doAlvo: 1 } : {}));
      if (e.acerto) add(tr.acertos, Object.assign({ tipo: 'acerto', t: T }, e.acerto));
      if (e.projetil) add(tr.projeteis, Object.assign({ tipo: 'projetil', t: T }, e.projetil));
      const acao = {};
      ['ki', 'vozTipo', 'objeto', 'lancarObjeto'].forEach(k => { if (e[k] != null) acao[k] = e[k]; });
      if (Object.keys(acao).length) add(tr.acoes, { tipo: 'acao', t: T, passo: acao });
    };

    const rodar = (passos, t, quem) => {
      for (const s of passos || []) t = passo(s, t, quem);
      return t;
    };
    const passo = (s, t, quem) => {
      const L = trilhaLut(quem);
      const set = ctx.spriteDe(quem), mapa = ctx.animsDe(quem) || {};
      const nomeAnim = (k) => mapa[k] || k;
      if (s.quem) {
        const fim = rodar(s.paralelo || [], t, s.quem);
        return s.esperarFim ? fim : t;
      }
      if (s.mensagem) add(tr.tela, { tipo: 'mensagem', t, texto: s.mensagem, d: s.mensagemDur || 1.3 });
      if (s.som && !s.anim && !s.animAlvo) add(tr.sons, { tipo: 'som', t, som: s.som });
      if (s.voz && !s.anim && !s.animAlvo) add(tr.sons, { tipo: 'voz', t, voz: s.voz });
      if (s.vozTipo) add(tr.acoes, { tipo: 'acao', t, passo: { vozTipo: s.vozTipo } });

      if (s.animAlvo) {
        const sa = ctx.spriteDe('alvo'), ma = ctx.animsDe('alvo') || {};
        const a = sa && sa.anim(ma[s.animAlvo] || s.animAlvo);
        const loop = !!s.duracao || !!s.loop;
        const d = s.duracao || this.duracaoAnim(a, s.fps);
        const c = { tipo: 'anim', t, anim: s.animAlvo };
        if (s.fps) c.fps = s.fps;
        if (s.duracao) c.d = s.duracao; else if (loop) c.loop = true;
        if (s.empurrao) c.empurrao = s.empurrao;
        if (s.voltarNormal) c.voltarNormal = true;
        add(tr.alvo, c);
        (s.eventos || []).filter(e => !e.acerto && !e.projetil && !e.lancarObjeto).forEach(e => {
          evento(e, t + (a ? this.tempoQuadro(a, s.fps, FF.Script.resolveFrame(a, e.quadro != null ? e.quadro : 0)) : 0), 'alvo');
        });
        if (s.semEsperar) return t;
        return t + (s.empurrao && !s.duracao ? Math.max(d, 0.6) : d);
      }
      if (s.anim) {
        const a = set && set.anim(this.trecho(set, nomeAnim(s.anim), s.de, s.ate));
        const loop = !!s.duracao || !!s.loop;
        const evs = (s.eventos || []).map(e => Object.assign({}, e, { _i: a ? FF.Script.resolveFrame(a, e.quadro != null ? e.quadro : 0) : 0 }));
        // espera do anel (o motor antigo segura o 1º quadro quando o 1º acerto vem cedo)
        const hits = evs.filter(e => e.acerto);
        let hold = 0;
        if (hits.length && a && quem === 'atacante') hold = Math.max(0, this.LEAD - this.tempoQuadro(a, s.fps, Math.min(...hits.map(e => e._i))));
        const c = { tipo: 'anim', t, anim: s.anim };
        if (s.de != null) c.de = s.de;
        if (s.ate != null) c.ate = s.ate;
        if (s.fps) c.fps = s.fps;
        if (s.duracao) c.d = s.duracao; else if (s.loop) c.loop = true;
        if (hold) c.segurar = r3(hold);
        add(L, c);
        const t0 = t + hold;
        const durA = this.duracaoAnim(a, s.fps);
        let primeiro = true;
        const repetir = loop && s.duracao ? Math.max(1, Math.ceil(s.duracao / Math.max(0.01, durA))) : 1;
        evs.forEach(e => {
          const vezes = e.repetir ? repetir : 1;
          for (let v = 0; v < vezes; v++) {
            const te = t0 + v * durA + (a ? this.tempoQuadro(a, s.fps, e._i) : 0);
            if (s.duracao && te > t0 + s.duracao) break;
            const ev = Object.assign({}, e);
            delete ev._i; delete ev.quadro; delete ev.repetir;
            if (ev.acerto) { ev.acerto = Object.assign({}, ev.acerto); if (primeiro) ev.acerto.anel = true; else ev.acerto.anel = false; primeiro = false; }
            evento(ev, te, quem);
          }
        });
        return t0 + (s.duracao || durA);
      }
      if (s.cena) {
        const cn = s.cena;
        (cn.camadas || []).forEach(k => {
          const c = Object.assign({ tipo: 'camada' }, k, { t: t + (k.inicio || 0), d: (k.fim != null ? k.fim : cn.duracao || 1) - (k.inicio || 0) });
          delete c.inicio; delete c.fim;
          add(tr.camadas, c);
        });
        (cn.sons || []).forEach(x => add(tr.sons, x.voz ? { tipo: 'voz', t: t + (x.t || 0), voz: x.som } : { tipo: 'som', t: t + (x.t || 0), som: x.som }));
        (cn.tremores || []).forEach(x => add(tr.tela, { tipo: 'tremer', t: t + (x.t || 0), forca: x.forca || 6 }));
        (cn.flashes || []).forEach(x => add(tr.tela, { tipo: 'flash', t: t + (x.t || 0), forca: x.forca || 0.5 }));
        (cn.acertos || []).slice().sort((a, b) => (a.t || 0) - (b.t || 0)).forEach((x, i) => {
          const c = Object.assign({ tipo: 'acerto' }, x, { t: t + (x.t || 0), anel: i === 0 });
          add(tr.acertos, c);
        });
        const d = cn.duracao || 1;
        if (cn.esconderAtacante) { add(L, { tipo: 'visivel', t, alpha: 0 }); add(L, { tipo: 'visivel', t: t + d, alpha: 1 }); }
        if (cn.esconderAlvo) { add(tr.alvo, { tipo: 'visivel', t, alpha: 0 }); add(tr.alvo, { tipo: 'visivel', t: t + d, alpha: 1 }); }
        return t + d;
      }
      if (s.irAte) {
        add(L, { tipo: 'mover', t, d: s.tempo || 0.22, para: s.irAte === 'alvo' ? 'alvo' : 'casa', dist: s.dist || 22, animMov: s.animMov || 'avancar' });
        return t + (s.tempo || 0.22);
      }
      if (s.voltar) {
        const a = set && set.anim(nomeAnim(s.animMov || 'teleporte'));
        add(L, { tipo: 'teleporte', t, para: 'casa', animMov: s.animMov || 'teleporte' });
        return t + (a ? this.duracaoAnim(a) : 0.25);
      }
      if (s.esperar) return t + s.esperar;
      if (s.tremer) { add(tr.tela, { tipo: 'tremer', t, forca: s.tremer }); return t; }
      if (s.flash) { add(tr.tela, { tipo: 'flash', t, forca: s.flash }); return t; }
      // o resto vira uma "ação" com o passo original
      const p = Object.assign({}, s);
      ['mensagem', 'mensagemDur', 'som', 'voz', 'vozTipo', 'final'].forEach(k => delete p[k]);
      if (Object.keys(p).length) add(tr.acoes, { tipo: 'acao', t, passo: p });
      return t + (s.autoNocaute ? 0.6 : 0);
    };
    const fim = rodar(roteiro, 0, 'atacante');
    const trilhas = [tr.atacante, ...Object.values(parceiros), tr.alvo, tr.efeitos, tr.projeteis, tr.camadas, tr.sons, tr.acertos, tr.tela, tr.acoes];
    // efeitos vindos de animações do alvo: o motor antigo usava o alvo como "quem solta"
    tr.efeitos.clipes.forEach(c => { if (c._doAlvo) { delete c._doAlvo; if (!c.em || c.em === 'atacante') c.em = 'alvoPes'; else if (c.em === 'alvo') c.em = 'peito'; } });
    let id = 1;
    trilhas.forEach(t => t.clipes.forEach(c => { c.id = 'c' + (id++); }));
    return { duracao: r3(Math.max(0.3, fim + 0.1)), trilhas };
  },
};


// ⚡ Raio de energia: base (na mão) + corpo (repetido ou esticado) + ponta, da mão até o alvo / a borda / uma distância.
// Montado com quem solta à esquerda; o lado, a diagonal entre fileiras e a tela larga saem das posições de verdade.
FF.Raio = {
  peca(b, p) {
    const nome = p && (p.fx || p.anim);
    if (!nome) return null;
    const set = b.fxSet(nome, p.sprite);
    if (!set || !set.has(nome)) return null;
    const a = set.anim(nome);
    return a && a.frames && a.frames.length ? { set, a, fps: a.fps || 10, def: set.anim(nome) } : null;
  },
  quadro(pc, t) { const n = pc.a.frames.length; return pc.a.frames[Math.floor(t * pc.fps) % n]; },
  // pontos (na tela) de saída e de chegada neste instante
  pontos(b, actor, target, c, viva) {
    const dir = actor ? actor.dir : 1, sc = b.scale || 1;
    const de0 = actor && actor.pontoDisparo ? actor.pontoDisparo() : actor ? actor.peito() : { x: FF.W / 2, y: FF.H / 2 };
    const de = { x: de0.x + (c.dx || 0) * dir * (b.fov || 1), y: de0.y + (c.dy || 0) * (b.fov || 1) };
    const tp = target && target !== actor ? target.peito() : { x: de.x + dir * 400, y: de.y };
    let vx = tp.x - de.x, vy = tp.y - de.y;
    if (Math.abs(vx) < 1) { vx = dir; vy = 0; }
    const dAlvo = Math.hypot(vx, vy), ux = vx / dAlvo, uy = vy / dAlvo;
    const defendido = !!(viva && viva.defendido);   // 🛡 último acerto defendido: o raio para no alvo
    let L;
    if (c.alcance === 'alvo' || (defendido && c.alcance !== 'dist')) L = dAlvo;
    else if (c.alcance === 'dist') L = (c.dist || 300) * sc / 2.5;
    else {   // atravessar: até passar da borda da tela (no sentido do raio)
      const borda = ux > 0 ? FF.W + 80 : -80;
      L = Math.max(dAlvo, Math.abs((borda - de.x) / (ux || 1e-6)));
    }
    return { de, ux, uy, L };
  },
  criar(b, viva, actor, target, c) {
    const pc = { base: this.peca(b, c.base), corpo: this.peca(b, c.corpo), ponta: this.peca(b, c.ponta) };
    if (!pc.corpo && !pc.base && !pc.ponta) { console.log('[FF] raio sem peças'); return null; }
    const d = Math.max(0.05, c.d || 1.2);
    const e = {
      raio: c, t: 0, scale: 1, atras: !!c.atras, ordem: c.ordem || '', prof: !c.atras && c.prof ? (c.prof === 'alvo' ? target : actor) : null,
      ate: FF.Clock.t + d, _clipe: c.id,
      a: { done: false, update: (dt) => { e.t += dt; if (e.t >= d) e.a.done = true; }, frame: () => null },
      desenhar: (ctx) => this.desenhar(ctx, b, actor, target, c, pc, e.t, d, viva),
    };
    e.ponto = () => this.pontos(b, actor, target, c, viva);
    b.fxList.push(e);
    return e;
  },
  desenhar(ctx, b, actor, target, c, pc, t, d, viva) {
    const P = this.pontos(b, actor, target, c, viva);
    const cresce = Math.max(0.001, c.crescer != null ? c.crescer : 0.25), some = Math.max(0, c.sumir != null ? c.sumir : 0.2);
    const sc = (b.scale || 1) * (c.escala || 1);
    const k = (pc0) => sc * (pc0.set.def.escala || 1);
    // a ponta nasce inteira na frente da mão (a parte dela que fica atrás da origem nunca passa para trás de quem solta)
    // e o raio cresce dali até o fim; cresce rápido e freia no fim
    const L0 = pc.ponta ? Math.min(P.L, this.quadro(pc.ponta, 0)[5] * k(pc.ponta)) : 0;
    const u = Math.min(1, t / cresce), L = L0 + (P.L - L0) * (1 - Math.pow(1 - u, 2));
    let ky = c.espessura || 1;
    if (some > 0 && t > d - some) ky *= Math.max(0, (d - t) / some);   // some afinando
    if (c.pulsar) ky *= 1 + 0.09 * Math.sin(t * 38);
    if (ky <= 0.01) return;
    const esq = P.ux < 0;
    // 🎨 cor do raio inteiro (ou a padrão de cada peça)
    const op0 = (pc0) => FF.Pintura.de(c, pc0.def) || {};
    // 🖊 com contorno: primeiro todos os contornos, depois as peças (senão o contorno de um pedaço risca o outro)
    const temK = !!FF.Pintura.contorno(c);
    for (const passo of temK ? [1, 2] : [0]) {
    const op = passo === 1 ? (pc0) => Object.assign({}, op0(pc0), { soContorno: true }) : passo === 2 ? (pc0) => Object.assign({}, op0(pc0), { contorno: null }) : op0;
    ctx.save();
    if (c.alpha != null) ctx.globalAlpha *= c.alpha;
    ctx.translate(P.de.x, P.de.y);
    if (esq) ctx.scale(-1, 1);
    ctx.rotate(Math.atan2(P.uy, Math.abs(P.ux)));
    ctx.scale(1, ky);
    // ponta: a origem do desenho vai no fim do raio
    let fimCorpo = L;
    if (pc.ponta) { const f = this.quadro(pc.ponta, t), s = k(pc.ponta); fimCorpo = Math.max(0, L - (f[5] * s) + f[3] * s * 0.35); }
    // o corpo começa no meio da base (escondido atrás dela: a base é redonda e os cantos retos do feixe apareceriam)
    let iniCorpo = 0;
    if (pc.base) { const f = this.quadro(pc.base, 0), s = k(pc.base); iniCorpo = Math.max(0, (f[3] / 2 - f[5]) * s); }
    if (pc.corpo && fimCorpo > iniCorpo) {
      const f = this.quadro(pc.corpo, t), s = k(pc.corpo), w = f[3] * s, comp = fimCorpo - iniCorpo;
      ctx.save();
      ctx.beginPath(); ctx.rect(iniCorpo, -4000, comp, 8000); ctx.clip();
      if (c.corpoModo === 'esticar') {
        ctx.translate(iniCorpo, 0); ctx.scale(comp / Math.max(1, w), 1);
        FF.drawFrame(ctx, pc.corpo.set, f, f[5] * s, 0, s, false, op(pc.corpo));
      } else {
        const passo = Math.max(2, w - 1);   // 1 px de sobra: sem emenda entre os pedaços
        for (let x = iniCorpo; x < fimCorpo; x += passo) FF.drawFrame(ctx, pc.corpo.set, f, x + f[5] * s, 0, s, false, op(pc.corpo));
      }
      ctx.restore();
    }
    if (pc.ponta) FF.drawFrame(ctx, pc.ponta.set, this.quadro(pc.ponta, t), L, 0, k(pc.ponta), false, op(pc.ponta));
    if (pc.base) FF.drawFrame(ctx, pc.base.set, this.quadro(pc.base, t), 0, 0, k(pc.base), false, op(pc.base));
    ctx.restore();
    }
  },
};
