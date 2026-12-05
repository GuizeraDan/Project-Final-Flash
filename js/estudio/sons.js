// Biblioteca de sons. Usa as mesmas pastas e importações do seletor de clipes.
FF.Estudio.registrarAba({
  id: 'sons',
  nome: 'Sons',
  icone: '🎧',
  montar(el) { this.biblioteca = FF.Estudio.escolherSom('', null, null, el); },
  mostrar() { this.biblioteca.atualizar(); },
  esconder() { this.biblioteca.suspender(); },
});
