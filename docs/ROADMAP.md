# Roadmap

Prioridade de cima para baixo. Marque `[x]` ao concluir e anote detalhes no DIARIO.

## 📌 Pendências guardadas (16/12 — resolver depois, pedido do usuário)
Decidir com o usuário:
- [ ] **Cachoeira, lobo e treino com o Piccolo** voltar ao mapa-múndi como atividades de algum lugar (só existiam no mapa da ponte apagado).
- [ ] **Dificuldade da luta do Raditz** (2.300 de vida) — está difícil demais?
- [ ] **Padrão de tamanho/posição por personagem nas cenas** guardado no Elenco (hoje é cena por cena).
- [ ] **Trilha sonora**: o usuário ouvir e confirmar o BPM e o clímax estimados das 4 músicas.
Pode ser feito sem perguntar:
- [x] **"Erro" no ☁ do Estúdio do usuário**: voltou a enviar (commits do usuário às 09:55 de 16/12).
- [ ] **＋ Novo mapa com arte do usuário** (hoje só artes que já estão no jogo).
- [x] **Limpar a edição antiga `edicoes.mapas.ilha_mestre`** — o próprio usuário apagou pelo Estúdio (16/12, 09:55).
- [ ] **Nomes cortados na borda do editor de mapas** (Planalto de Yunzabit, Cidade do Leste; no jogo aparecem inteiros).

## 🎯 Menu de batalha
- [x] Seletor de ações estilo Octopath Traveler II: clique no lutador, passo à frente, arco de medalhões, lista, Impulso (11/12)
- [x] Visual sério aprovado (medalhões do ZL3 + cartas em leque) e cartas/medalhões editáveis no Estúdio (11/12)
- [ ] Consertar `tools/testes/estudio_seletor.js` (tempo esgotado no 🖼 do campo Efeito, já falhava antes de 11/12)

## 🔧 Acervo — consertar (pedido em 30/11)
- [x] **Mini Champion** (02/12): era o quadro GIRADO na folha (7º campo = true) recortado sem desvirar; consertado no lugar por `tools/desvirar_construct3.py` (12.626 quadros, 529 atlas, mesmas posições) e o extrator já desvira.
- [x] **Ultimate Heroes** (10.619 quadros, 1.073 atlas) e **Super Pixel Warriors** (4.932, 464) — mesma causa, consertados em 02/12. Super Warriors Z (GDevelop) conferido: 13.624 quadros iguais ao original, sem conserto.
- [ ] Beyond Jump: continuar os efeitos de Deadpool até Hyoga (lista pronta em `tools/bjus_lista.json`), depois I–Z.

## Bloco 1 — Sistemas de combate do Goku
- [x] **Rage Gauge**: barra que enche ao causar e receber dano (e com guardas perfeitas). Cheia → libera o ataque supremo do personagem. Mostrar no HUD.
- [x] **Genki Dama** (supremo do Goku base): `Special_EveryoneLendMeYourEnergy` → `Special_SpiritBomb` → esfera `genkidama` (fx_extra) crescendo acima → arremesso → `genkidama_chao`/`genkidama_explosao` no inimigo. Sons goku_gnkdm_* / gnkdm_charge, vozes vgkn209 e vgkn201demo. Grande tremor + flash.
- [x] **Impactos melhores**: explosão no nocaute, rochas/poeira quando alguém é lançado (`impactoderochas`, `poeira4/5`), `hit_extremamente_forte` nos golpes finais, ondas de energia com explosão no alvo.
- [x] **HUD com as artes originais** (`hud_zl3`: barras de vida/ki, faces `faces_3v3`), legível no celular.

## Bloco 2 — Grupo de 3 heróis
- [x] Personagens jogáveis Piccolo e Kuririn (JSON com golpes: Makankosappo, Kienzan, Kamehameha do Kuririn, Masenko… ver animações em data/sprites).
- [x] Batalha 3 heróis vs 1 (posições, ordem de turno por velocidade, menu por herói, inimigo escolhe alvo).
- [x] **Sparking Combo**: ataque em dupla (dois heróis com ki/condição) — começar com Goku + Piccolo (Kamehameha + Makankosappo).
- [x] Guarda cronometrada funcionando para qualquer herói atacado.

- [ ] Kamehameha do Kuririn (o raio dele é um objeto separado no ZL3, t282–t284, ainda não extraído; precisa do APK).
- [x] Mais Sparking Combos (Piccolo + Kuririn, Kuririn + Goku) e destaque no HUD do herói da vez (moldura pulsante + seta).
- [x] Supremos: Raditz (Double Sunday), Piccolo (Granada de Luz), Kuririn (Onda de Energia Dispersa, chuva de rajadas do alto).
- [x] Golpes extras: Hellzone Grenade (Piccolo) e Taiyoken (Kuririn, novo estado **atordoado**: o alvo perde a vez).
- [ ] Sparking Combo de 3 (Goku + Piccolo + Kuririn) e Sparking do Goku SSJ.

## Bloco 3 — Saga Saiyajin jogável
- [x] Inimigos: Saibaman (vários), Nappa, Vegeta (Galick Gun, etc.).
- [x] Modo história: sequência de batalhas com telas de diálogo (texto próprio, retratos/faces), começando por Raditz → Saibamen → Nappa → Vegeta.
- [x] Tela de título/menus (novo jogo, continuar, opções de volume), salvar progresso em localStorage (com try/catch).
- [ ] Saibaman com animações próprias de dano/caído (o sprite do ZL3 só tem ataques; hoje usa quadros emprestados via `animsDerivadas`).
- [ ] Conferir quadro a quadro os golpes de Nappa/Vegeta (o Galick Ho e o Break Cannon usam projéteis `kiblast_amarelo` grandes; se o raio estiver desenhado nos quadros, trocar por acertos nos quadros como no Kamehameha).
- [ ] Cena de vitória/derrota do modo história com fundo do cenário (hoje o diálogo de abertura aparece sobre fundo escuro, antes de a batalha carregar).

## Bloco 4 — Progressão e polimento
- [x] **AP**: ganhar AP ao vencer; gastar em melhorias de atributos (Treinamento, 5 níveis por atributo por herói). Salvo.
- [ ] AP para desbloquear golpes (árvore por personagem) — aguardando decisão do usuário sobre quais golpes ficam bloqueados.
- [x] Balanceamento por simulação (erro 0 / 0.3 / 1 nas batalhas 02 e 04): bom vence com folga, ruim perde. Sparking Goku+Piccolo subiu para 3.4.
- [x] Lutas 04/05 longas: medidas e ajustadas na tarefa agendada de 2026-11-16 (Normal: Nappa ~10, Vegeta ~13 rodadas; tabela no DIARIO).
- [x] Responsividade no celular (aviso para girar em pé, botões ≥ 40px no toque, menu sem descrição, 100dvh). Não testado em aparelho real.
- [x] Atualizar README.

## Bloco 5 — Ideias de jogos de turno (sessão 2026-11-14)
- [x] Escudos e Quebra de Guarda (Octopath Traveler).
- [x] Contra-ataque na guarda perfeita (Mario & Luigi).
- [x] Pontos de Impulso (Boost do Octopath).
- [x] Linha do tempo de turnos mostrando o efeito dos golpes na ordem (FFX).
- [x] Ataque Total quando todos os inimigos estão quebrados (Persona) — "ATAQUE Z".
- [x] Golpes com desafios diferentes de botão (Super Mario RPG / Paper Mario).
- [x] Intenção do inimigo no Planejamento (Slay the Spire).
- [ ] Embate de raios (beam struggle) — feito, mas DESLIGADO a pedido do usuário (`FF.EMBATE_RAIOS = true` religa); rever depois.
- [x] Pergaminhos de técnica: golpes sobem de nível (Attack of the Saiyans).
- [x] Cápsulas equipáveis; notas/bônus no fim da luta; falas no meio da luta; câmera dramática no supremo.

## Bloco 6 — Pendências da tarefa agendada (2026-11-16)
- [x] `tools/testes/estudio_melhorias.js`: 8 verificações falham desde antes de 2026-11-16 (dados do usuário mudaram: efeitos do Bills renomeados, golpes editados). Atualizar o teste para os dados atuais.
- [x] `tools/testes/estudio_seletor.js` procura o menu clássico (`#menu .cmd-golpes`), que não existe mais no menu Minimalista.
- [ ] Capítulo 2 (Saibamen) ainda curto (~6 rodadas no Normal mesmo com 1300 de vida cada): pensar em Saibamen que explodem/agarram em vez de mais vida.
- [ ] Capítulo 1 no Difícil é cara ou coroa para o jogador automático (Goku sozinho): talvez uma Semente dos Deuses só no Difícil, ou o Raditz defender menos (`guardaIA`).
- [ ] Medir o desenho da Genki Dama/supremos grandes (o medidor desta vez cobriu batalha 3x3, Kaioken, aura, Percepção e vaporizar).
- [x] (10/12: já desenha só quando muda — chave em `quadro()`) Palco do Estúdio redesenha a cada quadro mesmo parado (~1 ms): desenhar só quando algo muda.

- [ ] Desempenho: logo depois de um golpe, enquanto as barras de vida descem, o HUD redesenha o painel inteiro a cada quadro (`panelModernoDireto`): com CPU 4× o quadro parado passa de ~3 ms para ~8 ms (p95 16 ms). Desenhar só a barra que anima por cima do painel guardado.
- [ ] Estúdio: `data/acervo/organizacao.js` (1,1 MB) e `indice.js` (1,3 MB) carregam antes de abrir; dá para adiar a organização para depois da primeira tela.
- [ ] Edições: a seção `golpes` (67 KB) pode virar um arquivo por personagem se crescer.

## ✅ 11/12 — itens para igualar Godot/Construct
- [x] Abas Batalhas e História · [x] Regras quando/então · [x] Curvas/pontos-chave · [x] Partículas · [x] Herança e pedaços reutilizáveis · [x] Versões por item · [x] Depurador · [x] Somar luz · [x] Mixer · [x] HUD · [x] Guias · [x] Toque
- [ ] Dividir battle.js / golpes.js em arquivos menores (adiado)
- [x] Regras: transformar, trocar música, vencer/perder (11/12)
- [x] Batalhas e História refeitas no estilo Construct/Godot/Dialogic (11/12)
- [ ] Próximos: escolhas da história com efeito fora da cena (variáveis), editor de cenário, exportar o jogo como pacote, converter artes antigas para WebP

- [x] 🎵 Trilha sonora: música por tela, ajuste (intro + loop, marcadores, BPM) e música que reage na luta (14/12)
- [ ] Trilha: escolher música por capítulo da História e transições entre músicas diferentes por trecho de ligação
- [x] Cenas: personagens livres (qualquer sprite, lugar, tamanho) e caixa de fala com etiqueta (15/12)
- [x] Editor visual dos mapas de exploração (História → 🏝 Mapas) (15/12)
- [ ] Mapas: criar mapa novo com arte importada; posição/tamanho padrão por personagem no Elenco
