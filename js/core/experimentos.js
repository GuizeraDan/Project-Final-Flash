// 🧪 Experimentos (melhorias 004, 006, 009, 012, 013, 022, 024, 026, 102, 110): ideias de design que mudam o jogo e
// precisam de teste jogando antes de virar regra. Todas começam DESLIGADAS; liga em Opções → 🧪 Experimentos
// (guardado neste aparelho, localStorage "ff_experimentos"). O código de cada uma pergunta FF.Exp.ligado('<id>').
// Propostas e o que falta decidir: docs/PROPOSTAS_26.md.
window.FF = window.FF || {};

FF.Exp = {
  CHAVE: 'ff_experimentos',
  LISTA: [
    { id: 'pixelFirme', item: '024', nome: 'Pixels firmes', desc: 'Os sprites andam de pixel de arte em pixel de arte: o desenho não "tremula" ao se mover (o movimento fica um pouco mais em degraus).' },
    { id: 'sinais', item: '022', nome: 'Sinais de perigo, defesa e crítico', desc: 'Anel de guarda com um escudo no meio, anel de crítico com uma estrela; inimigo que vai soltar golpe forte ou Supremo pisca em vermelho.' },
    { id: 'dicaTurno', item: '012', nome: 'Uma dica por rodada', desc: 'Nas primeiras lutas, cada rodada ensina uma decisão só (guarda, crítico, escudo e fraqueza, Impulso, Fúria).' },
    { id: 'firmarGuarda', item: '004', nome: 'Firmar guarda contra golpe forte', desc: 'Quando a intenção do inimigo é um golpe forte ou Supremo, aparece "🛡 Firmar guarda": o herói não ataca, leva metade do dano desse inimigo na rodada e ganha 1 Impulso.' },
    { id: 'passivas', item: '013', nome: 'Identidade tática (passivas)', desc: 'Goku: guarda perfeita dá +1 Impulso · Piccolo: recupera 4% da vida por rodada · Kuririn: janela de crítico maior · Vegeta: crítico perfeito dá +6 de Fúria · Raditz/Nappa: +10% de dano em quem está quebrado.' },
    { id: 'impulsoAdiantar', item: '102', nome: 'Impulso para agir antes', desc: 'No menu, ⏩ troca o Impulso: em vez de mais dano, cada ponto adianta o herói na próxima rodada. Ki paga a técnica, Impulso escolhe dano OU tempo, Fúria é a virada.' },
    { id: 'audioFuncao', item: '026', nome: 'Áudio por função', desc: 'A música abaixa um pouco enquanto o anel de guarda/crítico está aberto, para o aviso do toque se destacar.' },
    { id: 'musicaVirada', item: '110', nome: 'Música da virada', desc: 'Quando um herói fica com pouca vida ou a Fúria enche, a música acelera um pouco e toca um aviso; volta ao normal quando passa.' },
  ],
  _cache: null,
  todos() {
    if (!this._cache) { try { this._cache = JSON.parse(localStorage.getItem(this.CHAVE) || '{}'); } catch (e) { this._cache = {}; } }
    return this._cache;
  },
  ligado(id) { return !!this.todos()[id]; },
  ligar(id, v) { const t = Object.assign({}, this.todos()); if (v) t[id] = true; else delete t[id]; this._cache = t; try { localStorage.setItem(this.CHAVE, JSON.stringify(t)); } catch (e) { /* sem armazenamento */ } },
  // painel de caixas (Opções do jogo)
  painel(el) {
    if (!el) return;
    el.innerHTML = '';
    this.LISTA.forEach(x => {
      const l = document.createElement('label'); l.className = 'exp-item'; l.title = x.desc;
      const i = document.createElement('input'); i.type = 'checkbox'; i.checked = this.ligado(x.id);
      i.onchange = () => this.ligar(x.id, i.checked);
      const t = document.createElement('span'); t.innerHTML = '<b></b> <small></small>';
      t.querySelector('b').textContent = x.nome + ' (' + x.item + ')'; t.querySelector('small').textContent = x.desc;
      l.append(i, t); el.appendChild(l);
    });
  },
};
