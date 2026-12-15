// Carteira, estoque e diário pertencem ao jogador. O bônus vale só no mapa atual.
window.FF = window.FF || {};
FF.Pesca = {
  // Sem os dados da pesca no bundle (site no meio de uma atualização), cai na pesca da faixa dourada em vez de quebrar.
  pronto() {
    return !!(window.FF_BUNDLE && FF_BUNDLE['data/pesca.json']);
  },
  diario(a) {
    return !!a && a.tipo === 'pesca' && a.modalidade === 'diario' && this.pronto();
  },
  dados() {
    return FF_BUNDLE['data/pesca.json'];
  },
  inventario(teste) {
    return {
      money: teste ? 100 : 0,
      stock: this.dados().baits.map(() => 0),
      bait: 0,
      caught: this.dados().fish.map(() => 0),
      ...(teste ? {} : FF.Save.get().pesca),
    };
  },
  premiar(luta) {
    if (!this.pronto() || !luta || luta.zeniPago || new URLSearchParams(location.search).has('teste')) return '';
    luta.zeniPago = true;
    const pesca = this.inventario(false);
    pesca.money += 100;
    FF.Save.set({ pesca });
    return ' · +100 Z';
  },
  ativo(estado) {
    return this.pronto() ? this.dados().fish[estado.peixeAtivo] : null;
  },
  async aplicar(estado, def, aj) {
    const peixe = this.ativo(estado);
    if (!peixe) return;
    const ficha = (await FF.Assets.loadCharacter('goku')).atributos;
    const base = { ...ficha, ...def.ajustesHerois?.goku, ...aj.goku };
    const bonus = (aj.goku ||= {});
    for (const [k, valor] of Object.entries(peixe.buff)) {
      const atributo = this.dados().atributos[k];
      bonus[atributo] = (base[atributo] || 0) + valor;
    }
    if (bonus.kiInicial != null) bonus.kiInicial = Math.min(bonus.kiInicial, bonus.kiMax ?? base.kiMax);
  },
  async abrir(estado, atividade, teste, atualizar) {
    const dados = structuredClone(this.dados());
    const ficha = (await FF.Assets.loadCharacter('goku')).atributos;
    for (const [k, atributo] of Object.entries(dados.atributos))
      dados.base[k][1] = ficha[atributo] ?? dados.base[k][1];
    const anims = FF_BUNDLE['data/sprites/pesca_goku.json'].anims;
    const bank = { anims, names: Object.keys(anims), tips: dados.tips };
    const save = teste ? estado.pescaTeste || this.inventario(true) : this.inventario(false);
    // Save antigo da ilha: a carpa concede os mesmos 15 de Ki inicial.
    if (atividade.marca && estado[atividade.marca] && !('peixeAtivo' in estado)) {
      estado.peixeAtivo = 7;
      save.caught[7] ||= 1;
    }
    save.active = estado.peixeAtivo ?? null;
    const janela = document.createElement('dialog'),
      jogo = document.createElement('iframe');
    janela.id = 'dialogo-pesca';
    jogo.title = 'Pesca na cachoeira';
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => {
      if (data.voltar) return janela.close();
      const { active, ...pesca } = data.save;
      if (atividade.marca && pesca.caught.some((n, i) => n > save.caught[i])) estado[atividade.marca] = true;
      estado.peixeAtivo = active;
      if (teste) estado.pescaTeste = pesca;
      else FF.Save.set({ pesca });
      atualizar();
    };
    jogo.onload = () => {
      jogo.contentWindow.postMessage({ tipo: 'pesca', save, dados, bank }, '*', [port2]);
      jogo.focus();
    };
    jogo.src = 'pesca.html';
    janela.append(jogo);
    document.body.append(janela);
    try {
      janela.showModal();
      await new Promise((resolve) => {
        janela.onclose = resolve;
      });
    } finally {
      port1.close();
      janela.remove();
    }
  },
};
