// Estúdio — aba Projeto: tudo o que foi mudado no jogo (data/edicoes.js + pendentes deste aparelho),
// voltar itens ao original, exportar/importar o projeto inteiro em JSON (com as imagens importadas).
window.FF = window.FF || {};

(function () {
  const E = FF.Estudio;
  const NOMES = { golpes: '🎬 Golpes alterados', habilidades: '⭐ Habilidades', sprites: '🖼 Animações de sprites', personagens: '🧑 Personagens', spritesNovos: '📥 Sprites importados', spritesInfo: '📏 Escala e imagens extras de sprites' };

  const P = {
    id: 'projeto', nome: 'Projeto', icone: '📦',
    montar(el) { this.el = el; el.classList.add('es-projeto'); },
    mostrar() { this.render(); },
    esconder() { if (this.el) this.el.replaceChildren(); },   // ⚡ a lista pode ter milhares de itens

    // lista plana de [caminho, valor]
    itens() {
      const d = FF.Edicoes.dados(), l = [];
      FF.Edicoes.SECOES.forEach(s => {
        const sec = d[s] || {};
        if (s === 'golpes' || s === 'sprites') Object.entries(sec).forEach(([a, m]) => Object.keys(m || {}).forEach(b => l.push([[s, a, b], m[b]])));
        else Object.keys(sec).forEach(a => l.push([[s, a], sec[a]]));
      });
      return l;
    },

    async render() {
      const el = this.el;
      el.innerHTML = '';
      const c = E.el('div', 'es-centro');
      const barra = E.el('div', 'es-barra');
      barra.append(
        E.botao('📤 Exportar projeto', () => this.exportar(), 'Baixa um JSON com todas as suas mudanças e imagens importadas', 'es-bt-ouro'),
        E.botao('📥 Importar projeto…', () => this.importar(), 'Aplica um projeto exportado (substitui os itens iguais)'),
        E.botao('☁ Sincronização', () => E.abrirSync()),
        E.botao('📊 Medidas', () => this.medidas(), 'Quanto tempo cada parte do Estúdio está levando (média, p95, pior caso) e a memória — para saber o que otimizar'),
        E.botao('🧹 Imagens sem uso', () => this.semUso(), 'Imagens guardadas neste aparelho que nenhuma edição usa mais (atlas antigos de recortes e redimensionamentos)'));
      c.appendChild(barra);
      const rol = E.el('div', 'es-rolar');
      rol.style.padding = '8px 14px';
      const pend = FF.Edicoes.pendentes().length;
      const imgs = FF.ImagensUsr ? await FF.ImagensUsr.pendentes() : [];
      rol.appendChild(E.el('p', 'es-dica', '<b>' + FF.Edicoes.resumo() + '</b>' + (pend ? ' · ' + pend + ' mudança(s) só neste aparelho' : '') + (imgs.length ? ' · ' + imgs.length + ' imagem(ns) esperando envio' : '')));
      // 049: busca e filtro por tipo
      const fl = E.el('div', 'es-barra');
      const bq = document.createElement('input'); bq.placeholder = '🔍 Buscar nas mudanças…'; bq.value = this.busca || '';
      bq.oninput = () => { this.busca = bq.value; clearTimeout(this._bt); this._bt = setTimeout(() => this.render().then(() => { const x = this.el.querySelector('input'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }), 250); };
      const sf = E.campo('select', 'Tipo', this.tipo || '', (v) => { this.tipo = v; this.render(); }, { lista: [['', 'Todos']].concat(Object.entries(NOMES)) });
      fl.append(bq, sf);
      rol.appendChild(fl);
      const q = (this.busca || '').toLowerCase();
      const itens = this.itens().filter(([cam, v]) => (!this.tipo || cam[0] === this.tipo) && (!q || (cam.join(' ') + ' ' + ((v && v.nome) || '')).toLowerCase().includes(q)));
      if (!itens.length) rol.appendChild(E.el('p', 'es-vazio', 'Nenhuma mudança ainda. Tudo o que você salvar no Estúdio aparece aqui.'));
      // ⚡ uma seção por tipo, fechada (com busca, aberta); itens montados em levas de 100
      const porGrupo = new Map();
      itens.forEach(it => { const g = it[0][0]; if (!porGrupo.has(g)) porGrupo.set(g, []); porGrupo.get(g).push(it); });
      porGrupo.forEach((lista, grupo) => {
        rol.appendChild(E.grupoPreguica((NOMES[grupo] || grupo) + ' (' + lista.length + ')', !!q || !!this.tipo || lista.length <= 30, (box) => E.emLevas(box, lista, (it) => linha(it, box), 100)));
      });
      function linha([cam, v], box) {
        const r = E.el('div', 'es-item');
        const n = E.el('span');
        n.textContent = cam.slice(1).join(' › ') + (v && v.nome ? ' — ' + v.nome : '');
        r.appendChild(n);
        const sm = E.el('small'); sm.textContent = (JSON.stringify(v).length / 1024).toFixed(1) + ' KB'; r.appendChild(sm);
        if (cam[0] === 'golpes') r.appendChild(E.botao('✏', () => { location.href = 'estudio.html?aba=golpes&personagem=' + cam[1] + '&golpe=' + cam[2]; }, 'Abrir na aba Golpes'));
        if (cam[0] === 'habilidades') r.appendChild(E.botao('✏', () => { location.href = 'estudio.html?aba=golpes&hab=' + cam[1]; }, 'Abrir na aba Golpes'));
        // imagens extras de um sprite do jogo: animações salvas apontam para elas, então só a escala volta
        if (cam[0] === 'spritesInfo' && v && v.atlas && v.atlas.length) {
          sm.textContent = v.atlas.length + ' imagem(ns) extra' + (v.escala ? ' · escala ' + v.escala : '');
          if (v.escala) r.appendChild(E.botao('↺ Escala', () => { E.salvarNoJogo(['spritesInfo', cam[1], 'escala'], null, '↺ Escala original.'); P.render(); }, 'Volta à escala original (as imagens extras ficam, porque animações usam elas)'));
          box.appendChild(r);
          return;
        }
        r.appendChild(E.botao(cam[0] === 'habilidades' || cam[0] === 'spritesNovos' || (cam[0] === 'personagens' && v && v.novo) ? '🗑' : '↺', async () => {
          if (!(await E.confirmar('Desfazer/apagar', 'Desfazer/apagar "' + cam.slice(1).join(' › ') + '" em todos os aparelhos?', 'Sim, desfazer', true))) return;
          E.salvarNoJogo(cam, null, '↺ Removido.');
          if (cam[0] === 'sprites' && FF.Mods) FF.Mods.restaurar(cam[1], cam[2]);
          P.render();
        }, 'Voltar ao original / apagar'));
        box.appendChild(r);
      }
      c.appendChild(rol);
      el.appendChild(c);
    },

    medidas() {
      const r = E.Perf.resumo(), c = E.el('div');
      const nomes = { palco_simular: 'Simular o golpe até o instante (palco)', palco_desenho: 'Desenhar o palco', palco_pulado: 'Redesenhos do palco evitados (nada mudou)', linha_desenho: 'Desenhar a linha do tempo', pixels_decodificar: 'Ler pixels (editor/baixar)' };
      const tb = document.createElement('table'); tb.className = 'es-usos-tab';
      tb.innerHTML = '<tr><th>Parte</th><th>n</th><th>média (ms)</th><th>p95</th><th>pior</th></tr>';
      Object.entries(r).filter(([k]) => k !== 'memoria_mb').forEach(([k, v]) => { const tr = document.createElement('tr'); [nomes[k] || k, v.n != null ? v.n : v.vezes, v.media != null ? v.media : '—', v.p95 != null ? v.p95 : '—', v.pior != null ? v.pior : '—'].forEach(x => { const td = document.createElement('td'); td.textContent = x; tr.appendChild(td); }); tb.appendChild(tr); });
      c.appendChild(E.el('p', 'es-dica', 'Medido desde que o Estúdio abriu (use as abas e volte aqui).' + (r.memoria_mb ? ' Memória do JavaScript: ' + r.memoria_mb + ' MB.' : '')));
      c.appendChild(tb);
      c.appendChild(E.botao('Zerar', () => { E.Perf.zerar(); m.fechar(); }));
      const m = E.modal('📊 Medidas do Estúdio', c, { larga: true });
    },
    // 081: imagens do aparelho que nenhuma edição referencia (recortar/redimensionar/reimportar criam atlas novos)
    async semUso() {
      const txt = JSON.stringify(FF.Edicoes.dados()) + JSON.stringify(window.FF_EDICOES_BASE || {});
      const todas = FF.ImagensUsr ? await FF.ImagensUsr.todas() : [];
      const sobra = todas.filter(im => /assets\/img\/usr\//.test(im.caminho) && !txt.includes(im.caminho));
      const kb = sobra.reduce((s, im) => s + ((im.blob && im.blob.size) || 0), 0) / 1024;
      const c = E.el('div');
      c.appendChild(E.el('p', null, todas.length + ' imagem(ns) guardadas neste aparelho; <b>' + sobra.length + '</b> sem uso (' + kb.toFixed(0) + ' KB).'));
      const ul = E.el('ul', 'es-proj-dif'); sobra.slice(0, 100).forEach(im => { const li = E.el('li'); li.textContent = im.caminho.split('/').pop() + (im.enviada ? '' : ' (não enviada)'); ul.appendChild(li); }); c.appendChild(ul);
      const m = E.modal('🧹 Imagens sem uso', c, { larga: true });
      if (sobra.length) c.appendChild(E.botao('🗑 Tirar ' + sobra.length + ' deste aparelho', async () => {
        if (!(await E.confirmar('Tirar imagens sem uso', 'Tirar ' + sobra.length + ' imagem(ns) que nenhuma edição usa da memória deste aparelho? (O que já foi enviado continua no GitHub; nada que está em uso é tocado.)', 'Tirar', true))) return;
        for (const im of sobra) await FF.ImagensUsr._op('readwrite', st => st.delete(im.caminho));
        E.aviso('🧹 ' + sobra.length + ' imagem(ns) sem uso tiradas deste aparelho.', 'ok'); m.fechar();
      }, null, 'es-bt-perigo'));
    },
    async exportar() {
      const imagens = {};
      if (FF.ImagensUsr) for (const im of await FF.ImagensUsr.todas()) {
        imagens[im.caminho] = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(im.blob); });
      }
      const proj = { final_flash_projeto: 1, data: new Date().toISOString(), edicoes: FF.Edicoes.dados(), imagens };
      const txt = JSON.stringify(proj);
      FF.Codecs.baixar(new Blob([txt], { type: 'application/json' }), 'final_flash_projeto.json');
      E.aviso('📤 Projeto exportado (' + (txt.length / 1024).toFixed(0) + ' KB).', 'ok');
    },
    importar() {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return;
        let proj;
        try { proj = JSON.parse(await f.text()); } catch (e) { E.aviso('Não deu para ler o arquivo: ' + e.message, 'erro'); return; }
        try { await this.revisar(proj); } catch (e) { E.aviso('Não deu para importar: ' + e.message, 'erro'); }
      };
      inp.click();
    },
    // 078/079: valida o pacote INTEIRO antes de gravar qualquer coisa (todas as mídias decodificam, nada faltando)
    async validar(proj) {
      if (!proj || !proj.edicoes) throw new Error('o arquivo não é um projeto do Estúdio');
      const blobs = {}, erros = [];
      for (const [cam, data] of Object.entries(proj.imagens || {})) {
        try {
          if (typeof data !== 'string' || !/^data:/.test(data)) throw new Error('sem dados');
          const blob = await (await fetch(data)).blob();
          if (/\.(png|webp|jpe?g|gif)$/i.test(cam)) { const bm = await createImageBitmap(blob); bm.close && bm.close(); }
          blobs[cam] = blob;
        } catch (e) { erros.push(cam.split('/').pop() + ' (' + (e.message || 'inválida') + ')'); }
      }
      // referências a imagens usr que não vêm no pacote nem existem neste aparelho/no site
      const txt = JSON.stringify(proj.edicoes), refs = new Set((txt.match(/assets\/img\/usr\/[^"]+?\.(png|webp)/g) || []));
      const faltam = [];
      for (const r of refs) if (!blobs[r] && !(await FF.ImagensUsr.ler(r))) faltam.push(r);
      return { blobs, erros, faltam };
    },
    // o que vai acontecer: criado / substituído / igual
    diferencas(proj) {
      const atual = FF.Edicoes.dados(), l = [];
      FF.Edicoes.SECOES.forEach(s => {
        const sec = proj.edicoes[s] || {};
        const ver = (c, v, a) => l.push({ c, v, acao: a === undefined || a === null ? 'criar' : JSON.stringify(a) === JSON.stringify(v) ? 'igual' : 'substituir' });
        if (s === 'golpes' || s === 'sprites') Object.entries(sec).forEach(([a, m]) => Object.entries(m || {}).forEach(([b, v]) => ver([s, a, b], v, ((atual[s] || {})[a] || {})[b])));
        else Object.entries(sec).forEach(([a, v]) => ver([s, a], v, (atual[s] || {})[a]));
      });
      return l;
    },
    async revisar(proj) {
      const val = await this.validar(proj);
      const dif = this.diferencas(proj);
      const n = (a) => dif.filter(d => d.acao === a).length;
      const c = E.el('div', 'es-proj-rev');
      c.appendChild(E.el('p', null, '📦 Projeto de ' + (proj.data ? new Date(proj.data).toLocaleString() : 'data desconhecida') + ': <b>' + n('criar') + '</b> novo(s), <b>' + n('substituir') + '</b> substituído(s), ' + n('igual') + ' igual(is), ' + Object.keys(val.blobs).length + ' mídia(s).'));
      if (val.erros.length) c.appendChild(E.el('p', 'es-aviso-erro', '⛔ Mídias com defeito (nada será gravado): ' + val.erros.slice(0, 6).join(', ') + (val.erros.length > 6 ? '…' : '')));
      if (val.faltam.length) c.appendChild(E.el('p', 'es-obs', '⚠ ' + val.faltam.length + ' imagem(ns) usadas pelo projeto não vêm no arquivo nem estão neste aparelho (podem estar no site).'));
      const ul = E.el('ul', 'es-proj-dif');
      dif.filter(d => d.acao !== 'igual').slice(0, 200).forEach(d => { const li = E.el('li'); li.textContent = (d.acao === 'criar' ? '＋ ' : '↻ ') + d.c.join(' › ') + (d.v && d.v.nome ? ' — ' + d.v.nome : ''); ul.appendChild(li); });
      c.appendChild(ul);
      const bts = E.el('div', 'ess-conf-bts');
      const m = E.modal('📥 Importar projeto — revisar antes', c, { larga: true });
      if (!val.erros.length) {
        bts.append(
          E.botao('📱 Aplicar só neste aparelho', async () => { m.fechar(); await this.aplicar(proj, val, false); }, 'Grava aqui; nada é publicado até você usar o ☁'),
          E.botao('☁ Aplicar e publicar', async () => { m.fechar(); await this.aplicar(proj, val, true); }, 'Grava aqui e envia ao GitHub (vale em todos os aparelhos)', 'es-bt-ouro'));
      }
      bts.appendChild(E.botao('Cancelar', () => m.fechar()));
      c.appendChild(bts);
    },
    // aplica com volta: se uma gravação falhar no meio, o aparelho volta ao estado de antes (imagens e pendentes)
    async aplicar(proj, val, publicar) {
      val = val || await this.validar(proj);
      if (val.erros.length) throw new Error('mídias com defeito: ' + val.erros.join(', '));
      const pendAntes = JSON.stringify(FF.Edicoes.pendentes()), imgsAntes = {};
      const gravadas = [];
      try {
        for (const [cam, blob] of Object.entries(val.blobs)) {
          imgsAntes[cam] = await FF.ImagensUsr.ler(cam);
          await FF.ImagensUsr.gravar(cam, blob, false);
          gravadas.push(cam);
          if (this._falharDepois != null && gravadas.length > this._falharDepois) throw new Error('falha simulada (teste)');
        }
        const l = FF.Edicoes.pendentes();
        let n = 0;
        this.diferencas(proj).forEach(d => { if (d.acao === 'igual') return; const ch = JSON.stringify(d.c); const k = l.findIndex(x => JSON.stringify(x.c) === ch); if (k >= 0) l.splice(k, 1); l.push({ c: d.c, v: d.v, t: Date.now() }); n++; });
        FF.Edicoes.gravarPendentes(l);
        FF.Edicoes._cache = null;
        FF.Edicoes.avisar();
        if (publicar) FF.Edicoes.enviar();
        E.aviso('📥 ' + n + ' item(ns) aplicado(s) ' + (publicar ? 'e enviados ao GitHub' : 'só neste aparelho (publique pelo ☁ quando quiser)') + '. Recarregue a página para ver tudo.', 'ok');
        this.render();
        return n;
      } catch (e) {
        // volta: imagens como estavam e a fila de pendentes de antes
        for (const cam of gravadas) {
          const a = imgsAntes[cam];
          if (a) await FF.ImagensUsr._op('readwrite', st => st.put(a, cam)); else await FF.ImagensUsr._op('readwrite', st => st.delete(cam));
        }
        FF.Edicoes.gravarPendentes(JSON.parse(pendAntes)); FF.Edicoes._cache = null; FF.Edicoes.avisar();
        E.aviso('❌ A importação falhou (' + e.message + ') e foi desfeita: o aparelho ficou como antes.', 'erro');
        throw e;
      }
    },
  };
  E.registrarAba(P);
  E.Projeto = P;
})();
