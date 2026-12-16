// 🔁 Animações repetidas: avisa quando uma animação que vai para uma pasta já está lá (a mesma ou uma cópia — outro
// sprite, outro tamanho) e mostra as repetidas que já existem em cada pasta.
// Índice: data/acervo/repetidas.js (tools/anims_repetidas.py: impressão 8×8 de cada quadro + grade de cor, compara
// número de quadros, desenho e proporção; carregado só quando precisa). window.FF_REPETIDAS = {sprites, grupos}.
// Uso: FF.EstudioRepetidas.filtrar(itens, pasta) → itens a pôr (ou null = cancelou), chamado por FF.Favoritos.filtrarRepetidas
//      FF.EstudioRepetidas.daPasta(nome, comSub) → [{membros: [{sprite, anim, item}]}] (grupos com 2+ na pasta)
//      FF.EstudioRepetidas.abrir(nome?) → janela "🔁 Repetidas" (todas as pastas ou uma), com 🗑 tirar as cópias
FF.EstudioRepetidas = (function () {
  const E = FF.Estudio;
  let carga = null, idx = null;   // idx: chave "sprite#anim" → nº do grupo; porSprite: sprite → [anims com cópia]

  function carregar() {
    if (idx) return Promise.resolve(true);
    if (!carga) carga = Promise.all([FF.Assets.script('data/acervo/repetidas.js'), FF.Assets.animsAcervo ? FF.Assets.animsAcervo().catch(() => null) : null]).then(() => {
      const R = window.FF_REPETIDAS; if (!R) return false;
      const m = new Map(), ps = new Map();
      R.grupos.forEach((g, gi) => g.forEach(k => {
        const i = k.indexOf('#'), sid = R.sprites[+k.slice(0, i)], a = k.slice(i + 1);
        m.set(sid + '#' + a, gi);
        let l = ps.get(sid); if (!l) ps.set(sid, l = []); l.push(a);
      }));
      idx = { m, ps, grupos: R.grupos, sprites: R.sprites };
      return true;
    }, () => { carga = null; return false; });
    return carga;
  }
  // nome atual de uma animação → nome no índice (renomeadas no Estúdio guardam o antigo em aliasAnim)
  function nomeIndice(sprite, anim) {
    if (idx.m.has(sprite + '#' + anim)) return anim;
    const al = ((FF.Edicoes.dados().aliasAnim || {})[sprite]) || {};
    for (const velho in al) if (al[velho] === anim && idx.m.has(sprite + '#' + velho)) return velho;
    return anim;
  }
  function nomeAtual(sprite, anim) { const al = ((FF.Edicoes.dados().aliasAnim || {})[sprite]) || {}; return al[anim] || anim; }
  const apagada = (sprite, anim) => !!(FF.Mods && FF.Mods.apagadas && FF.Mods.apagadas(sprite).includes(nomeAtual(sprite, anim)));
  // animações (com cópia em algum lugar) de um item de pasta: a animação dele, ou todas as do sprite inteiro
  function chavesDe(v) {
    if (v.anim) { const a = nomeIndice(v.sprite, v.anim), k = v.sprite + '#' + a; return idx.m.has(k) ? [[k, idx.m.get(k), v.anim]] : []; }
    return (idx.ps.get(v.sprite) || []).filter(a => !apagada(v.sprite, a)).map(a => [v.sprite + '#' + a, idx.m.get(v.sprite + '#' + a), nomeAtual(v.sprite, a)]);
  }
  function grupo(sprite, anim) {
    if (!idx) return null;
    const k = sprite + '#' + nomeIndice(sprite, anim), gi = idx.m.get(k);
    if (gi == null) return null;
    return idx.grupos[gi].map(x => { const i = x.indexOf('#'); return { sprite: idx.sprites[+x.slice(0, i)], anim: x.slice(i + 1) }; })
      .filter(o => !apagada(o.sprite, o.anim)).map(o => ({ sprite: o.sprite, anim: nomeAtual(o.sprite, o.anim) }));
  }
  // conteúdo de uma pasta: nº do grupo → [{sprite, anim, item}]
  function mapaPasta(nome, comSub) {
    const F = FF.Favoritos, porG = new Map(), vistos = new Set();
    F.itensPasta(nome, comSub).forEach(item => chavesDe(item).forEach(([k, gi, anim]) => {
      if (vistos.has(k)) return; vistos.add(k);
      let l = porG.get(gi); if (!l) porG.set(gi, l = []); l.push({ sprite: item.sprite, anim, item });
    }));
    return porG;
  }
  function daPasta(nome, comSub) {
    if (!idx) return [];
    const r = [];
    mapaPasta(nome, comSub).forEach((membros, gi) => {
      if (membros.length < 2) return;
      membros = ordenar(membros);
      const copias = membros.slice(1).filter(removivel).length;
      if (copias || new Set(membros.map(o => o.item.sprite)).size > 1) r.push({ grupo: gi, membros, copias });
    });
    return r;
  }
  const txt = (tag, cls, t) => { const e = E.el(tag, cls); e.textContent = t; return e; };   // texto puro (nomes de sprite)
  const rotulo = (o) => (FF.Assets.nomeSprite ? FF.Assets.nomeSprite(o.sprite) : o.sprite) + ' › ' + (FF.Assets.nomeAnim ? FF.Assets.nomeAnim(o.sprite, o.anim) : o.anim);

  // antes de pôr itens numa pasta: os que repetem algo que já está lá (ou repetem entre si) → pergunta
  async function filtrar(itens, pasta) {
    if (!itens || !itens.length || !pasta) return itens;
    if (!(await carregar())) return itens;
    const naPasta = mapaPasta(pasta, false), novos = new Map();   // grupo → o 1º que entra
    const repete = [];   // [item, que anim dele, com quem]
    const entrando = new Set(itens.map(v => v.sprite + '#' + (v.anim || '')));
    itens.forEach(v => {
      const rep = [];
      chavesDe(v).forEach(([k, gi, anim]) => {
        const la = (naPasta.get(gi) || []).filter(o => o.sprite + '#' + o.anim !== v.sprite + '#' + anim   // a mesma animação
          && !(o.item.sprite === v.sprite && (!o.item.anim || o.item.anim === v.anim))                      // ele mesmo (já está lá)
          && !entrando.has(o.item.sprite + '#' + (o.item.anim || '')));                                    // entrando junto
        const outro = la[0] || novos.get(gi);
        if (outro && !(outro.sprite === v.sprite && outro.anim === anim)) rep.push({ anim, com: outro });
        else if (!novos.has(gi)) novos.set(gi, { sprite: v.sprite, anim });
      });
      if (rep.length) repete.push([v, rep]);
    });
    if (!repete.length) return itens;
    const ex = repete.slice(0, 4).map(([v, rep]) => '• ' + rotulo({ sprite: v.sprite, anim: rep[0].anim }) + '  =  ' + rotulo(rep[0].com) + (rep.length > 1 ? ' (+' + (rep.length - 1) + ')' : '')).join('\n');
    const soInteiros = repete.every(([v]) => !v.anim);
    const txt = '🔁 ' + repete.length + (repete.length === 1 ? ' item repete' : ' itens repetem') + ' animação que já está em "' + FF.Favoritos.folha(pasta) + '" (a mesma ou uma cópia em outro sprite/tamanho):\n' + ex
      + (repete.length > 4 ? '\n… e mais ' + (repete.length - 4) : '') + (soInteiros ? '\n(sprite inteiro: algumas das animações dele já estão na pasta)' : '');
    const v = await E.escolha('🔁 Animação repetida', txt, [
      { txt: 'Pôr mesmo assim', valor: 'todos' },
      { txt: 'Pular as repetidas', valor: 'pular', cls: 'es-bt-ouro', foco: true },
      { txt: 'Cancelar', valor: null }]);
    if (!v) return null;
    if (v === 'todos') return itens;
    const pular = new Set(repete.map(([x]) => x));
    const r = itens.filter(x => !pular.has(x));
    if (!r.length) E.aviso('🔁 Nada para pôr: tudo já estava em "' + FF.Favoritos.folha(pasta) + '".');
    return r;
  }

  // janela com as repetidas de uma pasta (ou de todas)
  async function abrir(nome, aoFechar) {
    const caixa = E.el('div', 'es-rep');
    const m = E.modal('🔁 Animações repetidas nas pastas', caixa, { larga: true, aoFechar });
    caixa.textContent = 'Carregando o índice de repetidas…';
    if (!(await carregar())) { caixa.textContent = 'Índice de repetidas não encontrado (rode tools/anims_repetidas.py).'; return m; }
    const F = FF.Favoritos;
    const desenhar = () => {
      caixa.textContent = '';
      const pastas = nome ? [nome] : F.nomesPastas();
      const lista = pastas.map(p => [p, daPasta(p, false)]).filter(([, g]) => g.length);
      const topo = E.el('p', 'es-dica');
      const totalC = lista.reduce((s, [, g]) => s + g.reduce((t, x) => t + x.copias, 0), 0);
      topo.textContent = lista.length ? totalC + ' cópia(s) em ' + lista.length + ' pasta(s). Em cada grupo a 1ª (★) fica; "🗑 Tirar as cópias" tira as outras da pasta (o sprite continua no acervo). 📌 = dentro de um sprite inteiro com outras animações (não sai sozinha).'
        : 'Nenhuma animação repetida ' + (nome ? 'em "' + F.folha(nome) + '"' : 'nas pastas') + '. 🎉';
      caixa.appendChild(topo);
      if (totalC) caixa.appendChild(E.botao('🗑 Tirar todas as cópias (' + totalC + ')', async () => {
        if (!(await E.confirmar('🔁 Tirar cópias', 'Tirar ' + totalC + ' cópia(s) das pastas? Fica a 1ª de cada grupo. Sprites inteiros com outras animações ficam.', 'Tirar', false))) return;
        let n = 0; lista.forEach(([p, g]) => g.forEach(x => { n += tirar(p, x.membros.slice(1)); }));
        E.aviso('🔁 ' + n + ' cópia(s) tirada(s) das pastas.', 'ok'); desenhar();
      }, 'Em cada grupo, mantém o primeiro e tira os outros atalhos de animação da pasta', 'es-bt-perigo'));
      lista.slice(0, 60).forEach(([p, g]) => {
        const sec = E.el('div', 'es-rep-pasta');
        sec.appendChild(txt('h4', null, '📁 ' + p.replace(/\//g, ' › ') + ' — ' + g.length + ' grupo(s)'));
        g.slice(0, 40).forEach(x => {
          const lin = E.el('div', 'es-rep-grupo');
          x.membros.forEach((o, i) => {
            const k = E.el('div', 'es-rep-item' + (i && removivel(o) ? ' es-rep-copia' : ''));
            const cv = document.createElement('canvas'); cv.width = 72; cv.height = 72;
            try { E.previa(cv, o.sprite, o.anim); } catch (e) { /* sem prévia */ }
            k.append(cv, txt('span', null, (i ? (removivel(o) ? '🔁 ' : '📌 ') : '★ ') + rotulo(o)));
            k.title = o.sprite + ' › ' + o.anim + (o.item.anim ? '' : ' (dentro do sprite inteiro)');
            lin.appendChild(k);
          });
          if (x.copias) lin.appendChild(E.botao('🗑 Tirar as cópias', () => { const n = tirar(p, x.membros.slice(1)); E.aviso('🔁 ' + n + ' cópia(s) tirada(s) de "' + F.folha(p) + '".', 'ok'); desenhar(); }, 'Mantém a 1ª e tira as outras desta pasta'));
          sec.appendChild(lin);
        });
        if (g.length > 40) sec.appendChild(txt('p', 'es-dica', '… e mais ' + (g.length - 40) + ' grupo(s) nesta pasta.'));
        caixa.appendChild(sec);
      });
    };
    desenhar();
    return m;
  }
  // quantas animações o sprite tem (sem baixar imagens): índice do acervo, sprite importado/separado ou já carregado
  function nAnims(id) {
    const ac = (window.FF_ACERVO_ANIMS || {})[id]; if (ac) return Object.keys(ac).filter(a => !apagada(id, a)).length;
    const nv = (FF.Edicoes.dados().spritesNovos || {})[id]; if (nv && nv.ref && !nv.anims) return 1; if (nv && nv.anims) return Object.keys(nv.anims).length;
    const s = FF.Assets.sprites[id]; return s ? Object.keys(s.def.anims).length : 99;
  }
  // dá para tirar da pasta: atalho de animação, ou sprite inteiro que só tem essa animação (ex.: os ⇱ separados)
  const removivel = (o) => !!o.item.anim || nAnims(o.item.sprite) <= 1;
  // fica o 1º que não dá para tirar (sprite inteiro com outras animações); senão o 1º da lista
  function ordenar(membros) { const fixos = membros.filter(o => !removivel(o)); return fixos.length ? fixos.concat(membros.filter(o => removivel(o))) : membros; }
  function tirar(pasta, membros) {
    const F = FF.Favoritos; let n = 0;
    membros.forEach(o => {
      const it = o.item;
      if (it.anim) { if (F.naPasta(pasta, it.sprite, it.anim)) { F.alternarPasta(pasta, it.sprite, it.anim); n++; } return; }
      if (nAnims(it.sprite) > 1) return;   // sprite inteiro com outras animações: fica
      if (it.movido) { F.moverSprites([it.sprite], null); n++; }
      else if (F.naPasta(pasta, it.sprite, null)) { F.alternarPasta(pasta, it.sprite, null); n++; }
    });
    return n;
  }

  // ⚡ 16/12: o índice (1,3 MB) só é preparado quando a pessoa vai a um lugar com pastas de sprites (aba Sprites,
  // Favoritos ou o seletor de sprites), com o navegador parado — antes era carregado 4 s depois de abrir o Estúdio,
  // em qualquer aba, e travava a tela por um instante
  let pedido = false;
  function preparar() {
    if (pedido || idx) return; pedido = true;
    setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(() => carregar(), { timeout: 5000 }), 1200);
  }
  return { carregar, preparar, grupo, daPasta, filtrar, abrir, tirar, pronto: () => !!idx };
})();
