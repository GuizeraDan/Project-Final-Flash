// Estúdio — 🕘 versões anteriores de um item (11/12, como o histórico do Git no Godot): cada "💾 Salvar no jogo" com o
// ☁ conectado vira um commit no GitHub. Aqui a lista mostra só as versões em que ESTE item mudou (data, hora), compara
// com a atual e restaura com um clique. Lê data/edicoes/<seção>.js (desde 10/12) e o data/edicoes.js antigo (antes).
// FF.EstudioHistorico.abrir(caminho, {titulo, aoRestaurar})   caminho = ['golpes', 'goku', 'kamehameha'] etc.
window.FF = window.FF || {};

FF.EstudioHistorico = {
  MAX: 30,
  async api(caminho) {
    const tk = FF.Edicoes.token();
    const r = await fetch('https://api.github.com/repos/' + FF.Edicoes.REPO + caminho, {
      headers: Object.assign({ Accept: 'application/vnd.github+json' }, tk ? { Authorization: 'Bearer ' + tk } : {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.message || ('GitHub respondeu ' + r.status)); e.status = r.status; throw e; }
    return j;
  },
  async commits(arq) {
    try { return await this.api('/commits?path=' + encodeURIComponent(arq) + '&per_page=' + this.MAX); } catch (e) { if (e.status === 404) return []; throw e; }
  },
  async conteudo(arq, sha) {
    const f = await this.api('/contents/' + arq + '?ref=' + sha);
    if (f.content && f.encoding === 'base64') return FF.Edicoes.de64(f.content);
    const b = await this.api('/git/blobs/' + f.sha);
    return FF.Edicoes.de64(b.content);
  },
  // valor do item num texto de arquivo (seção nova ou arquivo único antigo)
  valorNoTexto(txt, caminho, secaoNova) {
    const sec = caminho[0];
    const obj = secaoNova ? { [sec]: FF.Edicoes.lerSecao(txt, sec) } : FF.Edicoes.ler(txt);
    return FF.Edicoes.valorEm(obj, caminho);
  },
  async versoes(caminho, aoAchar) {
    const sec = caminho[0];
    const fontes = [['data/edicoes/' + sec + '.js', true], ['data/edicoes.js', false]];
    const lista = [];
    let ultima = null;
    for (const [arq, nova] of fontes) {
      const cs = await this.commits(arq);
      for (const c of cs) {
        if (lista.length >= this.MAX) break;
        let v;
        try { v = this.valorNoTexto(await this.conteudo(arq, c.sha), caminho, nova); } catch (e) { continue; }
        if (!nova && v === null && lista.length) continue;
        const ass = FF.Edicoes.assinatura(v);
        if (ass === ultima) continue;   // o commit mexeu em outro item: esta versão é igual à mais nova seguinte
        ultima = ass;
        const item = { sha: c.sha, data: new Date(c.commit && (c.commit.author || c.commit.committer || {}).date || Date.now()), msg: (c.commit && c.commit.message || '').split('\n')[0], valor: v, arq };
        lista.push(item);
        if (aoAchar) aoAchar(item, lista);
      }
    }
    return lista;
  },
  diferencas(a, b) {
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return JSON.stringify(a) === JSON.stringify(b) ? [] : ['(tudo)'];
    return [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  },
  abrir(caminho, o) {
    const E = FF.Estudio; o = o || {};
    const c = E.el('div', 'es-hist-versoes');
    const m = E.modal('🕘 Versões · ' + (o.titulo || caminho.slice(1).join(' › ')), c, { larga: true });
    const atual = FF.Edicoes.valorEm(FF.Edicoes.dados(), caminho);
    const info = E.el('p', 'es-dica', 'Procurando no GitHub as versões salvas deste item…');
    const cols = E.el('div', 'es-versoes-cols');
    const lista = E.el('div', 'es-versoes-lista'), ver = E.el('div', 'es-versoes-ver');
    cols.append(lista, ver);
    c.append(info, cols);
    ver.appendChild(E.el('p', 'es-vazio', 'Escolha uma versão na lista.'));
    const mostrar = (it) => {
      ver.innerHTML = '';
      lista.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      if (it._bt) it._bt.classList.add('sel');
      const dif = this.diferencas(it.valor, atual);
      ver.appendChild(E.el('h4', '', it.data.toLocaleString()));
      ver.appendChild(E.el('p', 'es-dica', !dif.length ? '✅ Igual à versão de agora.' : it.valor == null ? 'Nesta versão o item não existia (estava no original do jogo).' : 'Diferente da de agora em: ' + dif.slice(0, 14).map(k => '<code>' + k + '</code>').join(' ')));
      const lado = E.el('div', 'es-conf-lados');
      [['Esta versão', it.valor], ['Agora', atual]].forEach(([t, v]) => { const col = E.el('div', 'es-conf-lado'); col.appendChild(E.el('b', '', t)); const pre = E.el('pre'); const tx = JSON.stringify(v, null, 1); pre.textContent = tx == null ? '(original do jogo)' : tx.length > 4000 ? tx.slice(0, 4000) + '\n…' : tx; col.appendChild(pre); lado.appendChild(col); });
      ver.appendChild(lado);
      if (dif.length) ver.appendChild(E.botao('↺ Restaurar esta versão', async () => {
        if (!(await E.confirmar('Restaurar versão', 'Voltar este item para a versão de ' + it.data.toLocaleString() + '? A de agora fica nas cópias de segurança (☁ → conflitos).', '↺ Restaurar'))) return;
        FF.Edicoes.guardarDescartado({ c: caminho, v: atual, de: 'antes de restaurar uma versão' });
        E.salvarNoJogo(caminho, it.valor == null ? null : JSON.parse(JSON.stringify(it.valor)), '↺ Versão de ' + it.data.toLocaleString() + ' restaurada.');
        m.fechar();
        if (o.aoRestaurar) o.aoRestaurar(it);
      }, null, 'es-bt-ouro'));
    };
    this.versoes(caminho, (it, l) => {
      const bt = E.botao(it.data.toLocaleDateString() + ' ' + it.data.toLocaleTimeString().slice(0, 5) + (l.length === 1 ? ' · mais nova' : ''), () => mostrar(it), it.msg, 'es-item');
      it._bt = bt;
      lista.appendChild(bt);
      info.textContent = l.length + ' versão(ões) diferentes deste item (procurando mais…)';
      if (l.length === 1) mostrar(it);
    }).then(l => {
      info.textContent = l.length ? l.length + ' versão(ões) diferentes deste item no GitHub. A lista mostra só quando ele mudou.' : 'Nenhuma versão no GitHub ainda (salve com o ☁ conectado para guardar o histórico).';
    }).catch(e => {
      info.textContent = '⚠ Não deu para ler o histórico do GitHub (' + e.message + '). Precisa de internet; com muitas consultas seguidas o GitHub pede alguns minutos.';
    });
    return m;
  },
};
