// Estúdio Final Flash — 🔎 Onde é usado (melhoria 046).
// Referências exatas a uma animação de um sprite: personagem, forma, golpe, trilha e clipe — pelo campo, não pelo nome solto no
// JSON (duas animações com o mesmo nome em sprites diferentes não se confundem). Dá para ir à referência e trocar por outra.
//   FF.EstudioUsos.buscar(sprite, anim) → Promise<[{onde, rot, pid, gid, forma, trilha, clipe, campo, edicao, aproximado}]>
//   FF.EstudioUsos.abrir(sprite, anim)  → janela com a lista
(function () {
  'use strict';
  const E = FF.Estudio;
  const copia = (o) => JSON.parse(JSON.stringify(o));

  // percorre os clipes de uma linha; cb(c, tr, campoSprite, campoAnim, spriteImplícito)
  function clipes(linha, spriteDoAtor, cb) {
    (linha.trilhas || []).forEach(tr => {
      const listas = [tr.clipes || []].concat(Object.values(tr.porAlvo || {}));
      listas.forEach(l => l.forEach(c => {
        const ator = tr.tipo === 'lutador' && tr.quem === 'atacante' ? spriteDoAtor : null;
        if (c.tipo === 'anim' || c.tipo === 'cutscene') cb(c, tr, 'sprite', 'anim', c.tipo === 'anim' ? ator : null);
        if (c.animMov) cb(c, tr, 'spriteMov', 'animMov', ator);
        if (c.tipo === 'efeito' || c.tipo === 'projetil' || c.tipo === 'camada') cb(c, tr, 'sprite', 'fx', null);
        if (c.tipo === 'raio') ['base', 'corpo', 'ponta'].forEach(k => { if (c[k]) cb(c[k], tr, 'sprite', 'fx', null, c, k); });
      }));
    });
  }
  const linhaDe = (g) => { const st = (g.roteiro || []).find(p => p && p.linha); return st ? st.linha : null; };

  // roteiro antigo (passos) → linha, como a aba Golpes faz ao abrir; ids estáveis por posição (c<trilha>_<clipe>)
  async function linhaConvertida(g, formas) {
    const st = linhaDe(g);
    const L = st ? st : null;
    if (L) return (formas.length ? formas : [{}]).map(f => ({ L, spr: f.sprite || null, mapa: f.anims || {} }));
    const out = [];
    for (const f of formas.length ? formas : [{}]) {
      let set = null; try { set = f.sprite ? await FF.Assets.loadSprite(f.sprite) : null; } catch (e) { /* nada */ }
      let conv = null;
      try { conv = FF.Linha.converter(g.roteiro || [], { sprite: set, anims: f.anims || {}, spriteDe: (q) => q === 'atacante' ? set : null, animsDe: (q) => q === 'atacante' ? (f.anims || {}) : {} }); } catch (e) { conv = null; }
      if (!conv) continue;
      (conv.trilhas || []).forEach((tr, i) => (tr.clipes || []).forEach((c, k) => { if (!c.id) c.id = 'c' + i + '_' + k; }));
      out.push({ L: conv, spr: f.sprite || null, mapa: f.anims || {}, convertido: true });
    }
    return out;
  }

  async function buscar(sprite, anim) {
    const res = [];
    const varrerGolpe = async (g, base) => {
      const versoes = await linhaConvertida(g, base.formas || []);
      if (!versoes.length) {   // não deu para converter: só pelo texto
        if (new RegExp('"' + anim.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"').test(JSON.stringify(g.roteiro || []))) res.push(Object.assign({ aproximado: true, trilha: '—', clipe: null }, base));
        return;
      }
      versoes.forEach(({ L, spr, mapa, convertido }) => clipes(L, spr, (c, tr, cS, cA, impl, dono, peca) => {
        const nome = c[cA] && (cA === 'anim' && !c[cS] && mapa[c[cA]] ? mapa[c[cA]] : c[cA]);
        if (nome !== anim || (c[cS] || impl) !== sprite) return;
        const id = (dono || c).id, t = (dono || c).t || 0;
        if (res.some(r => r.gid === base.gid && r.pid === base.pid && JSON.stringify(r.edicao) === JSON.stringify(base.edicao) && Math.abs((r.t || 0) - t) < 0.001 && r.campo === cA && r.peca === (peca || null))) return;
        res.push(Object.assign({}, base, { trilha: tr.nome || tr.tipo, clipe: id, t, campo: cA, peca: peca || null, tipoClipe: (dono || c).tipo, convertido: !!convertido }));
      }));
    };
    const pids = FF.Assets.listaPersonagens ? FF.Assets.listaPersonagens() : [];
    const tarefas = [];
    for (const pid of pids) {
      let d; try { d = await FF.Assets.loadCharacter(pid); } catch (e) { continue; }
      if (!d) continue;
      // Poses da forma e escolhas da biblioteca.
      Object.entries(d.formas || {}).forEach(([fid, f]) => {
        const biblioteca = f.animsBiblioteca || {};
        for (const [papel, a] of Object.entries(biblioteca)) {
          if (a.sprite === sprite && a.anim === anim) {
            res.push({ onde: 'pose', rot: (d.nome || pid) + ' · ' + (f.nome || fid) + ' · pose "' + papel + '"', pid, forma: fid, papel });
          }
        }
        if (f.sprite !== sprite) return;
        Object.entries(f.anims || {}).forEach(([papel, nome]) => { if (!biblioteca[papel] && nome === anim) res.push({ onde: 'pose', rot: (d.nome || pid) + ' · forma ' + (f.nome || fid) + ' · pose "' + papel + '"', pid, forma: fid, papel }); });
      });
      Object.entries(d.golpes || {}).forEach(([gid, g]) => {
        if (gid.startsWith('hab_')) return;
        const formas = Object.values(d.formas || {}).filter(f => (f.golpes || []).includes(gid));
        tarefas.push(varrerGolpe(g, { onde: 'golpe', rot: (d.nome || pid) + ' · ' + (g.nome || gid), pid, gid, formas }));
      });
    }
    const ed = FF.Edicoes.dados();
    Object.values(ed.habilidades || {}).forEach(h => tarefas.push(varrerGolpe(h.golpe || {}, { onde: 'habilidade', rot: '⭐ ' + (h.nome || h.id) + ' (' + h.personagem + ')', pid: h.personagem, hid: h.id, edicao: ['habilidades', h.id, 'golpe'] })));
    const linhas = [];
    ['entrada', 'saida'].forEach(q => Object.entries(ed[q] || {}).forEach(([tipo, m]) => Object.entries(m || {}).forEach(([id, L]) => L && linhas.push({ L, rot: '🎬 ' + q + ' ' + tipo + ' · ' + id, edicao: [q, tipo, id] }))));
    Object.entries(ed.ko || {}).forEach(([id, L]) => L && linhas.push({ L, rot: '💀 KO · ' + id, edicao: ['ko', id] }));
    Object.entries((ed.sparking || {}).entrada || {}).forEach(([id, L]) => L && linhas.push({ L, rot: '⚡ Sparking · ' + id, edicao: ['sparking', 'entrada', id] }));
    linhas.forEach(x => tarefas.push(varrerGolpe({ roteiro: [{ linha: x.L }] }, { onde: 'cena', rot: x.rot, edicao: x.edicao })));
    await Promise.all(tarefas);
    return res;
  }

  // troca a animação nas referências escolhidas (grava no jogo como edição)
  async function trocar(refs, sprite, anim, novoSprite, novaAnim) {
    const porGolpe = new Map();
    refs.forEach(r => { const k = JSON.stringify([r.onde, r.pid, r.gid, r.edicao]); if (!porGolpe.has(k)) porGolpe.set(k, []); porGolpe.get(k).push(r); });
    let n = 0;
    for (const [, lista] of porGolpe) {
      const r0 = lista[0];
      if (r0.onde === 'pose') {
        const d = await FF.Assets.loadCharacter(r0.pid), formas = copia(d.formas);
        for (const r of lista) {
          const f = formas[r.forma];
          if (novoSprite === f.sprite) {
            f.anims ||= {};
            f.anims[r.papel] = novaAnim;
            if (f.animsBiblioteca) delete f.animsBiblioteca[r.papel];
          } else {
            f.animsBiblioteca ||= {};
            f.animsBiblioteca[r.papel] = { sprite: novoSprite, anim: novaAnim };
          }
          n++;
        }
        FF.Edicoes.set(['personagens', r0.pid, 'formas'], formas);
        continue;
      }
      let g, gravar;
      if (r0.onde === 'golpe') { const d = await FF.Assets.loadCharacter(r0.pid); g = copia(d.golpes[r0.gid]); gravar = (x) => FF.Edicoes.set(['golpes', r0.pid, r0.gid], x); }
      else if (r0.onde === 'habilidade') { g = copia(FF.Edicoes.dados().habilidades[r0.hid].golpe); gravar = (x) => FF.Edicoes.set(r0.edicao, x); }
      else { let o = FF.Edicoes.dados(); r0.edicao.forEach(k => { o = o && o[k]; }); g = { roteiro: [{ linha: copia(o) }] }; gravar = (x) => FF.Edicoes.set(r0.edicao, linhaDe(x)); }
      // roteiro antigo: converte (como a aba Golpes) e grava o golpe já com a linha do tempo
      let forma = {};
      if (r0.onde === 'golpe') { const d = await FF.Assets.loadCharacter(r0.pid); forma = Object.values(d.formas || {}).find(f => (f.golpes || []).includes(r0.gid)) || {}; }
      const vs = await linhaConvertida(g, [forma]);
      const v = vs.find(x => x.spr === (forma.sprite || null)) || vs[0];
      if (!v) continue;
      const L = v.L, mapa = v.mapa || {};
      const ids = new Set(lista.map(r => r.clipe + '|' + (r.peca || '')));
      clipes(L, v.spr, (c, tr, cS, cA, impl, dono, peca) => {
        const nome = cA === 'anim' && !c[cS] && mapa[c[cA]] ? mapa[c[cA]] : c[cA];
        if (!ids.has((dono || c).id + '|' + (peca || '')) || nome !== anim) return;
        c[cA] = novaAnim;
        if (novoSprite !== sprite || c[cS]) c[cS] = novoSprite;
        n++;
      });
      if (!linhaDe(g)) g.roteiro = [{ linha: L }];
      gravar(g);
    }
    return n;
  }

  async function abrir(sprite, anim) {
    const c = E.el('div', 'es-usos');
    c.appendChild(E.el('p', 'es-dica', '⏳ Procurando "' + anim + '" de ' + sprite + ' em personagens, golpes, habilidades e cenas…'));
    const m = E.modal('🔎 Onde é usado — ' + sprite + ' / ' + anim, c, { larga: true });
    const refs = await buscar(sprite, anim);
    c.innerHTML = '';
    if (!refs.length) { c.appendChild(E.el('p', null, '✔ Nenhuma referência: renomear ou apagar esta animação não quebra nada.')); return refs; }
    c.appendChild(E.el('p', null, refs.length + ' referência(s). Renomear ou apagar a animação afeta todas elas.'));
    const marcados = new Set(refs.map((_, i) => i));
    const tb = document.createElement('table'); tb.className = 'es-usos-tab';
    tb.innerHTML = '<tr><th></th><th>Onde</th><th>Trilha</th><th>Clipe</th><th></th></tr>';
    refs.forEach((r, i) => {
      const tr = document.createElement('tr');
      const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = true; ck.onchange = () => { if (ck.checked) marcados.add(i); else marcados.delete(i); };
      const td = (x) => { const t = document.createElement('td'); if (typeof x === 'string') t.textContent = x; else t.appendChild(x); tr.appendChild(t); };
      td(ck); td(r.rot + (r.aproximado ? ' (roteiro antigo: pelo nome)' : ''));
      td(r.trilha || (r.onde === 'pose' ? 'pose da forma' : '—'));
      td(r.clipe ? (r.tipoClipe || '') + (r.peca ? ' · ' + r.peca : '') + ' em ' + String(Math.round((r.t || 0) * 1000) / 1000).replace('.', ',') + ' s' : '—');
      td(E.botao('➜ Ir', () => { m.fechar(); irPara(r); }, 'Abrir a referência'));
      tb.appendChild(tr);
    });
    c.appendChild(tb);
    c.appendChild(E.botao('🔁 Trocar as marcadas por outra animação…', () => {
      E.escolherSprite({ titulo: 'Trocar "' + anim + '" por…', atual: { sprite, anim }, inicio: sprite, aoEscolher: async (novaAnim, novoSprite) => {
        const n = await trocar(refs.filter((_, i) => marcados.has(i)), sprite, anim, novoSprite || sprite, novaAnim);
        E.aviso('🔁 ' + n + ' referência(s) agora usam "' + novaAnim + '"' + (novoSprite && novoSprite !== sprite ? ' de ' + novoSprite : '') + '.', 'ok');
        m.fechar();
      } });
    }, null, 'es-bt-ouro'));
    return refs;
  }

  function irPara(r) {
    if (r.onde === 'pose') { E.abrir('personagens'); return; }
    E.abrir('golpes');
    const G = E.Golpes;
    const sel = () => {
      let a = r.clipe && G.achar && G.achar(r.clipe);
      if (!a && G.doc) G.doc.linha.trilhas.some(tr => (tr.clipes || []).some(c => { if (Math.abs((c.t || 0) - (r.t || 0)) < 0.002 && c.tipo === r.tipoClipe) { a = { c, tr }; return true; } return false; }));
      if (a) { G.selecionar(a.c.id, a.tr.id); } G.irPara(r.t || 0);
    };
    if (r.onde === 'golpe' && G.abrirGolpe) Promise.resolve(G.abrirGolpe(r.pid, r.gid)).then(sel);
    else if (r.onde === 'habilidade' && G.abrirHabilidade) Promise.resolve(G.abrirHabilidade(r.hid)).then(sel);
    else if (r.onde === 'cena') {
      const e = r.edicao;
      if (e[0] === 'ko' && G.abrirKO) Promise.resolve(G.abrirKO(e[1])).then(sel);
      else if (e[0] === 'sparking' && G.abrirSparking) Promise.resolve(G.abrirSparking(e[2])).then(sel);
      else if (G.abrirCena) Promise.resolve(G.abrirCena(e[0], e[1], e[2])).then(sel);
    }
  }

  FF.EstudioUsos = { buscar, trocar, abrir };
})();
