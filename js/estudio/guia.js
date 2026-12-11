// 🎓 Guias passo a passo dentro do Estúdio (11/12). `FF.EstudioGuia.tour(passos, {titulo})` escurece a tela, recorta
// um buraco em volta do elemento do passo e mostra um balão com o texto e "Voltar / Próximo / Sair". Passo:
// {aba?: id da aba para abrir antes, alvo?: seletor CSS (ou função que devolve o elemento), texto, titulo?,
//  antes?(): chamado antes de mostrar (pode ser async), esperar?: ms}. Sem alvo = balão no meio da tela.
// Guias prontos em GUIAS; o botão 🎓 do topo lista todos e lembra quais já foram vistos (rascunho "guias_vistos").
FF.EstudioGuia = {
  GUIAS: {
    golpe: {
      nome: '⚡ Meu primeiro golpe', desc: 'Lista, palco, linha do tempo, inspetor e teste na batalha.',
      passos: [
        { aba: 'golpes', titulo: 'Golpes e cenas', texto: 'Aqui você monta cada golpe como num editor de vídeo: o que cada personagem faz, os efeitos, a câmera e os sons, tudo numa linha do tempo.' },
        { alvo: '.es-aba-golpes .es-lado', texto: 'À esquerda ficam os golpes do personagem escolhido. Clique num para abrir; ⋯ mostra duplicar, arquivar e "Por que aparece/está fora?".' },
        { alvo: '.es-aba-golpes .es-mais', texto: '＋ Novo cria um golpe: dá para começar do zero ou pelo modelo "Golpe carregado" (pose, carga, energia e raio já montados).' },
        { alvo: '.es-aba-golpes .es-palco-wrap', texto: 'O palco mostra o golpe com o motor de verdade. Arraste efeitos e lutadores direto aqui; a bolinha mostra onde o efeito está preso.' },
        { alvo: '.es-aba-golpes .es-tl-folha', texto: 'A linha do tempo: cada fileira é uma trilha (quem solta, alvo, efeitos, câmera, tela, sons). Arraste os clipes, estique as bordas e use o ＋ de cada trilha. Duplo clique abre a animação na biblioteca.' },
        { alvo: () => { const l = document.querySelectorAll('.es-aba-golpes .es-lado'); return l[l.length - 1]; }, texto: 'O inspetor mostra o clipe escolhido. "Simples" deixa só o essencial; "Completo" mostra tudo. Efeitos têm 🎞 Pontos-chave (crescer, girar, sumir) e "Somar luz".' },
        { alvo: () => [...document.querySelectorAll('.es-aba-golpes button')].find(b => /Testar controles/.test(b.textContent) && b.offsetParent), texto: '🎮 Testar controles toca só o golpe, com a carga e os anéis. No menu Simular, "Testar na batalha" roda a luta real com o 🐞 depurador (pausar, quadro a quadro, câmera lenta).' },
        { alvo: '#es-status', texto: 'A barra de baixo diz se tudo foi salvo: "Rascunho neste aparelho", "Enviando…" ou "Sincronizado". 💾 Salvar no jogo grava; 🕘 mostra as versões antigas de cada item.' },
      ],
    },
    batalha: {
      nome: '⚔ Montar uma batalha', desc: 'Lutadores, fileiras, falas, apresentação e eventos sem programar.',
      passos: [
        { aba: 'batalhas', titulo: 'Batalhas', texto: 'Cada batalha do jogo fica aqui, como uma cena no Godot ou um layout no Construct: quem luta, onde, cenário, música, falas e eventos.' },
        { alvo: '.es-bat2-projeto', texto: 'Projeto: todas as batalhas, por saga. ＋ Nova cria uma; 📖 mostra em que capítulo da história ela está.' },
        { alvo: '.es-bat2-cena', texto: 'Cena: o que existe nesta batalha — a batalha, o cenário e cada lutador. Clique para editar no Inspetor; ＋ põe mais um no time.' },
        { alvo: '.es-bat2-vista', texto: 'A vista usa o motor do jogo: é exatamente assim que a luta começa. Clique num lutador para escolher, arraste até outro do mesmo time para trocar a fileira, duplo clique troca o personagem.' },
        { alvo: () => [...document.querySelectorAll('.es-bat2-barra button')].find(b => /Ensaiar/.test(b.textContent)), texto: '🎬 Ensaiar abertura toca a apresentação, as falas e os eventos do começo aqui mesmo, com som.' },
        { alvo: '.es-bat2-baixo', texto: 'Painel de baixo: ⚙ Eventos (quando… então…, como a folha de eventos do Construct), 💬 Falas, 🎤 Apresentação e ⚠ Problemas (o que não vai funcionar no jogo).' },
        { alvo: () => { const l = document.querySelectorAll('.es-aba-batalhas .es-lado'); return l[l.length - 1]; }, texto: 'O Inspetor mostra o que está escolhido: forma no começo, fileira e atributos só desta luta. 💾 Salvar (Ctrl+S) grava; ▶ Jogar (F5) abre no jogo.' },
      ],
    },
    historia: {
      nome: '📖 Escrever a história', desc: 'Mapa da saga, cenas com falas, entradas, fundo e escolhas.',
      passos: [
        { aba: 'historia', antes: () => FF.Estudio.Historia && FF.Estudio.Historia.escolher({ vista: 'mapa' }), titulo: 'História', texto: 'O mapa da saga: cada capítulo tem a cena de antes, a batalha e a cena depois da vitória. Arraste os cartões para mudar a ordem.' },
        { alvo: '.es-hist-arvore', texto: 'A árvore leva a qualquer parte: Elenco, capítulos e as cenas de cada um. ⚠ marca o que precisa de atenção.' },
        { antes: () => FF.Estudio.Historia && FF.Estudio.Historia.escolher({ vista: 'cena', cap: 0, cena: 'antes', ev: 0 }), alvo: '.es-hist-tela', texto: 'A prévia usa o mesmo tocador do jogo. Clique num evento da lista e ela mostra a cena naquele ponto; ▶ Tocar daqui toca com som e tempo de verdade.' },
        { alvo: '.es-hist-paleta', texto: 'Os tipos de evento (como no Dialogic): fala, narração, personagem entra/sai, expressão, fundo, música, som, esperar, tremer, clarão, letreiro e escolhas com desvio (📍 marcador / ↪ ir para).' },
        { alvo: '.es-hist-eventos', texto: 'A linha do tempo da cena: escreva as falas direto aqui, arraste pela alça ⋮⋮ para mudar a ordem. ↑/↓ escolhe, Delete apaga, Ctrl+D duplica, Ctrl+Z desfaz.' },
        { alvo: () => { const l = document.querySelectorAll('.es-aba-historia .es-lado'); return l[l.length - 1]; }, texto: 'O Inspetor edita o evento escolhido: a expressão em miniaturas, o fundo entre os cenários do Z Legends 3, as opções de uma escolha…' },
      ],
    },
    personagem: {
      nome: '🧬 Personagem e variantes', desc: 'Formas, estados, herança e regras do personagem.',
      passos: [
        { aba: 'personagens', titulo: 'Personagens', texto: 'Ficha de cada lutador: atributos, formas, buffs, animações e IA.' },
        { alvo: '.es-aba-personagens .es-lado', texto: 'O elenco agrupado por família. "⧉ Criar variante" com "🧬 Herdar do original" faz uma versão que acompanha o original: muda o Goku, muda a variante — só o que você trocar fica diferente.' },
        { alvo: () => [...document.querySelectorAll('.es-aba-personagens button')].find(b => /Estados/.test(b.textContent)), texto: '🗂 Estados mostra a pose de cada ação em cada forma, buff e Sparking — o que falta aparece com ✕.' },
        { alvo: () => [...document.querySelectorAll('.es-aba-personagens button')].find(b => /Regras/.test(b.textContent)), texto: '⚙ Regras do personagem valem em toda luta dele: passivas como "acertou crítico → ganha ki".' },
      ],
    },
  },

  vistos() { try { return FF.Estudio.rascunho.ler('guias_vistos') || {}; } catch (e) { return {}; } },
  marcar(id) { const v = this.vistos(); v[id] = 1; try { FF.Estudio.rascunho.gravar('guias_vistos', v); } catch (e) { /* nada */ } },

  // menu do botão 🎓
  menu() {
    const E = FF.Estudio, c = E.el('div', 'es-guias');
    const vistos = this.vistos();
    c.appendChild(E.el('p', 'es-dica', 'Passeios curtos que mostram onde fica cada coisa. Dá para sair a qualquer momento (Esc).'));
    Object.entries(this.GUIAS).forEach(([id, g]) => {
      const b = E.botao('', () => { m.fechar(); this.iniciar(id); });
      b.className = 'es-guia-item';
      b.innerHTML = '<b>' + g.nome + (vistos[id] ? ' <span class="es-guia-visto">✓ visto</span>' : '') + '</b><span>' + g.desc + '</span>';
      c.appendChild(b);
    });
    const m = E.modal('🎓 Guias', c);
  },
  iniciar(id) { const g = this.GUIAS[id]; if (g) return this.tour(g.passos, { titulo: g.nome, aoFim: () => this.marcar(id) }); },

  async tour(passos, o = {}) {
    this.sair();
    const E = FF.Estudio;
    const fundo = E.el('div', 'es-tour'), buraco = E.el('div', 'es-tour-buraco'), balao = E.el('div', 'es-tour-balao');
    balao.setAttribute('role', 'dialog');
    fundo.append(buraco, balao);
    document.body.appendChild(fundo);
    let i = 0;
    const st = this.atual = { fundo, i: 0, passos };
    const achar = (p) => { try { const el = typeof p.alvo === 'function' ? p.alvo() : p.alvo ? document.querySelector(p.alvo) : null; return el && el.getBoundingClientRect().width ? el : null; } catch (e) { return null; } };
    const posicionar = () => {
      const p = passos[i], el = achar(p);
      if (el) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const r = el.getBoundingClientRect(), m = 6;
        Object.assign(buraco.style, { display: '', left: (r.left - m) + 'px', top: (r.top - m) + 'px', width: (r.width + 2 * m) + 'px', height: (r.height + 2 * m) + 'px' });
        const bw = Math.min(360, innerWidth - 24);
        balao.style.width = bw + 'px';
        const bh = balao.offsetHeight || 160;
        let x = r.right + 14, y = r.top;
        if (x + bw > innerWidth - 12) x = r.left - bw - 14;
        if (x < 12) { x = Math.max(12, Math.min(innerWidth - bw - 12, r.left)); y = r.bottom + 14; if (y + bh > innerHeight - 12) y = r.top - bh - 14; }
        balao.style.left = Math.round(x) + 'px'; balao.style.top = Math.round(Math.max(12, Math.min(innerHeight - bh - 12, y))) + 'px';
        fundo.classList.remove('sem-alvo');
      } else {
        buraco.style.display = 'none'; fundo.classList.add('sem-alvo');
        balao.style.width = Math.min(420, innerWidth - 24) + 'px';
        balao.style.left = Math.round((innerWidth - balao.offsetWidth) / 2) + 'px';
        balao.style.top = Math.round((innerHeight - balao.offsetHeight) / 2) + 'px';
      }
    };
    const mostrar = async () => {
      const p = passos[i];
      st.i = i;
      if (p.aba && E.ativa && E.ativa.id !== p.aba) await E.abrir(p.aba);
      if (p.antes) await p.antes();
      await new Promise(r => setTimeout(r, p.esperar ?? (p.aba ? 250 : 60)));
      if (this.atual !== st) return;
      balao.innerHTML = '';
      balao.append(E.el('div', 'es-tour-cab', (o.titulo || '🎓 Guia') + ' · ' + (i + 1) + '/' + passos.length));
      if (p.titulo) balao.append(E.el('b', 'es-tour-tit', p.titulo));
      balao.append(E.el('p', '', p.texto));
      const bar = E.el('div', 'es-barra');
      bar.append(E.botao('Sair', () => this.sair()));
      if (i > 0) bar.append(E.botao('← Voltar', () => { i--; mostrar(); }));
      const ult = i === passos.length - 1;
      const prox = E.botao(ult ? '✓ Terminar' : 'Próximo →', () => { if (ult) { if (o.aoFim) o.aoFim(); this.sair(); E.aviso('🎓 Guia concluído.', 'ok'); } else { i++; mostrar(); } }, null, 'es-bt-ouro');
      bar.append(prox);
      balao.append(bar);
      posicionar();
      prox.focus();
    };
    st.tecla = (e) => {
      if (this.atual !== st) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.sair(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (i < passos.length - 1) { i++; mostrar(); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (i > 0) { i--; mostrar(); } }
    };
    st.redim = () => { if (this.atual === st) posicionar(); };
    addEventListener('keydown', st.tecla, true);
    addEventListener('resize', st.redim);
    await mostrar();
    return st;
  },
  sair() {
    const st = this.atual;
    if (!st) return;
    this.atual = null;
    removeEventListener('keydown', st.tecla, true);
    removeEventListener('resize', st.redim);
    st.fundo.remove();
  },

  // botão no topo + oferta na 1ª vez que alguém abre o Estúdio
  ligar() {
    const acoes = document.querySelector('.es-topo .es-acoes');
    if (!acoes || document.getElementById('es-guia')) return;
    const b = document.createElement('button');
    b.id = 'es-guia'; b.type = 'button'; b.textContent = '🎓'; b.title = 'Guias passo a passo (primeiro golpe, batalha, personagem)';
    b.onclick = () => this.menu();
    acoes.insertBefore(b, acoes.children[1] || null);
    if (navigator.webdriver) return;
    const v = this.vistos();
    if (!Object.keys(v).length && !v._oferecido) {
      v._oferecido = 1;
      try { FF.Estudio.rascunho.gravar('guias_vistos', v); } catch (e) { /* nada */ }
      setTimeout(() => FF.Estudio.aviso('🎓 Primeira vez aqui? O botão 🎓 no topo tem guias passo a passo.', 'ok'), 2500);
    }
  },
};
