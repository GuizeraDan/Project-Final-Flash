// Biblioteca de sons. Usa as mesmas pastas e importações do seletor de clipes.
// 🎚 Mixer do jogo (11/12): volume de música, efeitos e vozes do jogo inteiro + quanto a música baixa enquanto alguém
// fala (edicoes.audio, aplicado em FF.Audio.mix / abaixarMusica). Multiplica o volume que o jogador escolhe nas Opções.
FF.Estudio.registrarAba({
  id: 'sons',
  nome: 'Sons',
  icone: '🎧',
  montar(el) {
    this.biblioteca = FF.Estudio.escolherSom('', null, null, el);
    const bt = FF.Estudio.botao('🎚 Mixer', () => this.mixer(), 'Volume de música, efeitos e vozes do jogo inteiro e "abaixar a música quando alguém fala"');
    bt.classList.add('es-bt-mixer');
    const imp = [...el.querySelectorAll('button')].find(b => /Importar som/.test(b.textContent));
    if (imp && imp.parentElement) imp.parentElement.insertBefore(bt, imp); else el.prepend(bt);
    // 🎵 Trilha sonora (música por tela, ajuste das músicas, música que reage na luta) — js/estudio/trilha.js
    const bt2 = FF.Estudio.botao('🎵 Trilha sonora', () => FF.EstudioTrilha.abrir(el), 'Qual música toca em cada tela, introdução e loop das músicas e a música que muda durante a luta');
    bt2.classList.add('es-bt-mixer', 'es-bt-trilha');
    bt.after(bt2);
    el.style.position = el.style.position || 'relative';
    const q = new URLSearchParams(location.search).get('trilha');
    if (q) setTimeout(() => FF.EstudioTrilha.abrir(el, { telas: 'telas', musica: 'musica', luta: 'luta', 1: 'telas' }[q] || 'telas'), 50);
  },
  mostrar() { this.biblioteca.atualizar(); },
  esconder() { this.biblioteca.suspender(); if (FF.EstudioTrilha && FF.EstudioTrilha.raiz) { FF.EstudioTrilha.pararTeste(); FF.Musica && FF.Musica.parar(0.4); } },
  mixer() {
    const E = FF.Estudio;
    const atual = Object.assign({ musica: 100, efeitos: 100, vozes: 100, abaixar: 0 }, E.copia(FF.Edicoes.dados().audio || {}));
    const c = E.el('div', 'es-mixer');
    c.appendChild(E.el('p', 'es-dica', 'Volumes do jogo inteiro (100% = como está). O jogador ainda ajusta os dele nas Opções; os dois se multiplicam. "Abaixar a música" deixa as falas claras: enquanto uma voz toca, a música baixa e depois volta sozinha.'));
    const linhas = [['musica', '🎵 Música', 0, 200, () => FF.Audio.music(FF.Audio.musicaNome || 'tournament_theme')], ['efeitos', '💥 Efeitos', 0, 200, () => FF.Audio.play('hit_small-a')], ['vozes', '🗣 Vozes', 0, 200, () => FF.Audio.voice('vgkn100')], ['abaixar', '🔉 Abaixar a música quando alguém fala', 0, 90, () => { FF.Audio.music(FF.Audio.musicaNome || 'tournament_theme'); setTimeout(() => FF.Audio.voice('vgkn400'), 600); }]];
    linhas.forEach(([k, n, lo, hi, ouvir]) => {
      const row = E.el('div', 'es-mixer-linha');
      const r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = 5; r.value = atual[k];
      const v = E.el('span', 'es-mixer-v', atual[k] + '%');
      r.oninput = () => { atual[k] = +r.value; v.textContent = r.value + '%'; aplicar(); };
      row.append(E.el('span', 'es-rot', n), r, v, E.botao('▶', () => ouvir(), 'Ouvir'));
      c.appendChild(row);
    });
    // vale na hora (para ouvir) e só grava no Salvar
    const anterior = FF.Edicoes.dados().audio;
    const aplicar = () => { FF.Edicoes.dados().audio = this.limpo(atual); if (FF.Audio.musica) FF.Audio.musica.volume = FF.Audio.volumeMusica(); };
    let salvo = false;
    const pe = E.el('div', 'es-barra');
    pe.append(
      E.botao('💾 Salvar no jogo', () => { salvo = true; E.salvarNoJogo(['audio'], this.limpo(atual), '🎚 Mixer salvo.'); m.fechar(); }, null, 'es-bt-ouro'),
      E.botao('↺ Tudo em 100%', () => { Object.assign(atual, { musica: 100, efeitos: 100, vozes: 100, abaixar: 0 }); c.querySelectorAll('input[type=range]').forEach((r, i) => { r.value = atual[linhas[i][0]]; r.nextSibling.textContent = r.value + '%'; }); aplicar(); }));
    c.appendChild(pe);
    const m = E.modal('🎚 Mixer do jogo', c, { aoFechar: () => { if (!salvo) { FF.Edicoes.dados().audio = anterior; FF.Edicoes._cache = null; if (FF.Audio.musica) FF.Audio.musica.volume = FF.Audio.volumeMusica(); } } });
  },
  limpo(a) {
    const o = {};
    ['musica', 'efeitos', 'vozes'].forEach(k => { if (+a[k] !== 100) o[k] = +a[k]; });
    if (+a.abaixar > 0) o.abaixar = +a.abaixar;
    return Object.keys(o).length ? o : null;
  },
});
