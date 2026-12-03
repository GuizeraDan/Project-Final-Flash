# Final Flash — instruções para agentes (Codex e outros)

**Leia primeiro o `CLAUDE.md`** (regras, mapa do projeto e de cada sistema) e o fim do `docs/DIARIO.md` (o que foi feito em cada sessão e o que falta). Tudo o que está lá vale para você.

Resumo das regras que não podem ser quebradas:
- Projeto em HTML/JS puro, scripts clássicos (abre por `file://` e pelo GitHub Pages). Sem build step e sem dependência externa em runtime. Idioma: português do Brasil (código, mensagens, commits).
- **Antes de cada commit:** `git pull --rebase origin main` — o Estúdio grava `data/edicoes.js` direto no GitHub (edições do usuário); **nunca sobrescreva esse arquivo com uma versão antiga** e confira que não ficou marca de conflito (`<<<<<<<`).
- **Antes de cada commit:** `python3 tools/build_bundle.py` e `node tools/testes/batalha.js --plano 1,2,4,5,1` (precisa terminar com "luta terminou" e sem ERRO). Cada sistema tem o seu teste em `tools/testes/` (listados no `CLAUDE.md`).
- Commits com autor `GuizeraDan <GuizeraDan@users.noreply.github.com>` (nunca o e-mail pessoal).
- Motor separado do conteúdo: personagens, golpes, falas e batalhas ficam em JSON (`data/`).
- Imagens e sons do acervo ficam nos repositórios GuizeraDan/Final-Flash-Acervo e Final-Flash-Acervo-2 (veja "Acervo em repositório separado" no `CLAUDE.md`).
- Ao terminar um pedido: atualize o `CLAUDE.md` (se mudou algum sistema) e o `docs/DIARIO.md`, e mande os links: jogo https://guizeradan.github.io/Project-Final-Flash/ · Estúdio https://guizeradan.github.io/Project-Final-Flash/estudio.html
- O usuário prefere debater as opções antes de executar mudanças grandes (exceto quando ele pede direto: "faça", "pode fazer").
