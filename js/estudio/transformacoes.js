// Estúdio — 🧬 Formas e transformações (aba Personagens), no jeito dos jogos de Dragon Ball com personagens por período
// (Sparking! Zero / Budokai Tenkaichi): cada versão do personagem tem o seu caminho de transformações.
//   • cartões das formas: ligar/desligar a forma neste personagem (form.desativada — o golpe que transforma nela some do
//     menu e da IA; a forma inicial desligada cai na 1ª ligada), escolher a forma, ★ inicial
//   • árvore: cada transformação = um golpe (tipo "transformacao") com {"transformar": destino} — a CENA dele é a linha do
//     tempo do golpe, editada na aba Golpes (🎬). Custo em ki ou Fúria (custoFuria), condição (requer.vidaAbaixo %,
//     requer.rodadaMin), volta (forma.kiPorTurno até o ki acabar, forma.turnos, ou o golpe de volta)
//   • ＋ Transformação cria a habilidade (FF.Habilidades, forma de origem) com uma cena padrão; opcional o caminho de volta
//   • buffs: ＋ Golpe que ativa (cena + {"aplicar": buff})
//   • ✅ ficha completa: o que falta no personagem
FF.EstudioTransf = (function () {
  const E = () => FF.Estudio;
  const destino = (g) => (FF.Battle && FF.Battle.formaDestino ? FF.Battle.formaDestino(g) : null);
  const txt = (tag, cls, t) => { const e = E().el(tag, cls); e.textContent = t; return e; };

  // transformações que saem da forma fid: golpes do menu dela + habilidades presas nela
  function saindoDe(P, fid) {
    const f = (P.doc.formas || {})[fid] || {}, gs = P.golpesDisp(true), ids = new Set(f.golpes || []);
    if (FF.Habilidades) FF.Habilidades.listar(P.pid).forEach(h => { if ((h.forma || P.doc.formaInicial) === fid && h.equipada !== false) ids.add('hab_' + h.id); });
    const r = [];
    ids.forEach(id => { const g = gs[id]; const d = g && destino(g); if (d) r.push({ id, g, dest: d, hab: id.startsWith('hab_') ? id.slice(4) : null }); });
    return r;
  }
  function custoTxt(g) {
    const p = [];
    if (g.custoKi) p.push(g.custoKi + ' ki');
    if (g.custoFuria) p.push(g.custoFuria + '% Fúria');
    const rq = g.requer || {};
    if (rq.vidaAbaixo) p.push('vida < ' + rq.vidaAbaixo + '%');
    if (rq.rodadaMin) p.push('rodada ≥ ' + rq.rodadaMin);
    return p.join(' · ') || 'grátis';
  }
  async function abrirCena(P, t) {
    await E().abrir('golpes');
    const G = E().Golpes; if (!G) return;
    if (G.carregarDefs) await G.carregarDefs();
    if (t.hab) await G.abrirHabilidade(t.hab); else await G.abrirGolpe(P.pid, t.id);
  }

  // ---------- cartões + árvore ----------
  function grupoArvore(P) {
    const d = P.doc, fs = d.formas || {};
    const g = E().grupo('🧬 Formas e transformações', true);
    g.appendChild(E().el('p', 'es-dica', 'Cada período do personagem tem o seu caminho (ex.: Goku Início sem Super Saiyajin). Desligue a forma que este personagem não tem: o golpe que transforma nela some da luta. Clique num cartão para editar a forma.'));
    const cards = E().el('div', 'ept-cards');
    const inicial = FF.Fighter && FF.Fighter.formaInicial ? FF.Fighter.formaInicial(d) : d.formaInicial;
    Object.entries(fs).forEach(([fid, f]) => {
      const c = E().el('div', 'ept-card' + (fid === P.formaSel ? ' sel' : '') + (f.desativada ? ' off' : ''));
      const cv = document.createElement('canvas'); cv.width = 56; cv.height = 64;
      const set = FF.SpriteSet.daForma(f), pa = (f.anims || {}).parado;
      if (set && pa && set.has(pa)) E().miniatura(cv, set, pa, 0, { max: 3 });
      const nome = txt('b', null, (fid === inicial ? '★ ' : '') + (f.nome || fid));
      const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = !f.desativada; ck.title = 'Disponível neste personagem';
      ck.disabled = fid === inicial && !f.desativada && Object.values(fs).filter(x => !x.desativada).length <= 1;
      ck.onclick = (e) => e.stopPropagation();
      ck.onchange = () => { if (ck.checked) delete f.desativada; else f.desativada = true; P.mudar(ck.checked ? 'Ligar forma' : 'Desligar forma'); P.renderPainel(); };
      const lab = E().el('label', 'ept-ck'); lab.append(ck, txt('span', null, f.desativada ? 'desligada' : 'disponível'));
      lab.onclick = (e) => e.stopPropagation();
      c.append(cv, nome, lab);
      c.title = fid + (f.desativada ? ' — desligada neste personagem' : '');
      c.onclick = () => { P.formaSel = fid; P._prev = null; P.renderBarra(); P.renderPainel(); };
      cards.appendChild(c);
    });
    g.appendChild(cards);
    // árvore: setas origem → destino
    const arv = E().el('div', 'ept-arvore');
    let n = 0;
    Object.keys(fs).forEach(fid => saindoDe(P, fid).forEach(t => {
      n++;
      const off = (fs[fid] || {}).desativada || !fs[t.dest] || fs[t.dest].desativada;
      const l = E().el('div', 'ept-seta' + (off ? ' off' : ''));
      l.append(txt('span', null, ((fs[fid] || {}).nome || fid) + '  ➜  ' + ((fs[t.dest] || {}).nome || t.dest + ' (não existe)')),
        txt('small', null, (t.g.nome || t.id).replace(/^⭐\s*/, '') + ' · ' + custoTxt(t.g)),
        E().botao('🎬', () => abrirCena(P, t), 'Editar a cena da transformação (aba Golpes)'));
      if (off) l.title = 'Não aparece na luta: forma desligada';
      arv.appendChild(l);
    }));
    if (!n) arv.appendChild(E().el('p', 'es-dica', 'Nenhuma transformação. Escolha a forma de origem e use "＋ Transformação" logo abaixo.'));
    g.appendChild(arv);
    return g;
  }

  // ---------- transformações que saem da forma escolhida ----------
  function grupoForma(P, fid) {
    const d = P.doc, f = d.formas[fid];
    const g = E().grupo('➜ Transformações a partir de "' + (f.nome || fid) + '"', true);
    saindoDe(P, fid).forEach(t => {
      const box = E().el('div', 'ept-transf');
      box.appendChild(txt('b', null, (t.g.nome || t.id).replace(/^⭐\s*/, '') + ' → ' + ((d.formas[t.dest] || {}).nome || t.dest)));
      const gold = JSON.parse(JSON.stringify(t.g));
      const gravar = (rot) => {
        if (t.hab) { const h = FF.Habilidades.ler()[t.hab]; if (h) FF.Habilidades.salvar({ id: t.hab, nome: h.nome, personagem: h.personagem, forma: h.forma, golpe: Object.assign({}, h.golpe, pegar(gold)) }); }
        else FF.Edicoes.set(['golpes', P.pid, t.id], Object.assign({}, (P.defs[P.pid].golpes || {})[t.id] || t.g, pegar(gold)));
        E().aviso('🧬 ' + rot + ' salvo.', 'ok');
      };
      const pegar = (o) => ({ custoKi: o.custoKi || undefined, custoFuria: o.custoFuria || undefined, requer: o.requer && Object.keys(o.requer).length ? o.requer : undefined });
      const num = (rot, ler, escr, o) => box.appendChild(E().campo('numero', rot, ler(), (v) => { escr(v === '' || isNaN(v) || !v ? 0 : +v); gravar(rot); }, Object.assign({ passo: 1, min: 0 }, o || {})));
      num('Custo em ki', () => gold.custoKi || '', (v) => { gold.custoKi = v; });
      num('Custo em Fúria (%)', () => gold.custoFuria || '', (v) => { gold.custoFuria = v; }, { max: 100 });
      num('Só com vida abaixo de (%)', () => (gold.requer || {}).vidaAbaixo || '', (v) => { gold.requer = Object.assign({}, gold.requer); if (v) gold.requer.vidaAbaixo = v; else delete gold.requer.vidaAbaixo; }, { max: 100, placeholder: 'sempre' });
      num('A partir da rodada', () => (gold.requer || {}).rodadaMin || '', (v) => { gold.requer = Object.assign({}, gold.requer); if (v) gold.requer.rodadaMin = v; else delete gold.requer.rodadaMin; }, { placeholder: 'desde o início' });
      const bts = E().el('div', 'ep-linha');
      bts.appendChild(E().botao('🎬 Editar a cena', () => abrirCena(P, t), 'Abre a linha do tempo desta transformação na aba Golpes'));
      if (t.hab) bts.appendChild(E().botao('🗑', async () => {
        if (!(await E().confirmar('Mover transformação para a Lixeira', 'Mover "' + (t.g.nome || t.id) + '"? A forma de destino perde este caminho enquanto a habilidade estiver na Lixeira.', '🗑 Mover para a Lixeira', true))) return;
        FF.Habilidades.apagar(t.hab); P.renderPainel();
      }, 'Mover esta transformação para a Lixeira de golpes e cenas', 'es-bt-perigo'));
      box.appendChild(bts);
      g.appendChild(box);
    });
    // volta da forma (só formas que não são a inicial)
    if (fid !== (FF.Fighter ? FF.Fighter.formaInicial(d) : d.formaInicial)) {
      g.appendChild(P.cp(f, 'turnos', 'numero', 'Volta depois de (turnos)', { passo: 1, min: 0, placeholder: 'não volta sozinha', dica: 'Duração da forma. Também volta quando o ki acaba se "Ki por turno" gasta ki e houver o roteiro "Reverter"' }));
    }
    g.appendChild(E().botao('＋ Transformação', () => dialogoNova(P, fid), 'Cria a transformação a partir desta forma, com uma cena padrão que você edita na aba Golpes', 'es-bt-ouro'));
    return g;
  }

  // animação mais parecida com "transformar/carregar" do sprite da forma
  function animCarga(P, f) {
    const l = P.animsDoSprite(f.sprite, f);
    return l.find(a => /transforma/i.test(a)) || l.find(a => /carreg|charge|power|ki/i.test(a)) || (f.anims || {}).parado || l[0] || 'Parado';
  }
  function cenaTransformar(P, de, para, volta) {
    const fd = P.doc.formas[de] || {}, fp = P.doc.formas[para] || {};
    const T = (id, tipo, nome, clipes, quem) => Object.assign({ id, tipo, nome, clipes }, quem ? { quem } : {});
    const a1 = volta ? ((fd.anims || {}).parado || 'Parado') : animCarga(P, fd);
    return {
      duracao: volta ? 1.2 : 2.6,
      trilhas: [
        T('atacante', 'lutador', 'Quem solta', [{ id: 'tf1', tipo: 'anim', t: 0, d: volta ? 0.6 : 1.7, anim: a1, loop: true },
          { id: 'tf2', tipo: 'anim', t: volta ? 0.7 : 1.8, d: 0.8, anim: (fp.anims || {}).parado || 'Parado' }], 'atacante'),
        T('alvo', 'lutador', 'Alvo', [], 'alvo'),
        T('efeitos', 'efeitos', 'Efeitos', volta ? [] : [{ id: 'tf3', tipo: 'efeito', t: 0.1, d: 1.6, fx: 'Efeito3_Loop', em: 'atacante', seguir: true }]),
        T('sons', 'sons', 'Sons e vozes', [{ id: 'tf4', tipo: 'som', t: 0, som: 'carregamentodeki_start' }]),
        T('tela', 'tela', 'Tela (tremor, flash, câmera)', volta ? [{ id: 'tf5', tipo: 'flash', t: 0.6, forca: 0.5, d: 0.2 }]
          : [{ id: 'tf5', tipo: 'tremer', t: 0.2, forca: 3, d: 1.4 }, { id: 'tf6', tipo: 'camera', t: 0, d: 0.4, zoom: 1.3, foco: 'atacante' }, { id: 'tf7', tipo: 'flash', t: 1.7, forca: 0.95, d: 0.35 }]),
        T('acoes', 'acoes', 'Ações (ki, buff, transformar…)', [{ id: 'tf8', tipo: 'acao', t: volta ? 0.65 : 1.75, passo: { transformar: para, anuncio: !volta } }]),
      ],
    };
  }
  function dialogoNova(P, de) {
    const d = P.doc, fs = d.formas;
    const outras = Object.keys(fs).filter(k => k !== de);
    if (!outras.length) return E().aviso('Crie primeiro a forma de destino (＋ ao lado de "Forma", no topo).', 'erro');
    const st = { para: outras.find(k => !fs[k].desativada) || outras[0], recurso: 'ki', valor: 50, vida: '', rodada: '', volta: true };
    const c = E().el('div', 'ept-dialogo');
    c.appendChild(E().campo('select', 'Vira', st.para, (v) => { st.para = v; }, { lista: outras.map(k => [k, (fs[k].nome || k) + (fs[k].desativada ? ' (desligada)' : '')]) }));
    c.appendChild(E().campo('select', 'Custo', st.recurso, (v) => { st.recurso = v; }, { lista: [['ki', 'Ki'], ['furia', 'Fúria (%)'], ['nada', 'Grátis']] }));
    c.appendChild(E().campo('numero', 'Quanto', st.valor, (v) => { st.valor = +v || 0; }, { passo: 5, min: 0 }));
    c.appendChild(E().campo('numero', 'Só com vida abaixo de (%)', '', (v) => { st.vida = v; }, { passo: 5, min: 0, max: 100, placeholder: 'sempre' }));
    c.appendChild(E().campo('numero', 'A partir da rodada', '', (v) => { st.rodada = v; }, { passo: 1, min: 0, placeholder: 'desde o início' }));
    c.appendChild(E().campo('check', 'Criar também o caminho de volta (Destransformar)', true, (v) => { st.volta = v; }));
    c.appendChild(E().el('p', 'es-dica', 'A cena padrão (carregar, aura, tremor, clarão e a troca de forma) fica salva como habilidade deste personagem: edite à vontade na aba Golpes (🎬). A forma de destino é ligada.'));
    const ok = E().botao('🧬 Criar transformação', () => {
      const para = st.para, nm = (fs[para].nome || para);
      const golpe = { nome: nm, tipo: 'transformacao', descricao: 'Transforma em ' + nm + '.', roteiro: [{ linha: cenaTransformar(P, de, para, false) }] };
      if (st.recurso === 'ki' && st.valor) golpe.custoKi = st.valor;
      if (st.recurso === 'furia' && st.valor) golpe.custoFuria = Math.min(100, st.valor);
      const rq = {}; if (+st.vida) rq.vidaAbaixo = +st.vida; if (+st.rodada) rq.rodadaMin = +st.rodada;
      if (Object.keys(rq).length) golpe.requer = rq;
      FF.Habilidades.salvar({ nome: nm, personagem: P.pid, forma: de, golpe });
      if (st.volta) FF.Habilidades.salvar({ nome: 'Voltar a ' + (fs[de].nome || de), personagem: P.pid, forma: para,
        golpe: { nome: 'Voltar a ' + (fs[de].nome || de), tipo: 'transformacao', descricao: 'Volta para ' + (fs[de].nome || de) + '.', roteiro: [{ linha: cenaTransformar(P, para, de, true) }] } });
      if (fs[para].desativada) { delete fs[para].desativada; P.mudar('Ligar forma'); }
      m.fechar();
      E().aviso('🧬 Transformação "' + nm + '" criada' + (st.volta ? ' (com a volta)' : '') + '. 🎬 edita a cena.', 'ok');
      P.renderPainel();
    }, null, 'es-bt-ouro');
    c.appendChild(ok);
    const m = E().modal('➜ Nova transformação a partir de "' + (fs[de].nome || de) + '"', c);
  }

  // ---------- buff: golpe que ativa ----------
  function golpeBuff(P, bid) {
    const b = (P.doc.buffs || {})[bid]; if (!b) return;
    const fid = FF.Fighter ? FF.Fighter.formaInicial(P.doc) : P.doc.formaInicial, f = P.doc.formas[fid] || {};
    const T = (id, tipo, nome, clipes, quem) => Object.assign({ id, tipo, nome, clipes }, quem ? { quem } : {});
    const linha = { duracao: 1.6, trilhas: [
      T('atacante', 'lutador', 'Quem solta', [{ id: 'bf1', tipo: 'anim', t: 0, d: 1.2, anim: animCarga(P, f), loop: true }], 'atacante'),
      T('alvo', 'lutador', 'Alvo', [], 'alvo'),
      T('efeitos', 'efeitos', 'Efeitos', b.aura && b.aura.fx ? [{ id: 'bf2', tipo: 'efeito', t: 0, d: 1.2, fx: b.aura.fx, sprite: b.aura.sprite, em: 'atacante', seguir: true }] : []),
      T('sons', 'sons', 'Sons e vozes', [{ id: 'bf3', tipo: 'som', t: 0, som: 'carregamentodeki_start' }]),
      T('tela', 'tela', 'Tela (tremor, flash, câmera)', [{ id: 'bf4', tipo: 'flash', t: 1.1, forca: 0.6, d: 0.2 }]),
      T('acoes', 'acoes', 'Ações (ki, buff, transformar…)', [{ id: 'bf5', tipo: 'acao', t: 1.15, passo: { aplicar: bid } }]),
    ] };
    const nm = b.nome || bid;
    FF.Habilidades.salvar({ nome: nm, personagem: P.pid, forma: null, golpe: { nome: nm, tipo: 'buff', custoKi: 20, requer: { semBuff: bid }, descricao: 'Ativa ' + nm + '.', roteiro: [{ linha }] } });
    E().aviso('⚡ Golpe "' + nm + '" criado (20 ki). 🎬 Edite a cena na aba Golpes (habilidades ⭐).', 'ok');
  }
  function golpesDoBuff(P, bid) {
    const gs = P.golpesDisp(true);
    return Object.entries(gs).filter(([, g]) => new RegExp('"aplicar"\\s*:\\s*"' + bid + '"').test(JSON.stringify(g.roteiro || g.linha || []))).map(([id, g]) => ({ id, g, hab: id.startsWith('hab_') ? id.slice(4) : null }));
  }
  // 🎞 animação de ativação do buff (ex.: a transformação do Kaioken): vira o 1º clipe da trilha "Quem solta" da cena de
  // cada golpe que ativa o buff — a cena antiga anda para depois dela (clipe id "buff_ativar", _desloc = quanto andou).
  // Trocar ou tirar desfaz o deslocamento antes. Fica editável na aba Golpes como qualquer clipe.
  const ID_ATIVAR = 'buff_ativar';
  function deslocar(linha, dt) {
    for (const tr of linha.trilhas || []) {
      const listas = [tr.clipes || []].concat(Object.values(tr.porAlvo || {}));
      for (const cl of listas) for (const c of cl) if (c.id !== ID_ATIVAR && typeof c.t === 'number') c.t = Math.max(0, Math.round((c.t + dt) * 1000) / 1000);
    }
    for (const f of linha.fases || []) { if (typeof f.a === 'number') f.a = Math.max(0, f.a + dt); if (typeof f.b === 'number') f.b = Math.max(0, f.b + dt); }
    linha.duracao = Math.max(0.3, Math.round(((linha.duracao || 0) + dt) * 1000) / 1000);
  }
  async function aplicarAnimAtivar(P, bid, sel) {
    let dur = 0;
    if (sel) {
      const set = await FF.Assets.loadSprite(sel.sprite).catch(() => null);
      const a = set && set.anim && set.anim(sel.anim);
      dur = Math.round((a ? FF.Linha.duracaoAnim(a) : 1) * 1000) / 1000 || 1;
    }
    const l = golpesDoBuff(P, bid);
    for (const t of l) {
      const g = JSON.parse(JSON.stringify(t.hab ? (FF.Habilidades.ler()[t.hab] || {}).golpe || t.g : t.g));
      let passo = (g.roteiro || []).find(p => p && p.linha);
      if (!passo) { const linha = FF.Linha.converter(g.roteiro || []); passo = { linha }; g.roteiro = [passo]; }
      const linha = passo.linha;
      let trA = (linha.trilhas || []).find(tr => tr.quem === 'atacante' && tr.tipo === 'lutador');
      if (!trA) { trA = { id: 'atacante', tipo: 'lutador', nome: 'Quem solta', quem: 'atacante', clipes: [] }; (linha.trilhas = linha.trilhas || []).unshift(trA); }
      // tira a animação de ativação anterior (e volta a cena para o lugar)
      for (const tr of linha.trilhas) {
        const i = (tr.clipes || []).findIndex(c => c.id === ID_ATIVAR);
        if (i >= 0) { const velho = tr.clipes.splice(i, 1)[0]; if (velho._desloc) deslocar(linha, -velho._desloc); }
      }
      if (sel) {
        deslocar(linha, dur);
        trA.clipes = trA.clipes || [];
        trA.clipes.unshift({ id: ID_ATIVAR, tipo: 'anim', t: 0, d: dur, anim: sel.anim, sprite: sel.sprite, _desloc: dur });
      }
      if (t.hab) { const h = FF.Habilidades.ler()[t.hab]; if (h) FF.Habilidades.salvar({ id: t.hab, nome: h.nome, personagem: h.personagem, forma: h.forma, golpe: g }); }
      else FF.Edicoes.set(['golpes', P.pid, t.id], g);
    }
    return l.length;
  }
  function grupoAnimAtivar(P, bid) {
    const b = (P.doc.buffs || {})[bid]; if (!b) return null;
    const g = E().grupo('🎞 Animação de ativação', true);
    g.appendChild(E().el('p', 'es-dica', 'A animação que toca quando o buff liga (ex.: a transformação do Kaioken). Ela entra no começo da cena do golpe que ativa, na trilha "Quem solta", e o resto da cena vem depois. Dá para ajustar na aba Golpes (🎬).'));
    const at = b.animAtivar;
    const linha = E().el('div', 'ept-seta');
    const cv = document.createElement('canvas'); cv.width = 56; cv.height = 56;
    linha.append(cv, txt('span', null, at ? at.anim : 'nenhuma'), txt('small', null, at ? at.sprite : ''));
    if (at) FF.Assets.loadSprite(at.sprite).then(set => { if (set && set.has && set.has(at.anim)) E().miniatura(cv, set, at.anim, 0, { max: 3 }); }).catch(() => {});
    g.appendChild(linha);
    const aplicar = async (sel, rot) => {
      const n = await aplicarAnimAtivar(P, bid, sel);
      if (sel) b.animAtivar = sel; else delete b.animAtivar;
      P.mudar(rot);
      E().aviso(n ? '🎞 ' + rot + ' — cena de ' + n + ' golpe(s) atualizada.' : '🎞 ' + rot + '. Crie o golpe que ativa (abaixo) para ela tocar na luta.', n ? 'ok' : 'aviso');
      P.renderPainel();
    };
    g.appendChild(E().botao(at ? '🎞 Trocar animação…' : '🎞 Escolher animação…', () => E().escolherSprite({ titulo: '🎞 Ativação do ' + (b.nome || bid), atual: at || null, inicio: (at && at.sprite) || 'todos',
      aoEscolher: (anim, sid) => aplicar({ sprite: sid, anim }, 'Animação de ativação') }), 'Qualquer animação de qualquer sprite (acervo inteiro)', 'es-bt-ouro'));
    if (at) g.appendChild(E().botao('✕ Tirar', () => aplicar(null, 'Animação de ativação tirada'), 'Tira a animação do começo da cena'));
    return g;
  }
  function grupoBuff(P, bid) {
    const g = E().grupo('🎬 Golpe que ativa', true);
    const l = golpesDoBuff(P, bid);
    l.forEach(t => {
      const r = E().el('div', 'ept-seta');
      r.append(txt('span', null, (t.g.nome || t.id).replace(/^⭐\s*/, '')), txt('small', null, custoTxt(t.g)), E().botao('🎬', () => abrirCena(P, t), 'Editar a cena'));
      g.appendChild(r);
    });
    if (!l.length) g.appendChild(E().el('p', 'es-dica', 'Nenhum golpe ativa este buff ainda.'));
    g.appendChild(E().botao('＋ Golpe que ativa', () => { golpeBuff(P, bid); P.renderPainel(); }, 'Cria uma habilidade com cena (carregar, aura, clarão) que aplica este buff', 'es-bt-ouro'));
    return g;
  }

  // ---------- ✅ ficha completa ----------
  function grupoChecklist(P) {
    const d = P.doc, g = E().grupo('✅ Ficha completa?', false);
    const fs = Object.entries(d.formas || {}).filter(([, f]) => !f.desativada);
    const itens = [];
    const ok = (c, t) => itens.push([c, t]);
    const basicas = ['parado', 'dano1', 'guarda', 'lancado', 'caido', 'avancar'];
    fs.forEach(([fid, f]) => {
      const set = FF.SpriteSet.daForma(f);
      const falta = basicas.filter(k => !set?.has(FF.Fighter.nomeAnimacao(f, set, k)));
      ok(!falta.length, (f.nome || fid) + ': animações básicas' + (falta.length ? ' — falta ' + falta.join(', ') : ''));
      if (set) {
        for (const [origem, equivalente] of Object.entries(FF.Fighter.reacoes)) {
          const atribuida = (f.anims || {})[origem];
          if (set.has('@biblioteca:' + origem) || set.has(atribuida || origem)) continue;
          const reserva = FF.Fighter.nomeAnimacao(f, set, equivalente);
          const ajuste = E().botao((f.nome || fid) + ' · ' + origem + ' → ' +
            (set.has(reserva) ? (f.animsBiblioteca?.[equivalente]?.anim || reserva) : 'escolher reação'), () => {
              P.formaSel = fid;
              P.sub = 'formas';
              P.animSel = origem;
              P._prev = null;
              P.renderTudo();
              const campo = P.painel.querySelector('[data-anim="' + origem + '"]');
              if (campo) { campo.closest('details').open = true; campo.focus(); }
            }, 'Escolher substituta e conferir na prévia');
          g.appendChild(ajuste);
        }
      }
      ok((f.vitoria || []).length > 0, (f.nome || fid) + ': pose de vitória');
      ok((f.golpes || []).length >= 2, (f.nome || fid) + ': golpes no menu (' + (f.golpes || []).length + ')');
    });
    ok(!!((d.vozes || {}).dano), 'Voz de dano');
    const gs = P.golpesDisp(true);
    ok(Object.values(gs).some(x => x.supremo), 'Golpe supremo');
    ok(fs.every(([, f]) => FF.Retrato.temRetrato(f.retrato)), 'Retrato em todas as formas');
    const ed = FF.Edicoes.dados().artes || {};
    ok(!!ed[P.pid], 'Arte do cartão de ataque');
    const n = itens.filter(x => x[0]).length;
    g.querySelector('summary, .es-grupo-tit, h3') && (g.querySelector('summary, .es-grupo-tit, h3').textContent += ' ' + n + '/' + itens.length);
    itens.forEach(([c, t]) => g.appendChild(txt('div', 'ept-check ' + (c ? 'ok' : 'falta'), (c ? '✔ ' : '⚠ ') + t)));
    return g;
  }

  return { saindoDe, grupoArvore, grupoForma, grupoBuff, grupoAnimAtivar, aplicarAnimAtivar, grupoChecklist, golpeBuff, cenaTransformar, custoTxt };
})();
