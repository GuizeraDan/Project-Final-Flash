// Estúdio Final Flash — 🎞 Montar animação: junta animações de qualquer sprite (as marcadas no seletor) numa
// animação só, na ordem que você quiser, e já entrega pronta (ex.: direto para a trilha do golpe).
//
// - Sem copiar imagens: vira um sprite novo (spritesNovos["mont_<nome>"]) que usa os mesmos atlas dos originais.
// - O tempo de cada quadro é mantido (a animação nova roda a 60 fps e cada quadro dura o mesmo que no original);
//   "Velocidade ×" acelera/atrasa tudo; cada pedaço pode repetir N vezes.
// - Fica no acervo como qualquer sprite (aba Sprites, seletor, pastas): dá para editar e usar de novo depois.
//
// FF.EstudioMontagem.abrir([{id, a}], { titulo, rotuloUsar, aoUsar(anim, spriteId) })
(function () {
  'use strict';
  const E = FF.Estudio;
  const FPS = 60;
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'anim';

  function idLivre(base) {
    const usados = new Set(FF.Assets.listaSprites(true).concat(Object.keys(FF.Edicoes.dados().spritesNovos || {})));
    let id = 'mont_' + base, n = 2;
    while (usados.has(id)) id = 'mont_' + base + '_' + n++;
    return id;
  }
  const fpsDe = (a) => a.fps > 0 ? a.fps : (a.frames.length > 1 ? 10 : 10);

  // monta a definição (atlas só dos usados) a partir dos pedaços [{set, anim, vezes}]
  function montarDef(pedacos, cfg) {
    const atlases = [], imagens = [], mapa = new Map(), frames = [];
    const vel = cfg.vel > 0 ? cfg.vel : 1;
    let escala = null, espelhar = null;
    for (const p of pedacos) {
      const a = p.set && p.set.anim(p.anim);
      if (!a || !a.frames.length) continue;
      if (escala == null) { escala = p.set.def.escala || null; espelhar = !!p.set.def.espelhar; }
      const f = fpsDe(a);
      const quadros = a.frames.filter((q, i) => !(p.fora && p.fora.has(i)));   // quadros tirados na tira de cada pedaço
      for (let v = 0; v < Math.max(1, p.vezes | 0); v++) for (const q of quadros) {
        const caminho = p.set.def.atlases[q[0]];
        const chave = caminho || (p.id + '#' + q[0]);
        if (!mapa.has(chave)) { mapa.set(chave, atlases.length); atlases.push(caminho); imagens.push(p.set.images[q[0]]); }
        const n = q.slice(); n[0] = mapa.get(chave);
        n[7] = Math.max(1, Math.round(((q[7] || 1) / f) * FPS / vel));
        frames.push(n);
      }
    }
    // repetir a partir de um quadro (como "Repetir do quadro" da aba Sprites; 1 = começo, último = fica parado no fim)
    const repeatTo = cfg.loop ? Math.max(0, Math.min(frames.length - 1, Math.round(cfg.repetirDe || 1) - 1)) : 0;
    const def = { atlases, anims: { [cfg.anim]: { fps: FPS, loop: !!cfg.loop, repeatTo, pingpong: false, frames } } };
    if (escala) def.escala = escala;
    if (espelhar) def.espelhar = true;
    return { def, imagens };
  }

  async function abrir(itens, o = {}) {
    const lista = [];
    for (const it of itens || []) {
      const set = await FF.Assets.loadSprite(it.id).catch(() => null);
      if (set && set.has(it.a)) lista.push({ id: it.id, anim: it.a, set, vezes: 1, fora: new Set() });
    }
    if (!lista.length) { E.aviso('Nenhuma das animações marcadas carregou.', 'erro'); return; }
    const cfg = { nome: lista.map(p => p.anim).slice(0, 2).join(' + ') + (lista.length > 2 ? ' +' + (lista.length - 2) : ''), vel: 1, loop: false, repetirDe: 1 };
    let total = 0, chaveRep = '';

    const c = E.el('div', 'es-montagem');
    const esq = E.el('div', 'es-mont-lista'), dir = E.el('div', 'es-mont-dir');
    c.append(esq, dir);
    const prev = document.createElement('canvas'); prev.width = 220; prev.height = 220; prev.className = 'es-mont-prev';
    const info = E.el('p', 'es-dica');
    let atual = null;
    const refazer = () => {
      // prévia sempre em loop; sem "Repetir" marcado ela recomeça do início só para dar para ver
      const r = montarDef(lista, { anim: 'Montagem', vel: cfg.vel, loop: true, repetirDe: cfg.loop ? cfg.repetirDe : 1 });
      atual = new FF.SpriteSet(Object.assign({ id: '_montagem' }, r.def), r.imagens);
      const fr = r.def.anims.Montagem.frames;
      total = fr.length;
      if (cfg.repetirDe > total) cfg.repetirDe = total;
      const k = (cfg.loop ? 1 : 0) + ':' + total + ':' + cfg.repetirDe;
      if (k !== chaveRep && !(caixaRep.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) { chaveRep = k; desenharRepetir(); }
      info.textContent = fr.length + ' quadros · ' + (fr.reduce((s, q) => s + q[7], 0) / FPS).toFixed(2).replace('.', ',') + ' s';
    };
    E.miniAnim(prev, () => atual ? { set: atual, anim: 'Montagem' } : null);

    const desenharLista = () => {
      esq.innerHTML = '';
      esq.appendChild(E.el('p', 'es-dica', 'Ordem da animação (de cima para baixo). Use ↑ ↓ para mudar, × N para repetir um pedaço. Clique num quadro para tirar ou devolver.'));
      lista.forEach((p, i) => {
        const l = E.el('div', 'es-mont-item');
        const cv = document.createElement('canvas'); cv.width = 46; cv.height = 46;
        E.miniAnim(cv, () => ({ set: p.set, anim: p.anim }));
        const t = E.el('div', 'es-mont-txt');
        const a = p.set.anim(p.anim);
        t.innerHTML = '';
        t.appendChild(E.el('b', null, (i + 1) + '. ' + p.anim));
        const usados = a.frames.length - p.fora.size;
        t.appendChild(E.el('small', null, FF.Assets.nomeSprite(p.id) + ' · ' + (p.fora.size ? usados + ' de ' + a.frames.length : a.frames.length) + ' quadros'));
        const vz = document.createElement('input'); vz.type = 'number'; vz.min = 1; vz.max = 20; vz.value = p.vezes; vz.title = 'Quantas vezes este pedaço repete'; vz.className = 'es-mont-vezes';
        vz.onchange = () => { p.vezes = Math.max(1, Math.min(20, +vz.value || 1)); refazer(); };
        const cima = E.botao('↑', () => { if (i > 0) { lista.splice(i - 1, 0, lista.splice(i, 1)[0]); desenharLista(); refazer(); } }, 'Subir');
        const baixo = E.botao('↓', () => { if (i < lista.length - 1) { lista.splice(i + 1, 0, lista.splice(i, 1)[0]); desenharLista(); refazer(); } }, 'Descer');
        const tira = E.botao('✕', () => { if (lista.length > 1) { lista.splice(i, 1); desenharLista(); refazer(); } }, 'Tirar da montagem');
        cima.disabled = i === 0; baixo.disabled = i === lista.length - 1; tira.disabled = lista.length === 1;
        l.append(cv, t, E.el('span', 'es-dica', '×'), vz, cima, baixo, tira);
        esq.appendChild(l);
        // tira de quadros: clique tira/devolve o quadro (fica apagado com ✕); sempre sobra pelo menos um
        const tira2 = E.el('div', 'es-mont-quadros');
        a.frames.forEach((q, qi) => {
          const k = E.el('button', 'es-mont-q' + (p.fora.has(qi) ? ' fora' : ''));
          k.type = 'button';
          k.title = 'Quadro ' + (qi + 1) + (p.fora.has(qi) ? ' (fora — clique para devolver)' : ' (clique para tirar)');
          const qc = document.createElement('canvas'); qc.width = 44; qc.height = 44;
          E.miniatura(qc, p.set, p.anim, qi, { max: 3 });
          k.append(qc, E.el('span', null, String(qi + 1)));
          k.onclick = () => {
            if (p.fora.has(qi)) p.fora.delete(qi);
            else if (p.fora.size < a.frames.length - 1) p.fora.add(qi);
            else { E.aviso('Precisa sobrar pelo menos um quadro (para tirar o pedaço inteiro use ✕).', 'aviso'); return; }
            desenharLista(); refazer();
          };
          tira2.appendChild(k);
        });
        esq.appendChild(tira2);
      });
    };

    dir.appendChild(prev);
    dir.appendChild(info);
    dir.appendChild(E.campo('texto', 'Nome', cfg.nome, v => { cfg.nome = v; }));
    dir.appendChild(E.campo('numero', 'Velocidade ×', cfg.vel, v => { cfg.vel = Math.max(0.1, +v || 1); refazer(); }, { passo: 0.1, min: 0.1, dica: '1 = o tempo original de cada quadro; 2 = o dobro da velocidade' }));
    dir.appendChild(E.campo('check', 'Repetir (loop)', cfg.loop, v => { cfg.loop = v; refazer(); }));
    const caixaRep = E.el('div', 'es-mont-rep');
    dir.appendChild(caixaRep);
    function desenharRepetir() {
      caixaRep.innerHTML = '';
      if (!cfg.loop) return;
      caixaRep.appendChild(E.campo('numero', 'Repetir do quadro', cfg.repetirDe, v => { cfg.repetirDe = Math.max(1, Math.min(total, Math.round(+v || 1))); refazer(); },
        { passo: 1, min: 1, max: total, dica: 'Ao repetir, volta para este quadro (1 = começo; o último = fica parado no fim)' }));
      caixaRep.appendChild(E.botao('⏸ Parar no último quadro', () => { cfg.repetirDe = total; refazer(); }, 'A animação toca uma vez e fica parada no último quadro'));
    }
    let m;
    const salvar = () => {
      const nome = (cfg.nome || '').trim() || 'Montagem';
      const anim = nome.replace(/[^\w\-+ ]/g, '').trim().replace(/\s+/g, '_') || 'Montagem';
      const r = montarDef(lista, { anim, vel: cfg.vel, loop: cfg.loop, repetirDe: cfg.repetirDe });
      if (r.def.atlases.some(p => !p)) { E.aviso('Uma das animações usa imagem que ainda não foi enviada (importada neste aparelho). Envie as edições (☁) e tente de novo.', 'erro'); return null; }
      const id = idLivre(slug(nome));
      r.def.id = id;
      r.def.montagemDe = lista.map(p => p.id + '#' + p.anim + (p.vezes > 1 ? '×' + p.vezes : '') + (p.fora.size ? ' sem ' + [...p.fora].map(i => i + 1).join(',') : ''));
      if (!(FF.Edicoes.dados().favoritosPastas || {}).Montagens) FF.Edicoes.set(['favoritosPastas', 'Montagens'], []);
      FF.Edicoes.set(['spritesNovos', id], r.def);
      FF.Edicoes.set(['spritesInfo', id], { nome, pasta: 'Montagens' });
      FF.Assets.sprites[id] = new FF.SpriteSet(r.def, r.imagens);   // já pronto para usar sem baixar de novo
      E.aviso('🎞 "' + nome + '" salva (pasta 📁 Montagens).');
      return { id, anim };
    };
    const rodape = E.el('div', 'es-barra');
    rodape.appendChild(E.botao('💾 Só salvar', () => { if (salvar()) m.fechar(); }, 'Guarda a animação (pasta Montagens) sem usar agora'));
    if (o.aoUsar) rodape.appendChild(E.botao(o.rotuloUsar || '✔ Salvar e usar', () => { const r = salvar(); if (r) { m.fechar(); o.aoUsar(r.anim, r.id); } }, 'Guarda e já usa (ex.: entra na trilha)', 'es-bt-ouro'));
    dir.appendChild(rodape);
    desenharLista(); refazer();
    m = E.modal(o.titulo || "🎞 Montar animação", c, { larga: true });
    return m;
  }

  FF.EstudioMontagem = { abrir, montarDef };
})();
