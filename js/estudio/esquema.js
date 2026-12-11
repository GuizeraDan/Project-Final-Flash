// Fase 4 da reformulação (10/12): esquema dos clipes da linha do tempo.
// · 10 FAMÍLIAS ("Animação", "Movimento", "Sprite"…) juntam os 25 tipos do motor; o "jeito" troca um tipo por outro da
//   mesma família sem refazer o clipe (o formato salvo continua o mesmo: o motor só conhece os tipos).
// · CAMPOS: cada campo do inspetor diz em que grupo fixo fica (Tempo, Onde, Aparência, Regras; o resto é o conteúdo do
//   clipe) e se aparece no modo simples. Um campo novo = uma linha aqui (o padrão por nome cobre quase tudo).
// · FRASE: os Marcos (acerto, ação, carga) dizem em português o que fazem na luta.
(function () {
  window.FF = window.FF || {};

  const FAMILIAS = [
    { id: 'animacao', nome: 'Animação', ic: '🎬', tipos: { anim: 'Tocar animação', visivel: 'Aparecer / sumir', vaporizar: 'Vaporizar' } },
    { id: 'movimento', nome: 'Movimento', ic: '➡', tipos: { mover: 'Deslizar', teleporte: 'Sumir e aparecer', caminho: 'Curva por pontos' } },
    { id: 'sprite', nome: 'Sprite', ic: '✺', tipos: { efeito: 'Efeito', camada: 'Camada livre', cutscene: 'Tomada (cutscene)' } },
    { id: 'raio', nome: 'Raio', ic: '⚡', tipos: { raio: 'Raio de energia' } },
    { id: 'particulas', nome: 'Partículas', ic: '✨', tipos: { particulas: 'Emissor de partículas' } },
    { id: 'projetil', nome: 'Projétil', ic: '➶', tipos: { projetil: 'Projétil' } },
    { id: 'camera', nome: 'Câmera', ic: '🎥', tipos: { camera: 'Zoom e foco', tremer: 'Tremor', corte: 'Corte de cena' } },
    { id: 'tela', nome: 'Tela', ic: '✦', tipos: { flash: 'Clarão', escurecer: 'Escurecer', linhas: 'Linhas de velocidade' } },
    { id: 'anuncio', nome: 'Anúncio', ic: '🎌', tipos: { anuncio: 'Anúncio do golpe', cartao: 'Cartão', faixa: 'Faixa com texto', retrato: 'Banner (retrato)', mensagem: 'Mensagem' } },
    { id: 'som', nome: 'Som', ic: '♪', tipos: { som: 'Arquivo de som', voz: 'Voz do personagem' } },
    { id: 'marco', nome: 'Marco', ic: '◆', tipos: { acerto: 'Acerto', acao: 'Ação de luta' } },
    { id: 'pedaco', nome: 'Pedaço', ic: '🧩', tipos: { trecho: 'Pedaço reutilizável' } },
  ];
  const familiaDe = {};
  FAMILIAS.forEach(f => Object.keys(f.tipos).forEach(t => { familiaDe[t] = f; }));

  // tipos que cada trilha aceita: o "jeito" só oferece os da mesma trilha (o clipe nunca vai para a trilha errada)
  const TRILHA = {
    lutador: ['anim', 'visivel', 'vaporizar', 'mover', 'teleporte', 'caminho'],
    tela: ['camera', 'tremer', 'corte', 'flash', 'escurecer', 'linhas', 'anuncio', 'cartao', 'faixa', 'retrato', 'mensagem', 'trecho'],
    sons: ['som', 'voz'],
    efeitos: ['efeito', 'raio', 'particulas'],
  };

  // grupo de cada campo pelo nome (vale para todos os tipos) — 's' = aparece no modo simples
  const G = { tempo: 'tempo', onde: 'onde', apar: 'aparencia', regra: 'regras' };
  const PADRAO = {
    t: [G.tempo, 's'], d: [G.tempo, 's'], fps: [G.tempo], de: [G.tempo], ate: [G.tempo], loop: [G.tempo], segurar: [G.tempo],
    espera: [G.tempo], velocidade: [G.tempo], crescer: [G.tempo], sumir: [G.tempo], esperar: [G.tempo],
    em: [G.onde, 's'], ancora: [G.onde, 's'], para: [G.onde, 's'], dist: [G.onde], x: [G.onde, 's'], y: [G.onde, 's'], dx: [G.onde], dy: [G.onde],
    px: [G.onde], fixar: [G.onde], seguir: [G.onde], junto: [G.onde], ateAlvo: [G.onde], alcance: [G.onde, 's'], foco: [G.onde, 's'],
    deDx: [G.onde], deDy: [G.onde], alvoDx: [G.onde], alvoDy: [G.onde], spriteDx: [G.onde], spriteDy: [G.onde], impactoDx: [G.onde], impactoDy: [G.onde],
    deCima: [G.onde], curva: [G.onde], ondular: [G.onde], centro: [G.onde], lado: [G.onde, 's'], quem: [G.onde, 's'],
    escala: [G.apar, 's'], rot: [G.apar], alpha: [G.apar], flip: [G.apar], camada: [G.apar], ordem: [G.apar], largaEsticar: [G.apar],
    espessura: [G.apar], pulsar: [G.apar], corpoModo: [G.apar, 's'], estilo: [G.apar, 's'], ajuste: [G.apar, 's'], zoom: [G.apar, 's'], forca: [G.apar, 's'],
    girar: [G.apar], arco: [G.apar], suave: [G.apar], ritmo: [G.apar], girarCaminho: [G.apar], disparoEscala: [G.apar], impactoEscala: [G.apar], tremerImpacto: [G.apar],
    seDefender: [G.regra, 's'], naoEspelhar: [G.regra], voltarNormal: [G.regra], segurarFim: [G.regra], manterGiro: [G.regra], empurrao: [G.regra],
    reto: [G.regra], virar: [G.regra], atravessar: [G.regra],
    fracao: [null, 's'], lanca: [null, 's'], hits: [null, 's'], anel: [null], fxTodos: [null], fxExtra: [null], quadroHit: [null], sincAnim: [null],
    mistura: [G.apar, 's'], chaves: [G.apar], trecho: [null, 's'],
    qtd: [null, 's'], vida: [null, 's'], vel: [null, 's'], velVar: [null], dir: [null, 's'], abertura: [null, 's'], gravidade: [null, 's'], tam: [null, 's'], tamFim: [null],
    forma: [null, 's'], area: [G.onde], rajada: [null], levarJunto: [G.onde], corLuz: [G.apar], corSat: [G.apar], aditivo: [G.apar],
    texto: [null, 's'], som: [null, 's'], vol: [null, 's'], volImpacto: [null], anim: [null, 's'], animMov: [null, 's'], fx: [null, 's'],
  };
  // exceções por tipo (o mesmo nome com outro papel)
  const POR_TIPO = {
    anim: { d: [G.tempo], escala: [G.apar] },
    camera: { curva: [G.tempo, 's'] },
    camada: { curva: [G.tempo] },
    efeito: { curva: [G.tempo] },
    particulas: { d: [G.tempo, 's'], cor: [G.apar, 's'] },
    retrato: { de: [G.onde, 's'] },
    visivel: { alpha: [null, 's'] },
    tremer: { forca: [null, 's'] },
    escurecer: { forca: [null, 's'] },
    acerto: { forca: [null, 's'] },
    flash: { forca: [null, 's'] },
    mover: { escala: [G.apar], rot: [G.apar] },
    teleporte: { escala: [G.apar], rot: [G.apar] },
  };
  const NOMES_GRUPO = { tempo: '⏱ Tempo', onde: '📍 Onde', aparencia: '👁 Aparência', regras: '⚖ Regras' };
  const ORDEM_GRUPO = ['tempo', 'onde', 'aparencia', 'regras'];

  function campo(tipo, k) {
    const e = (POR_TIPO[tipo] && POR_TIPO[tipo][k]) || PADRAO[k] || [null, 's'];
    return { grupo: e[0], simples: e[1] === 's' };
  }
  // valor diferente do padrão? (para contar os ajustes escondidos no modo simples)
  function personalizado(c, k) {
    const v = c[k];
    return v !== undefined && v !== null && v !== '' && v !== false;
  }

  // ---------- frases dos Marcos (o que acontece na luta, em português) ----------
  const pct = (v) => Math.round((v == null ? 1 : +v) * 100) + '%';
  const s1 = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
  const FORCAS = { leve: 'leve', media: 'médio', forte: 'forte', energia: 'de energia' };
  function frase(c, host) {
    if (!c) return '';
    if (c.tipo === 'acerto') {
      const hits = c.hits > 1 ? c.hits : 1, partes = [];
      partes.push((hits > 1 ? 'Acerta ' + hits + ' vezes' : 'Acerta') + ' com ' + pct(c.fracao) + ' da potência do golpe' + (hits > 1 ? ' (dividido entre os hits)' : ''));
      if (c.forca) partes.push('golpe ' + (FORCAS[c.forca] || c.forca));
      if (c.lanca) partes.push('lança o alvo' + (hits > 1 ? ' no último' : ''));
      if (c.empurrao) partes.push('empurra para trás');
      if (c.anel === false) partes.push('sem anel próprio'); else if (c.anel === true) partes.push('abre um anel de defesa novo');
      return partes.join(', ') + '. Se for o último acerto e o alvo defender, o resto da trilha do alvo não toca.';
    }
    if (c.tipo === 'acao') {
      const p = c.passo || {}, partes = [];
      if (p.transformar) partes.push('transforma quem solta em "' + p.transformar + '"');
      if (p.aplicar) partes.push('liga o buff "' + p.aplicar + '"');
      if (p.removerBuff) partes.push('desliga o buff "' + p.removerBuff + '"');
      if (p.ki) partes.push((p.ki > 0 ? 'dá ' : 'tira ') + Math.abs(p.ki) + ' de ki');
      if (p.curar) partes.push('cura ' + pct(p.curar.fracao) + ' da vida' + (p.curar.todos ? ' do time todo' : ''));
      if (p.atordoar) partes.push('atordoa o alvo por ' + p.atordoar + ' turno(s)');
      if (p.objeto) partes.push('cria o objeto "' + (p.objeto.id || 'objeto') + '" (cresce e espera ser lançado)');
      if (p.lancarObjeto) partes.push('lança o objeto "' + (p.lancarObjeto.id || p.lancarObjeto) + '" no alvo');
      if (p.vozTipo) partes.push('fala a voz "' + p.vozTipo + '"');
      return partes.length ? 'Neste instante: ' + partes.join(', ') + '.' : 'Ação de luta sem efeito escolhido.';
    }
    if (c.tipo === 'anim' && c.carga) {
      const k = c.carga, z = k.zona || [0.74, 0.92];
      return 'Enquanto o jogador segura o botão, a pose repete do quadro ' + ((k.de || 0) + 1) + ' ao ' + ((k.ate || 0) + 1) +
        '. Soltando na faixa verde (' + Math.round(z[0] * 100) + '–' + Math.round(z[1] * 100) + '%), o dano vai a ×' + s1(k.max || 1.45) +
        '; fora dela, ×0,85; sem apertar, ×1. Depois de ' + s1(k.limite || 4) + ' s solta sozinho. A IA e o palco tocam direto.';
    }
    if (c.tipo === 'projetil' && c.acerto) return 'Ao chegar, acerta com ' + pct(c.acerto.fracao) + ' da potência' + (c.acerto.lanca ? ' e lança o alvo' : '') + '.';
    return '';
  }

  // ---------- trocar o jeito: outro tipo da mesma família, guardando o que serve ----------
  const COMUNS = ['id', 't', 'd', 'seDefender', 'naoEspelhar', 'animMov', 'spriteMov', 'flip', 'reto', 'cor', 'corModo', 'forca'];
  // dentro do Movimento o destino vai junto (deslizar ↔ teleporte)
  const MOV = ['para', 'x', 'y', 'dist', 'escala', 'rot'];
  function trocarJeito(c, novo) {
    if (!c || c.tipo === novo) return c;
    const velho = Object.assign({}, c);
    const manter = (velho.tipo === 'mover' || velho.tipo === 'teleporte') && (novo === 'mover' || novo === 'teleporte') ? COMUNS.concat(MOV) : COMUNS;
    Object.keys(c).forEach(k => { if (!manter.includes(k) && !k.startsWith('_')) delete c[k]; });
    c.tipo = novo;
    if (novo === 'teleporte') delete c.d;
    if ((novo === 'mover' || novo === 'teleporte') && !c.para) {
      if (velho.tipo === 'caminho' && velho.pontos && velho.pontos.length) { const u = velho.pontos[velho.pontos.length - 1]; c.para = 'x'; c.x = u.x; if (u.y) c.y = u.y; }
      else c.para = 'alvo';
    }
    if (novo === 'caminho') {
      const x = velho.para === 'x' && velho.x != null ? velho.x : 700;
      c.pontos = [{ x: Math.round(x), y: velho.y || 0 }];
      if (!c.d) c.d = 0.6;
    }
    if (novo === 'mover' && !c.d) c.d = 0.35;
    if ((novo === 'flash' || novo === 'escurecer' || novo === 'linhas' || novo === 'tremer' || novo === 'camera') && !c.d) c.d = 0.3;
    if (['anuncio', 'cartao', 'faixa', 'retrato', 'mensagem'].includes(novo) && !c.d) c.d = 1.2;
    if ((novo === 'faixa' || novo === 'mensagem') && velho.texto) c.texto = velho.texto;
    if (novo === 'voz' && velho.vol != null) c.vol = velho.vol;
    if (novo === 'som' && velho.vol != null) c.vol = velho.vol;
    if (novo === 'visivel') c.alpha = velho.alpha != null ? velho.alpha : 0;
    if (novo === 'anim' && velho.anim) c.anim = velho.anim;
    return c;
  }
  function jeitos(c, trTipo) {
    const f = familiaDe[c.tipo];
    if (!f) return [];
    const ok = TRILHA[trTipo] || [c.tipo];
    return Object.entries(f.tipos).filter(([t]) => ok.includes(t));
  }

  FF.EsquemaClipes = { FAMILIAS, familiaDe, TRILHA, PADRAO, POR_TIPO, NOMES_GRUPO, ORDEM_GRUPO, campo, personalizado, frase, trocarJeito, jeitos };
})();
