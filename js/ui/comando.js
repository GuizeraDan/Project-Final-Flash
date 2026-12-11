// 🎯 Seletor de ações no estilo Octopath Traveler II (11/12, pedido do usuário + arte de referência dele):
//  • No planejamento, uma setinha dourada pula em cima de quem ainda não agiu. CLICAR NO LUTADOR (ou na setinha,
//    ou Enter) faz ele DAR UM PASSO À FRENTE e abre, nas costas dele, um ARCO DE MEDALHÕES ligados por um fio de ouro:
//    Corpo a corpo · Golpes de Ki · Carregar Ki · Supremo (cadeado sem Sparking) · Transformações · Buffs · Técnicas.
//    O medalhão escolhido cresce, brilha e mostra o nome numa plaquinha; embaixo, a barra de Impulso (− ●●●○○ +).
//  • Escolher um medalhão abre a lista de golpes dele (custo de ki, ×N do Impulso, por que está bloqueado e a prévia
//    contra o alvo provável). Escolher o golpe → escolher o alvo → o lutador volta para o lugar com o ícone do plano.
//  • Clicar em outro lutador troca quem planeja (os que já planejaram podem ser refeitos: o plano dele é desfeito).
//  • Teclado: ←/→ ou Tab troca o lutador · Enter abre · ↑/↓ no arco e na lista · Enter/→ entra · Esc/←/botão direito
//    volta · Q/E Impulso · R Repetir (treino) · F Firmar guarda · Z Ataque Z.
// Desenho: DOM por cima do canvas (#menu.oct, posições acompanham o lutador a cada quadro); o passo à frente e o anel
// no chão são do motor (Battle.draw usa FF.Comando.deslocamento). Os botões escondidos [data-golpe] continuam (atalhos
// 1-9 e testes). FF.Comando.ATIVO = false volta o arco antigo de FF.MenuGolpes.
window.FF = window.FF || {};

FF.Comando = {
  ATIVO: true,
  PASSO: 66,   // px (tela de 1280) que o lutador anda para a frente
  CATS: [
    ['corpo', 'Corpo a corpo'], ['energia', 'Golpes de Ki'], ['ki', 'Carregar Ki'], ['supremo', 'Supremo'],
    ['formas', 'Transformações'], ['buffs', 'Buffs'], ['tecnicas', 'Técnicas'],
  ],
  // ícones vetoriais (64×64) no estilo dos medalhões da arte de referência
  ICONES: {
    corpo: '<g fill="#f4f7fb" stroke="#1b2a3c" stroke-width="2" stroke-linejoin="round"><path d="M17 31c0-4 2-7 6-7h3v-3c0-3 2-5 5-5s5 2 5 5v0c1-2 3-3 5-3 3 0 5 2 5 5v1c1-1 2-1 3-1 3 0 5 2 5 5v8c0 10-7 17-16 17h-4c-10 0-17-7-17-16z"/><path d="M26 24v8M36 21v10M45 23v9M23 36c4-1 8 0 10 3" fill="none"/></g>',
    energia: '<defs><radialGradient id="ocEn" cx=".55" cy=".45" r=".6"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9fe8ff"/><stop offset="1" stop-color="#1f86ff" stop-opacity="0"/></radialGradient></defs><path d="M6 40c10-3 18-6 26-12M8 30c9-1 16-3 23-6M10 49c9-5 17-10 24-17" stroke="#6fd3ff" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="40" cy="30" r="17" fill="url(#ocEn)"/><circle cx="41" cy="29" r="7" fill="#fff"/>',
    ki: '<defs><radialGradient id="ocKi" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#8ce0ff"/><stop offset="1" stop-color="#2a8cff" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="27" r="15" fill="url(#ocKi)"/><g fill="#dfeaf6" stroke="#1b2a3c" stroke-width="1.8"><path d="M9 47c3-7 8-11 15-11l4 2c2 2 1 5-2 5h-5l7 4-3 6c-7 1-12-1-16-6z"/><path d="M55 47c-3-7-8-11-15-11l-4 2c-2 2-1 5 2 5h5l-7 4 3 6c7 1 12-1 16-6z"/></g>',
    supremo: '<path d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2z" fill="#c9ced8" stroke="#1b2a3c" stroke-width="2" stroke-linejoin="round"/>',
    supremoAceso: '<defs><radialGradient id="ocSu" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff6c2"/><stop offset="1" stop-color="#f2a419"/></radialGradient></defs><path d="M32 7l7 15 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z" fill="url(#ocSu)" stroke="#5a2e00" stroke-width="2" stroke-linejoin="round"/>',
    cadeado: '<g transform="translate(36 34)"><rect x="0" y="9" width="22" height="17" rx="3" fill="#2d3747" stroke="#c9ced8" stroke-width="2"/><path d="M5 9V6a6 6 0 0 1 12 0v3" fill="none" stroke="#c9ced8" stroke-width="3"/><circle cx="11" cy="17" r="2.4" fill="#c9ced8"/></g>',
    formas: '<defs><linearGradient id="ocFo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".6" stop-color="#f6c22c"/><stop offset="1" stop-color="#c97a06"/></linearGradient></defs><path d="M32 4l5 12 8-9-1 13 11-5-6 12 10 1-9 8c-3-6-10-9-18-9s-15 3-18 9l-9-8 10-1-6-12 11 5-1-13 8 9z" fill="url(#ocFo)" stroke="#6b3a00" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 40c2-6 7-9 12-9s10 3 12 9c0 9-5 15-12 15s-12-6-12-15z" fill="#f2c79c" stroke="#5a3a1c" stroke-width="1.6"/><path d="M24 40l6 2M40 40l-6 2" stroke="#1b6b3a" stroke-width="2.4" stroke-linecap="round"/>',
    buffs: '<defs><linearGradient id="ocBu" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d1f"/><stop offset=".6" stop-color="#ff8a2a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs><path d="M32 5c3 9 13 14 13 27 0 4-1 7-3 10 0-5-3-8-6-10 1 6-1 11-4 14-3-3-6-6-5-12-4 3-6 7-5 11-4-3-6-8-6-13 0-12 12-17 16-27z" fill="url(#ocBu)"/><path d="M32 58c-9 0-15-6-15-13 0-3 1-6 3-8 0 5 4 8 7 9-1-5 1-9 5-12 0 5 3 8 6 10 1-3 0-6-1-8 4 2 6 6 6 10 0 7-5 12-11 12z" fill="#ffb347" opacity=".85"/>',
    tecnicas: '<path d="M32 8l9 24-9 24-9-24z" fill="#b8e3ff" stroke="#1b2a3c" stroke-width="2"/><path d="M8 32l24-7 24 7-24 7z" fill="#e9f6ff" stroke="#1b2a3c" stroke-width="2" opacity=".9"/>',
  },

  CADEADO: '<svg viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1" y="6" width="10" height="7" rx="1"/><path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6"/></svg>',
  ligado() { return this.ATIVO && !!document.getElementById('menu'); },
  // deslocamento do passo à frente (o mesmo no desenho do motor e na posição do menu)
  facil(p) { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },   // ease-out-back
  deslocamento(f) { return (f.dir || 1) * this.PASSO * (FF.W / 1280) * this.facil(Math.max(0, Math.min(1, f.passoMenu || 0))); },
  icone(id, aceso) {
    const svg = id === 'supremo' ? (aceso ? this.ICONES.supremoAceso : this.ICONES.supremo + this.ICONES.cadeado) : this.ICONES[id] || '';
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + svg + '</svg>';
  },

  // ---------------------------------------------------------------- escolha (chamada pelo FF.MenuGolpes / FF.UI.chooseMove)
  escolher(hero, battle, opts = {}) {
    const UI = FF.UI, MG = FF.MenuGolpes;
    return new Promise(resolve => {
      const box = document.getElementById('menu');
      const jogo = box.parentElement;
      const canvas = document.getElementById('tela');
      box.innerHTML = '';
      box.className = 'oct';
      const st = { aberto: false, lista: false, cat: null, sel: 0, boost: 0, fim: false, sobre: null };
      const CFG = FF.Cartas ? FF.Cartas.config() : null;   // 🃏 estilo editável no Estúdio (ícones, cores, escala)
      const ESC = CFG ? CFG.escala : 0.8;
      box.style.setProperty('--oct-e', ESC);
      if (CFG) box.style.setProperty('--oct-ouro', CFG.ouro);
      // golpes do lutador, por medalhão
      const ids = hero.form.golpes.filter(id => hero.def.golpes[id] && UI.visivel(hero, hero.def.golpes[id]));
      const info = ids.map((id, i) => {
        const m = hero.def.golpes[id];
        return { id, i, m, cat: MG.categoriaDoLutador(m, hero), pode: !UI.motivo(hero, m) && !(m.requer && !UI.meets(hero, m.requer)) };
      }).filter(x => x.cat);
      if (!opts.ataqueZ && !info.some(x => x.pode)) { resolve(null); return; }
      const cats = this.CATS.filter(([c]) => info.some(x => x.cat === c) || (c === 'supremo' && info.some(x => x.m.supremo)))
        .map(([c, n]) => [c, CFG ? FF.Cartas.nomeCat(c, CFG) : n]);
      // Impulso
      const anterior = hero.reabrirEscolha; delete hero.reabrirEscolha;
      st.boost = Math.min(anterior?.boost || 0, hero.impulso || 0, 3);
      hero.impulsoMostra = st.boost;
      const maxB = () => Math.min(3, hero.impulso || 0);
      const doCat = (c) => info.filter(x => x.cat === (c || st.cat));
      const antVis = anterior && info.find(x => x.id === anterior.id);
      st.cat = antVis ? antVis.cat : ((cats.find(([c]) => doCat(c).some(x => x.pode)) || cats[0] || [])[0]);
      st.sel = antVis ? doCat(st.cat).indexOf(antVis) : 0;

      // ------------------------------------------------ DOM
      const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
      // escondidos: um botão por golpe (atalhos 1-9 e testes automáticos)
      const todos = mk('div', 'mg-todos'); todos.hidden = true;
      info.forEach(x => { const b = mk('button'); b.dataset.golpe = x.id; if (!x.pode) b.classList.add('bloq'); b.onclick = () => (x.pode ? done(x.id) : null); todos.appendChild(b); });
      // marcadores sobre as cabeças (quem pode agir / quem já planejou)
      const marcas = mk('div', 'oct-marcas');
      const dica = mk('div', 'oct-dica');
      // o grupo do arco (preso ao peito do lutador)
      const grupo = mk('div', 'oct-grupo');
      const fio = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); fio.setAttribute('class', 'oct-fio');
      const meds = mk('div', 'oct-meds');
      const placa = mk('div', 'oct-placa', '<span></span><small></small>');
      const topo = mk('div', 'mg-topo oct-topo', '<b></b><span></span>');
      const imp = mk('div', 'mg-imp oct-imp');
      const extras = mk('div', 'oct-extras');
      grupo.append(fio, meds, placa, topo, imp, extras);
      // a lista de golpes do medalhão (abre ao lado do lutador)
      // as cartas do medalhão (abrem em leque ao lado do lutador) + descrição embaixo
      const lista = mk('div', 'oct-lista');
      const listaTit = mk('div', 'oct-lista-tit'); listaTit.hidden = true;   // (o nome já está na faixa do arco; fica para os atalhos/testes)
      const golpes = mk('div', 'mg-golpes oct-golpes');
      const desc = mk('div', 'mg-desc oct-desc');
      const voltarBt = mk('button', 'oct-voltar', '↶ Voltar'); voltarBt.title = 'Voltar ao arco (Esc / botão direito)';
      lista.append(listaTit, golpes, desc, voltarBt);
      box.append(todos, marcas, dica, grupo, lista);

      topo.querySelector('b').textContent = hero.nome;
      {
        const foes = battle ? (hero.isHero ? battle.enemies : battle.heroes).filter(f => !f.ko) : [];
        const f0 = foes[0];
        const fq = f0 && f0.escudosMax ? ' · ' + f0.nome + ' 🛡' + (f0.quebrado ? 'QUEBRADO' : f0.escudos) : '';
        topo.querySelector('span').textContent = 'KI ' + Math.floor(hero.ki) + '/' + hero.kiMax + ' · Impulso ' + (hero.impulso || 0) + ' · Fúria ' + Math.floor(hero.rage) + '%' + fq;
      }

      // medalhões
      const medBts = cats.map(([c, nome], k) => {
        const n = doCat(c).length, algum = doCat(c).some(x => x.pode);
        const aceso = c === 'supremo' ? !!hero.rageCheia && algum : true;
        const b = mk('button', 'oct-med mg-cat mg-cat-' + c + (algum ? '' : ' bloq') + (c === 'supremo' && !aceso ? ' trancado' : ''), CFG ? '' : this.icone(c, aceso));
        if (CFG) {
          b.appendChild(FF.Cartas.icone(FF.Cartas.cat(c, CFG).icone, 96));
          b.style.setProperty('--oct-brilho', FF.Cartas.cat(c, CFG).brilho);
          if (c === 'supremo' && !aceso) b.insertAdjacentHTML('beforeend', '<i class="oct-cad">' + this.CADEADO + '</i>');
        }
        b.setAttribute('aria-label', nome);
        b.title = c === 'supremo' && !hero.rageCheia ? 'Supremo — precisa do Sparking (Fúria cheia)' : nome + (n ? ' (' + n + ')' : '');
        b.dataset.cat = c;
        b.onpointerenter = () => { if (!st.lista && st.cat !== c) { st.cat = c; st.sel = 0; FF.Audio.play('tap_sound', 0.3); marcarArco(); } };
        b.onclick = (e) => { e.stopPropagation(); st.cat = c; st.sel = 0; entrar(); };
        meds.appendChild(b);
        return { c, nome, b, k };
      });

      // ------------------------------------------------ posições (seguem o lutador)
      const geo = { R: 0, pts: [] };
      const posLutador = (f) => {
        const r = jogo.getBoundingClientRect(), k = r.width / FF.W;
        const fr = f.anim && f.anim.frame();
        const alto = (fr ? fr[6] : 60) * f.scale * (f.escExtra || 1);
        const x = (f.x + (f.offX || 0) + (f === hero ? this.deslocamento(f) : 0)) * k;
        const pe = (f.y + (f.offY || 0)) * k;
        return { x, pe, cabeca: pe - alto * k, peito: pe - alto * k * 0.52, k, w: r.width, h: r.height };
      };
      // ângulos dos medalhões: o escolhido ocupa mais lugar (cresce sem encostar nos vizinhos)
      const angulos = (n, span) => {
        if (n < 2) return [0];
        const k = medBts.findIndex(o => o.c === st.cat), w = medBts.map((o, i) => (i === k ? 1.7 : 1)), tot = w.reduce((a, b) => a + b, 0) - (w[0] + w[n - 1]) / 2;
        let acc = 0; return w.map((x, i) => { if (i) acc += (w[i - 1] + x) / 2; return (-span * 0.68 + span * acc / tot) * Math.PI / 180; });   // inclinado para cima (o de baixo fica longe do Impulso)
      };
      const montarArco = () => {
        const p = posLutador(hero);
        const n = medBts.length;
        geo.R = Math.max(110 * ESC, Math.min(p.h * 0.34, p.w * 0.142) * ESC);   // cresce com a tela (os medalhões são em cqw), sem passar da altura; × escala do estilo
        const span = Math.min(130, Math.max(60, (n - 1) * 30));   // graus do arco
        const lado = hero.dir < 0 ? -1 : 1;   // arco nas costas
        const raio = p.w * 0.032 * ESC;
        const cima = p.h * 0.1 + raio, baixo = Math.min(p.h * 0.84, p.pe - p.w * 0.004) - raio;   // (embaixo fica a barra do Impulso)
        // nem por cima das barras de vida do time (painéis empilhados no canto do lado dele)
        const nTime = Math.max(1, ((battle && (hero.dir < 0 ? battle.enemies : battle.heroes)) || [hero]).length);
        const H = FF.HUD || {}, Lh = H.L ? H.L.H / H.L.W : 0.2565, larg = (nTime > 1 ? H.LARG3 : H.LARG) || 300;
        const hudW = larg + 16, hudB = 4 + nTime * larg * Lh + 10;
        for (let tenta = 0; tenta < 4; tenta++) {
          geo.pts = angulos(n, span).map(a => ({ x: -lado * geo.R * Math.cos(a), y: geo.R * Math.sin(a) }));
          // o arco cabe na tela: lutador lá embaixo (fileira da frente) → o arco sobe; lá em cima → desce
          const ys = geo.pts.map(q => q.y + p.peito);
          const naHud = geo.pts.map(q => { const xa = p.x + q.x; return hero.dir < 0 ? xa > p.w - hudW * p.k - raio : xa < hudW * p.k + raio; });
          const ysHud = ys.filter((y, i) => naHud[i]);
          let oyMin = cima - Math.min(...ys);
          if (ysHud.length) oyMin = Math.max(oyMin, hudB * p.k + raio - Math.min(...ysHud));
          const oyMax = baixo - Math.max(...ys);
          geo.oy = Math.min(oyMax, Math.max(0, oyMin));
          if (oyMin <= oyMax || geo.R <= 110 * ESC) break;
          geo.R = Math.max(110 * ESC, geo.R * (1 - (oyMin - oyMax) / (Math.max(...ys) - Math.min(...ys) + 1)) * 0.97);   // não cabe: arco menor
        }
        geo.pts.forEach(q => { q.y += geo.oy; });
        medBts.forEach((o, i) => { o.b.style.left = geo.pts[i].x + 'px'; o.b.style.top = geo.pts[i].y + 'px'; });
        // fio de ouro passando pelos medalhões (curva suave)
        const pad = geo.R + 60;
        fio.setAttribute('viewBox', (-pad) + ' ' + (-pad) + ' ' + (2 * pad) + ' ' + (2 * pad));
        fio.style.width = fio.style.height = (2 * pad) + 'px'; fio.style.left = fio.style.top = (-pad) + 'px';
        if (geo.pts.length) {
          const a0 = (-span * 0.68 - 6) * Math.PI / 180, a1 = (span * 0.32 + 6) * Math.PI / 180;
          const p0 = { x: -lado * geo.R * Math.cos(a0), y: geo.R * Math.sin(a0) + geo.oy }, p1 = { x: -lado * geo.R * Math.cos(a1), y: geo.R * Math.sin(a1) + geo.oy };
          const d = 'M' + p0.x + ' ' + p0.y + ' A' + geo.R + ' ' + geo.R + ' 0 0 ' + (lado > 0 ? 0 : 1) + ' ' + p1.x + ' ' + p1.y;
          fio.innerHTML = '<path class="oct-fio-brilho" d="' + d + '"/><path class="oct-fio-linha" d="' + d + '"/>';
        }
        // Impulso embaixo dos pés, centrado no lutador (como na arte de referência), sem sair da tela
        const bw = (imp.offsetWidth || p.w * 0.2) * ESC, bh = (imp.offsetHeight || p.w * 0.025) * ESC;
        let yImp = (p.pe - p.peito) + p.w * 0.012;
        if (p.peito + yImp + bh > p.h - 6) yImp = p.h - 6 - bh - p.peito;
        const xAbs = Math.max(8 + bw / 2, Math.min(p.w - 8 - bw / 2, p.x));
        imp.style.top = yImp + 'px';
        imp.style.left = (xAbs - p.x) + 'px';
        extras.style.top = (yImp - p.w * 0.034) + 'px';
        extras.style.left = (lado * p.w * 0.04) + 'px';
        topo.style.top = (p.cabeca - p.peito - 34) + 'px';
      };
      let ultimo = '';
      const seguir = () => {
        if (st.fim) return;
        const p = posLutador(hero);
        const chave = Math.round(p.x) + ',' + Math.round(p.peito) + ',' + Math.round(p.w);
        if (chave !== ultimo) {
          ultimo = chave;
          grupo.style.transform = 'translate(' + p.x + 'px,' + p.peito + 'px)';
          if (st.lista) posLista(p);
        }
        // marcadores (setinhas sobre as cabeças, ícone de refazer em quem já planejou)
        marcas.querySelectorAll('[data-i]').forEach(el => {
          const f = alvosMarca[+el.dataset.i]; if (!f) return;
          const q = posLutador(f);
          el.style.left = q.x + 'px'; el.style.top = (q.cabeca - 6) + 'px';   // (o transform é da animação de pulo)
        });
        raf = requestAnimationFrame(seguir);
      };
      let raf = 0;
      const posLista = (p) => {
        const lado = hero.dir < 0 ? -1 : 1;
        const w = lista.offsetWidth || 300, h = lista.offsetHeight || 260;
        const afast = Math.max(p.w * 0.07, (imp.offsetWidth || 0) * ESC / 2 + p.w * 0.015);   // à frente do lutador, sem cobrir o Impulso
        let x = p.x + lado * afast + (lado < 0 ? -w : 0);
        x = Math.max(8, Math.min(p.w - w - 8, x));
        let y = p.peito - h * 0.55;
        y = Math.max(8, Math.min(p.h - h - p.w * 0.05, y));   // (não cobre a barra do Impulso embaixo)
        lista.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      };

      // ------------------------------------------------ marcadores de quem age (estado "esperando o clique")
      const candidatos = (opts.candidatos && opts.candidatos.length ? opts.candidatos : [hero]).filter(f => !f.ko);
      const planejados = (opts.planejados || []).filter(f => !f.ko);
      const alvosMarca = candidatos.concat(planejados);
      const desenharMarcas = () => {
        marcas.innerHTML = '';
        if (st.aberto) return;
        alvosMarca.forEach((f, i) => {
          const plan = planejados.includes(f);
          const el = mk('button', 'oct-marca' + (f === hero ? ' atual' : '') + (plan ? ' feito' : ''), plan ? '<i>↺</i>' : '<i></i>');
          el.dataset.i = i;
          el.title = plan ? 'Refazer o plano de ' + f.nome : (f === hero ? 'Clique em ' + f.nome + ' para agir (Enter)' : 'Clique para ' + f.nome + ' agir');
          el.onclick = (e) => { e.stopPropagation(); clicouLutador(f); };
          marcas.appendChild(el);
        });
      };
      const clicouLutador = (f) => {
        if (f === hero) { if (!st.aberto) abrir(); return; }
        FF.Comando._abrirProximo = f;
        done({ selecionarHeroi: f });
      };

      // ------------------------------------------------ abrir / fechar
      const abrir = () => {
        if (st.aberto) return;
        st.aberto = true;
        box.classList.add('aberto');
        if (battle) battle.heroiNoMenu = hero;
        desenharMarcas();
        dica.textContent = '';
        FF.Audio.play('decide_charasel', 0.45);
        desenharImp(); desenharExtras(); montarArco(); ultimo = ''; marcarArco();
        // medalhões saem do peito do lutador, um atrás do outro
        medBts.forEach((o, i) => {
          if (!o.b.animate) return;
          const pt = geo.pts[i];
          o.b.animate([{ transform: 'translate(-50%,-50%) translate(' + (-pt.x) + 'px,' + (-pt.y) + 'px) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }],
            { duration: 280, delay: 60 + i * 38, easing: 'cubic-bezier(.2,1.35,.45,1)', fill: 'backwards' });
        });
        if (fio.animate) fio.animate([{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 360, delay: 40, easing: 'ease-out', fill: 'backwards' });
        const alvo = medBts.find(o => o.c === st.cat); if (alvo) alvo.b.focus({ preventScroll: true });
        if (antVis) entrar(true);
      };
      const fechar = () => {   // volta para "esperando o clique" (o lutador volta para o lugar)
        if (!st.aberto) return;
        sairLista();
        st.aberto = false;
        box.classList.remove('aberto');
        if (battle) battle.heroiNoMenu = null;
        FF.Audio.play('tap_sound', 0.4);
        desenharMarcas(); mostrarDica();
      };
      const mostrarDica = () => {
        const n = candidatos.length;
        dica.innerHTML = '';
        const b = mk('b'); b.textContent = hero.nome;
        dica.append(document.createTextNode(n > 1 || planejados.length ? '👆 Clique em quem vai agir · ' : '👆 Clique em '), b, document.createTextNode(n > 1 || planejados.length ? ' (Enter)' : ' para agir (Enter)'));
      };

      // ------------------------------------------------ arco: seleção e placa
      const marcarArco = () => {
        medBts.forEach(o => o.b.classList.toggle('sel', o.c === st.cat));
        if (st.aberto) montarArco();
        const o = medBts.find(x => x.c === st.cat);
        if (!o) { placa.hidden = true; return; }
        placa.hidden = false;
        const pt = geo.pts[o.k] || { x: 0, y: 0 }, lado = hero.dir < 0 ? -1 : 1;
        const l = doCat(o.c), bloq = l.filter(x => !x.pode).length;
        placa.querySelector('span').textContent = o.nome;
        placa.querySelector('small').textContent = o.c === 'supremo' && !hero.rageCheia ? 'Precisa do Sparking' : l.length + (l.length === 1 ? ' carta' : ' cartas') + (bloq ? ' · ' + bloq + (bloq === 1 ? ' bloqueada' : ' bloqueadas') : '');
        // a faixa fica do lado de fora do arco; sem espaço (lutador perto da borda), vai para cima do medalhão
        const p = posLutador(hero), raioSel = p.w * 0.032 * ESC * 1.55 + p.w * 0.006;
        const largura = placa.offsetWidth || p.w * 0.16, fora = lado > 0 ? p.x + pt.x - raioSel - 6 : p.w - (p.x + pt.x + raioSel + 6);
        placa.classList.toggle('esq', lado < 0);
        const cabe = fora >= largura * 0.8;   // (o começo da faixa é só degradê: pode encostar na borda)
        placa.classList.toggle('cima', !cabe);
        if (cabe) { placa.style.left = (pt.x - lado * (raioSel + 4)) + 'px'; placa.style.top = pt.y + 'px'; }
        else { placa.style.left = pt.x + 'px'; placa.style.top = (pt.y - raioSel - 4) + 'px'; }
        placa.classList.remove('pulo'); void placa.offsetWidth; placa.classList.add('pulo');
      };
      const moverArco = (d) => {
        const i = medBts.findIndex(o => o.c === st.cat);
        const j = (i + d + medBts.length) % medBts.length;
        st.cat = medBts[j].c; st.sel = 0; FF.Audio.play('tap_sound', 0.4); marcarArco();
        medBts[j].b.focus({ preventScroll: true });
      };

      // ------------------------------------------------ lista de golpes
      const entrar = (manterSel) => {
        const l = doCat();
        if (!l.length) { FF.Audio.play('tap_sound', 0.25); balancar(); return; }
        // Carregar Ki com um golpe só: um toque já escolhe
        if (st.cat === 'ki' && l.length === 1 && l[0].pode && !manterSel) { done(l[0].id); return; }
        if (!manterSel) st.sel = Math.max(0, l.findIndex(x => x.pode));
        st.lista = true;
        box.classList.add('lista');
        marcarArco();
        renderLista();
        posLista(posLutador(hero));
        if (lista.animate) lista.animate([{ opacity: 0, transform: lista.style.transform + ' translateX(' + (hero.dir < 0 ? 16 : -16) + 'px) scale(.96)' }, { opacity: 1, transform: lista.style.transform }], { duration: 180, easing: 'ease-out' });
        FF.Audio.play('decide_charasel', 0.4);
      };
      const sairLista = () => { if (!st.lista) return; st.lista = false; box.classList.remove('lista'); const o = medBts.find(x => x.c === st.cat); if (o) o.b.focus({ preventScroll: true }); };
      const balancar = () => { const o = medBts.find(x => x.c === st.cat); if (o && o.b.animate) o.b.animate([{ transform: 'translate(-50%,-50%) translateX(0)' }, { transform: 'translate(-50%,-50%) translateX(-5px)' }, { transform: 'translate(-50%,-50%) translateX(5px)' }, { transform: 'translate(-50%,-50%) translateX(0)' }], { duration: 220 }); };
      const alvoProvavel = (x) => {
        if (!battle) return null;
        const foes = (hero.isHero ? battle.enemies : battle.heroes).filter(f => !f.ko);
        const tp = FF.Battle.tipoGolpe(x.m);
        return foes.find(f => tp && f.fraqVistas && f.fraqVistas.has(tp) && (f.fraquezas || []).includes(tp)) || foes[0] || null;
      };
      const motivoDe = (x) => UI.motivo(hero, x.m) || (x.m.requer && !UI.meets(hero, x.m.requer) ? 'Ainda não dá para usar' : '');
      const renderLista = () => {
        const o = medBts.find(x => x.c === st.cat) || {};
        listaTit.innerHTML = '<span></span>';
        listaTit.querySelector('span').textContent = o.nome || '';
        golpes.innerHTML = '';
        golpes.dataset.titulo = o.nome || '';
        const l = doCat();
        st.sel = Math.max(0, Math.min(st.sel, l.length - 1));
        l.forEach((x, k) => {
          const alvo = alvoProvavel(x);
          const pv = battle && FF.Battle.previaTatica ? FF.Battle.previaTatica(hero, alvo, x.m, 0) : null;
          const par = x.m.requer && x.m.requer.parceiro, parc = par && (battle ? [...battle.heroes, ...battle.enemies].find(f => f.id === (par.id || par)) : null);
          let b;
          if (CFG) {
            b = FF.Cartas.carta({ def: hero.def, forma: hero.formId || hero.forma || (hero.form && hero.form.id), move: x.m, cat: st.cat, cfg: CFG, dir: hero.dir,
              dano: pv && pv.dano ? pv.dano : (FF.Battle.ofensivo && FF.Battle.ofensivo(x.m) ? '—' : '·'), bloqueio: x.pode ? '' : motivoDe(x) || 'Bloqueado', parceiro: parc ? parc.nome : (par ? String(par.id || par) : '') });
            b.classList.add('mg-golpe', 'oct-golpe', 'oct-carta');
            b.tabIndex = 0; b.setAttribute('role', 'button');
            b.insertAdjacentHTML('afterbegin', '<span class="mg-nome" hidden></span>');
          } else {
            b = mk('button', 'mg-golpe oct-golpe');
            b.innerHTML = '<span class="mg-ic">' + UI.icone(x.m) + '</span><span class="mg-nome"></span><span class="oct-custo"></span>';
          }
          if (!x.pode) b.classList.add('bloq');
          if (x.m.supremo) b.classList.add('supremo');
          b.querySelector('.mg-nome').textContent = x.m.nome;
          b.onmouseenter = () => { if (st.sel !== k) { st.sel = k; FF.Audio.play('tap_sound', 0.25); marcarLista(); } };
          b.onfocus = () => { if (st.sel !== k) { st.sel = k; marcarLista(); } };
          b.onclick = (e) => { e.stopPropagation(); st.sel = k; marcarLista(); if (x.pode) done(x.id); else { FF.Audio.play('tap_sound', 0.3); const em = desc.querySelector('.mg-motivo'); if (em) { em.classList.remove('pisca'); void em.offsetWidth; em.classList.add('pisca'); } if (b.animate) b.animate([{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }], { duration: 200 }); } };
          golpes.appendChild(b);
        });
        leque(true);
        marcarLista();
      };
      // 🃏 leque: as cartas lado a lado, giradas de leve como na mão; muitas cartas = mais sobrepostas
      const leque = (entrada) => {
        const cartas = [...golpes.children]; const n = cartas.length; if (!n) return;
        const p = posLutador(hero), lado = hero.dir < 0 ? -1 : 1;
        const w = cartas[0].offsetWidth || p.w * 0.1, h = cartas[0].offsetHeight || w * 1.46;
        const livre = lado > 0 ? p.w - p.x - p.w * 0.06 : p.x - p.w * 0.06;
        const passo = n > 1 ? Math.max(w * 0.42, Math.min(w * 0.96, (Math.min(livre, p.w * 0.62) - w) / (n - 1))) : 0;
        const giro = n > 1 ? Math.min(7, 20 / (n - 1)) : 0;
        golpes.style.width = (w + passo * (n - 1) + w * 0.1) + 'px';
        golpes.style.height = (h * 1.14) + 'px';
        cartas.forEach((c, k) => {
          const meio = k - (n - 1) / 2, d = Math.abs(meio);
          c.style.left = (w * 0.05 + passo * k) + 'px';
          c.style.top = (h * 0.1 + d * d * h * 0.012 * giro) + 'px';
          c.style.setProperty('--oct-giro', (meio * giro) + 'deg');
          c.style.zIndex = k === st.sel ? 50 : 10 + k;
          if (entrada && c.animate) c.animate([{ opacity: 0, transform: 'translateX(' + (-lado * (passo * k + w * 0.3)) + 'px) rotate(0deg) scale(.85)' }, { opacity: 1 }],
            { duration: 240, delay: 30 * k, easing: 'cubic-bezier(.2,1.1,.4,1)', fill: 'backwards' });
        });
      };
      const marcarLista = () => {
        const l = doCat();
        [...golpes.children].forEach((b, k) => {
          b.classList.toggle('sel', k === st.sel);
          b.style.zIndex = k === st.sel ? 50 : 10 + k;
          const x = l[k]; if (!x) return;
          const nome = x.m.nome + (st.boost && k === st.sel && x.pode ? ' ×' + (st.boost + 1) : '');
          b.querySelector('.mg-nome').textContent = nome;
          const vis = b.querySelector('.ffc-nome'); if (vis && vis.firstChild) vis.firstChild.textContent = nome;
        });
        const sel = golpes.children[st.sel]; if (sel && sel.scrollIntoView && !CFG) sel.scrollIntoView({ block: 'nearest' });
        mostrarDesc(l[st.sel]);
      };
      const mostrarDesc = (x) => {
        desc.innerHTML = '';
        if (!x) return;
        const t = mk('b'); t.textContent = x.m.nome;
        const d = mk('span'); d.textContent = x.m.descricao || '';
        desc.append(t, d);
        const mot = motivoDe(x);
        if (mot) { const e = mk('em', 'mg-motivo'); e.textContent = '🚫 ' + mot; desc.appendChild(e); }
        if (battle && FF.Battle.previaTatica) {
          const alvo = alvoProvavel(x);
          const txt = FF.Battle.textoPrevia(FF.Battle.previaTatica(hero, alvo, x.m, st.boost), alvo ? alvo.nome : '');
          if (txt) { const sm = mk('small', 'mg-previa'); sm.textContent = txt; desc.appendChild(sm); }
        }
      };

      // ------------------------------------------------ Impulso
      const desenharImp = () => {
        imp.innerHTML = '';
        const t = mk('span', 'mg-imp-txt'); t.textContent = 'Impulso';
        t.title = st.boost ? '+' + (25 * st.boost) + '% de dano · tira ' + (1 + st.boost) + ' escudo(s) na fraqueza · não ganha Impulso neste turno' : 'Q/E: gaste Impulso para +25% de dano por nível';
        const menos = mk('button', 'mg-imp-bt', '−'); menos.title = 'Menos impulso (Q)';
        const mais = mk('button', 'mg-imp-bt', '+'); mais.title = 'Mais impulso (E)';
        menos.onclick = (e) => { e.stopPropagation(); mudarBoost(-1); }; mais.onclick = (e) => { e.stopPropagation(); mudarBoost(1); };
        const orbs = mk('div', 'mg-imp-orbs');
        for (let i = 0; i < 5; i++) { const o = mk('i', i < st.boost ? 'usar' : i < (hero.impulso || 0) ? 'tem' : ''); if (CFG) o.appendChild(FF.Cartas.icone(CFG.impulso, 48)); orbs.appendChild(o); }
        imp.append(t, menos, orbs, mais);
        if (st.boost) { const ef = mk('small', 'mg-imp-ef'); ef.textContent = '×' + (st.boost + 1) + ' · +' + (25 * st.boost) + '% dano'; imp.appendChild(ef); }
        if (FF.Exp && FF.Exp.ligado('impulsoAdiantar')) {
          const ad = mk('button', 'mg-imp-bt' + (hero.adiantarPlan ? ' on' : ''), '⏩'); ad.title = 'Usar o Impulso para agir antes na próxima rodada';
          ad.onclick = (e) => { e.stopPropagation(); hero.adiantarPlan = !hero.adiantarPlan; desenharImp(); };
          imp.appendChild(ad);
        }
        menos.disabled = st.boost <= 0; mais.disabled = st.boost >= maxB();
      };
      const mudarBoost = (d) => {
        const n = Math.max(0, Math.min(maxB(), st.boost + d));
        if (n === st.boost) return;
        st.boost = n; FF.Audio.play(d > 0 ? 'carregamentodeki_start' : 'tap_sound', d > 0 ? 0.35 : 0.5);
        hero.impulsoMostra = st.boost;
        desenharImp(); if (st.lista) marcarLista();
      };
      // ------------------------------------------------ extras (Repetir, Firmar, Ataque Z, Voltar)
      const desenharExtras = () => {
        extras.innerHTML = '';
        const ult = battle && battle.treino && hero.ultimoGolpe && info.find(x => x.id === hero.ultimoGolpe.id && x.pode);
        if (ult) { const br = mk('button', 'mg-repetir oct-extra'); br.textContent = '🔁 ' + ult.m.nome + ' (R)'; br.onclick = (e) => { e.stopPropagation(); st.boost = Math.min(hero.ultimoGolpe.boost || 0, maxB()); done(ult.id); }; extras.appendChild(br); opts._repetir = br; }
        if (opts.plano && FF.Exp && FF.Exp.ligado('firmarGuarda') && battle && battle.enemies.some(e => !e.ko && e.intencao && (e.intencao.icone.startsWith('💥') || e.intencao.icone.includes('×')))) {
          const bf = mk('button', 'mg-firmar oct-extra'); bf.textContent = '🛡 Firmar (F)'; bf.title = 'Não ataca: leva metade do dano do golpe forte e ganha 1 Impulso';
          bf.onclick = (e) => { e.stopPropagation(); done('__firmar'); }; extras.appendChild(bf); opts._firmar = bf;
        }
      };
      if (opts.ataqueZ) {   // fica visível antes de abrir também: usa a rodada do time inteiro
        const bz = mk('button', 'mg-ataquez oct-ataquez', '⚡ ATAQUE Z <small></small>');
        if (battle) bz.querySelector('small').textContent = battle.heroes.filter(f => !f.ko).map(f => f.nome).join(', ') + ' → todos · usa a rodada do time (Z)';
        bz.onclick = (e) => { e.stopPropagation(); done('__ataquez'); };
        box.appendChild(bz);
      }

      // ------------------------------------------------ entrada
      const key = (e) => {
        if (st.fim) return;
        const c = e.code;
        if (/^Digit[1-9]$/.test(c)) { const x = info[+c.slice(5) - 1]; if (x && x.pode) { e.preventDefault(); done(x.id); } return; }
        if (c === 'KeyZ' && opts.ataqueZ) { e.preventDefault(); done('__ataquez'); return; }
        if (!st.aberto) {
          if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { e.preventDefault(); abrir(); }
          else if ((c === 'ArrowRight' || c === 'ArrowLeft' || c === 'Tab') && candidatos.length > 1) {
            e.preventDefault(); const i = candidatos.indexOf(hero), d = (c === 'ArrowLeft' || (c === 'Tab' && e.shiftKey)) ? -1 : 1;
            clicouLutador(candidatos[(i + d + candidatos.length) % candidatos.length]);
          } else if (c === 'Escape' && opts.voltar) { e.preventDefault(); done('__voltar'); }
          return;
        }
        if (c === 'KeyE' || c === 'NumpadAdd' || c === 'Equal') { e.preventDefault(); mudarBoost(1); return; }
        if (c === 'KeyQ' || c === 'NumpadSubtract' || c === 'Minus') { e.preventDefault(); mudarBoost(-1); return; }
        if (c === 'KeyR' && opts._repetir) { e.preventDefault(); opts._repetir.click(); return; }
        if (c === 'KeyF' && opts._firmar) { e.preventDefault(); opts._firmar.click(); return; }
        if (!st.lista) {
          if (c === 'ArrowUp' || c === 'ArrowDown') { e.preventDefault(); moverArco(c === 'ArrowDown' ? 1 : -1); }
          else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter' || c === (hero.dir < 0 ? 'ArrowLeft' : 'ArrowRight')) { e.preventDefault(); entrar(); }
          else if (c === 'Escape' || c === 'Backspace' || c === (hero.dir < 0 ? 'ArrowRight' : 'ArrowLeft')) { e.preventDefault(); fechar(); }
        } else {
          const l = doCat();
          const prox = CFG ? (c === 'ArrowRight' || c === 'ArrowDown' ? 1 : c === 'ArrowLeft' || c === 'ArrowUp' ? -1 : 0) : (c === 'ArrowDown' ? 1 : c === 'ArrowUp' ? -1 : 0);
          if (prox && l.length) { e.preventDefault(); st.sel = (st.sel + prox + l.length) % l.length; FF.Audio.play('tap_sound', 0.4); marcarLista(); }
          else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { e.preventDefault(); const x = l[st.sel]; if (x && x.pode) done(x.id); else balancar(); }
          else if (c === 'Escape' || c === 'Backspace' || (!CFG && c === (hero.dir < 0 ? 'ArrowRight' : 'ArrowLeft'))) { e.preventDefault(); sairLista(); FF.Audio.play('tap_sound', 0.4); }
        }
      };
      // clique na tela: num lutador (abre / troca) ou no vazio (volta um passo)
      const todosHerois = alvosMarca;
      const naTela = (e) => {
        if (st.fim || e.button === 2) return;
        const i = UI.lutadorNoPonto ? UI.lutadorNoPonto(canvas, todosHerois, e) : -1;
        if (i >= 0) { e.preventDefault(); clicouLutador(todosHerois[i]); return; }
        if (st.lista) sairLista(); else if (st.aberto) fechar();
      };
      const sobre = (e) => {
        if (st.fim) return;
        const i = UI.lutadorNoPonto ? UI.lutadorNoPonto(canvas, todosHerois, e) : -1;
        const f = i >= 0 ? todosHerois[i] : null;
        canvas.style.cursor = f && !(st.aberto && f === hero) ? 'pointer' : '';
        if (battle) battle.heroiSobre = f && !(st.aberto && f === hero) ? f : null;
      };
      const direito = (e) => { if (st.fim) return; e.preventDefault(); if (st.lista) sairLista(); else if (st.aberto) fechar(); };
      lista.addEventListener('pointerdown', e => e.stopPropagation());
      voltarBt.onclick = (e) => { e.stopPropagation(); sairLista(); };
      window.addEventListener('keydown', key, true);
      canvas.addEventListener('pointerdown', naTela);
      canvas.addEventListener('pointermove', sobre);
      jogo.addEventListener('contextmenu', direito);
      const ro = window.ResizeObserver ? new ResizeObserver(() => { if (st.aberto) { montarArco(); marcarArco(); } ultimo = ''; }) : null;
      if (ro) ro.observe(jogo);

      const done = (id) => {
        if (st.fim) return;
        st.fim = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', key, true);
        canvas.removeEventListener('pointerdown', naTela);
        canvas.removeEventListener('pointermove', sobre);
        jogo.removeEventListener('contextmenu', direito);
        if (ro) ro.disconnect();
        canvas.style.cursor = '';
        if (battle) battle.heroiSobre = null;
        const golpe = typeof id === 'string' && id.indexOf('__') !== 0;
        // escolheu um golpe: continua à frente até escolher o alvo (o planejamento recolhe depois)
        if (battle && !golpe) battle.heroiNoMenu = null;
        hero.impulsoPlan = golpe ? st.boost : 0;
        hero.impulsoMostra = 0;
        if (golpe) hero.ultimoGolpe = { id, boost: st.boost };
        box.classList.remove('open', 'aberto', 'lista');
        if (golpe || id === '__ataquez') FF.Audio.play('decide_charasel', 0.6);
        resolve(id);
      };

      // ------------------------------------------------ começa
      box.classList.add('open');
      desenharImp(); desenharExtras();   // (já existem antes de abrir: atalhos de teclado e testes)
      desenharMarcas();
      raf = requestAnimationFrame(seguir);
      // abre direto: quem foi clicado agora / voltou do "trocar golpe" / turno fora do planejamento / 1×1 sem escolha
      const direto = this._abrirProximo === hero || antVis || !opts.plano;
      this._abrirProximo = null;
      if (direto) requestAnimationFrame(() => abrir());
      else mostrarDica();
    });
  },
};
