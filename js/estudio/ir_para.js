// Fase 6 da reformulação (10/12): 🔎 Ir para… (Ctrl+K) — uma busca só para tudo o que o projeto tem, em qualquer aba
// (como o "abrir rápido" do Godot): personagens, golpes de cada personagem, ⭐ habilidades, cenas (entrada, saída, KO,
// Sparking), sprites (jogo e acervo) e sons. Escolher leva direto para o item, na aba certa.
(function () {
  window.FF = window.FF || {};
  const E = () => FF.Estudio;
  const sem = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let defs = null;

  async function carregarDefs() {
    if (defs) return defs;
    defs = {};
    const ids = FF.Assets.listaPersonagens();
    await Promise.all(ids.map(async id => { try { defs[id] = await FF.Assets.loadCharacter(id); } catch (e) { /* sem ficha */ } }));
    return defs;
  }

  async function itens() {
    const L = [], d = await carregarDefs(), G = () => E().Golpes;
    const NT = { normal: '👊 Normal', rush: '💥 Rush', supremo: '🔥 Supremo' };
    for (const [id, def] of Object.entries(d)) {
      const nome = def.nome || id;
      L.push({ ic: '🧍', tipo: 'Personagem', nome, extra: id, ir: async () => { await E().abrir('personagens'); await E().Personagens.selecionar(id); } });
      Object.entries(def.golpes || {}).filter(([g]) => !g.startsWith('hab_')).forEach(([g, m]) => L.push({ ic: '🎬', tipo: 'Golpe', nome: (m && m.nome) || g, extra: nome,
        ir: async () => { await E().abrir('golpes'); await G().abrirGolpe(id, g); } }));
    }
    Object.entries((FF.Habilidades && FF.Habilidades.ler()) || {}).forEach(([hid, h]) => L.push({ ic: '⭐', tipo: 'Habilidade', nome: (h.golpe && h.golpe.nome) || h.nome || hid, extra: (d[h.personagem] && d[h.personagem].nome) || h.personagem || '',
      ir: async () => { await E().abrir('golpes'); await G().abrirHabilidade(hid); } }));
    ['entrada', 'saida'].forEach(q => ['normal', 'rush', 'supremo'].forEach(t => L.push({ ic: '🎞', tipo: 'Cena', nome: (q === 'entrada' ? 'Entrada' : 'Saída') + ' da cena · ' + NT[t], extra: 'padrão',
      ir: async () => { await E().abrir('golpes'); G().abrirCena(q, t, 'padrao'); } })));
    L.push({ ic: '💀', tipo: 'Cena', nome: 'Cena de KO', extra: 'padrão', ir: async () => { await E().abrir('golpes'); await G().abrirKO('padrao'); } });
    if (G() && G().abrirSparking) L.push({ ic: '⚡', tipo: 'Cena', nome: 'Entrada no Sparking', extra: 'padrão', ir: async () => { await E().abrir('golpes'); G().abrirSparking('padrao'); } });
    // ⚔ batalhas e 📖 capítulos da história
    FF.Assets.listaBatalhas().forEach(id => {
      const ed = ((FF.Edicoes.dados().batalhas) || {})[id], base = (window.FF_BUNDLE || {})['data/battles/' + id + '.json'] || {};
      const t = ((ed && ed.novo ? ed.def.titulo : (ed && ed.titulo) || base.titulo) || id).replace(/^Saga \w+ — /, '');
      L.push({ ic: '⚔', tipo: 'Batalha', nome: t, extra: id, ir: async () => { await E().abrir('batalhas'); await E().Batalhas.abrirId(id); } });
    });
    try {
      const h = FF.Assets.comEdicao('data/historia.json', FF.Assets.json['data/historia.json'] || (window.FF_BUNDLE || {})['data/historia.json'] || {});
      (h.capitulos || []).forEach((c, i) => L.push({ ic: '📖', tipo: 'Capítulo', nome: c.titulo || ('Capítulo ' + (i + 1)), extra: 'história', ir: async () => { await E().abrir('historia'); E().Historia.escolher({ vista: 'capitulo', cap: i }); } }));
    } catch (e) { /* sem história */ }
    // sprites (o nome que aparece na coluna) e sons
    (FF.Assets.listaSprites ? FF.Assets.listaSprites() : []).forEach(sid => L.push({ ic: '🖼', tipo: 'Sprite', nome: (FF.Assets.nomeSprite && FF.Assets.nomeSprite(sid)) || sid, extra: sid,
      ir: () => E().editarSprite(sid) }));
    const sons = (window.FF_ACERVO_SONS && Array.isArray(window.FF_ACERVO_SONS.sons)) ? window.FF_ACERVO_SONS.sons : [];
    sons.forEach(s => L.push({ ic: '♪', tipo: 'Som', nome: s[1] || String(s[0]).split('/').pop(), extra: (window.FF_ACERVO_SONS.fontes || {})[s[4]] || s[4] || '',
      ir: async () => { await E().abrir('sons'); const b = document.querySelector('#es-corpo input[type=search]'); if (b) { b.value = s[1] || String(s[0]).split('/').pop(); b.dispatchEvent(new Event('input')); } } }));
    return L;
  }

  // pontuação simples: começa com > palavra inteira > contém; personagens/golpes antes dos sprites
  const PESO = { Personagem: 0, Batalha: 0, Capítulo: 0, Golpe: 1, Habilidade: 1, Cena: 2, Sprite: 3, Som: 4 };
  function filtrar(L, q) {
    const t = sem(q).trim();
    if (!t) return L.filter(x => x.tipo !== 'Sprite' && x.tipo !== 'Som').slice(0, 60);
    const partes = t.split(/\s+/);
    const r = [];
    for (const x of L) {
      const alvo = sem(x.nome + ' ' + x.extra + ' ' + x.tipo);
      if (!partes.every(p => alvo.includes(p))) continue;
      const n = sem(x.nome);
      // o tipo pesa mais que o nome: personagens, golpes e cenas antes de sprites e sons com o mesmo nome
      const pts = (PESO[x.tipo] != null ? PESO[x.tipo] : 5) * 10 + (n.startsWith(t) ? 0 : (' ' + n).includes(' ' + partes[0]) ? 1 : 2);
      r.push([pts, x]);
      if (r.length > 4000) break;
    }
    return r.sort((a, b) => a[0] - b[0]).slice(0, 60).map(a => a[1]);
  }

  async function abrir() {
    const c = E().el('div', 'es-irpara');
    const inp = document.createElement('input'); inp.type = 'search'; inp.placeholder = 'Ir para… (personagem, golpe, habilidade, cena, sprite, som)'; inp.className = 'es-irpara-busca';
    const lista = E().el('div', 'es-irpara-lista');
    c.append(inp, lista);
    const m = E().modal('🔎 Ir para…', c);
    inp.focus();
    lista.appendChild(E().el('p', 'es-dica', '⏳ juntando o projeto…'));
    const L = await itens();
    let res = [], sel = 0;
    const desenhar = () => {
      lista.innerHTML = '';
      res.forEach((x, i) => {
        const ln = E().el('button', 'es-irpara-item' + (i === sel ? ' sel' : ''));
        ln.type = 'button';
        ln.innerHTML = '<span class="ic"></span><span class="nm"></span><span class="tp"></span>';
        ln.querySelector('.ic').textContent = x.ic; ln.querySelector('.nm').textContent = x.nome; ln.querySelector('.tp').textContent = x.tipo + (x.extra ? ' · ' + x.extra : '');
        ln.onclick = () => ir(x);
        lista.appendChild(ln);
      });
      if (!res.length) lista.appendChild(E().el('p', 'es-dica', 'Nada com esse nome.'));
      const s = lista.querySelector('.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    };
    const ir = async (x) => { m.fechar(); try { await x.ir(); } catch (e) { E().aviso('Não deu para abrir: ' + e.message, 'erro'); } };
    let tm = 0;
    const buscar = () => { res = filtrar(L, inp.value); sel = 0; desenhar(); };
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(buscar, 90); };
    inp.onkeydown = (e) => {
      if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); desenhar(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); desenhar(); e.preventDefault(); }
      else if (e.key === 'Enter' && res[sel]) { e.preventDefault(); ir(res[sel]); }
      e.stopPropagation();
    };
    buscar();
    return { m, inp, itens: L, buscar: (q) => { inp.value = q; buscar(); return res; }, ir };
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
      if (document.querySelector('.es-irpara')) return;
      e.preventDefault(); abrir();
    }
  });
  FF.EstudioIrPara = { abrir, filtrar, itens, limpar() { defs = null; } };
})();
