# Diário de desenvolvimento

## 11/11/2026 01:15 — preparação para as sessões noturnas
- Branch de trabalho: `aprimoramentos-noturnos` (não mexer na `main`; o usuário revisa e faz o merge de manhã).
- Extraídos do APK: piccolo, krillin, nappa, vegeta_saiyajin, tienshinhan, saibaman, fx_extra, hud_zl3. Copiados ~530 áudios (vozes dos personagens da saga, efeitos, narrador).
- Criados: CLAUDE.md, docs/ROADMAP.md, docs/catalogo_zl3.json, docs/audios_zl3_disponiveis.txt, tools/testes/batalha.js.
- Próximo: Bloco 1 do ROADMAP.

## 11/11/2026 01:30–01:55 — sessão noturna 1 de 4
**Feito (Bloco 1 inteiro + boa parte do Bloco 2):**
- **Rage Gauge** (`fighter.rage`, 0–100): enche ao causar dano (×90 da fração da vida do alvo) e mais ao receber (×120; só 40% disso se o golpe recebido for supremo), +8 com guarda perfeita. Constantes em `FF.RAGE_CAUSAR`/`FF.RAGE_RECEBER` (battle.js). Golpe com `"supremo": true` só libera com a Rage cheia e zera a barra. Inimigo com Rage cheia usa o supremo dele se tiver.
- **Genki Dama** (supremo do Goku base): pedido de energia → esfera `genkidama` cresce acima do Goku com partículas `genkidama_efeito` → arremesso (anel de crítico) → `genkidama_chao` + `genkidama_explosao` + `Explosao15`, 5 acertos, flash e tremor fortes. Vozes vgkn201demo/vgkn209 e sons goku_gnkdm_*.
- Novos passos de roteiro: `objeto` (efeito persistente que cresce), `lancarObjeto` (arremessa no alvo com efeitos de impacto e série de acertos), `curar` (fração da vida, `todos` para o time) e `quem` + `paralelo` (parceiro executa um sub-roteiro ao mesmo tempo: base do Sparking Combo). Efeitos aceitam `duracao` (loop por N s) e procuram no `fx` e no `fx_extra`. Projéteis aceitam `fx` do fx_extra e `escala`.
- **Impactos**: golpe final corpo a corpo solta `Extreme`; onda de energia que lança solta `Explosao4`; nocaute = `Explosao11` + som de explosão + flash + tremor + hitstop maior; quem é lançado solta `Poeira_De_Colisao_Com_O_Solo_Frente` + `Rochas` ao parar.
- **HUD com as artes do hud_zl3**: placa com o dragão (`fundo_barras`, metade esquerda para herói e direita para inimigo), barras `vida_*` (verde/amarelo/vermelho + rastro `vida_red_*`), `ki_*` sobre `fundo_ki_jogador`, retrato = cabeça do próprio sprite (acompanha a forma, ex.: SSJ), Rage com ícone `Empty`/`Full` pulsando e “SUPREMO PRONTO!”. Com 3 heróis os painéis ficam empilhados em escala 1.05. O painel antigo continua como reserva (`panelSimples`).
- **Piccolo** (Sequência, Makankosappo com o raio espiral `Pt1`/`Pt2` do fx_extra, Rajada Teleguiada) e **Kuririn** (Sequência, Kienzan com o disco `Krillin_1`, Semente dos Deuses que cura 30% do time).
- **Batalha 3 vs 1** `saiyajin_02` (Goku, Piccolo, Kuririn vs Raditz com `ajustes` de vida/ataque por batalha). Ordem de turno por `velocidade` (Kuririn 12, Goku 10, Piccolo 9, Raditz 8). Inimigo escolhe herói ao acaso, com mais chance no mais ferido. Guarda cronometrada vale para qualquer herói.
- **Sparking Combo** Goku + Piccolo (30 KI de cada, `requer.parceiro`): Piccolo dispara o Makankosappo enquanto o Goku solta o Kamehameha.
- Tela inicial com botões para escolher a batalha (`?batalha=` na URL continua tendo prioridade). Teste aceita `--rage 100`.

**Decisões:** retrato pelo sprite em vez de `faces_3v3` (não achei com certeza os rostos de Raditz/Piccolo/Kuririn entre os 45; dá para trocar depois). Kamehameha do Kuririn ficou de fora (o raio é objeto separado ainda não extraído).

**Problemas/observações:** com guardas perfeitas o Raditz da batalha 3v1 ainda causa pouco dano (o jogador automático defende tudo); balancear no Bloco 4. A Rage do inimigo enche e fica parada porque o Raditz não tem supremo. O feixe do Makankosappo passa “por cima” dos aliados que estão na frente (é só visual).

**Próxima sessão:** começar o Bloco 3 (Saibamen, Nappa, Vegeta com Galick Gun; modo história com telas de diálogo; título/menus e salvamento). Se sobrar tempo: supremos de Piccolo/Kuririn/inimigos e destacar no HUD o herói da vez. Testes: `node tools/testes/batalha.js --plano 1,2,4,5,1` e `--batalha saiyajin_02 --plano 1,7,1 --tempo 250` (a 3v1 demora mais de 2 min).

## 11/11/2026 02:30–02:50 — sessão noturna 2 de 4
Os 4 itens principais do Bloco 2 já tinham sido feitos na sessão 1, então esta sessão fechou os subitens que sobraram.

**Feito:**
- **Supremos** (`"supremo": true`, só com a Rage cheia): Piccolo — *Granada de Luz* (`Ultimate_LightGrenade_*`, esfera `Homing_Energy_Blast` grande + `Explosao_Granada2`, sons `piccolo_gkrtkdn_*`); Kuririn — *Onda de Energia Dispersa* (`Ultimate_ScatteringEnergyWave_*`, 8 rajadas caindo do alto + 1 grande que lança, sons `krillin_kksne_*`); Raditz — *Double Sunday* (`UltimateAttack_*`, dois disparos grandes; a IA já usava o supremo quando a Rage enche).
- **Sparking Combos** novos: Piccolo + Kuririn (Makankosappo + Kienzan) e Kuririn + Goku (Kienzan + Kamehameha), 30 KI de cada, poder 3.4 (mais forte que o Kienzan sozinho, para valer o ki dos dois).
- **Golpes extras:** *Hellzone Grenade* (Piccolo, 30 KI: 6 esferas `HellzoneGrenade_InAir` + explosão que fecha o cerco) e *Taiyoken* (Kuririn, 25 KI).
- **Estado atordoado** (motor): passo de roteiro `{"atordoar": N}` deixa o alvo sem as próximas N vezes (`fighter.atordoado`, não acumula). Na vez dele aparece “ATORDOADO!” e só roda o fim de turno (regenera ki).
- **Projétil `deCima`**: a rajada nasce acima do alvo e cai em diagonal (usado na chuva do Kuririn).
- **HUD:** `battle.atual` = quem está escolhendo/agindo; moldura dourada pulsante no painel dele (com 3 heróis) e seta sobre a cabeça enquanto escolhe.

**Menus agora:** Piccolo = Sequência, Makankosappo, Rajada Teleguiada, Hellzone, Sparking c/ Kuririn, Granada de Luz, Carregar Ki. Kuririn = Sequência, Kienzan, Taiyoken, Semente, Sparking c/ Goku, Onda Dispersa, Carregar Ki.

**Observações:** o Sparking Goku + Piccolo continua com poder 2.6 (ficou mais fraco que os novos; revisar no balanceamento). O Taiyoken torna o Raditz bem mais fácil na 3v1; se ficar forte demais, subir o custo ou dar chance de falhar. Os quadros reais do `UltimateAttack` do Raditz não foram conferidos um a um (pode ser que o original seja outro tipo de golpe).

**Testes:** `--plano 1,2,4,5,1` (1v1) termina sem erros; 3v1: `--batalha saiyajin_02 --plano 6,1 --rage 100` (supremo do Kuririn), `--plano 3,1,4,1` (Taiyoken → Raditz perde a vez), `--plano 1,1,4,1` (Hellzone).

**Próxima sessão:** Bloco 3 (Saibamen, Nappa, Vegeta; modo história com diálogos; título/menus e salvamento).


## 11/11/2026 03:30–03:55 — sessão noturna 3 de 4
Nada pela metade da sessão 2. Foco: Bloco 3 inteiro.

**Feito:**
- **Inimigos novos** (`data/characters/`): **Saibaman** (Garras, Cuspe Ácido, Autodestruição quando a vida cai abaixo de 30%: agarra o alvo, explode e sai da luta), **Nappa** (Fúria de Nappa, Tempestade Ardente, Quebra-Braço, supremo Break Cannon) e **Vegeta** (Orgulho Saiyajin, Rajada Contínua, Joelhada Mortal, Galick Ho, supremo Galaxy Breaker). Vozes vnpn/vvgn e sons nappa_*/galickgun_*.
- **Batalhas** `saiyajin_03` (trio vs 3 Saibamen), `saiyajin_04` (trio vs Nappa, vida 3600) e `saiyajin_05` (trio vs Vegeta, vida 4200).
- **Motor:** vários inimigos — o jogador escolhe o alvo num submenu (“Escolha o alvo”, seta vermelha sobre o inimigo marcado) quando o golpe é ofensivo (`FF.Battle.ofensivo`: tem acerto/projétil/objeto/atordoar); painéis dos inimigos empilham como os dos heróis; nomes repetidos ganham sufixo (Saibaman A, B, C). Novo passo de roteiro `{"autoNocaute": true}`. Formas aceitam `animsDerivadas` (monta animações a partir de quadros de outras — o sprite do Saibaman só tem ataques).
- **Modo história** (`data/historia.json`): 4 capítulos (Raditz → Saibamen → Nappa → Vegeta) com diálogos próprios antes e depois de cada luta, retrato desenhado do sprite, efeito de máquina de escrever (toque completa/avança, Esc pula). URL `?historia=N`. Ao vencer, salva o próximo capítulo e mostra “Próximo capítulo”; ao perder, “Tentar de novo”.
- **Tela de título:** Novo Jogo, Continuar (mostra o capítulo salvo), Batalha Livre (todas as 5 batalhas), Opções (volume de música/efeitos/vozes, apagar progresso). Navegação por setas/Enter ou toque.
- **Salvamento:** `FF.Save` em `localStorage` (`finalflash_save_v1`), tudo em try/catch (sem armazenamento o jogo funciona, só não salva).
- **Teste:** sem `--batalha` usa `?batalha=saiyajin_01`; submenu de alvo é respondido sozinho (não gasta o plano); novos `--historia N` (avança os diálogos) e `--hpInimigos N`.

**Testes rodados (todos sem ERROS):** `--plano 1,2,4,5,1`; `--batalha saiyajin_03 --plano 1,2,1,4,1`; `--batalha saiyajin_03 --plano 7,4,7 --hpInimigos 150` (autodestruição); `--batalha saiyajin_04 --plano 1,2,1,4,1 --rage 100`; `--historia 2`. A luta contra o Vegeta (antes com vida 5200) não terminou em 280 s só com a Sequência — baixei para 4200; use `--tempo 300`.

**Observações:** com guarda perfeita automática os inimigos causam pouco dano (balancear no Bloco 4). Os golpes de Nappa/Vegeta não foram conferidos visualmente quadro a quadro (economia de uso). Só existem 2 músicas (tournament_theme e results_victory_theme).

**Próxima sessão:** Bloco 4 — AP e melhorias salvas no `FF.Save`, balanceamento por simulação (as batalhas 04/05 estão longas), responsividade no celular e README.


## 11/11/2026 04:30–04:55 — sessão noturna 4 de 4
Jogo estável no início (1v1 e todas as batalhas novas terminaram sem ERROS). Foco: Bloco 4.

**Feito:**
- **AP e Treinamento** (`FF.Treino`, `js/main.js`): vitória dá 30 + vida inimiga/100 de AP (dobro no modo história; `"ap"` no JSON da batalha sobrescreve). Tela *Treinamento (AP)* no título: Goku/Piccolo/Kuririn × Vida (+8%), Ataque (+6%), Defesa (+10%), Ki/turno (+1), até 5 níveis, custo 40×(nível+1). Salvo em `FF.Save` (`ap`, `treino`). Aplicado em `Battle.addFighter` só para heróis. Tela de fim mostra “+N AP”.
- **Balanceamento por simulação** (sem plano = só Sequência): saiyajin_02 erro 0 → vence (todos > 790 de vida); 0.3 → vence (Piccolo 372); 1 → Piccolo e Kuririn caem, não termina. saiyajin_04 erro 0 → vence; 0.3 → vence (Kuririn 248); 1 → Kuririn cai, Nappa com 487. saiyajin_05 erro 0 → vence (Kuririn 68). Curva boa; só mudei o Sparking Goku+Piccolo 2.6 → 3.4 (igual aos outros).
- **Celular:** aviso “Gire o celular” em retrato com toque; botões maiores (`pointer: coarse`); descrição dos golpes some no toque; altura com `100dvh`.
- README: seções AP/Treinamento e Celular; lista de pendências atualizada.

**Testes (novo código):** `--plano 1,2,4,5,1`; `--batalha saiyajin_03 --plano 1,2,1,4,1`; `--batalha saiyajin_02 --erro 0.3` (sem ERROS; com o tempo padrão de 170 s não chega ao fim rodando em paralelo — use `--tempo 240`); tela de Treinamento testada por script (compra, desconto de AP, salvamento).

**Pendente:** AP para desbloquear golpes; lutas 04/05 longas; testar no celular de verdade; itens antigos do Bloco 2/3 (Kamehameha do Kuririn, Sparking de 3, quadros de Nappa/Vegeta, cenário nos diálogos).

## 2026-11-11 — Cena livre no editor de cenas
- Novo passo de roteiro `cena` (motor em `js/battle/cena.js`): camadas de sprites com âncora (quem solta/alvo/tela), x/y, escala, giro, opacidade, espelhar, fps, início/fim e quadros-chave interpolados; eventos no tempo (sons/vozes, acertos com QTE, tremores, flashes); pode esconder atacante/alvo.
- Editor (`js/ferramentas/editor_cena.js`): paleta com miniaturas de todos os sprites (inclui pacotes 📦 da biblioteca), arrastar na tela, alça/rodinha/+/- para tamanho, setas para ajuste fino, gravar posição por tempo, linha do tempo com ▶.
- Falta: arrastar quadros-chave numa linha do tempo visual; giro pela tela (hoje só pelo campo).

## 2026-11-11 — Habilidades do usuário
- `js/core/habilidades.js` (`FF.Habilidades`): golpes criados no editor salvos no navegador (`ff_habilidades`), por personagem; as equipadas entram como `hab_<id>` no menu de golpes (⭐) em qualquer batalha. Golpe com passos `anim` entra só na forma em que foi criado; só com cena livre, em todas.
- Editor: "⭐ Salvar como habilidade" (nome + custo de ki; atualiza se já for uma habilidade), habilidades no "Abrir golpe existente", rota `?editor=1&hab=<id>`.
- Seleção da Batalha Livre: botão "⭐ Habilidades" (liga/desliga, editar, apagar, criar no editor com os times). Pausa: "⭐ Habilidades" liga/desliga no meio da luta.
- IA: inimigos com `ia` própria (Raditz, Nappa…) não usam habilidades; os de IA automática usam.

## 2026-11-11 — Prévias de sprites no roteiro
- `js/ferramentas/previa.js` (`FF.Previa`): miniatura animada ao lado de cada campo de animação/efeito do roteiro (animação do passo, animação do avançar, efeito visual, projétil, efeito na mão e no alvo); "?" vermelho quando o nome não existe. Botão 🖼 abre seletor em grade com todas as animações (efeitos extras, básicos e pacotes 📦 da biblioteca), filtro e prévia grande animada. O cartão da cena livre mostra as miniaturas das camadas.
- Botão ▶ em cada etapa do roteiro: toca só aquela etapa (sem anúncio nem gasto de ki); se houver "Avançar até o alvo" antes, o lutador já começa perto do alvo.
- Navegador de sons (`FF.Sons` em `js/ferramentas/previa.js`): botão 🎧 em todo campo de som/voz do editor (roteiro, projétil e cena livre). Lista os 638 áudios agrupados (vozes por personagem com tipo dano/golpes/especiais/intro, golpes por personagem, narrador, impactos, energia, outros), filtro, toque para ouvir, ✔ usa um, ＋ junta vários (sorteio), ↑↓ e Enter pelo teclado. Campo de voz abre direto nas vozes do lutador.
- Etapa "Animação do alvo" (`animAlvo` em `js/battle/script.js`): toca animação no inimigo. Nomes genéricos (caido, lancado, dano1/2, guarda, parado, avancar, recuar) servem para qualquer personagem. Opções: empurrao (desliza; espera o deslize sem duracao), fps, duracao, semEsperar (roda junto com a próxima etapa), voltarNormal; eventos de som/voz/efeito/tremer/flash (acertos são ignorados). No fim do golpe o alvo não derrotado volta ao lugar (resetPositions).
- Editor de quadros no visualizador (botão ✂ Editar quadros, também no importador em "Sprites já existentes"): apagar, duplicar, mover/arrastar, duração por quadro, ajuste de posição (origem), fps/repete, inserir quadros de outra animação do mesmo sprite, desfazer, salvar na animação ou como nova, voltar ao original, exportar. Guardado em `FF.Mods` (localStorage) e aplicado ao carregar sprites, então vale em batalhas, editor e prévias.
- Importador de sprites e "Minha biblioteca" removidos a pedido do usuário (vai repensar a implementação). Sprites novos: o usuário manda as imagens na conversa e o Claude grava como sprite fixo (`data/sprites` + `assets/img`). Código antigo no histórico do Git (commit anterior a esta remoção).
- Laboratório de golpes removido a pedido do usuário: tudo novo (e testar golpes existentes) passa a ser no editor de cenas. Menu de título ficou com Instalar, Visualizador e Editor de cenas.
- "Editor de cenas" virou **Editor**. "💾 Salvar no jogo": golpe aberto do jogo substitui o original (↺ Original desfaz); golpe novo vira habilidade. Edições (golpes, habilidades, quadros de sprites) agora em `data/edicoes.js` via `FF.Edicoes`, sincronizadas por commit na API do GitHub com chave por aparelho (painel ☁); sem chave ficam pendentes no aparelho. Dados antigos do localStorage migram para pendentes. Aviso de nova versão também detecta mudança em `data/edicoes.js`.
- Combo Kaioken do Goku (`combo_kaioken`, anims Special_Kaioken_Entrada*): só aparece com o buff Kaioken ativo e substitui a Sequência de Golpes no menu. Novos campos de golpe `mostrar`/`esconder` ({buff, forma}) em `FF.UI.visivel` (menu e IA). Editor: campo "tempo (s)" no efeito visual (`duracao`: repete o efeito por esse tempo).
- Golpe alterado pelo usuário mantém do original os campos que o Editor não mostra (mostrar, esconder, requer, supremo), para não perder regras novas como o esconder do combo durante o Kaioken.
- Buffs com aura e pose: `buffs.<id>.aura` ({fx, escala, dx, dy, em: pés|peito, frente, alpha, fps}) desenhada pelo Fighter enquanto o buff durar, e `buffs.<id>.parado` (pose parada). Kaioken do Goku: aura Efeito3_Loop + Special_Kaioken_Parado. Removida da edição do usuário (data/edicoes.js) a etapa de 50 s que travava o turno.
- Kamehameha Kaioken (`kamehameha_kaioken`, anims Special_20xKaiokenKamehameha_*, voz vgkn214 e sons goku_spkame_charge/fire copiados do APK): só com Kaioken, substitui o Kamehameha no menu. Tirado do combo_kaioken salvo pelo usuário o Kamehameha que ele tinha anexado (combo voltou ao original, removido de data/edicoes.js).
- Anéis de tempo: acerto no quadro 0 disparava antes do anel (onFrame(0) no play). Agora `Animator.play` aceita `hold` e adia os eventos do quadro 0 até a espera acabar; `playAnim` calcula a espera antes de tocar e soma ao `duracao`. Medido: acerto e anel com ≤ 1 quadro de diferença.
- Sincronização: após enviar, o aparelho guarda a versão enviada (`ff_edicoes_ultimo`, campo `rev`) e usa ela até o site publicar — antes, recarregar no 1º minuto mostrava a versão velha ("salvar inconsistente").
- Tela de fim de luta: "Menu principal" sempre visível e "Trocar lutadores" na Batalha Livre (rota `?selecao=1` abre a seleção direto).
- Menu de título refeito no estilo da inspiração do usuário: coluna única de faixas inclinadas roxas com borda dourada, escolhido maior/dourado com ▶ (mouse também seleciona), "⚙ Ferramentas" no canto (Visualizador e Editor) e rodapé de controles. Removido o botão Instalar no celular. Ordem: Continuar, Novo Jogo, Batalha Livre, Treinamento, Opções.
- Tela de título usa a arte enviada pelo usuário (`assets/img/titulo_fundo.jpg`: título 3D FINAL FLASH / SAGA SAIYAJIN, Goku, Vegeta e raios; botões desenhados e barra de baixo da imagem cobertos por painel escuro). h1/h3 e banners do ZL3 escondidos no título; menus começam abaixo do logo.
- Posição de explosões: projétil ganhou `impactoDx/impactoDy` e acerto usa `fx/dx/dy/fxEscala` (dx espelhado pelo lado de quem bate; a explosão final automática segue o mesmo ponto). Editor: campos x/y + 🎯 (alinhador genérico `alinhar({obj,kx,ky,ponto,ver})`) e 👁 na explosão do projétil e na de cada acerto.
- Submenus no padrão novo (arte do título + faixas): Novo Jogo virou escolha de capítulo (liberados até concluidos+1, ✔ nos vencidos), Opções em faixas, Treinamento com cartões e retratos, Batalha Livre com fundo da arte e botões inclinados, fim de luta com a arte e VITÓRIA/DERROTA em letras douradas, pausa no mesmo estilo.
- Menu de golpes da batalha no padrão novo (faixas inclinadas, borda dourada, nomes em caixa alta; supremo laranja e Sparking azul mantidos).
- Genki Dama corrigida: carga usa só Special_EveryoneLendMeYourEnergy 0-9 e segura Ultimate_SuperSpiritBomb 3-7 (braços erguidos) enquanto a bola cresce; arremesso com Ultimate_SuperSpiritBomb 7-10 lançando no quadro 9 (antes usava Special_SpiritBomb, que é um empurrão de energia). Bola desceu (dy -78). Motor: passo de animação aceita `de`/`ate` (trecho de quadros; eventos contam a partir de `de`), com campos no Editor.

## 12/11/2026 00:05–08:40 — Estúdio Final Flash (sessão noturna)
**Feito:**
- `estudio.html` + `js/estudio/*` + `css/estudio*.css`: abas Golpes e cenas, Sprites, Importar, Personagens e Projeto; desfazer/refazer, rascunho automático, ☁ sincronização (mesma chave do Editor). Guia em `docs/ESTUDIO.md`.
- **Motor:** passo `linha` (`js/battle/linha.js`) com trilhas e tempos absolutos (lutador/parceiro/alvo, efeitos, projéteis, camadas, sons, acertos com anéis automáticos, tela com câmera, ações). Conversor de roteiros antigos (tempos conferidos: Kamehameha 2,00 s × 1,92 s, Sequência 3,55 × 3,50). Extensões compatíveis: offsets/escala por passo no Fighter, câmera na Battle, efeitos com giro e de sprites importados, projétil com saída/chegada ajustáveis, trecho `de/ate` também na linha.
- **Edições:** seções `personagens`, `spritesNovos`, `spritesInfo`; imagens importadas no IndexedDB (`FF.ImagensUsr`) e enviadas para `assets/img/usr/`. `loadCharacter`/`loadSprite` trabalham sobre cópias (o original do JSON fica intacto). Batalha Livre lista personagens criados.
- Menu ⚙ Ferramentas ganhou "Estúdio"; visualizador e `sw.js` (cache v2) também.
- Testes: `tools/testes/estudio.js` (habilidade do zero com efeito arrastado no palco, projétil, acerto, reação, som → salva → usa na Batalha Livre; golpe existente editado → muda na batalha), `tools/testes/codecs.js` e `codecs_navegador.js` (ZIP, GIF, APNG, imagem), `tools/testes/estudio_importar.js`.

**Decisões:** o Estúdio salva golpes como `roteiro: [{linha}]`; golpes antigos continuam como estavam até serem salvos no Estúdio. Prévia determinística: a batalha é recriada e simulada em passos de 1/60 s até o instante do cursor (sorteios com semente, sem som); tocar segue em tempo real com som.

**Pendente:** aba de batalhas/estágios; IA por forma; edição de pixels; Editor antigo não edita golpes `linha`; ver lista em `docs/ESTUDIO.md`.
- Estúdio: avisos de "mudanças não salvas" agora têm 3 opções (💾 Salvar e trocar · Trocar sem salvar · Ficar), em Golpes, Sprites e nos botões de testar; todos os confirm() do navegador viraram janelas próprias (`FF.Estudio.escolha`/`confirmar`, botão "Não" em vez de "Cancelar").
- Estúdio/Sprites: apagar animações (🗑 no topo e em cada linha). Criada pelo usuário → some (`FF.Mods.restaurar`); de sprite importado → sai de `spritesNovos[id].anims`; do jogo original → `sprites[id][anim] = {"apagada": true}` (`FF.Mods.apagar`, aplicado em `Mods.aplicar`), listada em "Apagadas" com "Trazer de volta". O aviso lista os golpes que usam a animação. Avisos do Estúdio foram para baixo da tela.

## 12/11/2026 — Importar dentro da aba Sprites
**Pedido:** importação direto no menu de Sprites (escolher imagens do computador, exportar a sheet, montar animações, apagar sprites, mudar tamanho).

**Feito:**
- A aba **Importar** saiu do topo: o importador (`js/estudio/importar.js`, agora `FF.EstudioImportar.montar/abrir`) abre por cima da aba Sprites com **📂 Importar**, ao **soltar arquivos** na aba ou **colar** (Ctrl+V). Destino: sprite novo ou **animação de qualquer sprite** (do jogo também). Ao salvar, fecha e abre o sprite/animação na aba Sprites. `?aba=importar` antigo cai na aba Sprites com o importador aberto.
- **Imagens do computador direto na animação** (`js/estudio/sprites_arq.js`, `FF.EstudioArq`): “📂 Do computador” na tira e em “＋ Inserir quadros…”, e “＋ Nova → 📂 Do computador…”. Janela com prévia: fundo automático/remover/manter, cortar bordas, origem pés/centro, escala, separar sprite sheet. As imagens vão para um **atlas extra** (`assets/img/usr/<id>__<marca>.png`): sprite importado → `spritesNovos[id].atlases`; sprite do jogo → `spritesInfo[id].atlas` (somado em `FF.Assets.loadSprite`, campo `_atlasBase`).
- **Tamanho:** grupo “📐 Tamanho e sprite” aberto por padrão: escala no jogo + **Redimensionar pixels** (todos/escolhidos, 25–400%, origem e disparo acompanham). Escala grava só `spritesInfo[id].escala` (antes sobrescrevia o objeto inteiro).
- **Sprites importados:** 📥 na lista, 🗑 para apagar o sprite, **Aa** renomear animação, **🧹 Juntar imagens** (atlas extras → 1). Animações de sprite importado agora salvam direto em `spritesNovos[id].anims` (antes iam para `sprites[id]` como “alteração”).
- **Bug corrigido:** o sprite `bills_20261112t114850z_1_001` ficou sem animações porque “Salvar como nova” (Parado2) ia para `sprites[...]` e a checagem de “última animação” só contava as do sprite importado; apagando Parado e depois Parado2 sobrou um sprite vazio. Agora não deixa apagar a última (oferece apagar o sprite) e um sprite vazio mostra “Trazer do computador / Nova vazia / Apagar sprite”. O Parado (78 quadros) dele ainda está no histórico do Git (commit 2c60b7b) se o usuário quiser de volta.
- **Exportar sprite inteiro** (todas as animações numa sheet PNG + JSON, .zip).
- Projeto: `spritesInfo` com atlas extras só deixa voltar a escala (as imagens ficam porque animações usam).
- `sw.js` cache v3 (arquivo novo).

**Testes:** `tools/testes/estudio_importar.js` (adaptado ao fluxo novo, 38 verificações), `tools/testes/estudio_sprites.js` (novo: folha de fundo branco → animação nova no gokubase com atlas extra; PNGs soltos no meio da animação de um sprite importado; desfazer; redimensionar 200%; juntar imagens; exportar sprite inteiro; última animação; sprite vazio; soltar arquivo), `estudio.js`, `codecs.js`, `batalha.js --plano 1,2,4,5,1`.

**Pendente:** “juntar imagens” para sprites do jogo; renomear não atualiza golpes que usam o nome antigo.

## 12/11/2026 — Bills no jogo; Estúdio sem importar/exportar
**Pedido:** o importador no Estúdio “não tá dando certo”: o usuário passa a mandar os sprites na conversa e o Claude monta personagem e golpes; a aba Sprites fica só para editar; tirar as funções de exportação.

**Feito:**
- Estúdio: removidos importador (`js/estudio/importar.js`, `css/estudio_importar.css`, teste `estudio_importar.js`) e exportações da aba Sprites (sheet/GIF/WebM/PNG/JSON, sprite inteiro), “📂 Do computador”, soltar/colar arquivos. Ficou: editar quadros, nova/renomear/apagar animação, redimensionar, escala, juntar imagens e apagar sprite (importados antigos). `sw.js` v4.
- **Ferramenta nova** `tools/importar_sprites.py` + receita `tools/receitas/<id>.json`: imagens soltas (pasta ou ZIP) → atlas + `data/sprites/<id>.json` (fundo da borda transparente, recorte, origem nos pés alinhada pelo centro da cabeça, `origem: centro` para efeitos, ponto de disparo automático).
- **Bills** (zip do usuário, sprites de MV95): sprite `bills` com 44 animações (77 imagens, atlas 1017×213) e personagem `bills` (HP 1900, atq 125, def 70, IA automática): Golpes Divinos (soco, chute, cauda, golpe forte), Rajada de Ki (2 rajadas amarelas), Esferas Divinas (3 faíscas roxas girando em arco), Carregar Ki (aura do próprio sprite), supremo **Esfera da Destruição** (ergue o dedo, esfera cresce acima da cabeça, aponta e arremessa; explosão do pacote + Explosao15). Retrato/banner gerados (`gerar_retrato.py` ganhou `--topo`, `--banner-dy`, `--centrar-cabeca`). Sem sons próprios (os `bills_*.ogg` do ZL3 não estão no repositório; usei sons genéricos).
- Motor: `Battle.fxSet` também procura o efeito nos sprites carregados (efeitos que vêm no sprite do lutador).
- Testado: batalha temporária Bills × Raditz (`--plano 5,2,3,1,4,3,2,1 --rage 100`, luta terminou, sem erros; fotos conferidas), `tools/testes/estudio_sprites.js` (reescrito), `estudio.js`, `batalha.js --plano 1,2,4,5,1`.

**Observação:** nas edições do usuário, o sprite `cenarios_preview` tem a animação original `cenarios` apagada e duas animações de teste (`bills`, `billsparadao`) com atlas extra — sobra das tentativas no importador. Perguntar se pode limpar/restaurar.

## 12/11/2026 — Editor de cenas removido; melhorias no Estúdio
**Pedido:** tirar o Editor (o Estúdio já faz tudo) e ver o que melhorar no Estúdio.

**Feito:**
- Removidos `js/ferramentas/editor.js`, `editor_cena.js`, `previa.js` (≈2.200 linhas). Menu ⚙ Ferramentas sem "Editor"; endereços antigos `index.html?editor=1…` redirecionam para `estudio.html?aba=golpes` (com `&hab=` quando havia). Batalha Livre → Habilidades: "＋ Criar no Estúdio" abre `estudio.html?aba=golpes&novo=1&personagem=<1º herói>&alvo=<1º inimigo>`; ✏ abre a habilidade no Estúdio. Visualizador: link "Editor" e "➕ Enviar para o editor" (e os ➕ dos sons) saíram; novo "🎬 Editar no Estúdio" abre a animação na aba Sprites. Textos de mensagens/comentários "Editor" → "Estúdio" (inclusive a mensagem dos commits do ☁). `sw.js` v5. README, ESTUDIO.md e CLAUDE.md atualizados (links do fim de cada pedido agora: jogo, visualizador, Estúdio).
- **Estúdio — bug:** abrir a aba Golpes com um personagem sem "kamehameha" (ex.: Bills) deixava tudo vazio ("Golpe não encontrado"). Agora abre o primeiro golpe da forma (`abrirPrimeiro`). URL aceita `personagem`, `alvo` e `novo=1`.
- **Estúdio — melhorias:** lista de golpes mostra "fúria" nos supremos e "grátis"/vazio em vez de "0 ki"; ações da trilha Ações com campos próprios (ki, buff, tirar buff, forma, atordoar, curar, **criar objeto** com tamanho inicial/final/tempo/posição e lista de desenhos, **lançar objeto** com tempo/tremor/flash/som e resumo dos acertos); Personagens → Formas ganhou **Pose de vitória** visual (passos com animação, duração, voz/som, ↑, ✕, ＋ Passo, ▶ Ver) — antes só em JSON; linha do tempo com **▤ Compacto** (trilhas de 20 px, lembrado no aparelho).
- Testes: `tools/testes/estudio_melhorias.js` (novo), `estudio.js`, `estudio_sprites.js`, `batalha.js --plano 1,2,4,5,1`.

**Ideias que ficaram para depois (não feitas):** aba de batalhas/estágios; IA por forma e `reverter` com campos; prévia de Personagens com som; inserir quadros de outro sprite na aba Sprites; renomear animação atualizando os golpes que usam o nome.

## 12/11/2026 — Miniaturas animadas nos efeitos; visualizador removido
- Estúdio: todo campo de animação/efeito (projétil, efeito na mão, explosão, efeito visual, explosão do acerto, animação do lutador e da camada) ganhou **miniatura animada** ao lado (`FF.Estudio.miniAnim` + `setDoEfeito` em `nucleo.js`: um laço só, respeita fps e duração de cada quadro, "?" vermelho se o nome não existe). Clicar na miniatura abre o seletor. Nos seletores, o cartão anima com o mouse em cima. O seletor de efeitos mostra primeiro os efeitos do próprio lutador (ex.: `Bills_*`), que antes nem apareciam.
- **Visualizador removido** (a aba Sprites e o 🎧 do Estúdio cobrem tudo): `js/ferramentas/visualizador.js` e `css/ferramentas.css` apagados; `visualizador.html` virou um redirecionamento para `estudio.html?aba=sprites` (mantém `sprite`/`anim`). Tela de título: o botão do canto agora é **⚙ Estúdio** e abre direto (o submenu Ferramentas ficaria com um item só). `sw.js` v6. Links do fim de cada pedido: jogo e Estúdio.
- Testes: `estudio_melhorias.js` (redirecionamento, menu, miniaturas, seletor), `estudio.js`, `estudio_sprites.js`, `batalha.js --plano 1,2,4,5,1`.

## 12/11/2026 — Retrato e banner do Bills com a arte do usuário
- `tools/retrato_de_imagem.py` (novo): arte → rosto (80×112, usado na seleção e no HUD/faixa de turnos) e banner (268×326 no recorte inclinado do molde 41, com contorno). Remonta `assets/img/retratos_extra.png` trocando os quadros antigos do personagem (Bills continua nos quadros 47/45; Saibaman intacto). Arte guardada em `tools/receitas/arte/bills.png`; caixas usadas: `--rosto 255,170,705,800 --banner 275,140,745,712`.
- Conferido na Batalha Livre (grade, cartão do time) e no HUD da batalha.

## 12/11/2026 — HUD novo (arte do usuário)
- `tools/hud_moderno.py` + arte em `tools/receitas/arte/hud.png` → `assets/img/hud_moderno.png`: moldura com retrato, vida, ki, nome, KI e rage apagados (fundo escuro em volta vira transparente pelo contorno `CONTORNO`), mais uma camada com os cantos ciano da janela do retrato (desenhada por cima do rosto).
- `FF.HUD.panelModerno` (`js/battle/hud.js`): retrato na janela (com cantos por cima), vida em paralelogramo com rastro vermelho e cor por faixa (verde/amarelo/laranja), número "atual / máx", ki em 7 gomos inclinados (último parcial), NOME em itálico (amarelo transformado), "KI n", RAGE em 5 gomos + ícone do sol apagado até encher e pulsando cheio, "SUPREMO PRONTO!" e buffs embaixo. Inimigo espelhado. 1×1: 400 px de largura; 3×3: 288 px empilhados (destaque dourado acompanha). A imagem é carregada em `FF.start` (main.js); sem ela, volta ao HUD do ZL3.
- Conferido em 1×1 (Goku × Raditz, com Rage cheia) e 3×3 (Goku/Piccolo/Bills × Raditz/Nappa/Vegeta).

## 12/11/2026 — Explosões do impacto na trilha Efeitos
- Estúdio (`golpes.js`): ao abrir um golpe, as explosões de `lancarObjeto.impacto` viram clipes `efeito` na trilha Efeitos (`em: alvo`, ou `alvoPes` se `chao`), com `prende: <id do clipe que lança>` e `extra` (ajuste em s); `impacto` fica `[]`. `sincronizarPresos()` (em cada mudança) recoloca os presos em `início do lançamento + tempo até chegar + extra`; arrastar o próprio efeito atualiza o `extra`; apagar o lançamento solta os efeitos. No jogo são efeitos comuns (o motor ignora `prende/extra`).
- Props: efeito preso mostra 🔗 com "Ir para o lançamento"/"Soltar"; o Lançar objeto lista as explosões presas (miniatura animada + Editar) e tem "＋ Explosão no impacto".
- Linha do tempo: linha tracejada ciano do lançamento até cada explosão presa; explosões de projéteis/acertos aparecem como marca tracejada laranja na trilha Efeitos (clique abre o clipe dono).
- Teste: `estudio_melhorias.js` (extração, acompanhar o lançamento, ajuste, lista, marcas).

## 12/11/2026 — Linha do tempo em camadas
- `linha_ui.js`: `calcularLayout()` distribui os clipes de cada trilha em camadas (o primeiro que não se sobrepõe fica em cima; os outros descem), como num editor de vídeo. Clipes instantâneos (som, acerto…) ocupam a largura do nome; clipes encostados ficam na mesma linha; as marcas das explosões de projéteis/acertos também entram nas camadas da trilha Efeitos. A trilha cresce (nome à esquerda acompanha); desenho, clique (`achar`), linhas dos efeitos presos e marcas usam `yDe(c, tr)`. É só visual (nada muda no golpe salvo).
- Teste em `estudio_melhorias.js` (3 explosões da Genki Dama em 3 camadas; clique na 2ª camada acha o clipe).
- Música do menu: `assets/audio/menu_chala.ogg` (arquivo enviado pelo usuário, convertido de MP3 para OGG, 2,6 MB). `FF.Audio.musicaMenu()` (nome em `FF.Audio.MENU`) toca no 1º toque da tela de título e na volta direta para a seleção; continua nos submenus e na Batalha Livre e é trocada pela música da luta. `FF.Audio.music` não reinicia a mesma música e, se o navegador bloquear o som, tenta de novo no primeiro toque/tecla.
- Música do menu também na tela "Toque ou aperte Enter": tenta tocar ao abrir a página; se o navegador bloquear som antes de um gesto, começa no primeiro toque/tecla (sem reiniciar nem tocar em dobro).

- Nome do jogo: **Project Final Flash** (arte do título editada: "PROJECT" acima do logo e "SAGA SAIYAJIN" removido; título da página e manifest). Novo Jogo agora escolhe a saga primeiro (`FF.NovoJogo.SAGAS`: Saga Saiyajin + 3 vagas "🚧 Em produção"); dentro da saga, os capítulos, e "Voltar" volta para as sagas.

- Kuririn ganhou **Kamehameha** (30 KI, poder 2,6; 2º no menu): roteiro em linha do tempo com as animações Special_Kamehameha_Chao_Pt1–Final do próprio sprite (o raio já vem desenhado nos quadros — a nota antiga de que precisava extrair o objeto estava errada), carga de 1,5 s, som krillin_kmhm_charge, voz vkrn134 (palpite pelo número, igual ao vgkn134 do Goku; troque no Estúdio se não for), 3 acertos de energia (o último lança).

- Kamehameha do Kuririn: o raio agora atravessa a tela. Duas camadas `Kamehameha_Raio_Extensao` (anim nova no sprite krillin, recorte do corpo do raio dos quadros Pt5) continuam o feixe depois do fim do quadro e somem no começo do Final. Camadas aceitam `px: "sprite"` (x/y em pixels do sprite × escala da batalha, para alinhar com o lutador em 1×1 e 3×3); campo "Unidade X/Y" no Estúdio.

- Onda de Energia Dispersa (supremo do Kuririn) refeita como na ilustração do usuário: rajadas Krillin_2 sobem em arcos da mão até o céu acima do alvo, explodem e viram uma chuva de 10 raios (EnergyWave_Effect1, impacto EnergyWave_Effect2) + 1 rajada grande final que lança. Motor: projétil aceita `deAlvo` (saída a partir do peito do alvo) e `semAcerto` (só visual, sem dano/anel).

- Estúdio: seletor de sprites global (`js/estudio/seletor.js`, `FF.Estudio.escolherSprite`): todas as animações de todos os sprites (efeitos, lutadores, importados) para qualquer personagem, com lista de fontes (Efeitos, Tudo, cada sprite) e busca em tudo. Usado no efeito, projétil/explosões, camada e na animação do lutador. Animação emprestada: clipe `anim` com `sprite` faz o lutador usar a animação de outro sprite (motor troca o desenho e devolve no próximo clipe/fim). Golpes salvos no Estúdio guardam `spritesUsados` e o jogo (`FF.start`) carrega esses sprites antes da luta.

- Estúdio/Sprites: modo **✂ Cortar** — arrastar um retângulo no palco (vale para os quadros escolhidos, que aparecem sobrepostos) e "Criar animação nova" só com aquele pedaço (ex.: o raio do Break Cannon sem o Nappa), com nova origem no centro, na borda esquerda (raio saindo da mão) ou mantida; ou "Cortar aqui mesmo". Só muda as caixas dos quadros no atlas (não mexe nos pixels). Teste: `tools/testes/estudio_corte.js`.


## 12/11/2026 — Acervo de sprites (extração de tudo)
**Pedido:** extrair todas as sprites possíveis e deixar disponíveis no Estúdio (aba Sprites e seletor das cenas/golpes), sem criar personagem nem habilidade. Depois: "pode incluir todas as pastas".

**Feito:**
- **Z Legends 3 inteiro:** `tools/extrair_acervo.py` lê o `data.js` e gera 326 sprites (53 personagens com as versões inimigo+jogador juntas, 86 efeitos, 24 cenários por cenário, 97 de interface, 66 cutscenes por luta/personagem; ~9.800 animações). Objetos invisíveis (caixas de colisão, câmera) ficaram de fora.
- **Twiss Dragno** (GameMaker, `game.droid`): 49 sprites (45 lutadores + habilidades, efeitos, cenários, interface). Nomes dos lutadores são palpites pela abreviação (código entre parênteses).
- Acervo fora do bundle (bundle cresceu só ~20 KB): `FF.Assets.loadSprite` carrega `data/acervo/<id>.js` por `<script>` (funciona em file://). Pedidos simultâneos do mesmo sprite agora compartilham o carregamento (vale para todos os sprites).
- Estúdio: seletor de sprites com categorias do acervo (abre/fecha), "Efeitos (todos)" inclui os efeitos do acervo, busca nos nomes de animação sem baixar imagens, miniaturas só quando aparecem na tela. Aba Sprites agrupada (Do jogo + categorias). Forma de personagem aceita sprites de tipo "personagens" de qualquer fonte.
- `tools/extrair_jogos.py` pronto para Construct 3 (Mini Champion, Super Pixel Warriors, Ultimate Heroes), GDevelop (Super Warriors Z), Unity 2017–2021 sem compressão (Drag Warriors testado com uma textura) e pastas de PNG (pasta Assets).
- Teste novo `tools/testes/acervo.js`. Observação: `estudio_melhorias.js` já falhava em "seletor de efeito mostra os do Bills primeiro" antes desta sessão (conferido no código anterior).

**Falta:** os outros jogos e a pasta Assets. Têm milhares de arquivos; pedi ao usuário um .zip por pasta em `T:\Project Final Flash Sprites` para trazer de uma vez. Unity: animações originais (AnimationClip) não são lidas — cada textura vira "Todos" + grupos por nome; texturas comprimidas (ETC/ASTC) não são decodificadas.

## 13/11/2026 — Acervo completo + animações nomeadas nas pastas de fãs
**Pedido:** incluir todas as pastas de `T:\Project Final Flash Sprites` no acervo e, nos "Assets (Sprites Soltos)", separar as animações por função (parado, golpes, poderes…), pasta por pasta.

**Feito:**
- Acervo completo: 11.002 sprites de 11 fontes (Z Legends 3, Twiss, Mini Champion, Super Pixel Warriors, Ultimate Heroes, Super Warriors Z, Drag Warriors, Power Warrior, Legendary Warrior, DLZ, Assets). Leitores novos: Unity (UnityFS LZ4/LZMA, ETC1/ETC2/DXT em `tools/etc.py`), .7z (`tools/sete_zip.py`).
- As 136 pastas de sprites de fãs (`ast_*`) ganharam animações com nome (Parado, Avanco, Rastro_Dash, Rastro_Teleporte, Golpes/Combo, Corte, Dano, Lancado, Caido, Carregar_Ki, Disparo, Projetil_Ki, Kamehameha, Transformacao, Aura, efeitos próprios de cada personagem, Retrato, Separador…). Receitas em `tools/receitas/acervo/`, aplicadas por `tools/aplicar_receitas_acervo.py`; "Todos" continua lá com todos os quadros. Leitura feita olhando a folha numerada de cada pasta: os nomes são uma interpretação e podem ser corrigidos no Estúdio ou na receita.
- As pastas "Assets Separados" já vinham com nomes do jogo original (Attack1, Skill2, Explosion…) e ficaram como estão.

**Falta:** nada do pedido. Possíveis ajustes finos de fps/loop/nomes conforme o usuário for usando.


## 13/11/2026 — Correção: explosão escolhida no seletor saía diferente no alvo
- Causa: nos campos "Explosão" do acerto, "Explosão" do projétil (impacto) e "Efeito na mão" (disparo), o Estúdio guardava só o nome da animação e jogava fora o sprite de onde ela veio. Na luta, o motor procurava qualquer sprite carregado com aquele nome (ex.: "Default") e pegava outro.
- Agora: o acerto usa `sprite`, o projétil guarda `impactoSprite` e `disparoSprite`; `FF.Battle.spawnFx` recebe o sprite certo e `FF.Linha.spritesUsados` também conta esses campos (inclusive dentro de `acerto`, `acertos` e `impacto[]`), para o sprite ser carregado antes da luta. Golpes já salvos com o problema precisam ter a explosão escolhida de novo.

## 13/11/2026 — Acervo por tipo + efeito que acompanha o lutador
- Estúdio: cada jogo do acervo (Drag Warriors, Power Warrior…) agora abre em subgrupos 🥋 Personagens / ✺ Efeitos / 🏞 Cenários / 🖥 Interface e outros, no seletor de sprites (com "☰ Todos: efeitos" etc.; fonte `cat:<jogo>:<tipo>`) e na aba Sprites.
- `tools/reclassificar_acervo.py`: corrigiu 268 tipos pelo nome (pacotes de efeito grandes que tinham virado "cenários" pelo tamanho; texturas internas do Unity como LDR_*, toggle, slider, SearchTex foram para "interface").
- Efeito na linha do tempo ganhou "Acompanha o lutador" (`seguir: true`): o efeito anda junto com o lutador em que está preso (ex.: aura durante o "→ até o alvo").
- Linha do tempo: **guias de alinhamento** ao arrastar/esticar um clipe (`alinhamentos()` em `linha_ui.js`): linha ciano tracejada onde o início ou o fim bate exatamente com o início/fim de outro clipe (losango), um quadro de animação (traço), o cursor ou o fim do golpe, com o tempo numa etiqueta na régua; some ao soltar. Ímã corrigido: um encaixe de verdade (clipe/quadro/cursor) pelo início ou pelo fim agora ganha da grade de 1/60 s (antes o fim podia "grudar" na grade e desalinhar o início por alguns ms). Teste em `estudio_melhorias.js`.

## 13/11/2026 — Cena de KO editável + crítico só ao acertar
- **Cena de KO** (`js/battle/ko.js`): o que era fixo no motor (lançado → caído, Explosao11, flash, tremor, sons blow_down/explosão, voz de lançado) virou uma linha do tempo. Padrão do jogo em `FF.KO.PADRAO`; no Estúdio (aba Golpes → "💀 Cena de KO") dá para editar a padrão de todos e criar a própria de cada personagem (o personagem derrotado é o Alvo do palco). Salva em `data/edicoes.js` → `ko[id|padrao]`; "↺ Original" volta. O golpe espera a cena terminar antes de seguir.
- Motor: `FF.Linha.iniciar` com `{ko: true}` (alvo nocauteado anima; ao terminar só mexe nele; acertos ignorados). Clipe de voz com `vozTipo`/`quem` ("Voz do personagem": dano/lançado de quem solta ou do alvo).
- Correção: um golpe defendido que zerava a vida deixava o lutador de pé com 0 de vida (a luta não acabava). Agora ele cai.
- Anel de crítico sem o texto "CRÍTICO" em cima (aparecia o tempo todo, e duplicado quando havia dois anéis); "CRÍTICO!" só aparece quando o jogador acerta. O anel de guarda continua com "GUARDA".
- Teleporte/movimento "qualquer lugar da tela" (`para: "x"` agora com `y` = altura em relação ao chão, negativo = no ar): no Estúdio aparece uma alça verde com a silhueta do lutador no destino, arrastável no palco; campos "X na tela" e "Altura (Y)". O lutador volta ao chão no fim da linha (`encerrar`).
- Projétil: clicar no projétil voando no palco seleciona o clipe e arrastar move só o desenho (`spriteDx`/`spriteDy`, alça roxa com a caixa do quadro); opção "Centralizar o desenho no caminho" (`centro`) para sprites cuja origem fica num canto (comum no acervo). Motor: `desvioProjetil`/`caixaProjetil` em `battle.js`; o projétil guarda `clipe` (id do clipe).
- Palco do Estúdio: ao arrastar qualquer alça (saída/chegada do projétil, desenho, efeito, acerto, lutador, destino do teleporte, camada) ela encaixa na mesma linha horizontal/vertical das outras alças do clipe (prioridade) e da mão, peito e pés dos lutadores, com guia ciano e o nome do ponto; Shift trava o eixo (guia amarela); Alt solta. `pontosRef`/`alinharPalco` em `golpes.js`.
- Projétil com as mesmas alças dos efeitos no palco (com ele voando): branca = mover o desenho, amarela = tamanho (`escala`), azul = giro (`rot`, gira em volta do meio do quadro); roda do mouse = tamanho.
- **Cor do projétil** (`cor` = matiz 0–359, `corForca`): círculo cromático no Estúdio com os nomes das cores escritos em volta e no centro (o usuário é daltônico), 8 botões com o nome da cor, ajuste fino em graus e intensidade. Motor: `FF.Battle.filtroCor` → `ctx.filter` (grayscale+sepia+saturate+hue-rotate, base 38°), aplicado ao projétil e ao rastro.
- IA e ⭐ habilidades: inimigos com IA de lista fixa (Raditz, Nappa, Vegeta, Saibaman) agora também sorteiam as habilidades equipadas que não estão na lista, com o peso automático (`FF.AI.choose`). Estúdio → Personagens → IA: o seletor de golpes das regras lista as ⭐ habilidades do personagem (`golpesDisp(true)`), para dar peso/condição próprios.
- Lutador (clipe de animação) com as mesmas alças dos efeitos no palco: branca = mover, amarela = tamanho, azul = giro (`rot` no clipe → `Fighter.rotExtra`, gira em volta do meio do corpo; volta a 0 no fim da linha). Campo "Giro (°)" em Posição e aparência. Arrastar/girar o alvo agora respeita o lado dele.
- Correção: a IA podia sortear um golpe supremo (ex.: ⭐ habilidade supremo colocada numa regra) sem a Fúria cheia. `FF.AI.choose` agora ignora supremos (eles só saem pelo caminho da Fúria cheia em `battle.turn`). Estúdio → IA avisa que o peso não vale para supremos e tira eles do cálculo de chance.
- Música da seleção da Batalha Livre: `assets/audio/selecao_chala.ogg` (arquivo enviado pelo usuário, "Cha-la Head-Cha-La Prologue", convertido de MP3, 63 s em loop). `FF.Audio.musicaSelecao()` toca ao abrir a seleção (`FF.Selecao.abrir`); ao sair para os menus (`fechar`) volta a música do menu; a luta troca pela música dela.
- **Favoritos** (`js/core/favoritos.js`, `FF.Favoritos`; `data/edicoes.js` → `favoritos["sprite"|"sprite#anim"] = tipo`): ☆ em cada cartão (animação) do seletor de sprites, em cada sprite da lista do seletor e da aba Sprites → menu Efeito / Personagem / Cenário / Interface (ou tirar). Seletor ganhou "⭐ Meus favoritos" com uma fonte por tipo (`fav:<tipo>`); aba Sprites, grupos "⭐ … favoritos" no topo. O tipo escolhido para um sprite inteiro do acervo vira o tipo dele (`FF.Assets.tipoSprite`), e "Efeitos (todos)" respeita o que o usuário marcou. Envio ao GitHub agrupado (`FF.Edicoes.setDepois`, 4 s).

## 13/11/2026 — Acervo de sons + aba Favoritos
- `tools/extrair_sons.py` + `tools/fsb.py`: 992 sons de 10 jogos convertidos para OGG em `assets/audio/acervo/` (136 MB; músicas > 30 s em qualidade menor). Super Warriors Z 628, Power Warrior 86, Legend Warrior 64, Ultimate Heroes 58, Mini Champion 35, Super Pixel Warriors 33, Assets 27, Dragon Legend Z 26, Twiss 18, Drag Warriors 17. FSB5 do Unity: PCM/IMA ADPCM viram WAV; Vorbis é remontado em OGG com o setup achado codificando com o libvorbis (CRC32 bate); 75 sons Vorbis usam setups do FMOD que o libvorbis não gera (6 CRCs) e ficaram de fora (a maioria da pasta "Sons_fsb" dos Assets e do Drag Warriors). Nomes dos AudioClip do Unity lidos dos SerializedFile ao lado do .resource (Legend Warrior fica com nomes genéricos).
- Seletor de sons 🎧 refeito: coluna com Todos / ⭐ Meus favoritos por categoria / cada jogo; chips de categoria automática pelo nome (explosões, golpes, ki, auras, vozes, movimentos, músicas, interface, outros); ▶/■ para ouvir; ☆ para favoritar.
- Aba **⭐ Favoritos** no Estúdio: sprites (💥 Explosões, ✺ Efeitos, 🥋 Personagens, 🏞 Cenários, 🖥 Interface — "Explosão" entrou nos favoritos de sprite e conta como efeito) e sons (por categoria), com miniatura/ouvir, mudar categoria, tirar, abrir o sprite na aba Sprites e copiar o nome do som.
- Linha do tempo: **Shift+clique** junta/tira clipes de uma seleção múltipla (`host.multi`, contorno branco em todos); arrastar qualquer um move todos o mesmo tanto (o ímã e as guias usam o clipe arrastado e ignoram os outros do grupo; ninguém passa do zero); Del apaga todos; clicar sem Shift fora do grupo ou numa trilha vazia limpa.
- Sons repetidos entre jogos removidos (28: mesmo nome e duração ou mesmo áudio decodificado; fica a cópia do 1º jogo) → 964 sons.
- **Importar sons** (`js/core/sons_usr.js`, `FF.SonsUsr`): botão "📥 Importar som" no seletor 🎧 (.mp3/.ogg/.wav/.m4a, até 15 MB); o arquivo vai para `assets/audio/usr/<nome>.<ext>` pelo mesmo caminho das imagens importadas (IndexedDB + envio pela API) e o id é `usr/<nome>.<ext>` (`FF.Audio.url` aceita ids com extensão e usa a cópia local enquanto não sobe; `FF.Audio.prepararLocais` no jogo e no Estúdio). Lista "📥 Meus sons".
- **Renomear e excluir sons** (qualquer um, do jogo, do acervo ou importado): ✏ no seletor (nome só de exibição, em `edicoes.sons[id].nome`) e 🗑 (vai para a "🗑 Lixeira", com Restaurar; golpes que já usam continuam tocando).
- **Seletor de sprites**: ✏ renomear sprite (`spritesInfo[id].nome` → `FF.Assets.nomeSprite`), 🗑 excluir sprite do acervo das listas (`spritesInfo[id].oculto`, `listaSprites()` esconde) e 🗑 em cada cartão para excluir a animação (`FF.Mods.apagar`); fonte "🗑 Lixeira" com Restaurar.
- Testes `estudio_melhorias.js` que dependem do Genki Dama original do Goku ("mover o lançamento…", "efeitos ao mesmo tempo…") falham porque o usuário editou o golpe (data/edicoes.js); não é defeito.
- Renomear animações (nome de exibição): ✏ em cada cartão do seletor de sprites (`spritesInfo[id].nomesAnims[anim]`, `FF.Assets.nomeAnim`, `FF.Estudio.renomearAnim`); duplo clique no nome do sprite embaixo do cartão renomeia o sprite. Aparece também na aba Sprites e na aba Favoritos; a busca acha pelo nome novo. O nome de verdade (usado nos golpes) não muda.
- Movimento (➡ Mover) ganhou **Arco (px)** (curva para cima no meio do caminho), **Girar (voltas)** e "Ficar girado no fim"; com "qualquer lugar da tela" o palco desenha o caminho com o arco até a silhueta. Serve para arremessar o alvo (trilha Alvo → Mover → ponto no ar, animação "lancado").
- Movimento/teleporte: campo Animação ganhou miniatura e 🖼 (seletor com as animações do próprio lutador da trilha).
- Movimento/teleporte para um ponto da tela: a silhueta no palco ganhou alças de tamanho (amarela, `escala`) e giro (azul, `rot`), aplicados na chegada (no Mover, mudam aos poucos durante o caminho); campos 'Tamanho/Giro na chegada'; roda do mouse = tamanho.
- Giro do lutador agora é em volta do meio do desenho do quadro atual (antes: ponto fixo a 30 px dos pés, que deixava desenhos deitados girados flutuando). Altura (Y) do movimento/teleporte aceita positivo até +200 (encostar no chão); a silhueta do destino usa o último quadro da animação do movimento.
- Camadas de desenho: efeito, projétil e camada livre têm 'Atrás dos lutadores' (`atras`); o clipe de animação tem 'Camada' (`camada`: frente/atrás dos outros lutadores → `Fighter.camadaExtra`). `Battle.draw`: cenário → coisas de trás → lutadores → coisas da frente.
- Teleporte: zera giro/tamanho/deslocamento que vieram de um movimento anterior (some e reaparece em pé; Tamanho/Giro na chegada valem ao reaparecer) e volta à pose parada quando a animação de teleporte acaba.
- Linha do tempo: duplo clique num clipe abre o seletor do que ele toca (`trocarConteudo` em golpes.js): som/voz → 🎧, efeito/projétil/acerto → seletor de efeito, animação → seletor de sprites, movimento/teleporte → animações do lutador, camada → sprite. Duplo clique em espaço vazio continua criando clipe.
- Seletores de sons e de sprites: '⭐ Meus favoritos' virou um item clicável (fonte `fav`, mostra todos os favoritos); as categorias continuam embaixo.

## 13/11/2026 — Modo Planejamento, menu de golpes novo e HUD nítido
- **Opções → Modo de turno**: "Clássico" (como antes) ou "Planejamento" (`FF.Save.modoTurno`): `Battle.rodadaPlanejada` — o jogador escolhe golpe e alvo de cada herói vivo (Esc / "↩ Voltar" refaz o anterior; ícone ✔ em cima de quem já tem plano), os inimigos decidem escondido, depois "AÇÃO!" e tudo acontece na ordem de velocidade (`turnoPlanejado`: quem caiu perde a vez; alvo caído → outro; sem ki/forma mudou → Carregar Ki).
- **Opções → Menu de golpes** (`FF.Save.estiloMenu`, `js/ui/menu_golpes.js`, CSS no fim de `style.css`): "Lista" (o antigo) ou os 3 da arte do usuário — Leque radial, Trilho lateral, Dock compacto — com categorias em círculos Ataques / Formas / Buffs (`FF.MenuGolpes.categoria`). Teclado: ↑↓ golpes, ←→ categorias (dock: ao contrário), Enter, 1-9, Esc (Planejamento). Botões escondidos `[data-golpe]` na ordem clássica (atalhos e `tools/testes/batalha.js --menu radial|trilho|dock --turno planejamento`).
- **HUD nítido**: o canvas da luta agora tem resolução interna `FF.RES`× (1 a 3, pela tela e devicePixelRatio; limite de 9 Mpx) e desenha em coordenadas lógicas com `setTransform` — HUD, textos e arte em alta não borram mais ao ampliar. `hud_moderno.png` regerado em 80% da arte (antes 50%).

## 2026-11-13 — Palco com até 3 por lado; Sparking só com o parceiro no time
- Estúdio (aba Golpes, painel Palco): Parceiro 1/2 (time de quem solta) e Aliado do alvo 1/2 (time do alvo), até 3 de cada lado; `cfg.aliadosAlvo` em `palco.js`; "Testar no jogo" leva os 6. Trilha de lutador lista parceiros e aliados do alvo.
- Jogo: `FF.UI.visivel` esconde golpes com `requer.parceiro` quando o parceiro não está no mesmo time (caído ou sem ki continua aparecendo bloqueado). Vale para o menu e para a IA.
- Falta: o usuário citou "animações bugadas" sem dizer quais; perguntar.

## 2026-11-13 — Sprites: 🧩 Mesclar quadros
- Aba Sprites: com 2+ quadros escolhidos, grupo do quadro ganha "🧩 Mesclar" (lado a lado, um embaixo do outro ou sobrepostos; usa só a parte desenhada, alinha pelo centro/topo/base/origem, "mesma grossura" estica os pedaços para a altura do primeiro; espaço em px, negativo encaixa; manter originais ou substituir). Imagem nova vai para atlas extra (`adicionarImagens`), origem do 1º quadro, disparo acompanha. `FF.Estudio.Sprites.mesclar`; teste em `estudio_sprites.js`.
- ✂ Editor livre (`js/estudio/montador.js`, `FF.EstudioMontador.abrir`): botão no grupo do quadro; os escolhidos viram camadas (mover arrastando/setas, recortar pelas bordas, tamanho %, espelhar, duplicar, ordem, mostrar/esconder, aparar transparente, origem, desfazer; adicionar outro quadro da animação). "Substituir os escolhidos" ou "Adicionar como quadro novo" → atlas extra via `adicionarImagens`. `FF.Estudio.Sprites.editorLivre()`; teste em `estudio_sprites.js`. Pedido do usuário porque o Mesclar automático não encaixou o raio dele.

## 2026-11-13 — Perspectiva diagonal (estilo Attack of the Saiyans), opcional
- Opções → Perspectiva: Lateral (atual) / Diagonal (`FF.Save.perspectiva`; teste `batalha.js --persp diagonal`). Só no jogo (o palco do Estúdio continua lateral; `def.semPerspectiva` desliga).
- `battle.js`: `montarPerspectiva` (fileiras por profundidade: 1 = meio, 2 = frente/fundo, 3 = meio/fundo/frente; fundo mais alto, menor, perto do meio), `atualizarPerspectiva` (quem é do time de quem age e sai de casa vai para a fileira e o tamanho do alvo; `acaoAtual`), ordem de desenho pela altura dos pés, sombras em elipse (`semSombra` no Fighter), névoa nos do fundo, projétil reto aponta para o alvo.
- Cenário próprio do modo (`drawStagePersp`/`gerarPalcoPersp`, imagem guardada): céu e arbustos do Campo no horizonte (y 292), campo de grama "chao" do ZL3 esticado em perspectiva, trilha de terra, tufos, pedras e névoa em pixel art por código. Fileiras de pés de 388 (fundo) a 536 (frente).
- Menu de golpes "Lista" virou uma faixa compacta embaixo, no meio (`#menu.cmd-compacto`: left 27cqw, largura 49,4cqw, acima da dica): nome + KI/Fúria + descrição numa linha, golpes em 4 colunas × 2 linhas (nomes longos em 2 linhas). Escolha de alvo continua no painel de cima. Pedido do usuário (caber no retângulo que ele marcou).
- Perspectiva no Estúdio: botão "▬ Lateral / ◢ Diagonal" na barra do palco (começa igual às Opções do jogo, `finalflash_save_v1.perspectiva`, até trocar) (`palco.opts.persp` → `def.perspectiva`; `novaBatalha` chama `montarPerspectiva` e marca `acaoAtual`); "Testar no jogo" leva a escolha.
- Especiais na perspectiva: `FF.Linha.mapaPersp` leva pontos presos em quem solta/na tela da visão lateral (onde o golpe foi montado) para a linha real quem solta → alvo (posição e altura); usado em efeitos (exceto em alvo/pés do alvo e efeitos de tela no alto, y < 140), camadas de cena (`cena.js naTela`) e "mover para ponto da tela". Efeitos levados inclinam na direção da fileira do alvo (raios presos na mão). Fighter guarda `latX/latG` (posição lateral).

## 2026-11-14 — Galaxy Breaker (filme), habilidade temporária do Vegeta
- Pesquisa: Galaxy Breaker = Vegeta SSG no filme Broly; junta uma esfera enorme de energia e arremessa no inimigo (explosão que o joga longe).
- Habilidade ⭐ `galaxy_breaker_filme` em `data/edicoes.js` (habilidades, `temporaria: true`; apagar no Estúdio → Golpes → Habilidades quando quiser): 70 ki, poder 4,2. Linha do tempo: UltimateAttack_GalaxyBreaker (aura) → Pt2 (coluna de energia) → Final (explode a aura, flash) → Special_Pt1 com a esfera (camada `fx_extra/genkidama` crescendo acima da mão + `genkidama_efeito`) → Special_Final arremessa (projétil genkidama 0,24, 380 px/s, impacto `genkidama_explosao`, lança). Vozes vvgn210/vvgn211, zoom de câmera no começo.
- Correção: zoom da câmera não sai mais do cenário (`battle.draw` limita cam.x/y; zoom < 1 pinta o fundo de preto) — antes sobravam faixas "fantasma" na borda.
- O supremo original "Galaxy Breaker" (JSON do Vegeta) continua igual.
- 2026-11-14: habilidade temporária Galaxy Breaker (filme) removida a pedido do usuário (a correção do zoom da câmera ficou).

## 2026-11-14 — Menu de golpes "Minimalista"
- Opções → Menu de golpes → Minimalista (`estiloMenu: 'mini'`, `menu_golpes.js` + `.mg-mini` no CSS): só círculos finos embaixo no meio (Ataques ciano, Formas dourado, Buffs vermelho, Ki roxo), ícones brancos, rótulo embaixo; golpes em pílulas escuras acima do círculo escolhido (nome · KI, ✓ no selecionado; motivo do bloqueio numa linha pequena). O círculo Ki é o "Carregar Ki" (id com "carregar"): um toque já carrega. Categoria vazia some. Teclado: ←→ círculos, ↑↓ golpes, Enter, 1-9. Pedido do usuário a partir do desenho dele.
- Minimalista com cara de DBZ: círculos viram Esferas do Dragão alaranjadas com ícone vermelho-escuro (como as estrelas), anel na cor da categoria e aura pulsando + chamas girando no escolhido; rótulos no estilo do logo (amarelo→laranja com contorno); pílulas inclinadas azul-noite com faixa laranja, a escolhida dourada com brilho.
- Correção: no Minimalista, a linha do motivo (golpe bloqueado) empurrava o menu para cima ao passar o mouse (menu "pulando"); agora ela é absoluta, à direita das esferas, sem ocupar espaço.

## 2026-11-14 — Escudos/Quebra, contra-ataque, Impulso; Sparking no HUD; opções fixas
- Opções fixas (tiradas da tela de Opções): modo Planejamento (`def.turnoClassico` volta ao clássico), perspectiva Diagonal (`def.perspectiva === false` desliga; o palco do Estúdio começa na diagonal), menu Minimalista (`FF.MenuGolpes.estilo()` = 'mini').
- **Escudos e Quebra de Guarda** (Octopath): inimigos têm `escudos: {n, fraquezas}` no JSON (raditz 4 energia, nappa 5 corpo, vegeta 6 energia, saibaman 2 corpo+energia, goku 4 energia, piccolo 4 corpo, krillin 3 corpo, bills 7 energia; sem dado = 3/corpo). Golpe da fraqueza (`FF.Battle.tipoGolpe`: corpo/energia) tira 1 escudo por golpe (+1 por nível de Impulso, +1 no supremo) e dá +15% de dano; zerou → `quebrar`: perde a próxima vez (`perderVez`), +60% de dano até lá, depois escudos voltam. Ícones sobre o inimigo (`desenharEscudos`): escudo azul com o número (vermelho piscando com ✕ quando quebrado) e fraquezas "?" até descobrir acertando (👊/🔥).
- **Contra-ataque** (Mario & Luigi): guarda perfeita (≤0,10 s) agora zera o dano; contra golpe de corpo a corpo, quem defendeu revida (`contraAtaque`: anim Attack_Heavy/Medium, poder 0,9), uma vez por golpe.
- **Pontos de Impulso** (Boost do Octopath): todos começam com 1, +1 no fim de cada turno em que não usou (máx. 5). No menu Minimalista, à esquerda das esferas: "IMPULSO ×N" com −/+ e bolinhas (teclas Q/E), até 3 níveis; o golpe selecionado mostra "×N". Efeito: +40% de dano por nível, projéteis 18% maiores por nível, buffs +1 turno por nível, Carregar Ki +50% por nível; banner "Nome ×N", explosão de ki e tremor antes do golpe. Inimigos guardam pontos e usam 1–2 em golpes de ataque. HUD: 5 bolinhas entre o nome e o KI (reservadas piscam).
- **Sparking no HUD** (Fúria cheia): aura dourada pulsando em volta do painel, raios elétricos correndo na barra de Fúria, faíscas subindo, raios girando no ícone; texto "SPARKING!" embaixo.
- Teste do Estúdio atualizado para o menu Minimalista e o modo Planejamento.
- Sparking no HUD refeito pela arte do usuário: contorno da moldura (traçado da imagem do HUD) em dourado grosso com brilho, raios curtos dourados/ciano estalando nas bordas, "RAGE" vira "SPARKING!" amarelo→laranja, gomos da Fúria dourados com eletricidade por dentro, ícone com halo e raios girando, aura dourada no retrato, faíscas.
- Menu Minimalista por mouse: a lista de golpes começa fechada e abre ao passar o mouse na esfera (classe mg-aberto); fecha 0,22 s depois de o mouse sair da esfera e da lista (o espaço entre elas faz parte da lista, para subir sem fechar). Esfera Ki continua botão de ação. Toque/clique na esfera abre/fecha (celular); setas/Enter abrem pelo teclado.

## 2026-11-15 (madrugada, tarefa agendada pelo usuário) — resto do Bloco 5 + tutorial
- a) **Linha do tempo de turnos**: iniciativa = velocidade + efeito do golpe da rodada anterior (`FF.Battle.velGolpe`: campo "velocidade" do golpe — número, "rapido" +25, "lento" −25; padrões: supremo −40, transformação −25, carregar ki −15, corpo +10). Atordoado/quebrado vai para o fim. Barra do topo (`FF.HUD.ordemTurno`): "R<n>", quem já agiu apagado com ✓, quem age em dourado, 💫 atordoado, ▲/▼ = muda de posição na próxima rodada.
- b) **Ataque Z**: no Planejamento, se todos os inimigos de pé estão quebrados, o 1º herói vê o botão dourado "⚡ ATAQUE Z" à direita das esferas (tecla Z). `Battle.ataqueZ`: 2 voltas de cada herói aparecendo colado num inimigo com golpes rápidos, volta todos, explosão Explosao15 no meio dos inimigos e um acerto forte de cada herói em cada inimigo (+60% por estarem quebrados). Gasta a rodada do time; os inimigos (quebrados) perdem a vez e recuperam os escudos.
- c) **Desafios de botão**: campo `"desafio"` no golpe ("apertar" | "aneis" | "segurar"), só para heróis, antes do golpe (`Battle.desafio`, desenho em `desenharDesafio`, tempo em `atualizarDesafio`). apertar: 1,6 s enchendo a barra (×0,85–1,45); aneis: 3 anéis em 0,55/1,10/1,65 s, janela ±0,13 s (×0,85 + 0,2 por acerto); segurar: segura, barra sobe e desce, soltar na faixa verde 0,74–0,92 = ×1,45, perto = ×1,15. Multiplica o dano (`desafioMult`). Aplicado: Kamehameha (Goku, todas as versões; Kuririn) e Galick Ho = apertar; Sequência de Golpes (Goku base/SSJ, Piccolo, Kuririn) e combo do Vegeta = aneis; Makankosappo e Kienzan = segurar. Edições do Estúdio mantêm "desafio"/"escudos"/"velocidade" do original. Palco do Estúdio sem desafios (`semDesafios`).
- d) **Intenção do inimigo**: no Planejamento os inimigos decidem antes dos heróis; sobre cada um, acima dos escudos, uma etiqueta com o ícone (`FF.Battle.iconeIntencao`: 💥 supremo, ⚡ carregar, 👊 corpo, 🔥 energia, ✨ suporte/forma; "×N" se for usar Impulso; 💫 atordoado) e "→ alvo" nos golpes de ataque. Some quando ele age.
- e) **Embate de raios**: no Planejamento, se um herói planeja golpe de energia (não supremo) num inimigo que planejou golpe de energia nesse herói, vira embate na vez do primeiro dos dois (`embateRaios`; o outro perde a ação). Os dois gastam o ki, raios desenhados por código (`desenharEmbate`: azul do herói, laranja do inimigo, choque brilhante no meio), barra "APERTE RÁPIDO!" por 3,2 s: cada aperto empurra +0,075; o inimigo empurra 0,55/s × (força dele ÷ força do herói). Vencedor acerta o próprio golpe com +40% e lança; perdedor não acerta nada.
- f) **Pergaminhos de técnica**: vitória dá 📜 (1; história 2; +1 contra inimigo com 2500+ de vida), mostrados no fim junto do AP. Treinamento ganhou "📜 Técnicas" em cada herói: golpes de ataque das formas (sem Sparking/habilidades) sobem I→II (2 📜) →III (4 📜). `FF.Treino.aplicarTec` (cópia dos golpes em `addFighter`): +15% de dano por nível, nome com " II"/" III", `nivelTec` deixa projéteis 12% maiores por nível. Salvo em `FF.Save` (`pergaminhos`, `tecnicas`).
- g) **Cápsulas** (`FF.Capsulas`, 2 por herói, escolhidas no Treinamento em "🎒 Cápsulas", salvas em `FF.Save.capsulas`): 🌱 Semente dos Deuses (1x por luta, <30% de vida → cura tudo no fim do turno), 📡 Radar do Dragão (fraquezas reveladas), 🏋 Peso de Treino (−10% velocidade, +30% AP), 🛡 Armadura Saiyajin (−10% dano), 🔋 Cápsula de Ki (+30 ki no começo), 🎗 Faixa do Senhor Kaio (começa com 2 de Impulso). Todas liberadas desde o começo (decisão: simplicidade).
  **Nota do fim** (`FF.Nota.calcular` com `battle.stats`): pontos por sem dano, guardas perfeitas, críticos, quebras, supremo final, Ataque Z, embates, vitória rápida → S/A/B/C/D; AP ×1,5/1,3/1,15; S dá +1 📜. Mostrada no fim (`#nota`).
  **Falas no meio da luta**: `falas.metade` no JSON (Raditz, Nappa, Vegeta, Bills, Saibaman; texto próprio); quando a vida passa da metade, caixa com retrato e texto em máquina de escrever por 2,6 s depois do golpe.
  **Câmera dramática no supremo** (`dramaSupremo`): 1,5 s antes do golpe — escurece tudo menos quem solta, zoom nele, linhas de velocidade e o nome do golpe enorme numa faixa.
- **Tutorial** (`js/ui/tutorial.js`, `FF.Tutorial`): botão "📖 Tutorial" no menu inicial (depois de Treinamento). 13 páginas (texto próprio): boas-vindas, rodada/Planejamento + linha do tempo, HUD (painel real desenhado com `FF.HUD.panelModerno` e números), Esferas do menu, Impulso, anéis crítico/guarda + guarda perfeita/contra-ataque, desafios de botão, escudos/Quebra/Ataque Z, intenção/embate de raios, Fúria/Sparking/Supremo/Sparking Combo, formas e buffs, progresso (AP, pergaminhos, cápsulas, nota), fim com "▶ Luta de treino". Desenhos animados com as peças reais (retratos, sprites, painel). ← → Esc, pontinhos clicáveis, funciona no toque (em tela em pé a ilustração vai para cima do texto).
  **Luta de treino**: `data/battles/tutorial.json` (Goku vs Saibaman com 520 de vida, `tutorial: true`); `FF.Tutorial.dica` mostra uma dica no topo conforme o momento (menu aberto, anel dourado/azul, desafio, embate, quebra, Impulso disponível, Sparking).
- Correção: som 'genkidama_explosao' não existia (embate de raios e Ataque Z davam ERR_FILE_NOT_FOUND às vezes); trocado por 'goku_s_gnkdm_expl'. Conferidos todos os sons chamados no código.
- Testes no fim da madrugada: batalha 1v1 (saiyajin_01) e 3v3 (saiyajin_03) terminam sem erros; Trio vs Vegeta (saiyajin_05) sem erros mas não termina em 4 min no teste automático (luta longa, já anotada no ROADMAP); testes do Estúdio (estudio.js, estudio_sprites.js) passam.
- Para testar de manhã: tutorial (menu → 📖 Tutorial → ▶ Luta de treino), desafios de botão (Kamehameha/Sequência/Makankosappo), Impulso + Quebra + Ataque Z no Trio vs Saibamen, embate de raios (Kamehameha num inimigo que vai usar raio em você), cápsulas e pergaminhos no Treinamento, nota no fim, fala do Raditz na metade da vida, Genki Dama com Fúria cheia.
- Decisões tomadas sozinho (revisar): todas as cápsulas liberadas desde o começo; custo dos pergaminhos 2/4; nota S–D com os pesos acima; desafios só para heróis; embate só quando os dois golpes de energia são um no outro na mesma rodada; Ataque Z gasta a rodada do time.

## 2026-11-15 — Embate de raios desligado
- A pedido do usuário ("veremos depois"): a detecção do embate em `rodadaPlanejada` só roda com `FF.EMBATE_RAIOS = true` (código de `embateRaios`/`desenharEmbate` mantido). Página do tutorial sobre intenção sem o embate; dica da luta de treino removida.
- Menu principal reformulado: painel de 2 colunas × 3 linhas (Continuar/Novo Jogo, Batalha Livre/Treinamento, Tutorial/Opções), faixas iguais de 25cqw numa linha só ("Continuar (Cap. N)"); o escolhido cresce um pouco (scale) em vez de alargar. Antes as 6 faixas empilhadas não cabiam em telas largas e a última caía em cima do rodapé. Setas: ←→ coluna, ↑↓ linha (pula os desativados). Rodapé "↑↓←→ Selecionar".

## 2026-11-15 — KO por Supremo: vaporizado
- Quando o golpe final é **Supremo**, a cena de KO é `edicoes.ko.supremo` ou `FF.KO.SUPREMO` (`FF.KO.tocar(b, att, def, move)`): derrotado fica de pé cambaleando (dano1), explosão Explosao15 + flash/tremor; em 1,0 s começa o clipe novo **"vaporizar"** (1,5 s) com genkidama_efeito e laser_expl.
- Clipe de lutador `{tipo:"vaporizar", d}` (linha.js): marca `f.vapor`/`f.vaporizado`; `Fighter.desenharVapor` desenha o corpo clareando e "comido" de cima para baixo por uma linha de luz, soltando 120 faíscas (branco/dourado/laranja) que sobem e se apagam — tudo calculado pelo tempo (determinístico, funciona no palco). Fica sumido até o fim da luta (sem sombra).
- Estúdio: lista "💀 Cena de KO" ganhou "💥 Vaporizado (golpe supremo)" (salva em ko.supremo, ↺ Original volta ao padrão); trilha de lutador ganhou "💨 Vaporizar" (duração editável/esticável).
- Decisão: a vaporização começa depois da explosão para não ficar escondida atrás de supremos grandes como a Genki Dama.
- Habilidades do Estúdio aparecem **no jogo como golpes normais** (pedido do usuário; depois serão compradas/evoluídas no modo história): sem "⭐ " no nome (menu Minimalista e lista), sem a descrição padrão "⭐ Habilidade criada…" (novas nascem sem descrição; as antigas com esse texto ficam sem descrição no jogo — `FF.Habilidades.sincronizar`). Botões "⭐ Habilidades" da pausa e da Batalha Livre escondidos (código mantido). No Estúdio continuam marcadas com ⭐. Tutorial atualizado.
- Acertos com som próprio: campo "som" no acerto (texto ou lista para sortear) toca no lugar do som automático pela força (`applyHit`). Estúdio: campo "Som do acerto" (▶/🎧) no painel; duplo clique no acerto pergunta "✺ Efeito (explosão)" ou "♪ Som do acerto" e abre o seletor; rótulo mostra ♪.

## 2026-11-15 — Abertura do Supremo editável no Estúdio
- A "câmera dramática" virou cena (`FF.Abertura` em `js/battle/ko.js`): `edicoes.abertura[<quem solta>]` → `abertura.padrao` → `FF.Abertura.PADRAO` (som sprkngbrst_expl, escurecer 1,5 s 0,65, câmera zoom 1,35 em quem solta, linhas de velocidade, faixa "{golpe}"). `Battle.dramaSupremo` toca a linha e espera; sem nenhum clipe = sem abertura. Seção nova `abertura` em `FF.Edicoes.SECOES`.
- Clipes novos de Tela (linha.js, desenho em `desenharDrama` e no escurecer junto dos lutadores, guardados em `b.efTela`): `escurecer {d, forca}` (só quem solta fica aceso), `linhas {d}`, `faixa {d, texto}` ("{golpe}" = nome do golpe; no palco usa o nome do supremo de quem solta). Entram no menu da trilha Tela de qualquer golpe.
- Estúdio: seção "⚡ Abertura do Supremo" na lista (Padrão + "Quando <quem solta> solta"), salvar / ↺ Original, painel com explicação.

## 2026-11-15 — Volume dos sons + animação que ficava na tela
- Volume por clipe (campo "Volume", deslizante 0–200 %, 100 = normal, ▶ ouve no volume): clipe de som e de voz (`vol`), som do acerto (`volSom`), projétil (`vol` ao soltar, `volImpacto`), lançar objeto (`volSom`). `FF.Audio.play(nome, vol, mult)` / `voice(nome, mult)` / `FF.Audio.pct(%)`; `Fighter.voz(tipo, mult)`. A linha do tempo mostra 🔉NN% no clipe.
- Bug: clipe de animação com duração repete (loop) e ficava na tela até o fim da cena se nada viesse depois (ex.: Final Galick Cannon do Vegeta, pose com o raio). Agora o ÚLTIMO clipe de animação de quem não é o alvo volta ao normal quando acaba (devolve sprite emprestado e deslocamentos); opção "Segurar a pose (se for o último)" (`segurarFim`) e "Voltar ao normal no fim" visíveis para todos.

## 2026-11-15 — Seleção por caixa na linha do tempo
- Arrastar num espaço vazio das trilhas desenha uma caixa (ciano tracejado) e seleciona todos os clipes que ela toca (`LinhaUI.selecionarCaixa`, usa `host.multi`); Shift soma à seleção; rola sozinho na borda. Clique simples no vazio continua levando o cursor. Os selecionados se movem juntos arrastando um deles e Del apaga todos (já existia).

## 2026-11-15 — Contador de hits
- `Battle.contarHit(att, dmg)` em todo acerto com dano (applyHit) e nos golpes visuais do Ataque Z; combo por lado (time), zera a cada ação (`execute`/`ataqueZ`) ou 2,5 s sem acertar. `desenharCombo`: "N HITS" + "X de dano" embaixo do HUD de quem bate (esquerda = heróis, direita = inimigos), a partir de 2 hits, número pula a cada hit, vermelho a partir de 10, some 1,6 s depois. Vale para golpes do jogo, editados e habilidades (e no palco do Estúdio). `stats.maiorCombo` (heróis): combo ≥ 8 dá +5 na nota.

## 2026-11-15 — Perspectiva: atacante na fileira do alvo + "↩ Trocar golpe"
- Bug: o clipe "mover" (e o teleporte) guardava a altura de tela do começo (`y0`/`destY`) e sobrescrevia `f.y` a cada quadro; na perspectiva o `groundY` ia para a fileira do alvo, mas o desenho ficava na fileira de origem (Vegeta atacando o Bills "em cima" do Raditz; Bills batendo no Vegeta por baixo). Agora mover/teleporte trabalham com a altura relativa ao chão (`alt0`/`altDest`, `f.y = f.groundY - alt`), então acompanham a fileira (vale para heróis e inimigos; sem perspectiva nada muda).
- Escolha do alvo: botão "↩ Trocar golpe" (e Esc/Backspace) devolve `null` → volta ao menu de golpes do mesmo lutador (modo Planejamento e turno clássico). A pausa não pega o Esc com a escolha de alvo aberta.

## 2026-11-15 — Escolha do alvo clicando no inimigo
- `FF.UI.chooseTarget` não mostra mais os cartões: o jogador clica/toca no próprio lutador (caixa do corpo pelo quadro da animação; sobrepostos = o da frente). Passar o mouse marca (anel vermelho no chão + nome e vida + seta); os outros escolhíveis ganham anel amarelo (`battle.escolhendoAlvo`, desenhado em `FF.HUD`). Teclado continua (setas/números + Enter), "↩ Trocar golpe"/Esc/Backspace voltam ao menu.

## 2026-11-15 — Mudança de fileira antes do golpe (perspectiva)
- Raios/rajadas saíam retos na fileira de quem ataca e não chegavam em alvo de outra fileira. `Battle.alinharFileira`: antes de todo golpe ofensivo num alvo de outra fileira (diferença ≥ 10 px), quem ataca desliza 0,3 s até a fileira do alvo (`f.faixa = {alvo, de, para, t0, d}`, poeira + "avancar"); `voltarFileira` devolve junto com o `resetPositions`. `atualizarPerspectiva` usa o maior entre o avanço horizontal e a `faixa`. Vale para heróis e inimigos.
- Ajuste (pedido do usuário): o passo para o lado só vale para golpe que é solto parado (energia). Golpe que vai até o alvo (`FF.Battle.vaiAteAlvo`: passo `irAte: "alvo"` ou clipe mover/teleporte "até o alvo" na trilha de quem solta) não dá passo: o avanço vai na diagonal direto até a fileira do alvo (e volta na diagonal).
- Ajuste 2: no golpe de energia, quem ataca agora também sai da formação — dá um passo na diagonal para a frente de todos os companheiros (`alinharFileira` calcula o x da frente do time + margem, sem chegar a menos de 170 px do alvo) e vai para a fileira do alvo ao mesmo tempo; assim o poder não sai "de dentro" de quem está na frente (ex.: Kuririn atrás do Raditz). Volta com o `resetPositions`.
- Bug do raio em degraus (Kamehameha do Kuririn = vários pedaços de "camada" presos em quem solta): `mapaPersp` e `FF.Cena.ancora` usavam a casa (`homeX/homeG`) de quem solta; depois do passo para a fileira do alvo cada pedaço ficava numa altura. Agora `alinharFileira` grava `actor.base = {x, g}` (posição depois do passo) e `mapaPersp`, `Cena.ancora` e a inclinação dos efeitos usam essa base enquanto ela existir (`voltarFileira` limpa).
- Raio ainda quebrava com alvo na fileira de trás: a parte do raio desenhada no lutador encolhe com a perspectiva, mas as camadas usavam `b.scale`. Agora camadas (`FF.Cena.naTela`) e efeitos (`efeito` em linha.js) presos em alguém usam a escala desse lutador na perspectiva (`dono.scale`).

## 2026-11-15 — Pastas nos favoritos (sons e sprites)
- `FF.criarFavoritos` ganhou pastas do usuário: `edicoes.favoritosPastas[nome]` / `edicoes.favSonsPastas[nome]` = lista de chaves (`sprite`, `sprite#anim` ou id do som); um item pode estar em várias. API: `pastas/nomesPastas/itensPasta/naPasta/pastasDe/alternarPasta/criarPasta/renomearPasta/apagarPasta`. Seções novas em `FF.Edicoes.SECOES`.
- Menu da ☆: seção "📁 Colocar na pasta" (☑/☐ por pasta + "＋ Nova pasta…" que cria e já coloca). O botão mostra 📁 quando o item está em alguma pasta.
- `FF.listaPastas(F, pai, bt, aoMudar, chaveAtual, aoApagarAtual)`: lista "📁 Minhas pastas" (✏ renomear, 🗑 apagar, ＋ Nova pasta) na coluna do seletor de sons (fonte `pasta:<nome>`) e do seletor de sprites. Aba ⭐ Favoritos: "＋ Nova pasta" e uma seção por pasta antes das categorias (sprites e sons).
- Contador de hits agora aparece desde o 1º acerto ("1 HIT", depois "N HITS") — pedido do usuário.

## 2026-11-16 — Dificuldade, inimigo defende e PERCEPÇÃO
- `FF.Dificuldade` (battle.js; FF.Save "dificuldade"; select em Opções do título `#dificuldade` e na pausa `[data-p=dificuldade]`): Fácil/Normal/Difícil mudam chance de o inimigo defender (`guarda` 10/28/42%), parte perfeita, chance de defender perfeito o seu contra-ataque (`contraPerf`), janela do perfeito (`janelaPerf` 0,13/0,10/0,075 s, usada em `resolveQte`) e vida/ataque dos inimigos (0,9×0,85 / 1 / 1,2×1,15, em `addFighter`). JSON do personagem pode ter `"guardaIA": 1.5` (defende mais) ou `0.5`.
- Inimigo defende: `guardaDaIA(def, move)` sorteia uma vez por golpe por alvo (não defende quebrado, atordoado, supremo, suporte/Ataque Z, contra-ataques; palco do Estúdio nunca). Defesa reaproveita o visual de guarda ("GUARDA!" / "GUARDA PERFEITA!", dano ×0,4 ou 0). Crítico perfeito FURA A GUARDA. Guarda perfeita da IA no corpo a corpo → `contraIA` depois do golpe (fila `posGolpe`, executada em `execute` antes de voltar): anel azul para você; se defender perfeito → PERCEPÇÃO.
- Herói defende perfeito corpo a corpo → se a IA defender perfeito o contra-ataque (`iaDefendePerfeito`) → PERCEPÇÃO (em vez do contra-ataque).
- `percepcao(heroi, inimigo)`: tela azulada com linhas, "PERCEPÇÃO!", zoom no meio, 5 trocas (somem e reaparecem no ar em pontos aleatórios, um ataca e o outro defende, ondas de choque, flash/tremor), voltam ao lugar; ninguém leva dano, herói +15 Fúria, os dois +10 ki. `stats.percepcoes`, `stats.guardasIA`.

## 2026-11-16 — Carregar ki vermelho no Kaioken
- `FF.Recolor` (js/core/sprite.js): recolore na hora os pixels claros e pouco coloridos (aura branca/lilás) de um quadro para uma paleta (vermelho, dourado, azul, roxo, verde), com cache por quadro; `FF.drawFrame(..., {recolor})`. Buff pode ter `"recolorir": {"anims": [...], "cor": "vermelho"}` (`Fighter.recolor()`); o Kaioken do Goku recolore `CarregandoKi_Stage1..3`. Abrindo por file:// sem permissão de ler pixels, fica a cor original.

## 2026-11-16 — Formas na seleção, modo Treino, Personalização, Impulso, ki, pré-alpha
- Batalha Livre: botão "⚡ <forma>" no slot de quem tem mais de uma forma (troca a forma inicial); `def.formas = {herois, inimigos}` (aplicado em `addFighter` com `setForm`). Guardado com os times no sessionStorage.
- Título "Treinamento" agora abre o modo Treino (`js/ui/treinar.js`, `FF.Treinar`, tela `#treinar`): lutador/forma, oponente/forma, dificuldade, CPU ataca (normal/agressivo/só carrega ki/parado), CPU defende (dificuldade/nunca/sempre), vida infinita (CPU/ambos/nenhum), ki infinito, fúria cheia (FF.Save "treinoCfg"). Batalha com `def.treino`: `escolhaCPU`, `vidaInfinita`, enche vida no fim do golpe, ki/fúria no `update`; sem nota/AP; "Mudar treino" volta para a montagem (`?treinar=1`).
- A antiga tela de Treinamento (AP, cápsulas, pergaminhos) virou "Personalização", aberta pelo botão na tela Novo Jogo.
- Impulso: começa com 0 pontos (Faixa do Senhor Kaio: 1), +25% de dano por nível (era +40%). Aura do Impulso (`Fighter.desenharImpulso`, azul/dourada/vermelha) enquanto escolhe (`impulsoMostra`, setado no menu), enquanto planejado (`impulsoReservado`, inimigos também) e durante o golpe (`boost`).
- Kaioken: custo 30 de ki (era 20; também em edicoes.js) e gasta 5 de ki por turno (`kiPorTurno` no buff; sem ki o buff acaba).
- Ki estilo Budokai Tenkaichi: levar golpe dá 2 + 60×(dano/vida máx.) de ki; defender dá 1 (perfeita 2,5); um aviso "+N KI" por lutador no fim do golpe.
- Aviso "⚠ PRÉ-ALPHA · build 0.0.1" no título e discreto no canto da batalha (`FF.VERSAO`).
- Aura do Impulso redesenhada (o usuário achou feia a de chamas/oval): agora é energia colada no corpo, feita da silhueta do quadro atual (`FF.drawFrame` com tint sólido): névoa borrada pulsando em 8 direções, labaredas = cópias esticadas para cima que tremulam, contorno nítido na cor da energia e, por cima do corpo, um brilho leve + faíscas. Azul/dourado/vermelho.

## 2026-11-16 — Desempenho, Treinamento na seleção, FOV, menu de golpes, efeitos que sobravam
- DESEMPENHO: a névoa das fileiras de trás usava `ctx.filter` na tela (uma camada do tamanho da tela por lutador, todo quadro) — virou tint no quadro (`Fighter.nevoa` → `tint()`). Aura do Impulso usa silhueta borrada guardada (`FF.CacheQuadros.aura`), cor do projétil do Estúdio também pelo cache (`FF.CacheQuadros.filtrado`, `drawFrame({filtro})`), vaporizar sem filtro. Resolução interna máxima 2× (era 3×). Medido sem GPU: quadro 3v3 ~222 ms → ~1–7 ms; com aura em todos ~9 s → ~21 ms.
- Treinamento: título abre `FF.Selecao.abrir('treino')` (mesma tela da Batalha Livre, título "Treinamento", botão TREINAR!, times guardados em `ff_treino_times`); a batalha leva `def.treino = FF.Treinar.cfg()`. Opções do treino no menu de pausa (botão "🥋 Opções do treino", tela `.pausa-treino`, `FF.Treinar.painel`), mudam `FF.battle.def.treino` na hora e gravam em treinoCfg e no `ff_livre_def`. A tela `#treinar` saiu.
- Campo de visão: `FF.FOV` (Opções do título `#fov` e pausa `[data-p=fov]`; perto 1 / normal 0,88 (padrão) / longe 0,78 / bem longe 0,7); multiplica `Battle.scale` (não no palco do Estúdio) e os deslocamentos dx/dy dos clipes de animação/efeito e camadas em px de tela (`b.fov`). Vale na próxima luta.
- Menu de golpes: sem filtros CSS animados (blur/drop-shadow) por cima do jogo; abre com deslize de 0,09 s; não refaz a lista se a esfera já está aberta; abre sozinho se o mouse já estiver na esfera quando o menu aparece; fecha em 280 ms.
- Vaporizar: as últimas faíscas ficavam congeladas na tela (o tempo delas usava o progresso limitado a 1); agora usam o tempo real e o desenho para 1,2 s depois do fim. Tirada a explosão azul (`genkidama_efeito`) do começo do golpe com Impulso.
- Aviso de build no canto inferior direito (título e batalha, ao lado do ⏸).
- Campo de visão em tempo real (pedido do usuário): `Battle.mudarFov(v)` multiplica pela razão nova/antiga a escala da batalha, dos lutadores (`scale`, `homeS`, `offX/offY`), dos efeitos e dos projéteis; o select do FOV (título e pausa) chama na hora se houver luta.
- Menu de golpes centralizado com o Impulso junto (antes só as esferas ficavam no centro e o painel do Impulso pendurado à esquerda): `#menu.mg-mini { transform: translateX(calc(-50% + 9.5cqw)) }`.
- Seletor de sons (🎧): caixinha em cada linha + clique na linha (fora dos botões) marca; barra embaixo "☑ N selecionado(s)" com Limpar e "Usar os N (sorteio)" → devolve uma lista (o jogo sorteia um a cada vez com `FF.Script.pick`). Abrindo com uma lista (campo "a, b" ou array), os sons já vêm marcados. Os 🎧 da linha do tempo (trocar som/voz/som do acerto) passam a lista inteira.
- Seletor de sons: botão "⭐ Favoritar selecionados" na barra da seleção múltipla → `FF.criarFavoritos(...).menuVarios(ancora, itens)` (categoria para todos, tirar todos dos favoritos, colocar/tirar todos numa pasta, nova pasta já com todos).

## 2026-11-16 (tarefa agendada) — caça a bugs, balanceamento, tutorial, desempenho parte 2
Sessão automática (18h26–19h20 de Brasília), sem o usuário olhando.

**1) Caça a bugs**
- Rodados: teste padrão, capítulos 1–4 da história, `saiyajin_02` e `saiyajin_05` (perspectiva diagonal, Planejamento), `estudio.js`, `estudio_sprites.js`, `estudio_melhorias.js`, `acervo.js`, `codecs.js`, `codecs_navegador.js`, `estudio_corte.js`. Playwright no título, Opções, Tutorial, Batalha Livre (aleatório + luta), Treinamento (pausa → 🥋 Opções do treino, mexendo em todas as opções), Campo de visão na pausa e seletor de sons (marcar vários): **nenhum erro no console**.
- Bug do teste: na escolha do alvo o teste clicava no primeiro botão do `#menu`, que agora é "↩ Trocar golpe" → luta em loop infinito com 3 inimigos (Saibamen). Agora aperta Enter (primeiro inimigo). O teste ganhou `--dificuldade facil|normal|dificil`, `--velocidade N` (acelera o relógio, usado no balanceamento) e uma linha `RESUMO {rodadas, venceu, vidaHerois %, vidaInimigos %}`.
- Bug: golpes editados no Estúdio com animação de outro personagem (ex.: `animMov: "SendoLancado_LADO"` no Combo Kaioken e no Galaxy Breaker) davam "animação inexistente" no Saibaman. `Fighter.animName` agora procura a chave equivalente (lancado) nos lutadores da luta e usa a deste.
- Animação apagada pelo usuário no Estúdio (`{"apagada": true}`, ex.: Pose_De_Vitoria do Raditz) não gera mais aviso no `playAnim`; o passo só é pulado.
- Achados que NÃO são desta sessão: `estudio_melhorias.js` tem 8 falhas que já existiam no commit de 2026-11-15 (testado numa cópia antiga do repositório) — dados do usuário mudaram; `estudio_seletor.js` procura o menu clássico. Anotado no ROADMAP.

**2) Balanceamento** (jogador automático com `--erro 0.2`, plano variado de golpes, relógio 3×; 1 luta por linha, então há variação)

| Luta | Fácil antes | Normal antes | Difícil antes | Fácil depois | Normal depois | Difícil depois |
|---|---|---|---|---|---|---|
| 01 Goku × Raditz | 8 rod., 55% | 12 rod., 3% | **derrota** (15 rod.) | 11 rod., 65% | 12 rod., 36% | 1 vitória (14 rod., 4%) e 1 derrota (Raditz com 1%) |
| 02 Trio × Raditz | 7 rod., 92% | 8 rod., 74% | 13 rod., 43% | — | (igual) | — |
| 03 Saibamen | 4 rod., 89% | 5 rod., 91% | 5 rod., 84% | 5 rod., 93%* | 6 rod., 80% | 8 rod., 77% |
| 04 Nappa | 8 rod., 73% | 10 rod., 80% | 14 rod., 48% | (igual) | (igual) | — |
| 05 Vegeta | 10 rod., 74% | 14 rod., 59% (17 com o plano padrão) | **derrota** (23 rod.) | 9 rod., 83% | 13 rod., 61% | 16 rod., 31% |
(% = vida restante do time; * com 1000 de vida, antes do ajuste final para 1300.)
- Mudanças: Vegeta (cap. 4) vida 4200 → **3700**; Saibamen (cap. 2) 650 → **1300** cada (`ajustes`); Raditz do cap. 1 ataque 105 → **95**; `FF.Dificuldade.dificil`: guarda 0,42 → **0,36**, perfeita 0,45 → **0,40**, vida ×1,2 → **×1,1**, ataque ×1,15 → **×1,1** (janela perfeita e contra-ataque iguais). Fácil, Normal e o ki ao apanhar ficaram como estavam (já batiam com a meta).
- Ficou: Saibamen ainda curtos (6 rodadas no Normal); cap. 1 no Difícil é apertado para o Goku sozinho.

**3) Tutorial** — 6 páginas novas (18 no total), com desenhos animados no estilo das outras: "Ki: apanhar também carrega" (apanhou +18 / defendeu +2), "O inimigo também defende!" (GUARDA! → crítico perfeito fura → contra-ataque com anel azul), "PERCEPÇÃO!" (tela azul, trocas pelo céu, sem dano, +15 Fúria/+10 ki), "Treinamento" (mini-painel da pausa com as opções), "Dificuldade e campo de visão" (Fácil/Normal/Difícil + cena com zoom mudando). Texto do Kaioken corrigido (30 de ki + 5 por turno).

**4) Desempenho parte 2** (Chrome sem GPU, ms por quadro: média / p95)
- Jogo: título e seleção a 60 qps sem tarefas longas; batalha 3x3 0,9/1,7; com Kaioken 0,8/1,2; aura do Impulso em todos 1,5/3,0 (pico 10 ms no 1º quadro, montando o cache); Percepção 2,3/3,8 (pico 17 ms no 1º quadro); vaporizar 0,9/1,5. Não achei mais `ctx.filter` na tela nem `getImageData` por quadro (os que restam são do importador/mesclar, sob demanda).
- Estúdio: palco da aba Golpes com perspectiva 1,0/2,0; aba Sprites 0,07 ms (926 elementos, 148 canvas, abre em ~60 ms).
- Arrastar um clipe na linha do tempo (60 movimentos): o palco era redesenhado 148 vezes (irPara + laço de quadros) e a coluna de nomes das trilhas era recriada a cada movimento. Agora `irPara(t, arrastando)` não redesenha (o laço de quadros já faz) e `LinhaUI.render` só refaz os nomes quando muda algo neles (`renderCanvas` separado): **148 → 73 redesenhos**, `render` 99 → 72 ms no total.
- Medidores em scratchpad (não versionados): `perf.js` (envolve `FF.Battle.prototype.draw` e `aba.quadro`) e `perf2.js` (linha do tempo).

Cache do app: `finalflash-v47`.

## 2026-11-17 — Sheet 1 (Goku SSJ, folha do JustOruma)
- O usuário mandou a folha "Goku SSJ (EP2)" já ampliada (upscalemedia, 2406×9328, com a marca d'água do autor). Importada como sprite `sheet1_goku_ssj` (receita `tools/receitas/sheet1_goku_ssj.json`): fundo rosa (226,100,200 ±14) vira transparente; quadros achados automaticamente (pixels fora da linha fundo→branco, componentes ligados, pedaços pequenos juntados ao quadro mais perto, caixas sobrepostas fundidas); animações separadas pelas linhas da folha e pelas barrinhas laranja; ícones de comando ignorados. 378 quadros, 43 animações (nomes chutados: Parado, Socos, Combo_Chutes, Lancado, CarregarKi, Esfera_Raios, Aura_Combo_1..6, Aneis_1..3, Vitoria, Cores…; as que não deu para identificar ficaram "Linha3_A…").
- Qualidade: mantida a ampliação do usuário (quadros a 70% dela, filtro Lanczos, escala no jogo 0,63) e atlas em paleta de 256 cores com pontilhado (25 MB → 2,5 MB).
- A marca d'água do autor NÃO foi removida (decisão: não tiro proteção de arte de terceiros); os traços claros aparecem nos quadros e efeitos translúcidos ficam rosados. Com a versão limpa do autor dá para refazer com `tools/folha/achar_quadros.py` + `tools/folha/montar_receita.py`.
- Pasta "Sheet 1": `edicoes.favoritosPastas["Sheet 1"] = ["sheet1_goku_ssj"]`; a lista da aba Sprites agora mostra as pastas do usuário (📁) antes de "Do jogo".
- Pendências: alguns quadros juntaram dois desenhos (traços da marca d'água ligando) e a linha 20 (Especial) e a última (Vitoria) misturam quadros de duas fileiras; ajustar no Estúdio (✂ Editar quadros).

## 2026-11-17 — Lançado não "reseta" no meio do voo
- Bug (pergunta do usuário, Combo Kaioken): o clipe "mover" com animação (SendoLancado_LADO) no alvo voltava para a pose parada no meio do movimento. Causa: um acerto anterior tinha deixado uma reação de dano agendada (`f.react`, "volta ao normal em X s"), que vencia durante o voo e chamava `idle()`; acertos depois do movimento também trocavam para Dano_Chao2.
- Agora o "mover"/"teleporte" com animação cancela a reação pendente e, depois de um mover com animação, acertos não trocam a animação (`f.semReagirAte`) até o próximo clipe de animação desse lutador (ou `idle()`, ou 3 s depois do fim do movimento, por segurança). A animação fica ativa até a próxima, como esperado.

## 2026-11-17 — Kaioken sem poeira
- A pedido do usuário: tirada a aura `Efeito3_Loop` (onda de poeira/pedras no chão) do buff Kaioken (`goku.json`) — ela ficava presa nos pés do Goku e aparecia flutuando no ar quando ele voava/era lançado — e o efeito igual que saía na pose do golpe Kaioken (`edicoes.golpes.goku.kaioken`). Continuam o tom vermelho, o carregar ki vermelho e o resto do buff.

## 2026-11-17 — Tremor e flash com duração
- Pedido do usuário: clipes 〰 Tremor e ✦ Flash da trilha Tela agora têm duração como os outros: borda direita estica (`redimensionavel`), campo "Duração (s)" nas propriedades (vazio = só o impacto, como antes) e o rótulo mostra "· N s". Sem duração, o clipe aparece com o tempo que o impacto leva para sumir (tremor ~0,48 s com força 8; flash = força/2,5 s).
- Motor: `{tipo:"tremer"|"flash", forca, d}` → `Battle.shake(n, d)` / `flash(n, d)` guardam em `b.telaDur`; o update segura a força até o fim, some nos últimos 0,15 s (flash 0,2 s) e corta o rabo quando acaba. Golpes antigos (sem d) não mudam.

## 2026-11-18 — Elenco: personagens do acervo na Batalha Livre
- Pedido do usuário: todos os personagens jogáveis dos arquivos, só no modo batalha, com artes, abas na escolha e golpes associados (escolheu "tudo de todas as pastas" + "kit padrão + especiais").
- `tools/gerar_elenco.py` + `js/core/elenco.js`: **1.476 lutadores** em 7 abas — Z Legends 3 (38, os que o jogo ainda não tinha), Super Warriors Z (56, sem as cópias "_bot"), Ultimate Heroes (438), Twiss Dragno (44), Super Pixel Warriors (391), Assets dos fãs (160) e Mini Champion (349).
- Golpes (kit): Sequência de Golpes (as animações de ataque do personagem, acerto no quadro mais esticado, a última lança), Rajada de Ki (dois disparos), até 3 especiais, Carregar Ki e Supremo. No ZL3 os especiais e o supremo vêm das animações Special_*/Ultimate* com os nomes do jogo (Final Flash, Kienzan, Masenko, Death Beam, Big Bang…); sem Ultimate, o maior especial vira supremo. Nos outros pacotes: especiais/supremo pelas animações de "especial" de cada jogo, com projéteis genéricos (Twiss e Assets usam a bola de ki do próprio sprite). Escudos com fraqueza fixa por personagem; IA automática.
- Artes: retrato de cada um recortado do quadro parado (cabeça e ombros, 80×112) num atlas por pacote; Twiss e Assets usam a animação "face"/"Retrato" do próprio jogo. Nos times da seleção o slot mostra o corpo do sprite.
- Tamanho igual aos lutadores do ZL3 (escala pela altura do parado), pé na base do desenho (SWZ tem quadros 200×200), Super Pixel Warriors desenhado olhando para a esquerda → `espelhar`.
- Seleção: abas por pacote (rolam para o lado) + campo de busca; Aleatório sorteia da aba atual; times guardados com lutadores do elenco recarregam o pacote. Layout corrigido (a grade grande esticava os slots dos times).
- Bugs achados no caminho: "voltar" com animação de teleporte emprestada que repete travava o turno (agora sempre sem repetir); teste de batalha ganhou `--livre h1,h2:i1` (Batalha Livre) e não clica mais no "toque para começar" nela.
- Ficaram de fora: Drag Warriors, Dragon Legend Z, Legend Warrior e Power Warrior (cada personagem é uma tira única sem nomes de animação — precisam de receitas como as do acervo). Atributos iguais para todos (1200 de vida, 100 de ataque) por enquanto.
- Testes: 10 lutas mistas (1v1 a 3v3, todos os pacotes) terminaram sem erros; Estúdio OK.


## 2026-11-19 — Acervo: personagens de Dragon Ball do KODAIKA Super Anime War 5 (M.U.G.E.N)
- Pedido do usuário: extrair os sprites do jogo M.U.G.E.N da pasta `T:\Dragon Ball\KODAIKA Super Anime War 5 Mugen` e colocar no acervo — **só os de Dragon Ball** por enquanto (o jogo tem ~400 personagens de vários animes).
- Extração (`tools/mugen/`): `sff_extract.py` lê SFF v1 (PCX; paleta do personagem = `pal1` do .def, aplicada aos sprites "mesma paleta"; retratos 9000 com paleta própria) e SFF v2 (RLE8, RLE5, LZ5, PNG8/24/32); `air_parse.py` lê as animações do .air; `kaw_lote.py` processa as pastas copiadas do PC; `kaw_folha.py` faz a folha de conferência. 76 personagens, 137.699 sprites, 0 falhas.
- Ficaram de fora: `blacksperm` (personagem-piada), `Goku_Xeno_SS4` e `Jiren (ToP)` (sprites criptografados num WAV.dat), e os que não são de DB (`Omni` = Superman, `Zenon` = Black Clover, `Shadow GT` = Sonic). `saiyanwarlordxjus` é saiyajin original de fã (marcado no nome).
- Tamanho: os PNG brutos davam 3,2 GB. O usuário escolheu "enxugar e subir todos". `tools/extrair_mugen.py`: bordas transparentes cortadas; personagens maiores que os do ZL3 reduzidos (parado ≈ 47 px; Oozaru 0,5); animações com quadros > 256 px (explosões, raios, telas de especial) num sprite separado `kaw_<id>_efeitos` em meia resolução com `escala: 2`; atlas em paleta de 256 cores; quadros iguais entre personagens em atlas `kaw_comum_*` (116 grupos, 8.603 quadros). Resultado: **412 MB** de atlas (871 arquivos, maior 1,4 MB) + 8 MB de definições, 152 sprites.
- Efeitos feitos para mistura aditiva (fundo preto opaco) viram transparência pelo brilho (alfa = canal mais forte, critério: >35% dos pixels visíveis em preto puro) — senão apareceriam como quadrados pretos.
- Animações: as do .air com nomes padrão do M.U.G.E.N em português (Parado, Andar_Frente, Pulo_*, Dash_*, Guarda_*, Dano_*, Lancado*, Caido*, Vitoria, Intro…; o resto `Acao_<número>`), `Retrato` (grupo 9000) e `Outros` (sprites que nenhuma animação usa). Tempo em ticks de 1/60 s → fps = 60/mdc. Espelhamento por quadro do .air não é representado.
- Nomes em português na tabela `NOMES_PT` (os displayname dos .def eram inconsistentes — o Gohan Black se chamava "Krilin").
- Conferido: folha com o parado dos 76 (pés na linha), Estúdio abrindo corpo e efeitos (escala 2, atlas compartilhado), `acervo.js` OK, teste padrão de batalha OK.
- Não entraram no Elenco da Batalha Livre (não foi pedido); dá para fazer depois com uma ficha `kaw` em `tools/gerar_elenco.py`.
- Para refazer: copiar `.sff/.air/.def/.act` das pastas para cá, `python3 -I tools/mugen/kaw_lote.py manifest.tsv <saida>` e `python3 -I tools/extrair_mugen.py <saida> --defs defs.json`.

## 2026-11-19 — Lista de sprites do Estúdio: categoria que não fechava + Lixeira
- Bug relatado pelo usuário: na aba Sprites, com um sprite do acervo aberto (ex.: "Androide 17 · efeitos"), clicar para fechar a categoria dele ("KODAIKA…" ou "Efeitos (76)") não fazia nada — `renderSprites` forçava a categoria/tipo do sprite aberto a cada redesenho. Agora isso acontece só uma vez, quando o sprite é aberto (`st.catAbertaDe`).
- Pedido do usuário: poder apagar sprites que não vai usar. Na aba Sprites: 🗑 em cada sprite do acervo (sempre visível, com o mesmo visual do ☆ e logo ao lado dele — pedido do usuário) e no cabeçalho de cada grupo do acervo (com confirmação; ex.: os 76 "Efeitos" do KODAIKA de uma vez) → vão para a "🗑 Lixeira", no fim da lista (riscados, ♻ por sprite e "♻ Restaurar todos"). Usa o mesmo `spritesInfo[id].oculto` da Lixeira do seletor de sprites (somem das duas listas, em todos os aparelhos; vários cliques viram um commit só via `setDepois`). Os arquivos continuam no repositório e golpes que já usam o sprite seguem funcionando.
- `tools/testes/acervo.js`: confere os caminhos de atlas pelas definições (os KODAIKA usam `kaw_comum_*`), a categoria fechando e a Lixeira.

## 2026-11-19 — Folhas "sactx" (Sprite Atlas do Unity) cortadas em sprites
- Pedido do usuário: as folhas `sactx-…` do acervo (Drag Warriors 41, Legend Warrior 2) entravam inteiras. São texturas de **Sprite Atlas** do Unity: o recorte de cada sprite empacotado não fica no Sprite, e sim no objeto SpriteAtlas (classe 687078895, `m_RenderDataMap`: chave de render → textura, textureRect, textureRectOffset, settingsRaw).
- `tools/extrair_jogos.py` (Unity): lê os SpriteAtlas e a lista de arquivos externos do SerializedFile (PPtr com fileID > 0); o Sprite guarda a chave de render (`m_RenderDataKey`); sprite empacotado usa o recorte do atlas, com a origem pelo pivot do Sprite menos o offset do recorte. Empacotados girados/espelhados ficam de fora (avisa a contagem). Nova opção `--so-atlas`: refaz só as folhas de atlas, com os mesmos ids, e mantém o resto da ficha da fonte.
- Legend Warrior feito: `lw_sactx_…ui_character_pack` → 104 rostos/corpos com nome (beerus, gogeta_base, turles…; nome "Ui character pack (atlas)"), `lw_sactx_…ui_stages_image` → 10 cenários.
- Drag Warriors feito com o `Drag Warriors.zip` que já estava em `T:\Project Final Flash Sprites` (gerado pelo `compactar_tudo`; o usuário pediu para eu fazer em vez de compactar à mão): 540 recortes em 37 folhas (auras, faíscas, explosões, Kamehameha, rostos `a_face_pack`, cenários…). As 4 restantes são cópias repetidas (ids terminados em "_") e ficam inteiras. `--so-atlas` mantém o tipo que cada folha já tinha (sem isso, auras e faíscas iam para "personagens").

## 2026-11-19 — Fundo preto dos efeitos do Drag Warriors + por que efeitos do KODAIKA são cinza
- `tools/aditivo_acervo.py <prefixo>`: converte, direto nos atlas, os quadros de efeitos feitos para mistura aditiva (critério e conta do `extrair_mugen.py`; só sprites do tipo "efeitos"). Drag Warriors: 58 de 376 quadros em 44 sprites.
- Efeitos "sem cor" do KODAIKA (relato do usuário): não é erro da extração. No M.U.G.E.N muitos efeitos são desenhados com uma paleta-molde cinza (ex.: Gohan, paleta 7500,1) e o personagem troca por uma das paletas coloridas do mesmo grupo (7500,2…19) na hora do golpe (RemapPal no .cns) — o mesmo desenho vira aura azul, dourada etc. O acervo guarda o molde. Quadros quase cinza nos sprites `kaw_*_efeitos`: Goku SSGSS 298/355, Janemba 268/314, Gohan 125/128… Opções apresentadas ao usuário: cor no clipe de efeito do Estúdio (tinge qualquer efeito cinza) ou gerar versões coloridas com as paletas do próprio jogo.

## 2026-11-19 — Seletor de sprites: tela cheia, tamanho dos cartões e informações
- Pedido do usuário: poder expandir a janela "Escolher efeito/sprite" e ver mais informações. Na barra do seletor (`js/estudio/seletor.js`): botão ⛶/🗗 (janela em tela cheia, `.es-modal-caixa.cheia`) e "Cartões pequenos/médios/grandes" (96×72, 150×112, 220×165; variáveis CSS `--cartao-w/h`), lembrados no aparelho (`seletor_cheia`, `seletor_tam`). Cada cartão ganhou a linha "N quadros · duração (🔁 se repete) · L×A" (maior quadro, já com a escala do sprite) e a dica com o id do sprite e a escala.
- Aba Sprites: ☆ em cada animação da lista (pedido do usuário) — o mesmo menu do seletor (`FF.Favoritos.botao(sprite, anim)`: tipo + pastas); a animação favoritada aparece em "⭐ Meus favoritos"/pastas no seletor do editor de cenas.

## 2026-11-19 — Seletor: seções que fecham, marcar vários e quadros "esburacados" do KODAIKA
- Pedido do usuário: "📁 Minhas pastas" e "Do jogo" abrem/fecham como as categorias do acervo (▾/▸, estado lembrado no aparelho: `ff_estudio_pastas_fechadas` por seção em `FF.listaPastas` — vale também para o seletor de sons — e `seletor_jogo_fechado`; "Do jogo" só monta a lista quando aberto).
- Pedido do usuário: marcar vários cartões no seletor de sprites, como no de sons. Caixinha em cada cartão, Ctrl/Shift+clique (Shift = intervalo) ou arrastar uma caixa no espaço vazio da grade; com algo marcado, clicar num cartão marca em vez de escolher. Barra embaixo: Marcar todos, Limpar, ⭐ Favoritar / pasta (`FF.Favoritos.menuVarios`), 🗑 Excluir (com confirmação; vão para a Lixeira, um commit só via `setDepois`) e, quando quem abriu passa `aoEscolherVarios`, "➕ Pôr na trilha". No editor de golpes (duplo clique num clipe de Efeito ou Projétil): o 1º marcado entra no lugar do clipe e os outros vêm em seguida na mesma trilha, um depois do outro (pela duração de cada um).
- Atalho ✂ para a aba Sprites (pedido do usuário): botão ✂ em cada cartão do seletor e "✂ Editar na aba Sprites" na barra de marcados (com 1 marcado). Fecha o seletor e abre o sprite/animação na aba Sprites (`FF.Estudio.editarSprite(id, anim)` em `nucleo.js`; pergunta antes se houver mudança não salva lá).
- Bug do vídeo do usuário (Bardock UI, `Acao_470`: só o 1º quadro da chama azul aparecia, os outros viravam contornos soltos): no SFF v1, "mesma paleta" quer dizer "a do sprite anterior". O extrator aplicava o .act do personagem em todo sprite "mesma paleta"; agora só quando o anterior usava a paleta base (`tools/mugen/sff_extract.py`). Os 24 personagens com SFF v1 foram extraídos de novo e o acervo KODAIKA refeito com `extrair_mugen.py`.

## 2026-11-19 — Projétil: espera no ar e duração total
- Pedido do usuário: projéteis que carregam no ar antes de ir ao alvo. Clipe de projétil ganhou `espera` (s parado no ponto de saída, animando e crescendo) e `d` (tempo total = espera + voo; manda no lugar da velocidade). Motor: `spawnProjectile`/`atualizarProjetil` (`js/battle/battle.js`; o anel de QTE conta a espera). Estúdio: campos "Espera no ar" e "Duração total", borda direita do clipe estica (grava `d`), parte escura do clipe = espera.
- Controle pela tela (pedido do usuário): com o cursor na espera, arrastar o projétil parado move o ponto onde ele carrega (= saída, `deDx/deDy`); alças de tamanho e giro continuam; voando, arrastar continua mexendo só no desenho.

## 2026-11-19 — Ordenar listas e mover sprites para pastas
- Pedido do usuário: ordenar as listas (↕ Ordem padrão / Nome A→Z / Z→A / Mais / Menos). Seletor de sprites: na coluna da esquerda (sprites dentro de cada grupo; `seletor_ordem_lado`) e na grade (cartões; `seletor_ordem_grade`). Aba Sprites: lista de sprites (`sprites_ordem`) e de animações (`sprites_ordem_anims`). Helpers `E.seletorOrdem`, `E.ordenar`, `E.qtdAnimsSprite` (`nucleo.js`).
- Pedido do usuário: organizar os sprites "perdidos" movendo-os para as pastas dele. `spritesInfo[id].pasta = "<pasta>"` (`FF.Favoritos.moverSprites/pastaDoSprite/movidos/menuMover` em `js/core/favoritos.js`): o sprite sai do lugar original (acervo/do jogo) e passa a morar só na pasta, no seletor e na aba Sprites. Botão 📂 em cada sprite das duas listas, ou arrastar o sprite até a pasta; "↩ Voltar para o lugar original" no mesmo menu. Renomear a pasta leva os movidos junto; apagar a pasta devolve eles.
- Cartões do seletor (animações) também se arrastam até uma 📁 pasta (levam todos os marcados): entram na pasta e continuam no sprite deles (`FF.alvoDePasta`, tipos `application/x-ff-sprites` / `x-ff-anims`). Aba Sprites: as pastas ficam dentro de um título "📁 Minhas pastas" que abre/fecha (vazias aparecem para poder soltar nelas).
- Aba Sprites: a barra de rolagem da tira de quadros cobria os números (altura fixa de 96 px). Agora a tira tem altura automática e a barra fina fica embaixo dos quadros.
- Pedido do usuário: colunas laterais que esticam (para ler nomes compridos). `E.ladoRedimensionavel(aside, chave, lado, larga)` (`nucleo.js`): borda arrastável e botão » / « no meio da borda (alterna largura normal ↔ larga; duplo clique na borda volta ao normal); largura lembrada no aparelho (`lado_<chave>`). Aplicado nas duas colunas da aba Sprites e da aba Golpes.
- Ajuste (usuário achou pouco intuitivo, o » ficava em cima da barra de rolagem): o botão » / « foi para o título de cada coluna (1º `.es-titulo`, recolocado se o título for redesenhado) e a borda arrastável ficou fora da coluna.
- Pedido do usuário: o mesmo » / « e borda arrastável no seletor de sprites/efeitos (coluna da esquerda, `seletor_esq`), no seletor de sons e vozes (`sons_esq`) e nas colunas da aba Personagens. `E.ladoRedimensionavel(..., o)` ganhou `o.titulo` (onde fica o botão), `o.irmao` (borda fora da coluna, para colunas que rolam sozinhas) e `o.antes`.
- Pedido do usuário: no seletor de sprites, clicar num cartão só marca (não escolhe mais na hora). Quem usa é o botão da barra: "➕ Pôr na trilha" (editor de golpes, 1 ou vários) ou "✔ Usar" (outros lugares, com 1 marcado). Duplo clique num cartão usa na hora. Testes `acervo.js` e `estudio_seletor.js` passaram a usar duplo clique.
- Pedido do usuário: caixinhas para marcar vários sprites nas listas (coluna da esquerda do seletor e lista da aba Sprites), Shift = intervalo. Barra dos marcados: 📂 Mover (para uma pasta), ⭐ (favoritar/pôr na pasta sem tirar do lugar), 🗑 (Lixeira, só sprites do acervo) e ✕. No seletor a barra gruda no pé da coluna.
- Bug (usuário): a caixinha clicada por último aparecia desmarcada embora estivesse marcada. O `preventDefault` no clique do checkbox faz o navegador desfazer o ✓ depois do evento; agora a marca é repintada logo em seguida (seletor: coluna e cartões; aba Sprites).

## 2026-11-20 — ▦ Separar sheet (aba Sprites)
- Pedido do usuário: ferramenta para separar sprites que ainda são folhas (sheets). Botão "▦ Separar sheet" na barra da tira de quadros e no painel do quadro (`separarSheet()` em `js/estudio/sprites.js`). Lê os pixels do quadro atual (`FF.EstudioArq.pixelsDoQuadro`) e acha os desenhos: **Automático** (`FF.Imagem.componentes`: juntar pedaços a até N px, ignorar sujeiras) ou **Grade** (`FF.Imagem.grade`, colunas×linhas já sugeridas por `detectarGrade`, margem, espaço, recortar a sobra vazia). "Fundo de cor sólida" ignora a cor da borda na detecção. Prévia com zoom e caixas numeradas (clique tira/põe uma caixa). Origem: pés alinhados na linha da folha (personagens), pés de cada quadro ou centro (efeitos).
- Os quadros novos apontam para pedaços do MESMO atlas (nenhuma imagem é gravada). Resultado: substituir o quadro (salvar depois), criar uma animação nova ou uma animação por linha da folha (`<nome>_1`, `_2`…, já salvas).

## 2026-11-20 — Tela 1280×720 (16:9) e lutadores mais espaçados
- Pedido do usuário (achava tudo colado; escolheu a opção "mudar a base para 1280×720 e espaçar"). Tela lógica 1084×580 → **1280×720** (`FF.BW`, `FF.H`); telas mais largas até 1600 (`main.js`), canvas do `index.html` e `--asp` (CSS) em 16:9. Lutadores com o mesmo tamanho em pixels → sobra ~18% de largura e ~24% de altura.
- Perspectiva diagonal: horizonte 330, fileiras de 455 a 660 (faixa de profundidade 205 px, antes 148) e cada time espalhado por ~290 px (antes 175).
- Compatibilidade: tudo que foi montado na tela antiga fica centralizado por `FF.legado()` — posições das batalhas, efeitos e camadas presos na tela, teleporte/movimento para um ponto da tela (x da faixa antiga; o Estúdio deixa arrastar de -98 a 1182). `chaoY` dos cenários + 140. Faixa com o nome do golpe ("AÇÃO!", nome) desceu para baixo dos painéis do HUD (y 248).
- Estúdio: palco em 1280×720. Teste `batalha.js` abre em 1280×720. As falhas de `estudio_melhorias` (Genki Dama, teleporte medido na visão diagonal, guia da saída do projétil) já existiam antes desta mudança.

## 2026-11-20 — Efeito "Até o alvo" (raios que saíam da tela)
- Vídeo do usuário: no Kamehameha (efeitos `kamehameha 2 loop/fim` do `swz_especial_39_1`), o raio passava do alvo e saía da tela. Causa: o clipe do raio estava preso no **alvo** com X fixo (-572 px) — com a perspectiva/tela nova a distância até o alvo muda e o desenho (476 px de comprimento) não acompanha.
- Novo campo no clipe de efeito: `ateAlvo` ("Até o alvo" no Estúdio): **✂ Cortar no alvo** (esconde o que passa do peito do alvo) ou **↔ Esticar/encolher até o alvo** (a ponta de trás fica, a da frente vai até o alvo). Calculado quando o efeito nasce (`js/battle/linha.js`), desenhado com recorte/escala no eixo do efeito, junto com o giro (`battle.js`, `desenharFx`). Recomendação ao usuário: prender o raio no "Ponto de disparo" + "Até o alvo".

## 2026-11-20 — Palco do Estúdio: fileiras e quem é atacado
- Pedido do usuário: testar os golpes nos 3 lugares onde os lutadores aparecem e escolher quem é atacado. Painel Palco: "🎯 Quem é atacado" (o Alvo ou um aliado dele; `cfg.alvoIdx`), "Fileira de quem solta" e "Fileira do alvo" (`cfg.filaAtk/filaAlvo`: frente/meio/fundo). Barra do palco: botões 🧍 1 2 3 e 🎯 1 2 3 (clique de novo volta à fileira do jogo). Só na visão Diagonal.
- Motor: `Fighter.profFixa` (0 / 0,5 / 1) em `montarPerspectiva` — quem tem fica nela e os outros do time pegam as fileiras que sobram, mais perto das que teriam (`palco.js` aplica a partir do cfg).

## 2026-11-20 — 🧩 Montar animação (aba Sprites, coluna da direita)
- Pedido do usuário: pegar quadros da tira de baixo, um por um, e montar uma animação nova sem recortar. Painel "🧩 Montar animação" embaixo das propriedades (`montarPainelMontagem/renderMontagem/desenharPreviaMont` em `js/estudio/sprites.js`): arrastar quadros da tira até o painel (leva os escolhidos; a tira não muda) ou "＋ Escolhidos"/"＋ Todos"; reordenar arrastando, ✕ tira, duplo clique duplica, ⇄ inverte; prévia alinhada pela origem no fps escolhido (repetir ou não); nome + "💾 Salvar como animação nova" (`FF.EstudioArq.salvarAnim`). Quadros apontam para os mesmos pedaços do atlas. Uma montagem por sprite (memória da sessão); dá para trocar de animação no meio e continuar pegando quadros. Painel abre/fecha pelo título.

## 2026-11-20 — Subpastas
- Pedido do usuário (combinado depois de debater e ver uma prévia): subpastas nas pastas do Estúdio. O nome da pasta é o caminho ("Android 18/Golpes"; as pastas antigas não mudam). `FF.criarFavoritos` ganhou `arvorePastas`, `descendentes`, `folha/paiDe/nivel`, `itensPasta(nome, comSub)`, `moverPasta`, `renomearFolha`, `renomearPasta` (leva subpastas e sprites movidos) e `apagarPasta(nome, tudo)` (pergunta: só ela — as subpastas sobem um nível — ou com as subpastas; itens nunca são apagados).
- `FF.listaPastas` (seletor de sprites e de sons): árvore com recuo e ▸/▾ (lembrado no aparelho; a pasta aberta na grade abre a árvore até ela), ＋ subpasta / ✏ / 🗑 aparecem ao passar o mouse, arrastar uma pasta para dentro de outra (tipo `application/x-ff-pasta`) ou para o título "Minhas pastas" (primeiro nível). Abrir uma pasta com subpastas mostra tudo, separado por título de subpasta na grade ("Soltos na pasta" só quando houver). Menus ⭐ e 📂 listam as pastas em árvore. Aba Sprites: pastas em árvore (arrastáveis); aba Favoritos: "Pai › Filha" na ordem da árvore.
- Regra nova de trabalho (pedido do usuário): debater as opções antes de executar e só fazer depois da confirmação.
- Bug (usuário: "não consigo mover as sprites para a pasta"): arrastar animações para uma pasta só copiava (ficavam na pasta de origem). Agora, com a grade mostrando uma pasta, arrastar um cartão para outra pasta **move** (sai da origem — inclusive de subpasta); com **Ctrl** copia (`FF.Favoritos.moverItens`; o cartão leva `[id, anim, origem, inteiro, movido]`; sprite movido pelo 📂 muda de pasta inteiro). Barra dos marcados: "📂 Mover para…" (`menuEscolherPasta`, árvore + nova pasta). Colunas com pastas rolam sozinhas ao arrastar perto da borda (`FF.autoRolarArraste`: seletor de sprites, seletor de sons, lista da aba Sprites).
- Pedido do usuário (opção B, debatida): botão "👁 Mostrando tudo / 🙈 Escondendo o que está em pastas" na barra do seletor de sprites (`seletor_esconder_pastas`). Ligado, fora das pastas/favoritos, a grade esconde as animações (e sprites inteiros) que já estão em alguma pasta; a contagem mostra quantas ficaram escondidas. Só filtro de visão, não muda dados.
- Bug (usuário): o menu "📂 Mover para a pasta" com muitas pastas não rolava e passava da tela. Menus ⭐/📂/escolher pasta agora têm altura máxima da tela com barra de rolagem e ficam sempre dentro da tela (`FF.menuNaTela`), mesmo quando o botão que abriu está numa parte rolada da lista.
- Bug (usuário: pasta "Vegeta › Base" mostrava 38 mas abria vazia): os 38 eram do sprite `mc_b_1`, que estava na Lixeira. Contador das pastas agora conta só o que aparece e mostra o resto à parte ("0 +38🗑"); dentro da pasta, aviso "N itens desta pasta são de sprites na Lixeira" com ♻ Restaurar ali mesmo. O 🗑 dos sprites (seletor e aba Sprites) foi para o fim da linha, separado do 📂, e passou a pedir confirmação (teste `acervo.js` confirma o diálogo).

## 2026-11-20 — Sincronia aba Sprites × seletor de sprites (etapa 1 de 2)
- Pedido do usuário (opção A em duas etapas, debatida): as duas listas de sprites andam juntas. Etapa 1: (1) atualização ao vivo — `E.aoMudarEdicoes(fn)` (ouve `FF.Edicoes.ouvintes`, com espera): mudou pasta/favorito/Lixeira/nome em um lugar, o seletor aberto e a aba Sprites se redesenham; (2) ajustes compartilhados — ordem `nav_ordem` e filtro "esconder o que está em pastas" `nav_esconder` (botão 👁/🙈 também no título "Animações" da aba Sprites, filtrando a lista de animações); (3) as pastas da aba Sprites mostram também as **animações** (clicar abre o sprite já nela) e começam fechadas; (4) a busca da aba Sprites acha pelo nome das animações (`E.animsDoSprite` + índice `indice_anims`).
- Etapa 2 (próxima): uma coluna só ("navegador de sprites") usada nos dois lugares.
- **Etapa 2:** navegador de sprites único (`js/estudio/navegador.js`) nas duas colunas (seletor e aba Sprites): mesma árvore (⭐ favoritos por tipo, 📁 pastas com subpastas, 🎮 Do jogo, acervo categoria → tipo, 🗑 Lixeira com ♻), mesmas linhas de sprite (caixinha, miniatura, nome, nº de animações; ✏ 📂 ☆ 🗑 ao passar o mouse; arrastar para pasta), mesma barra de marcados, mesmos grupos abertos (`nav_abertos`). No seletor, clicar no nome de um grupo escolhe a fonte da grade (categoria, tipo, pasta, "Do jogo" — fonte nova `jogo` —, favoritos, Lixeira); na aba Sprites, as pastas/favoritos listam sprites e animações (🎞 abre o sprite já na animação). Removidos o código antigo das duas colunas. Testes `acervo.js` usam `data-chave` dos grupos.
- Corrigidos de passagem: botões dos cartões do seletor (🗑 ✏ ✂) em coluna à esquerda — no cartão pequeno o ✂ cobria a ☆ (o teste `estudio_melhorias` travava ali); cartão da Lixeira do seletor quebrava (`x is not defined`). Falhas que já existiam: `estudio_melhorias` (Genki Dama, teleporte/arremesso medidos na diagonal, guia da saída, sons/Bills dependem das edições do usuário) e `estudio_seletor` (o menu do jogo agora abre por ATAQUES).

## 2026-11-20 — Raio elástico desfeito
- O usuário não gostou do resultado do raio elástico (modo ↔ Raio, "🔁 Repetir o corpo até o alvo", "↔ Estender raio…") e pediu para desfazer: commit revertido. Ficaram nas edições dele um campo `raio` (ignorado) e uma animação `_longo` que ele criou (é uma animação comum).

## 2026-11-20 — Gohan Teen: animações restauradas
- Usuário: a pasta "Teen" mostrava 32 mas abria com 7. As outras 34 animações do `mc_b_102` tinham sido excluídas (`sprites.mc_b_102.*.apagada`, um envio às 18:04). Ele clicou "♻ Restaurar todos" na Lixeira, mas esse botão só restaura sprites inteiros (trouxe de volta 277 sprites ocultos) — as animações excluídas continuaram. Restaurei só as 34 dele direto no `data/edicoes.js`.
- Não mudei o botão: nas edições há 1441 animações excluídas (25 sprites, a maioria KODAIKA), então incluir animações no "Restaurar todos" desfaria limpezas de propósito. Opções em debate com o usuário (contador da pasta sem as excluídas, aviso com ♻ só da pasta, Lixeira separando sprites/animações).

## 2026-11-20 — Bugs: animações "sumidas" na página aberta
- Usuário: pasta "Teen" com 31 e a grade com 7; "não consigo mover nem excluir". Causa: o sprite já carregado na página só aplicava as exclusões ao carregar; quando as edições mudavam por fora (restauradas por mim no `edicoes.js`, ou a versão do GitHub que entra depois de cada envio), ele continuava sem as animações até recarregar. `FF.Mods.sincronizar()` (ouvinte de `FF.Edicoes`): volta ao original o que deixou de estar apagado/alterado e aplica o que passou a estar. Teste `node tools/testes/mods_sincronia.js`.
- Histórico do dia: 22:39 um envio de 32 exclusões do `mc_b_102` (barra "🗑 Excluir"), restauradas uma a uma até 22:41; 22:42 o sprite inteiro foi de "Teen" para "Teen SSJ" — ao mover cartões de animação que estão na pasta só porque o sprite inteiro está lá, o "Mover" leva o sprite inteiro (em debate com o usuário).

## 2026-11-21 — Lag nos menus de sprites
- Usuário: muito lag ao mexer nos menus. Medido com as edições dele: cada mudança travava ~0,5 s (aba Sprites) e ~1,5 s com o seletor aberto; abrir/fechar grupo ~0,5 s. Quase tudo em `FF.Favoritos.pastasDe` → `nomesPastas()` (ordenava todas as pastas com `localeCompare` a cada botão ☆/📁 de cada linha) e a coluna da aba Sprites redesenhando atrás do seletor.
- Combinado com ele (opções 1 e 2): `_cacheP()` em `FF.criarFavoritos` (nomes ordenados com `Intl.Collator` = `FF.compararNomes`, índice item → pastas e árvore, refeitos só quando as edições mudam); navegador escondido (outra aba ou atrás de uma janela) adia o redesenho até aparecer (e não redesenha enquanto se digita nele). Resultado: mudança 50 ms / 80 ms, abrir/fechar grupo ~0 ms. Teste `node tools/testes/desempenho_menus.js`. Opção 3 (redesenhar só o grupo aberto) fica para se ainda pesar.
- `tools/testes/acervo.js`: a Lixeira usa um sprite do ZL3 que esteja na lista (o usuário moveu o Nappa para uma pasta).

## 2026-11-22 — "Ordem" dos efeitos (quem fica por cima)
- Usuário: a pedra ficou por cima do efeito azul. Antes a ordem era fixa (faixa atrás/na frente dos lutadores; camadas sempre por baixo dos efeitos; entre efeitos, o que começou depois por cima). Combinado: campo **Ordem** (Normal / ⬆ Por cima / ⬇ Por baixo dos outros efeitos) nos clipes de efeito, projétil e camada (`ordem: "cima"|"baixo"`). `battle.js` desenha cada faixa em três passadas (baixo → normal → cima); `FF.Cena.desenhar` aceita o filtro de ordem. Teste `node tools/testes/ordem_efeitos.js`.

## 2026-11-22 — Alças dos efeitos no lugar certo (perspectiva)
- Usuário: as alças do efeito (pedras) ficavam longe do desenho no palco. Com a perspectiva diagonal o motor leva os efeitos presos em quem solta para a diagonal (`FF.Linha.mapaPersp`) e muda o tamanho pela fileira, mas as alças usavam o ponto de antes. `palco.js gravarRef` guarda `r.mapa` (a mesma conta, com as posições do instante do disparo) e `r.kp`; `golpes.js` desenha as alças em `pontoEfeito` (círculo no tamanho da fileira) e o arrasto da alça branca desfaz a conta (`desfazerMapa`, 2×2 pela derivada) — o efeito segue o mouse 1 para 1. Teste `node tools/testes/estudio_alcas_persp.js` (3 combinações de fileiras).

## 2026-11-22 — 🗂 Organizar acervo (tela dividida)
- Pedido do usuário (debatido com modelo): separar o acervo nas pastas de personagem ficou difícil (lista imensa). Botão **🗂 Organizar** no título "Sprites" da aba Sprites abre `js/estudio/organizar.js` (`FF.EstudioOrganizar.abrir()`): à esquerda os sprites de um jogo/categoria (filtro de tipo, "Só sem pasta", busca, cartões grandes com miniatura, clique marca, Shift marca intervalo, duplo clique abre na aba Sprites); à direita as pastas por **trilha** (Minhas pastas › Personagens › Broly), busca de pasta, "⬇ Pôr aqui" e "＋ Nova pasta aqui" (com marcados, já recebe). Clicar numa pasta com marcados (ou arrastar cartões até ela) move os sprites inteiros (`FF.Favoritos.moverSprites`; pastas de caminho que só existem implicitamente são criadas). **🪄 Sugerir por nome**: reconhece ~50 personagens pelo nome do sprite (Goku Black/Gogeta/Vegito/Gohan antes de Goku; Android 13–21) e usa uma pasta existente com o nome (ou sinônimo: Krillin/Kuririn, Bills/Beerus…) ou cria Personagens/<Nome>; chips por personagem marcam o grupo; "Mover todas as sugestões" confirma e move. Teste `node tools/testes/estudio_organizar.js`.
- `tools/testes/acervo.js` falha antes desta mudança também: procura cenários do ZL3 soltos e o usuário já pôs todos em pastas.
- **Organizar, parte 2** (pedido do usuário; opção A debatida): duplo clique num sprite abre as **animações** dele na mesma tela (cartões com quadros, duração e tamanho; prévia tocando ao passar o mouse; marca por clique/Shift; arrastar). Clicar numa pasta move as animações marcadas: entram nela e saem das outras pastas soltas; **na pasta onde está o sprite inteiro, elas deixam de aparecer** (filtro no `seletor.js`: item que só está lá pelo sprite inteiro some se a animação está em pasta fora desta e das subpastas). O cartão de sprite também toca a prévia ao passar o mouse e tem ✂ para abrir na aba Sprites.
- **Organizar, parte 3** (pedido do usuário: lista de pastas tipo playlist do Spotify; ele deixou a escolha comigo): "Ver como" nas pastas do Organizar — ☰ Compacta (linhas finas), ▤ Lista com capa (padrão: capa = 1º sprite/animação da pasta, nome, "N subpastas · M itens") e ▦ Capas (grade de capas grandes, boa para arrastar). Capas carregam só quando aparecem; escolha lembrada (`org_vista`). Mover/abrir/arrastar iguais nas três. A coluna da esquerda (seletor e aba Sprites) continua como estava — dá para levar a compacta/lista com capa para lá depois.
- Organizar (pedido do usuário): barra de letras (# A B C … Z) acima das pastas; clicar pula para a 1ª pasta com a letra e ela pisca; letras sem pasta ficam apagadas; só aparece com 8 pastas ou mais no nível aberto.
- Organizar (pedido do usuário): o "＋ Nova pasta" foi para a linha do "Ver como" (à direita, sempre à vista); o item do fim da lista saiu.
- Organizar (pedido do usuário): com uma pasta aberta à direita, "Dentro de <pasta> (N)" mostra o que está nela (só nela, sem as subpastas): miniatura com prévia ao passar o mouse, nome, se é sprite inteiro ou animação (e de qual sprite); ↩ tira da pasta (sprite movido volta ao lugar de origem; animação sai da lista da pasta); duplo clique abre o sprite à esquerda.

### 2026-11-23 — Organizar acervo: renomear e Lixeira
- Cartões de sprite e de animação ganharam ✏ (renomear só o nome exibido: `spritesInfo.nome` / `nomesAnims`) e 🗑 (Lixeira: `spritesInfo.oculto` para sprites do acervo, `{apagada: true}` para animações), além do ✂ — aparecem ao passar o mouse.
- Botão "🗑 Lixeira (N)" no topo manda os marcados (sprites, ou animações quando aberto "dentro" de um sprite). Sempre pede confirmação; restaura-se pela 🗑 Lixeira da aba Sprites.
- Teste: `tools/testes/estudio_organizar.js` (✏ e 🗑).

### 2026-11-23 — Aba Sprites: ⬇ Baixar e ⬆ Trazer de volta
- `js/estudio/sprites_io.js` (`FF.EstudioIO`): baixa a animação aberta como folha PNG, ZIP (um PNG por quadro + anim.json), APNG ou GIF. Todos os quadros em células do mesmo tamanho (margem de 8 px) com os pés no mesmo ponto; fps, célula, âncora, durações e pontos de disparo vão no tEXt "FinalFlash" dos PNG e no anim.json.
- Trazer de volta aceita folha, ZIP, APNG ou GIF: corta as células, apara, recalcula a origem, junta quadros iguais e grava a imagem como atlas extra (`FF.EstudioArq.adicionarImagens`). Opções: substituir os quadros da animação aberta (fica no editor, Ctrl+Z, salvar) ou importar como nova animação (já salva). Sem os dados do Estúdio, a geometria vem da animação aberta.
- Teste: `tools/testes/estudio_baixar.js` (ida e volta com pixels e origem iguais).

### 2026-11-23 — Lista de animações: renomear qualquer uma e apagar várias
- Aba Sprites: botão Aa (e duplo clique no nome) em todas as animações. As criadas por você mudam de nome de verdade; as do jogo original ganham só o nome de exibição (`spritesInfo.nomesAnims`), para não quebrar os golpes.
- Caixinhas nas animações (Shift = intervalo) + barra "☑ N · Todas · 🗑 Apagar · ✕": apaga várias de uma vez com uma confirmação (originais vão para "Apagadas").
- Coluna da esquerda: ✏ nas animações soltas dentro das pastas; sprites do jogo renomeados mostram o nome novo.
- Teste: `tools/testes/estudio_anims_lista.js`.

### 2026-11-23 — 🎞 Juntar em animação
- `js/estudio/juntar.js`: marque vários sprites soltos (caixinhas da coluna, Shift = intervalo, ou no Organizar) → "🎞 Juntar". Janela com a ordem (pelo nome, ▲▼ para ajustar), prévia animada, nome sugerido pelo prefixo comum, fps, loop, "mandar os soltos para a Lixeira" e "renomear o primeiro".
- Sem copiar imagens: as dos outros sprites viram atlas extras do primeiro e a animação aponta para elas. Por isso os soltos vão só para a Lixeira (não podem ser apagados de vez).
- Achei ~99 séries assim no acervo (~950 sprites, PW/DLZ/UH/DW…); a arrumação automática (opção B) ficou para depois, a pedido do usuário.
- Teste: `tools/testes/estudio_juntar.js` (ground_smash_fx_00…09 do Drag Warriors).

### 2026-11-23 — Propriedades escamoteáveis
- `E.ladoRedimensionavel(..., { esconder: 'rótulo' })` (nucleo.js): botão ⇥ no título esconde a coluna; fica uma aba fina vertical na borda ("⚙ Propriedades") que traz de volta. Lembrado no aparelho (`esc_<chave>`). Ligado nas Propriedades das abas Sprites e Golpes.
- Teste: `tools/testes/estudio_esconder.js`.

### 2026-11-23 — Correção: mudanças perdidas na fila de envio
- Bug em `FF.Edicoes.enviar()`: ao terminar, tirava as N primeiras da fila (`slice(l.length)`). Uma mudança no mesmo caminho feita durante o envio (o 🎞 Juntar renomeia o sprite logo depois de gravar o atlas) saía do meio da fila e o corte levava junto a seguinte — a animação nova nunca chegava ao GitHub ("TESTE 4" com 1 quadro só = a "folha" original). Agora tira só as que foram enviadas (mesmo caminho, valor e hora).
- `juntar.js` grava atlas + nome numa mudança só.
- Recuperadas no `data/edicoes.js` as animações perdidas, reconstruídas dos atlas gravados: dlz_1/animacao, dlz_8/TESTE, dlz_10_2/TESTE_2, dlz_10_3/TESTE_4 (fps 1).
- Teste: `node tools/testes/edicoes_fila.js` (falha com o código antigo).

### 2026-11-23 — 🎞 Juntar também animações
- `FF.EstudioJuntar.abrir` aceita animações (`"sprite#anim"`) além de sprites inteiros: a ordem é a da tela (▲▼ muda), a animação nova vai no sprite do primeiro; animações do mesmo sprite não criam atlas extra. Opção "apagar as animações juntadas" (desligada por padrão).
- Organizar, dentro de um sprite: marque animações → "🎞 Juntar em animação". Aba Sprites: barra das animações marcadas ganhou "🎞 Juntar".
- Teste: `tools/testes/estudio_juntar.js` (sprites, animações na aba Sprites e no Organizar).

### 2026-11-23 — ⇱ Separar em sprite próprio
- `js/estudio/separar.js`: uma animação que mora num sprite grande (ex.: Acao_1551 do Androide 18, 153 animações) vira um sprite só dela (`spritesNovos[sep_…]`, mesmos atlas, sem copiar). O original não muda. Nas pastas, o atalho vira o sprite novo (mora na pasta de onde veio o clique; nas outras fica atalho), ⭐ vai junto.
- Botões: ⇱ ao passar o mouse nas animações dentro das pastas (coluna da esquerda) e "⇱ Separar" na barra das animações marcadas da aba Sprites.
- Teste: `tools/testes/estudio_separar.js`. Se der problema, o usuário volta a falar (combinado).
- Separar agora TIRA do original por padrão nos sprites do acervo (o usuário quer assets limpos: aura, bola… sem ficar atrelados ao sprite de origem); nos do jogo vem desmarcado com aviso. Janela própria com a caixinha "Tirar do sprite original".
- Organizar: dentro de um sprite, marque animações → "⇱ Separar (N) → <pasta aberta à direita>"; no painel "Dentro de <pasta>", ⇱ nos atalhos de animação. Teste ampliado (bola do Bills/Twiss).

### 2026-11-24 — Camada "na profundidade"
- Efeito, projétil e camada ganharam o seletor "Camada" no Estúdio (no lugar da caixinha "Atrás dos lutadores"): na frente de todos (padrão, como antes) / na profundidade de quem solta / na profundidade do alvo / atrás de todos. Campo `prof: "quem"|"alvo"`.
- Motor (`battle.js` draw): com perspectiva, os itens "na profundidade" entram na ordem dos lutadores logo acima da referência (prio + 0,75): quem está mais embaixo (na frente) cobre o efeito. Sem perspectiva vale como "na frente". Golpes existentes não mudam (opção 1 do usuário).
- Teste: `tools/testes/profundidade.js`.

### 2026-11-25 — Organizar: tamanho dos quadros
- Controle 🔍 no topo do Organizar (64–280 px, duplo clique volta a 84) e Ctrl + roda do mouse na grade; vale para os sprites e para as animações de dentro; miniaturas redesenhadas na resolução nova; lembrado no aparelho (`org_tam`). CSS por `--org-tam`.
- Testes do Organizar/Juntar trocaram zl3_cell (o usuário mandou para a Lixeira) por zl3_chaos.

### 2026-11-25 — Organizar: renomear pastas
- ✏ ao passar o mouse em cada pasta/subpasta do painel da direita (nas 3 vistas) e ao lado da trilha (pasta aberta): edita no lugar; usa `F.renomearFolha` (subpastas, itens e sprites movidos acompanham); a pasta aberta continua aberta com o nome novo.

### 2026-11-26 — Efeito: 📌 Fixar no começo do golpe
- Efeito ganhou `fixar: true` (caixinha "📌 Fixar no começo do golpe", logo abaixo de "Preso em"): o ponto (pés/peito de quem solta, disparo, peito/pés do alvo) vem da foto tirada no começo da linha do tempo (`FF.Linha.foto`/`pontoFoto`, `viva.foto`), então mover o clipe na trilha não muda o lugar. A perspectiva e o tamanho da fileira usam a mesma foto; as alças do palco também (palco.js gravarRef).
- Teste: `tools/testes/efeito_fixar.js`.

### 2026-11-26 — Movimento/teleporte: ⇋ Espelhar
- Clipes de movimento e teleporte ganharam "⇋ Espelhar" (`flip: true`): vira o lutador (flipExtra) durante o movimento e na chegada / ao reaparecer no teleporte, até o próximo clipe de animação dele (que decide o próprio "Espelhar") ou o fim do golpe. A silhueta de chegada no palco aparece espelhada também.
- Teste: `tools/testes/movimento_espelhar.js`.
- Movimento ganhou "↥ Começar reto" (`reto: true`): no começo desfaz giro/tamanho/espelhar herdados da animação anterior (antes o movimento partia do giro que a animação deixou e só mudava até o "Giro na chegada"). Teste em `movimento_espelhar.js`.

### 2026-11-26 — 〰 Caminho (movimento por vários pontos)
- Clipe novo na trilha do lutador: "〰 Caminho" (`tipo: "caminho"`, `pontos: [{x, y}]` — x na tela antiga como o Mover, y = altura a partir do chão). O lutador sai de onde está (o dx/dy da animação anterior vira posição, sem pulo) e percorre uma curva Catmull-Rom pelos pontos, medida pelo comprimento (sem parar nas junções). Ritmo: constante / acelera e freia / só freia. Opções: girar seguindo o caminho (+ ajuste de giro), virar sozinho, começar reto, espelhar, tamanho/giro na chegada, ficar girado.
- Motor: `FF.Linha.andarCaminho`, `curva`, `pontosCaminho` (perspectiva igual ao Mover). Estúdio: menu da trilha "〰 Caminho", propriedades com a lista de pontos (＋ Ponto, ✕), alças numeradas no palco + curva tracejada + silhueta na chegada; arrastar ponto (golpes.js `case 'ponto'`).
- Teste: `tools/testes/caminho.js`.
- Caminho: giro (↻) e tamanho (⤢) em cada ponto (`pontos[i].rot/esc`, vazio = mantém o anterior), suave entre os pontos (smoothstep pelos nós da curva, `curva().nos`, `FF.Linha.posesCaminho`); "Girar (voltas)"; com "girar seguindo o caminho" o ↻ é ajuste. Palco: silhueta na pose de cada ponto + alças azul (giro, `pgiro`) e amarela (tamanho, `pesc`) por ponto. Clipes antigos com rot/escala no clipe passam para o último ponto ao abrir.
- Caminho: pose da SAÍDA (`rot0`/`esc0`; linha "▶" nas Propriedades e alças azul/amarela "saída" em cima do lutador no palco). Antes a saída sempre herdava o giro da animação anterior e não havia como virar o boneco ali.

### 2026-11-26 — Palco: nada mais some fora da tela
- Alças presas na borda: o que sai do que o palco mostra tem a alça desenhada/clicável na borda, com seta apontando para onde está (`G.prender(h)`); arrastar traz de volta.
- "⌖ Trazer para a tela" no topo das Propriedades (efeito, animação, camada, projétil, movimento/teleporte para ponto, caminho): `G.trazerParaTela()`.
- "🔍 Fora" na barra do palco (`palco.opts.fora`): o palco encolhe (0,62) e mostra uma faixa escura em volta com a borda "tela do jogo"; `palco.deCanvas/visivel/escalaFora` (pontoTela usa a mesma conta).
- Teste: `tools/testes/fora_da_tela.js`.

### 2026-11-27 — Correção urgente: envio parado desde 25/11 ("Unexpected end of JSON input")
- `data/edicoes.js` passou de 1 MB (1,13 MB; `spritesNovos` = 771 KB, 1526 sprites do ⇱ Separar). Acima de 1 MB a API de contents manda `content` vazio (encoding "none") → `JSON.parse("")` → erro; nada foi enviado desde 25/11 11:40 (8916 pendentes no aparelho do usuário).
- `FF.Edicoes.lerRemoto()`: pede `Accept: application/vnd.github.object` (sha) e, sem conteúdo, lê o arquivo cru (`application/vnd.github.raw`, até 100 MB). Texto vazio = erro sem gravar (nunca sobrescreve com vazio). `gravarArquivo` usa o mesmo cabeçalho.
- `gravarPendentes`: se o localStorage encher, tenta liberar a cópia `ULT` e, se não der, marca `cheio` e o painel ☁ avisa (antes falhava calado).
- Teste: `tools/testes/edicoes_fila.js` (arquivo grande simulado).
- Pendente: o arquivo vai crescer com as 8916 mudanças; proposta de guardar os sprites separados como referência (sem copiar os quadros) para encolher.

### 2026-11-27 — Efeito: 📍 Ficar junto do lutador
- `junto` no efeito (`FF.Linha.efeitoJunto(c)`: padrão = `seguir`; "tela" nunca): na diagonal o efeito não passa pelo `mapaPersp` nem ganha a inclinação automática — fica no mesmo lugar em relação ao boneco em qualquer fileira (só o tamanho acompanha). Resolve linhas de velocidade/poeira que saíam do lugar conforme a perspectiva. Palco (gravarRef) usa a mesma regra para as alças.
- Atenção: efeitos já montados com "Acompanha o lutador" passam a ficar junto (pedido do usuário).
- Teste: `tools/testes/efeito_junto.js`.
- Caso do usuário (kamehameha_kaioken, poeira "Loop"): estava "Preso em: peito do alvo" com X −541 — a posição dependia da distância até o alvo, que muda de luta para luta. Trocar "Preso em" agora recalcula X/Y para o efeito não sair do lugar (`G.trocarAncora`, pontos gravados pelo palco em `r.pontos`); indo de alvo/tela para quem solta, já liga "junto do lutador". Teste: `tools/testes/efeito_trocar_ancora.js`.

### 2026-11-27 — Desfeito: "Fileiras durante o golpe"
- O usuário testou e não gostou: revert do commit ef62569d (cena do golpe / alvo vem para a fileira e o alinharFileira instantâneo no palco). Nenhum golpe salvo usava o campo. Próximo passo em debate: ajustes por fileira do alvo nos clipes e uma revisão do motor (redundâncias).

### 2026-11-27 — ✏ Ajuste por combinação de fileiras
- Clipe ganha `ajustes: {"<fila quem solta>><fila alvo>": {campos}}` (filas frente/meio/fundo pelo `prof`: <0,3 / >0,7). O motor aplica na hora de tocar (`FF.Linha.chaveFileiras/comAjuste` em `iniciar`); campos: posição, giro, tamanho, pontos, chaves, arco, dist, flip, alpha.
- Estúdio: botão "✏ Só nesta combinação" na barra do palco (ao lado de 🧍/🎯). Ligado: os clipes mostram a combinação atual e o que mudar fica nela (`c._base` guarda o base só durante a edição; `linhaBase()` no salvar, `restaurarBase` ao abrir); trocar fileira com o modo ligado guarda e liga na nova. Props: aviso + "↺ Usar o base aqui"; linha do tempo marca ◆N. O palco desligado mostra/edita o base (`b.semAjustes`).
- Teste: `tools/testes/ajuste_fileiras.js`.
- Revisão do motor/Estúdio (só leitura) em `docs/REVISAO_MOTOR.md`: 9 itens com proposta e risco; aguardando o usuário escolher.
- Caso do usuário: os 10 ajustes do combo_kaioken estão só em `frente>frente` (palco com 🧍1/🎯1); na luta o Goku sozinho fica no meio → o jogo usa o base. Com o modo ✏ ligado, a barra ganhou "⤴ Usar como base" (o ajuste desta combinação vira o base dos clipes) e "⧉ Copiar para…" (grade 3×3 de combinações); nas Propriedades, "⤴ Tornar base" por clipe. Teste ampliado em `ajuste_fileiras.js`.

## 2026-11-27 — Cenas de golpe (estilo Budokai Tenkaichi)
- Golpes ganharam tipo: 👊 Normal (na formação), 💥 Rush e 🔥 Supremo (cortam para uma cena só com quem ataca e o alvo, em palco fixo). Classificação automática dos antigos (supremo → supremo; avança até o alvo → rush; resto → normal), trocável no Estúdio ("Tipo de cena").
- Opção "Cenas de golpe: Ligadas / Só supremos / Desligadas" em Opções e na pausa.
- Visão lateral removida (sempre diagonal); botão ◢/▬ saiu do palco. O palco mostra exatamente o que o jogo vai fazer.
- Teste novo `tools/testes/cenas_golpe.js`.
- Falta: o usuário testar os golpes com cena; se ficar bom, dá para limpar a UI de ajustes por fileira (🧍🎯 / "Só nesta combinação"), que perde o sentido nos golpes com cena.
- Mesmo dia: corrigido o desencontro palco × luta na cena (pontos de tela usavam a formação lateral, que muda com o tamanho dos times). Depois, a pedido: **todo golpe que acerta alguém vira cena** (normal = corte seco, rush/supremo = flash); saíram do Estúdio as fileiras (🧍🎯 e os selects) e o "✏ Só nesta combinação".
- Próximo passo conversado: câmera e entrada estilo Octopath Traveler (zoom no par, retrato no supremo, "espaço do golpe" para quando as cenas estiverem desligadas) — o usuário ainda vai decidir.
- Mesmo dia (tarde): entradas e saídas da cena editáveis por tipo e por personagem (clipes ✂ Corte, ✦ Clarão com cor, 🖼 Retrato); a Abertura do Supremo virou a entrada do Supremo (o que já estava salvo continua valendo). ⚡ Sparking por personagem: cena ao encher a Fúria + aura e pose parada enquanto dura (Personagens → Atributos). Painel do palco sem aliados do alvo e sem "Quem é atacado".
- Falta: o usuário montar as entradas/aura no Estúdio e dizer se o retrato e os tempos padrão estão bons.
- 🎭 Trilha do Alvo por personagem em cada golpe ("✏ Trilha só para <Alvo>" no painel do palco; os outros alvos usam a padrão). Teste da batalha passou a dar 300 s (as lutas ficaram mais longas com as cenas).
- 📱 Tela larga: a cena se espalha na largura da tela (golpes encostados na borda no palco ficam na borda no celular); botão "📱 Tela larga" no palco para conferir.
- 🪪 Cartão de ataque (estilo Attack of the Saiyans) em todo golpe que acerta: arte importada por golpe (propriedades do golpe) ou padrão por personagem/forma (aba Personagens), com recorte; sem arte, usa o banner do ZL3.
- ⏳ O golpe só começa depois que o cartão de ataque sai da tela (opção por golpe e tempo do cartão). Corrigido: "⚔ Na batalha" rodado de novo logo em seguida ficava parado.
- 🪪 O cartão de ataque virou um clipe da 🎬 Entrada da cena (quando aparece, lado, altura, deslizar/zoom; sons, clarão e efeitos junto); "♪ Som do cartão" por golpe. Teste `tools/testes/cartao_entrada.js`.
- Animação de Mover/Teleporte/Caminho (inclusive na trilha do Alvo) escolhida no seletor completo de sprites, de qualquer sprite (`spriteMov`).
- 🛡 Regra da defesa: último acerto defendido = sem queda/lançado/bater na parede do alvo (e efeitos presos nele); opção por clipe e "🛡 Defendido" no palco. Teste do Estúdio não falha mais quando a IA defende perfeito por sorte.


## 2026-11-28 — Madrugada (agendado 02:30, sem o usuário): limpeza + desempenho
- 🛟 Ponto de restauração: branch `restauracao-2026-11-28` no GitHub (commit 2cf911d7, antes de tudo). Cópias do edicoes.js/acervo em `tools/backup/`.
- Item 2 — edições assadas (`tools/assar_edicoes.py`): 4474 sprites separados viraram arquivos do acervo (`sep_*`), 4423 animações apagadas saíram dos arquivos, 6830 entradas de organização foram para `data/acervo/organizacao.js` (só o Estúdio). `data/edicoes.js`: 2,7 MB → 194 KB.
- Item 1 — acervo em repositório separado: código pronto (`js/core/acervo_url.js`, desligado) + `tools/separar_acervo.sh`. Não deu para criar o repositório daqui (a sessão só acessa o repositório do jogo): falta o usuário criar `Final-Flash-Acervo` (público, vazio, com Pages) e pedir para rodar o script.
- C: abertura antiga do Supremo removida (Vegeta migrado para `entrada.supremo.vegeta`). D: HUD antigo do ZL3 removido (o `hud_zl3` não é mais carregado na luta). A: ajustes por fileira removidos do motor e do Estúdio (teste `ajuste_fileiras.js` apagado). B: restos da visão lateral removidos. E: opção "Cenas desligadas" removida (ficam Ligadas e Só supremos).
- Ajuste: a entrada da cena termina no fim do último clipe que não é o cartão (`fimUtil`), senão "esperar o cartão: não" não valia; entradas padrão mais curtas (normal 0,2 s, rush 0,35 s).
- Desempenho: cache dos painéis do HUD (desenho da luta parada de ~5 ms para ~3 ms com CPU 4×; painéis 2,4 → 0,2 ms); `FF.Qualidade` (auto/alta/leve: no auto cai para 1× de resolução se ficar abaixo de 45 fps); toque sem atraso nos botões. Medido com `desempenho.js` (versão anterior × nova): golpe com CPU 4× 49 → 56 fps, draw 4,9 → 2,2 ms; CPU 1× draw 2,3 → 0,7 ms. Abrir a luta 3×3: igual (~2 s com CPU 4×).
- Testes: batalha OK; cenas_golpe, cena_entrada, cartao_entrada, cartao_ataque, defesa_final, alvo_por_personagem, tela_larga, caminho, anim_movimento, estudio OK. Falhas que já existiam no ponto de restauração (dependem dos dados do usuário: sprites movidos para pastas, categoria Cenários vazia): fim do acervo.js (seletor em cat:cenarios), estudio_separar/estudio_juntar/estudio_organizar (sprites de exemplo já movidos) e 5 itens do estudio_melhorias.
- Não mexido (pedido): itens 3 a 6 (converter formato dos golpes, pular/acelerar cenas, dividir arquivos grandes, modo de teste rápido).

### 2026-11-28 (tarde) — Acervo no repositório separado
- O usuário criou `GuizeraDan/Final-Flash-Acervo` (público) e ligou o Pages. Enviados 13.336 arquivos (1,1 GB) em 8 commits de ~150 MB.
- Aqui: `assets/img/acervo` e `assets/audio/acervo` saíram do Git (`.gitignore`), `FF.ACERVO_SEPARADO = true`. Por `file://` vale a cópia local, com reserva no site (`FF.reservaAcervo`). Testado num servidor local imitando o Pages (sprite e som carregam do repositório vizinho) e a luta de teste.

### 2026-11-28 (tarde) — KODAIKA: efeitos sem o contorno preto
- Causa: no M.U.G.E.N os efeitos usam mistura aditiva (marca "A" na 7ª coluna do .air: 100 mil quadros); o leitor do .air descartava a marca e só os quadros com muito preto puro viravam transparência — o resto ficou com halo escuro opaco.
- `tools/mugen/corrigir_aditivos.py`: acha cada quadro marcado nas definições de antes das edições assadas (`--ref restauracao-2026-11-28`) e converte só aquele retângulo no atlas (alfa = canal mais forte). 62 mil retângulos em 877 atlas; posições iguais (sprites separados, pastas e golpes continuam valendo). Ações do corpo (0–199, 5000–5999) ficaram de fora.
- Enviado ao Final-Flash-Acervo (3 commits, 372 MB; dá para voltar pelo histórico de lá). `air_parse.py` agora guarda a marca e `extrair_mugen.py` usa.

### 2026-11-28 (tarde) — ↔ Golpes do lado direito + prévias pretas
- Golpe soltado por quem está à direita: o que é fixo na tela (Mover/Teleporte para x, Caminho, efeitos e camadas na tela) não espelhava — no combo do Goku como inimigo os efeitos iam para a direita. Agora espelha no meio da tela (`FF.Linha.ladoTela/xTela`), com "↔ Não espelhar do outro lado" por clipe; alças do palco funcionam com "Quem solta é: inimigo". Teste `espelhar_tela.js`.
- Prévias pretas no seletor (sprites separados do KODAIKA): o site carrega certo; o cartão desistia para sempre depois de uma falha de rede. `loadImage` tenta de novo e o seletor volta a tentar o cartão.

### 2026-11-28 (noite) — ⚡ Clipe de raio de energia
- O usuário montava o Kamehameha com vários efeitos soltos (kame_start/scale/head). Novo clipe "⚡ Raio de energia": base + corpo (repetir ou esticar) + ponta, da mão até a borda / o alvo / uma distância, com crescer, segurar, sumir afinando, espessura e pulsar. Espelha, segue a diagonal e para no alvo se o último acerto for defendido. Teste `raio.js`.
- Não converti o Kamehameha dele: fica para ele montar com o clipe novo e comparar.

### 2026-11-28 (noite) — Elenco da Batalha Livre desligado
- A pedido (o teste já foi feito): `FF.Elenco.ATIVO = false`. A seleção mostra só os personagens do jogo, sem as abas dos pacotes; nada foi apagado. Para voltar: `ATIVO: true` em `js/core/elenco.js`.

### 2026-11-29 — Estúdio mais rápido nos menus
- Gargalo: a coluna de pastas percorria a lista inteira da organização assada (~7 mil sprites) para cada pasta. Índice em cache. Seletor: carregamento em paralelo, cartões em levas, sem concat quadrático; nomes das animações do acervo baixados em segundo plano.
- Antes → depois (CPU 4×): abrir o seletor 5 s → 1,6 s (1ª) e 0,4 s (seguintes); trocar de pasta ~3,7 s → ~0,5 s; aba Sprites 6 s → 1,2 s. No computador: seletor 1,2 s → 0,5 s, troca de pasta 0,8 → ~0,1 s, aba Sprites 1,3 → 0,3 s.

### 2026-11-29 — Estúdio: prévias leves e cache no aparelho
- Medido no site: o Estúdio levava ~14 s para ficar pronto (10 MB) e cada prévia do seletor baixava o sprite inteiro (16 prévias = 7,7 MB). Agora: a prévia baixa só a imagem do quadro e fica guardada no aparelho (IndexedDB); coluna e Organizar usam o mesmo; o Estúdio registra o service worker (segunda visita sem baixar de novo); palco carrega em paralelo; sem `hud_zl3` ao abrir.

### 2026-11-29 — Organizar: arrastar separa
- Dentro de um sprite no 🗂 Organizar, arrastar as animações marcadas (ou clicar na pasta com elas marcadas) separa cada uma num sprite próprio na pasta e tira do original (Apagadas); sprites do jogo perguntam antes. Selo com a quantidade durante o arrasto. Teste `organizar_separar_arrastar.js`.

### 2026-11-29 (noite) — Efeitos do Beyond Jump Ultimate Stars + Acervo 2
- Pedido: só os efeitos do BJUS (`T:\Dragon Ball\BJUS-1.0.1`), sem o contorno preto; personagens depois. `tools/extrair_bjus_efeitos.py` (um personagem por vez, estado de duplicados em `tools/bjus_estado.json`, `--fechar` grava a ficha `data/acervo/fontes/bjus.json` e o índice): efeito = ação com ≥50% dos quadros marcados "A" (aditivo) no .air; escuro vira transparência (alfa = canal mais forte, com piso 14 para o ruído cinza do fundo não virar um véu em caixa); meia resolução (`escala: 2`); quadros iguais entre personagens ficam num atlas só.
- 49 sprites `bjus_<personagem>_efeitos` (48 personagens de DB + `bjus_faiscas_comuns_efeitos`, as faíscas de acerto do `fightfx`), 91 MB, categoria "Beyond Jump Ultimate Stars".
- O Final-Flash-Acervo já está no limite do Pages: as imagens foram para o repositório novo **GuizeraDan/Final-Flash-Acervo-2**; `FF.ACERVO_REPOS` em `js/core/acervo_url.js` manda `bjus*` para lá.
- Os efeitos vêm em tons de cinza (o jogo original pinta na hora). Falta: opção de tingir efeito no motor; personagens e sons do BJUS.
- `tools/testes/acervo.js` atualizado: várias checagens dependiam de sprites do ZL3/Drag Warriors que o usuário já moveu para pastas ou separou (agora usam BJUS/Twiss/Chaos) e de classes da coluna antiga (`.ess-cat`).

### 2026-11-29 (noite) — 🎨 Cor nos efeitos
- Os efeitos do BJUS vêm cinza (o jogo pinta trocando a paleta na hora). Motor: `FF.Pintura` — `cor` + `corModo` ("brilho": miolo branco e borda colorida; "tingir": multiplica) + `corForca`, em efeitos, projéteis, camadas e raios, com cache por quadro. O antigo "matiz" (filtro CSS) continua para golpes salvos.
- Estúdio: o grupo "🎨 Cor" (antes só no projétil) aparece também em efeito, camada e raio, com "Jeito de pintar". Prévias do seletor mostram a cor padrão.
- Cor padrão: `tools/bjus_cores.py` lê nos .cns qual paleta colorida cada efeito usa e grava o matiz na animação — 1.792 efeitos dos 48 personagens (Raditz roxo, Kamehameha azul, auras douradas…). Os outros não são usados por Explod com paleta fixa e ficam cinza (dá para pintar no clipe).
- `estudio_melhorias.js`: a checagem da cor do projétil agora confere o modo brilho. Falhas antigas do mesmo teste (lançamento/explosões, efeitos empilhados, teleporte, encaixe da saída, sons) já existiam antes.

### 2026-11-29 (noite) — Beyond Jump: letra A
- Combinado fazer os outros personagens do BJUS por letra. Letra A: 39 personagens, 9.165 efeitos, +47 MB no Final-Flash-Acervo-2 (agora ~141 MB lá), já com as cores padrão (`bjus_cores.py`).
- Série de cada personagem (`tools/bjus_lista.json`, por conhecimento; os que eu não soube — Adam, Aeon, Akira, Aria, Ash — ficaram em "Outros"): no Estúdio a categoria Beyond Jump abre em subgrupos 📚 por série. Os de Dragon Ball ganharam a série "Dragon Ball".
- Próximo: letra B.

### 2026-11-29 (noite) — Beyond Jump: letra B
- 14 personagens (os de Dragon Ball da B já estavam), 3.308 efeitos, +13 MB (Acervo-2 com ~154 MB). Séries novas: Baki, Nanatsu no Taizai, Marvel, Hunter x Hunter, Bobobo-bo Bo-bobo, One Punch Man, Naruto. Próximo: C.

### 2026-11-30 (madrugada) — Beyond Jump: C e começo da D
- 18 personagens (Caesar … Dante). O computador desconectou no meio da D: falta de Deadpool até Hyoga (lista com nomes/séries já pronta em `tools/bjus_lista.json`; lotes em ordem alfabética).
- `acervo_comum.slug` agora tira acentos (Cú Chulainn → `bjus_cu_chulainn_efeitos`).
- Arrastar para pastas: testado na coluna da aba Sprites, no seletor e no Organizar — funcionando; esperando o usuário dizer de onde para onde aparece o 🚫.

### 2026-11-30 — Lado no palco + cor mais forte/marrom
- Palco: botão "➡ Solta da esquerda / ⬅ Solta da direita" ao lado do ⚔ Na batalha (atalho L) — o mesmo "Quem solta é" do painel, à mão.
- Cor: novos `corLuz` (claro/escuro), `corSat` (saturação) e `corSolido` (mais opaco) no `FF.Pintura`; no Estúdio a "Intensidade" virou controle deslizante (até 3 = cor cobre o miolo branco) + Claro/escuro, Saturação, Mais sólido, e botões Marrom, Marrom-escuro e Bege.

### 2026-11-30 (tarde) — Pendência anotada: quadros cortados no Mini Champion, Super Pixel Warriors e Ultimate Heroes
- O usuário viu quadros com pedaço do quadro vizinho (ex.: cópia do personagem cortada na borda direita) nos dois jogos de Construct 3. Os quadros de colunas coloridas são o teleporte do jogo, mas o vazamento é erro de verdade. Vai dar acesso aos originais em casa; anotado no ROADMAP (seção "🔧 Acervo — consertar").

### 2026-11-30 (noite) — Organizar: ✂ direto na animação + menos travadas
- Dentro de um sprite no 🗂 Organizar, cada cartão de animação ganhou ✂ (abre a aba Sprites já naquela animação); os itens do painel da pasta também.
- Desempenho: palco não redesenha com Organizar/seletor por cima; prévias guardadas no IndexedDB aos poucos (fila ociosa) em vez de centenas de toBlob de uma vez. `tools/testes/organizar_tempo.js` mede (CPU 4×; os números variam bastante). Proposto: folhas de prévias prontas por sprite (esperando o usuário).

### 2026-11-30 (noite) — Ponto de restauração
- Branch `restauracao-2026-11-30` (commit 650b8b88) no Project-Final-Flash e no Final-Flash-Acervo-2, antes da leva de melhorias que o usuário vai mandar. Para voltar: `git checkout restauracao-2026-11-30 -- .` (ou reset do main para ela), tomando cuidado com o `data/edicoes.js` (edições feitas depois pelo Estúdio).

## 30/11/2026 — 112 melhorias (1ª rodada)
- Ponto de restauração: branch `restauracao-2026-11-30` (aqui e no Final-Flash-Acervo-2).
- Situação item a item em `docs/MELHORIAS_112.md` (✅ 28 · 🟡 12 · ⏳ 43 · 📝 29).
- **Motor:** IA com peso 0 = desativada, reserva válida, log do sorteio (`FF.AI.historico`, `FF.AI.explicar`); plano inválido substituído pela causa real (`Battle.causaInvalida`), sem gastar Impulso; guarda perfeita antes da quebra de escudo; poder/fração 0 = sem dano; toque de guarda/crítico com tolerância de 60 ms e bloqueio de 150 ms, registrado em `b.tentativas`; eventos em `b.eventos` (`Battle.registrar`); `FF.Input.onAction` devolve remover; afinidade inferida não vira Corpo só por ter movimento.
- **Jogo:** clique na esfera de Ataques fixa a lista; motivo do bloqueio no toque/foco; intenção escrita do inimigo; Impulso mostra o efeito real; linha "próx." com a ordem da rodada seguinte; Voltar limpa o plano; Opções: Clarão e Tremor separados.
- **Treinamento:** toques em ms, 🔁 Repetir (R), golpe fixo da CPU, "por que a CPU escolheu isso".
- **Estúdio:** campo Afinidade, 📋 Ficha do golpe, 🩺 Diagnóstico (`js/estudio/ficha.js`), 🤖 Simular a escolha da IA (Personagens → IA), zoom na seleção, rótulo de clipe sem invadir o vizinho, estado vazio do Organizar, PNG com último quadro transparente.
- Testes novos: `tools/testes/melhorias_112.js`, `tools/testes/menu_treino.js`.
- Falta: editor de pixels (052–061), itens ⏳ do Estúdio (029, 033–042, 044–051), replays (069), A/B de golpe (086), revisar o time (100), simular rodada (106).

## 30/11/2026 (noite) — 112 melhorias (2ª a 5ª rodada)
- Situação final em `docs/MELHORIAS_112.md`: ✅ 77 · 🟡 9 · 📝 26 (arte, playtest, balanceamento e design ficam registrados).
- **🖌 Editor de pixels** (`js/estudio/pixel.js`, botão na aba Sprites): ferramentas, paleta do sprite, alcance desenho/quadro, quadros com duração, papel vegetal, prévia 1×, transformações com origem/disparo, grava pelo caminho do ⬆ Trazer de volta.
- **Linha do tempo:** fases nomeadas com loop, ⚖ faixa de regras (anel, contato, escudo, quebra; previsto × real), saltos para contato, ímã que diz o que encaixou, trecho em grupo, ⛶ Animar, vistas isoladas no palco, ⚖ A/B salvo × rascunho.
- **Sprites/Projeto:** prévia 1×, tira com ms e desenhos repetidos, 🔎 Onde é usado (`js/estudio/usos.js`), ↶ desfazer movimentação, 🕘 recentes, ☁ camadas, importação validada e recuperável, 🧹 imagens sem uso, 📊 medidas, acessibilidade.
- **Motor:** `docs/TEMPO.md`, `FF.Clock.agora`, `b.rnd`/`b.semente`, replays (`tools/testes/replay.js`, `tools/replays/`), rodada completa (`tools/testes/rodada.js` — achou o substituto escolhendo golpe escondido; corrigido em `causaInvalida`), formato versionado.
- **Jogo:** prévia tática no menu e no alvo, revisão do plano em times de 2+, Ataque Z com custo à vista, treino com o rascunho do Estúdio e espera até o 1º contato.
- Pendências conhecidas: `estudio_organizar.js` falha no `zl3_cooler` (já falhava: todos os sprites do ZL3 estão em pastas). Ainda à espera do usuário: conserto do recorte do Construct 3 (Mini Champion, Super Pixel Warriors, Ultimate Heroes) e BJUS de Deadpool em diante.

## 30/11/2026 (madrugada) — parciais das 112
- Fechadas 021, 039, 042, 060, 067, 073, 077, 082 (a 094 fica para o balanceamento jogando). Situação: ✅ 85 · 🟡 1 · 📝 26.
- 🖌 Pixels: trajetória e conferência (pé/disparo), referência sobreposta (original ou outro sprite), trechos nomeados (`anim.tags`, também preservados por FF.Mods, sprites_arq e ⬇/⬆; cor padrão da animação também não se perde mais ao salvar).
- Renomear animação: apelido `edicoes.aliasAnim[sprite][velho] = novo` (SpriteSet.anim/has acham), referências trocadas pelo 🔎. Agora vale para animações do jogo também.
- Battle com serviços (`new FF.Battle(def, stage, ui, {audio, rndVisual, entrada})`); palco usa `servicos()` e não mexe mais em Math.random/FF.Audio.
- Bug achado e corrigido: fechar uma janela com Enter devolvia o foco na hora e o mesmo Enter apertava o botão de trás (reabria o editor/pergunta). O foco agora volta depois da tecla.
- Teste: `tools/testes/parciais_112.js`.

## 01/12/2026 (madrugada, sem o usuário) — os 26 que dependiam de decisão
- Situação das 112: ✅ 89 · 🟡 1 (094) · 🧪 8 · 🛠 10 · 📄 4. Tudo explicado em `docs/PROPOSTAS_26.md`.
- 🧪 Experimentos (`js/core/experimentos.js`, `FF.Exp`, Opções → 🧪, todos desligados): Pixels firmes (024, em `FF.drawFrame`), Sinais (022), Uma dica por rodada (012), Firmar guarda (004, ação `__firmar`), Passivas (013), Impulso para agir antes (102, `adiantarPlan`/`p.adiantar`), Áudio por função (026) e Música da virada (110) em `Battle.ajustarMusica`.
- 🛠 Ferramentas: ⬛ Silhueta e ◐ Cinza/borrado no palco (`palco.opts.silhueta/contraste`), ⬛ na aba Sprites, 🎥 Conferir enquadramento (`Golpes.conferirEnquadramento`), `tools/relatorio_golpes.js` → `docs/RELATORIO_GOLPES.md`, `tools/testes/ritmo.js` → `docs/RITMO.md` (ritmo 1×1 e 3×3, paridade clássico × planejado).
- ✅ Camadas no 🖌 Pixels (059), ⚙ Dificuldade em partes no treino (008, `def.treino.dif`), Revanche na tela do fim (112, `FF.Revanche`, localStorage `ff_revanche`), topo do menu com o que decide o turno (006).
- Achado importante para decidir: cada ação leva ~4 s do comando ao 1º contato (cartão + entrada + aproximação).
- Testes novos: `experimentos.js`, `pixel_camadas.js`, `ritmo.js`. Replays iguais (experimentos desligados não mudam as regras).

## 01/12 — Estúdio lento (menus e 🖌 Pixels)
- Medido com CPU 4× (Playwright + CDP). Causa principal: Favoritos e Projeto montavam todos os itens (milhares de pastas/edições) e deixavam ~100 mil nós na página mesmo escondidos — tudo ficava lento. Agora seções fechadas/em levas e a aba esvazia ao sair.
- Antes → depois (4×): aba Favoritos 5,7 s → 0,27 s; Projeto 6,4 s → 0,13 s; voltar ao Golpes 1,5 s → 0,16 s; palco do Golpes parado 1,5 → 51 quadros/s; `mudou` 42 → 10 ms; seletor de sprites 4,3 → 2,3 s; abrir 🖌 Pixels 1,25 → 0,64 s; mover o mouse → desenho no Pixels ~19 ms.
- Pixels: cache por versão com retângulo sujo, desenho uma vez por quadro, paleta/cebola/conferir em cache. Motor: sombra pronta e cenário guardado entre batalhas (o palco do Estúdio cria uma batalha por salto).
- Falhas antigas que continuam (não são desta sessão): estudio_organizar (`zl3_cooler`), organizar_separar_arrastar, algumas de estudio_melhorias.

- 01/12: ⬆ Topo no Organizar e no seletor de sprites (`E.botaoTopo`); voltar de dentro de um sprite / trocar categoria ou filtro leva a lista ao topo.
- 01/12: ☁ envio ao GitHub falhava desde 30/11 ("Cannot read properties of undefined (reading 'golpes')"): o `migrar(o)` novo do formato foi sobrescrito pelo `migrar()` antigo no mesmo objeto → renomeado para `migrarFormato`. O botão ⬆ Topo usava `.es-topo` (classe do cabeçalho) e jogou o menu do Estúdio para baixo → `.es-voltar-topo`. Teste `edicoes_enviar.js`.
- 01/12: 🛡 regra da defesa não valia quando o último dano era de projétil (Rajada de Ki do Raditz: o alvo defendia e caía no lançado). Agora projéteis contam; teste em `defesa_final.js`.
- 01/12: ⬆ Topo saiu de cima dos botões (flutuava sobre "Excluir"/"Usar"): agora fica na barra de cima do Organizar e do seletor.
- 01/12: ↻ Girar camadas no ✂ Editor livre de quadro (livre arrastando, ⟲/⟳ 90°, 180°, campo em graus, R e [ ]); 90° exato (teste em estudio_sprites.js).
- 01/12: ✸ Rajada de hits num acerto só (hits, duração, ritmo igual ou no ritmo da animação, dano total dividido); defendido não conta no contador de hits. Teste `rajada.js`.
- 01/12: ✂ Cortar animações pelas bordas na linha do tempo (começo e fim, por quadro). Teste `cortar_anim.js`.
- 01/12: a explosão laranja automática do golpe final de energia (Explosao4) não sai mais quando o acerto tem explosão escolhida; opção "Explosão extra no golpe final" no acerto.
- 01/12: 📱 tela larga — efeitos presos no alvo com dx grande saíam do lugar; agora o dx se espalha junto com a cena, e efeitos grandes (fundos/linhas) esticam para cobrir a largura.
- 01/12 (tarde): patch de interface do usuário aplicado (menus Visualização/Simular/Ferramentas/Arquivo, Foco com Biblioteca/Inspetor, filtro, colunas compactas no celular, janelas com foco isolado, timeline só da área visível, Pixels com histórico de camadas/FPS). Conflito no props.js resolvido mantendo "Explosão extra no golpe final" em "Explosão e posição". 4 testes ajustados aos novos lugares dos botões. Ponto de restauração: branch `restauracao-2026-12-01`.
- 01/12: a "explosão" verde no acerto de energia era a Quebra de Guarda: no palco do Estúdio (fora do execute) cada hit tirava um escudo — a rajada de 10 hits zerava os 4 escudos do Raditz. Agora 1 escudo por golpe também no palco (`_escudoMarcado` criado na hora).
- 01/12: botões ⇤/⇥ de retrair também nas colunas da esquerda (Golpes, Sprites, Elenco) e na Ficha de Personagens.
- 01/12: aba Sprites — ferramentas do palco e os grupos Origem/disparo, Recorte e atlas, Tamanho e sprite, Atalhos foram para a barra de cima (menus); o painel ficou com fps e duração.
- 01/12: grupos das propriedades do golpe (Golpe, Ficha, Diagnóstico, Cartão, Duração, Regras, Dicas) sempre começam fechados.

## 01/12 — Contorno nos sprites e detalhes internos da cor
- 🖊 Contorno (Sólido / Brilho / Duplo) em efeitos, projéteis, camadas, raios e nos clipes de animação dos lutadores (opção B do usuário): espessura, cor com nome (Preto, Branco e as principais), claro/escuro, saturação, opacidade, pulsar. Cache por quadro, sem getImageData.
- ◐ "Detalhes internos" no 🎨 Cor: o modo Brilho deixava o efeito liso (só usava a transparência); agora dá para devolver o claro/escuro original por cima da cor.
- Teste novo `tools/testes/contorno.js`.

## 02/12 — Defendido no Testar na batalha
- O "Último acerto defendido" (menu Simular) só valia no palco; no "Testar na batalha" o alvo sempre levava o dano cheio. Agora a batalha de teste liga `forcarDefesa`: o último anel (ou o projétil, se ele for o último dano) sai como GUARDA (popup, dano × 0,4, sem crítico) e a trilha do Alvo depois dele é cortada. Teste `tools/testes/defesa_batalha_estudio.js`.

## 02/12 — Mini Champion: quadros com pedaço do vizinho
- Causa: o Construct 3 guarda parte dos quadros deitados na folha (7º campo do quadro = true; 13.171 de 44.129 no Mini Champions). O extrator recortava w × h sem desvirar → quadro de lado, cortado, com pedaço do vizinho.
- `tools/desvirar_construct3.py`: regrava no lugar (o quadro desvirado tem o mesmo tamanho) — 12.626 quadros em 529 atlas, sem mudar posições (pastas, golpes, edições e Separados continuam). Conferido: 42.220 quadros iguais ao original. Imagens no Final-Flash-Acervo. `extrair_jogos.py` já desvira. `sw.js` tira as cópias velhas `mc_*` do cache; `VER_PREVIA` = 2.
- Depois, no mesmo dia: Ultimate Heroes (10.619 quadros, 1.073 atlas; 49.167 quadros conferidos) e Super Pixel Warriors (4.932, 464; 24.862 conferidos) consertados igual. Super Warriors Z (GDevelop, `T:\Dragon Ball\super-z-warriors-1-0-3`) conferido sem diferença. `sw.js` limpa `mc_/uh_/spw_`; `VER_PREVIA` = 3.

## 02/12 — Otimização dos menus, do acervo e do Estúdio
- Medida nova `tools/testes/estudio_menus_tempo.js` (tempo de CPU por ação, CPU 4×, `--http` para medir como no site, `--perfil`).
- Listas por versão das edições (listaSprites, ocultos, sprite→pasta, itensPasta), coluna com listas-base guardadas, linhas em levas e botões montados ao passar o mouse, miniaturas só quando aparecem, prévias decodificadas fora da thread principal no site (Blob + createImageBitmap), buscas com espera de 140 ms, ordenação com Collator.
- Ganhos (CPU 4×): aba Sprites 925→419 ms, abrir grupo 303→116, busca 737→414, Organizar bjus 1094→216, trocar pasta no seletor ~300→~160.
- Testes que já falhavam antes (dependem da organização atual do acervo ou de botões que mudaram de lugar): estudio_sprites ("Salvar como nova" foi para o menu Arquivo), estudio_juntar, estudio_separar, estudio_organizar (zl3_cooler), estudio_seletor, estudio_melhorias.


## 02/12/2026 — testes consertados (falhas do conjunto inteiro)
**Bugs de verdade achados pelos testes:**
- **Teleporte interrompido** (`js/battle/linha.js`): se outra animação trocava a do teleporte antes do quadro do meio, o lutador nunca chegava ao destino. Agora chega na hora (`chegar()` uma vez só).
- **Palco do Estúdio trocando personagens** (`js/estudio/palco.js` `montar`): zerava `this.defs` antes de carregar em paralelo; um redesenho no meio caía em `addFighter` com ficha vazia. Agora cfg + fichas + cenário trocam juntos no fim.
- **Redimensionar/Juntar imagens** (`js/estudio/sprites.js`): reliam os quadros de antes do `await` (se a animação trocava no meio, gravava na errada). Agora releem `frames()` depois.
- **Seletor de efeito** (`escolherEfeito` → `efeitosPrimeiro`): no sprite do lutador, os efeitos com o nome dele (`Bills_…`) vêm primeiro, depois os outros efeitos, depois as poses (a regex de poses agora pega `Pose_*`).

**Testes que dependiam da organização do acervo do usuário** (pastas, separados, golpes editados): agora isolados com `addInitScript` que tira do `FF_EDICOES`/`FF_EDICOES_BASE` só os ids/seções que o teste usa (estudio_juntar, estudio_organizar, estudio_melhorias). Botões que mudaram de lugar nos menus (Arquivo, Juntar imagens, menu da batalha `.mg-golpe`) atualizados; contas de posição usam `FF.Linha.mapaPersp` (perspectiva diagonal) e a folha da linha do tempo.

## 02/12/2026 (noite) — 🔁 animações repetidas
- Pedido: as pastas tinham dezenas de animações repetidas (ex.: `Acao_7000` e `Acao_1426` em dois tamanhos). Feito sem validação (usuário foi dormir).
- `tools/anims_repetidas.py` varre acervo + sprites do jogo + importados (12.900 imagens, 115 mil animações): impressão 8×8 + grade de cor da parte desenhada de cada quadro; ~18,6 mil grupos. Conferido em folhas de contato (as duas do print caem nos grupos certos; clarões lisos e quadros vazios ficam de fora; sem corrente entre parecidos).
- `js/estudio/repetidas.js`: aviso ao pôr em pasta (todos os caminhos) e janela 🔁 Repetidas no Organizar com "Tirar as cópias". Nas pastas atuais do usuário: 62 pastas com repetidas (Efeitos de Aura 138 grupos, Interfaces 123, Cenários 64…). Nada foi tirado — fica para ele decidir na janela.
- Falta/ideias: marcar 🔁 nos cartões das pastas na coluna; conferir no navegador animações editadas depois da varredura (hoje usa só o índice).

## 03/12/2026 — 🚨 pastas sumiram (edicoes.js estragado pelo envio) — corrigido e restaurado
- Causa: `data/edicoes.js` passou de 1 MB (1,25 MB). Acima disso a API de contents do GitHub manda só a ficha do arquivo (content vazio); o Estúdio pedia o conteúdo com `Accept: application/vnd.github.raw`, que o GitHub não reconhece e devolve a ficha de novo — `ler()` usou a ficha (name, sha, _links…) como se fossem as edições e gravou por cima. Os 6 envios das 06:42–06:45 deixaram o arquivo só com as mudanças daquela manhã (2 pastas, 6 sprites separados).
- Correção (`js/core/edicoes.js`): acima de 1 MB lê pelo blob do git (`/git/blobs/<sha>`); `conferirLido` confere tamanho em bytes e cara de ficha da API antes de gravar (não confere = não grava e guarda a pendente); `ler()` tira campos da ficha; cópia local (`ff_edicoes_ultimo`) com `_links` é jogada fora. O teste `edicoes_enviar.js` simulava um "raw" que o GitHub não tem — agora imita o GitHub de verdade (ficha + blob) e testa leitura cortada.
- Restauração: `edicoes.js` de 155216c0 (último bom, 266 pastas) + as mudanças da manhã juntas (6 separados, 6 animações apagadas do bjus_abigail_efeitos, pastas). `rev` novo para valer sobre a cópia local estragada.

## 03/12/2026 — 🔊 sons atrasando e parando depois de alguns minutos
- Causa: `FF.Audio` criava um `<audio>` por som novo e guardava para sempre (pool sem limite, `preload: auto`); cada toque sobreposto criava mais um e cada `loop()` outro. Depois de alguns minutos (luta ou Estúdio, que toca muitos sons diferentes) o navegador chega no limite de players de mídia: os sons atrasam (voltar ao início de um `<audio>` demora) e depois param.
- Correção (`js/core/audio.js`): no site, Web Audio — cada som baixado/decodificado uma vez (até 260 guardados), cada toque é um BufferSource (até 40 ao mesmo tempo), começa na hora; som que chega atrasado começa no ponto em que estaria (até 1,2 s; mais que isso não toca). Antes do 1º toque/aba escondida não acumula sons para soltar todos juntos depois. Por file://: `<audio>` com no máximo 48 no total (libera o parado há mais tempo; se todos tocando, corta o mais antigo). A luta deixa prontos os sons básicos, os dos golpes/vozes de cada lutador e os das entradas/saídas/KO (`FF.Audio.preloadDe`). Música continua num `<audio>` só. Teste `tools/testes/audio.js` (site + file://).

## 03/12/2026 — 💀 KO no meio do golpe: cai só no fim
- Pedido: vida zerada no meio de um golpe/combo fazia o alvo cair na hora enquanto a animação continuava. Agora a vida zera na hora, o alvo continua apanhando (dano/lançado) até o golpe acabar e a cena de KO toca depois.
- `Battle.derrubar(att, def, move)`: fora de golpe cai na hora (como antes); dentro do `execute` (`_adiarKO`, cobre o roteiro, parceiros, pós-golpe e projéteis) só marca `def.koPendente` (parada curta de 0,18 s no golpe fatal). `Battle.resolverKOs()` no fim do golpe derruba quem ficou com `koPendente`/vida 0 e toca a cena de KO; o `execute` espera as cenas como antes. Alvo sem vida não contra-ataca. Teste `tools/testes/ko_fim_golpe.js`.

## 03/12/2026 — 🧬 Personagens por período, transformações e biblioteca completa
- Pedido: menu de personagens no estilo Sparking! Zero/BT3 (Goku Início/Mid/Z…), acesso total aos sprites, transformações com cena. Feito tudo (o usuário deixou as escolhas comigo: períodos = personagens separados na mesma família; custo em ki ou Fúria).
- Biblioteca completa: pose de vitória (🎞 por passo, animação de outro sprite — motor: `playAnim` com `s.sprite` empresta o desenho; `finish` carrega antes), aura do buff (🎞, `aura.sprite`), sprite da forma (🎞).
- Transformações (`js/estudio/transformacoes.js`): árvore 🧬 com cartões (liga/desliga `forma.desativada`), setas com custo e 🎬 (abre a cena na aba Golpes), ＋ Transformação (habilidade com cena padrão + volta), custo ki/Fúria (`custoFuria`), condição `requer.vidaAbaixo`/`requer.rodadaMin`, duração `forma.turnos`. Buffs: 🎬 Golpe que ativa. ✅ Ficha completa.
- Períodos: campos `familia`/`periodo`/`custo`; ⧉ Criar variante (cópia + habilidades); lista agrupada com busca; seleção da Batalha Livre com um cartão por família e balão para escolher o período.
- Motor: `FF.Battle.formaDestino(m)`, `FF.Fighter.formaInicial(def)`, `FF.UI.visivel` esconde transformação para forma desligada/atual. Teste `tools/testes/transformacoes.js`.

## 03/12/2026 — Carregamento de batalhas, tutorial e Estúdio
- Efeitos opcionais toleram falhas de carregamento. A tela de erro dos recursos essenciais permite tentar novamente ou voltar ao menu.
- O tutorial abre com luta guiada e manual. Depois de um golpe, o tutorial oferece um novo anel de prática se o jogador perdeu a janela. O Impulso informa o bônus por ponto.
- Seleção de saga simplificada, personalização acessível na tela inicial com campanha salva e retorno de Opções com Esc.
- Rascunhos de golpes e personagens mostram aviso persistente com nova tentativa e download quando o navegador recusa a gravação.
- Três reações de dano e lançamento admitem substitutas por forma. A ficha do personagem abre a escolha e a prévia; no celular, o navegador de sprites reúne comandos por linha em Ações.

## Kaioken — aura corporal
O buff Kaioken ativa a energia vermelha do Impulso em torno da silhueta do quadro atual. A opção em Personagens → Buffs permite ativá-la ou desligá-la por buff, inclusive em fichas antigas. A posição, o espelhamento e o giro acompanham o lutador.

## Biblioteca nas animações básicas
Cada animação básica e reação ganha um botão de biblioteca. A animação escolhida pode vir de outro sprite e vale para a prévia e a batalha. A ficha preserva a pose local para o caso de o recurso da biblioteca ficar indisponível.

## Ações na lista de golpes e cenas
Menu por item com Lixeira para habilidades e cenas próprias, desativação de itens padrão e restauração da versão original. O Estúdio informa o buff ou a transformação que o golpe ativa antes da confirmação.

## Menu Inativos
Golpes e cenas arquivados ou desativados saem da lista de edição imediatamente. O botão Inativos abre a Lixeira e os Desativados em uma janela separada com as ações de recuperação.

## Golpes por estado do personagem
A lista responde a Forma e Buff ativo. Golpes exclusivos do buff, golpes compartilhados e transformações têm seções próprias. Todos permite encontrar golpes de outros estados. Habilidades novas usam a forma e o buff selecionados no momento da criação.

## Dano estimado nos acertos
O painel do clipe mostra o dano estimado dele e do golpe completo em PV, por nível de Impulso. Recalcula ao editar ou trocar o alvo, contando rajadas, projéteis com dano e objetos lançados.

Potência do golpe passou da ficha geral para os clipes que causam dano, junto da previsão em PV. O campo continua compartilhado entre os clipes. Fração deste clipe controla apenas aquele contato ou rajada.

## Seleção de alvo
Removida a previsão de dano sobre a arena ao destacar um inimigo. A instrução de seleção deixa o ponteiro passar para a arena, e o botão Trocar golpe continua clicável.

## Cutscenes com animações do Acervo
A linha do tempo tem uma trilha Cutscenes. O botão + abre a biblioteca, e o clipe cobre a tela pelo tempo selecionado. A batalha volta a aparecer quando ele termina. Efeitos sonoros e acertos continuam nos tempos das suas próprias trilhas.

## Biblioteca de sons
Nova aba Sons no Estúdio para importar, ouvir, renomear e organizar áudio nas mesmas pastas do seletor de clipes, com seleção em lote e arraste entre pastas. O painel Analisar mostra duração, forma de onda quando disponível e o volume do arquivo. O volume combina com os ajustes de canal e do clipe.

## Cartão de ataque e imagem do supremo
O golpe pode controlar separadamente a exibição do cartão e o anúncio do nome. No supremo, o clipe Faixa com o nome mostra o recorte importado junto do título. A arte pode ser própria do golpe ou vir da forma ou do personagem. A importação mantém PNGs transparentes e remove fundos de cor uniforme com prévia na arena, amostra de cor e ajuste de tolerância.

## Anúncio sincronizado com a câmera
O clipe Anúncio do golpe reúne Cartão, Recorte + nome e Só nome. A entrada do Supremo usa o instante da câmera. Cenas antigas são convertidas ao abrir, com os demais clipes preservados. A ficha guarda arte e som e abre a entrada diretamente pelo botão Editar anúncio na entrada.

## Personagem criado do zero
O botão + Novo abre a biblioteca de sprites com prévias. A animação confirmada aparece no formulário e vira a pose parada da forma base. O personagem começa com atributos editáveis e sem golpes, vozes ou buffs. Duplicação e variantes continuam disponíveis nos próprios comandos.

## Retrato e banner próprios
A ficha da forma permite importar arquivos locais para o retrato e o banner, com enquadramento, zoom, ajuste por teclado e prévia. Os dois recortes são editáveis e usam as proporções do retrato e do banner de time. O seletor de arte do acervo também dá acesso à importação.

## Modelo de banner inclinado
O importador de banner abre com o modelo inclinado pronto. A mesma máscara guia o recorte no Estúdio e aparece na prévia e no jogo. Banners já importados podem trocar de modelo pelo editor.

## 06/12/2026 — Retrato e banner organizados (Claude)
- A parte feita com o GPT (importar/recortar retrato e banner por forma, modelo inclinado) foi organizada: um cartão para Retrato e outro para Banner, com prévia clicável, de onde vem a arte e os botões 🎞 Do acervo · ⬆ Do computador · ✂ Recortar · 🎮 Z Legends 3 · ↺ gerado do sprite (`editarArteDaForma(f, tipo, iniciar)`).
- 🎞 Do acervo (`FF.EstudioArte.doAcervo`): seletor completo, abre na pasta "Retratos" do usuário; usa o quadro escolhido no editor de recorte e salva apontando para o atlas (`{img: atlas, x, y, w, h}` no atlas — sem copiar imagem, funciona por file://). `FF.Cartao.img` busca imagens do acervo no repositório do acervo (`FF.urlAcervo`).
- Pendente: `tools/testes/cartao_ataque.js` já falhava antes (o grupo "🪪 Cartão de ataque" das propriedades do golpe virou o clipe de anúncio).
- 🎴 Banner no estilo do Z Legends 3 (pedido: "igual à arte do Goku"): moldes medidos nos 45 banners originais (`assets/img/molde_banner_borda.png` = faixa com a franja pontilhada e os riscos laterais; `molde_banner_miolo.png` = onde a arte entra). `FF.Retrato.bannerComposto` pinta a faixa com a cor de fundo (degradê `fundo: {c1, c2}` ou `{nenhum: true}`; padrão amarelo→laranja do ZL3) e põe a arte no miolo; desenhado como um quadro do sprite `retratos` (cobre a caixa). Editor: "Cor de fundo da faixa" (2 cores, 5 prontas, sem fundo). Banners inclinados antigos ganham o fundo padrão.
- ⚡ Buff ativo trava o Supremo e os golpes em conjunto (Sparking com parceiro) — pedido do usuário: `FF.Battle.travadoPorBuff(m, buffs, def)` (menu `FF.UI.visivel`/`motivo`, IA e lista do Estúdio "Golpes compartilhados" deixam de mostrar). Exceções: buff com `liberaEspeciais: true` (Estúdio → Buffs → "Permite Supremo e golpes em conjunto") e golpe feito só para o buff (`mostrar.buff`).
- 06/12: tela "📋 Plano do time" desligada a pedido do usuário (`FF.REVISAR_PLANO`, falso por padrão).
- 06/12: balão de intenção do inimigo ("🔥 ×2 Energia forte → Goku") escondido a pedido do usuário (`FF.MOSTRAR_INTENCAO`, falso por padrão; a IA continua planejando igual).
- 06/12: ⚡ Sparking fora do palco central (fileiras de cima/baixo): efeitos presos no lutador saíam desalinhados. A cena do Sparking agora é "do próprio lutador" (`FF.Linha.iniciar(..., {proprio: true})`, `viva.proprio`): sem o desvio diagonal até o alvo e com dx/dy encolhendo no tamanho dele (mesmo ponto do corpo em qualquer fileira). Palco do Estúdio usa o mesmo (`golpe._proprio`).
- 06/12: 🎨 menu de golpes com as artes do usuário (templates.zip): botões Ataques/Formas/Buffs/Ki (normal + _sel com borda dourada; Formas montado da arte do Ki com um raio), painel dos golpes (5 linhas, título da categoria) e barra de Impulso — `assets/img/menu/`, originais em `tools/receitas/arte/menu/`, CSS `.mg-tpl` no fim de style.css, `FF.MenuGolpes.TEMPLATE` (false = círculos antigos).
- 06/12: menu com as artes menor (`--u` 0.034cqw), hover do Ki corrigido (o degradê dos círculos vencia a imagem) e painel centrado entre os lutadores.
- 06/12: Organizar → ← Voltar (de dentro de um sprite) volta a lista ao mesmo ponto da rolagem, com os mesmos cartões carregados; o cartão de onde saiu fica marcado por 1 s.
- 06/12: 🎞 Buffs → Animação de ativação (ex.: transformação do Kaioken): escolhida na biblioteca, entra no começo da cena do golpe que ativa o buff (clipe `buff_ativar`), empurrando o resto da cena; trocar/tirar desfaz.
- 06/12: 🎞 Animações do buff (parado, dano, guarda, lançado, caído, avançar, recuar, teleporte, reações): `buff.animsBiblioteca`; enquanto o buff durar o lutador usa essas animações (`Fighter.refazerSprite`). A "Animação de ativação" continua disponível.
- 06/12: 🎞 Montar animação no seletor (marcar animações → montar → salvar e pôr na trilha; pasta Montagens) e o seletor abre na última pasta usada.
- 06/12: Montar animação ganhou a tira de quadros de cada pedaço (clique tira/devolve o quadro).
- 06/12: Montar animação: "Repetir do quadro" (como na aba Sprites) + atalho "⏸ Parar no último quadro" para animação que fica estática no fim.
- 08/12: Sons: botão 📂 Mover e arrastar para as pastas também na janela de sons; som numa pasta sai de "Meus sons"/listas dos jogos (fica só na pasta; ★ Todos continua mostrando).
- 08/12: Sons: marcar vários de uma vez (☑ Marcar todos, Shift+clique para intervalo, arrastar pelas caixinhas).
- 08/12: Sons: 🗑 Apagar selecionados (vão para a Lixeira, dá para restaurar).
- 08/12: Biblioteca de Sons: pastas separam no contador os sons ativos dos que estão na Lixeira. A própria pasta oferece restauração. Mover para pasta ganhou ação direta para os selecionados e abre o destino. Enviar à Lixeira pede confirmação.
- 08/12: Remover da pasta de sons retira apenas a associação com a pasta aberta. Pastas e subpastas exibem contagens e listas próprias.

## 08/12 — Goku voltou com SSJ / aura velha do Kaioken
- No GitHub o Goku está certo (sem SSJ desde 03/12; Kaioken editado até 06/12 22:41); nenhum envio de hoje mexeu nele.
- Causa provável: rascunho local antigo (`ff_estudio_pers_goku`) recuperado sozinho ao abrir o personagem, por ser diferente do salvo — trazia formas/buffs antigos.
- Correção: Personagens agora pergunta antes de usar um rascunho (mostra data e formas/buffs do rascunho e do salvo; padrão = o salvo, que descarta o rascunho). Rascunhos ganham data (`pers_<id>_quando`).

## 08/12 — 🔋 Carregar segurando (estilo Sparking/BT3)
- Clipe de animação de quem solta ganha `carga`: a cena para no quadro marcado, o trecho repete enquanto o jogador segura Espaço/clique, soltar na faixa verde = ×1,45. Estúdio: grupo "🔋 Carregar segurando" nas props do clipe. Teste `tools/testes/carga.js`.
- Falta (ideias): efeito/raio maior com potência máxima; IA carregando às vezes; trocar o "segurar" antigo do Piccolo por este.

## 10/12 — Prévia do Sparking em Personagens
- Anim "⚡ Sparking" na barra da prévia: animações de quem solta da Entrada no Sparking + pose parada do Sparking com a aura, repetindo.
- 10/12: Estúdio e seleção da Batalha Livre agrupam variantes pelo nome mesmo nas fichas antigas e ordenam o elenco alfabeticamente, com Início, Meio, Fim e Super em sequência.
- 10/12: Quem solta usa os nomes editados e a ordem por família e período. Formas mostra as habilidades equipadas junto aos golpes da ficha.
- A ficha abre a entrada no Sparking do personagem e da forma em edição. A prévia da cena aplica a Fúria cheia e carrega a aura da ficha.
- Carga de golpes: sem trecho personalizado, segura o último quadro e mantém em loop o efeito de energia escolhido até a continuação do golpe.
- O Kamehameha do Goku (Início) usa o atacante como referência para a energia. Novos efeitos livres começam no ponto de disparo. Habilidades do Estúdio podem mostrar cartão mesmo antes de receberem acertos.

## 10/12 — Reformulação, fase 1 (faxina dos dados + telas)
- Ponto de restauração: ramo `restauracao-2026-12-10` (951f5332).
- `data/edicoes.js` 3.475 KB → 197 KB: 5.378 `sep_` para o acervo, 5.337 apagadas tiradas de verdade, 7.523 apagadas do acervo para a organização (Lixeira continua), 5.996 fichas de organização. Repetidas refeitas.
- Controles com 3 tamanhos (26/22/20 px), lista de animações legível, auditoria de telas em 4 resoluções, aviso de zoom em 2K.
- Testes que já falhavam antes: estudio_melhorias (importar som), cena_entrada, transformacoes, estudio.js (tempo). estudio_separar consertado (o sprite que ele usava ficou sem animações).
- Próximo: Separar por referência; fase 2 (piloto do golpe carregado).

## 10/12 — Fase 1 (fim) e fase 2 (piloto do golpe carregado)
- ⇱ Separar grava referência (~80 bytes) em vez da cópia; editar vira cópia; o assar materializa.
- ⚓ ponto de apoio visível no palco + aviso e conserto em 1 clique quando o efeito está em cima do outro lutador.
- 🎮 Testar controles: só o golpe, no palco, volta ao mesmo instante.
- ＋ Novo com modelo "Golpe carregado", do zero ou duplicar.
- Conserto: ＋ Novo ficava atrás do palco em telas até ~1600 px; caixas de marcar legíveis.
- Próximo: fase 3 (ficha efetiva "Por que aparece?", posição única, golpes antigos em lotes).
- Fase 3 começou: ❓ "Por que aparece / está fora?" no ⋯ de cada golpe, com a mesma regra do menu da batalha (teste compara os dois).

## 10/12 — testes que falhavam antes da reformulação
- Os 4 testes vermelhos passam: transformacoes (dependia da SSJ do Goku, que o usuário tirou), cena_entrada (esperava a faixa antiga, hoje `anuncio`), estudio_melhorias e estudio (seletor que reabre na última pasta; ＋ Novo que agora pergunta).
- Achados de verdade: o ＋ Criar no Estúdio da Batalha Livre parava na janela de escolha (corrigido: cria direto) e o som importado caía no fim de uma lista de 800 (agora vem no topo, piscando).

## 10/12 — fase 3 concluída
- Posição única dos efeitos: motor, alças, ⚓ apoio, arrastar e trocar "Preso em" usam `FF.Linha.fotoEfeito/posEfeito/acharDeslocamento`. Antes o editor tinha conta própria, sem câmera, tela larga nem Sparking. Teste de 27 situações; replays regravados (estavam velhos desde 30/11) e o motor antigo dá lutas idênticas.
- Os 49 golpes antigos dos personagens viraram linha do tempo pelo Estúdio; comparados na luta real com fotos: 45 iguais, 4 com diferença de tempo de até 0,6 s.
- Achado: o comparador quase acusou a conversão de aumentar o dano em 40% — era ele mesmo que não restaurava os escudos entre rodadas (alvo com guarda quebrada leva ×1,6).
- Falta (fases 4–7): inspetor gerado com 10 tipos de clipe, cenas e tabela de estados, pontos nomeados e Biblioteca, edições menores e sincronização conferível.

## 10/12 — testes corrigidos e fase 4 (inspetor pelo esquema)
- Testes atualizados: cartão (grupo renomeado em 06/12), revisão do plano (desligada a pedido; o teste liga só para conferir), instrução curta na escolha do alvo, IA do Raditz (lista agrupada por família).
- Fase 4: `esquema.js` com 10 famílias e o grupo de cada campo; o inspetor organiza tudo em Tempo/Onde/Aparência/Regras, com modo Simples (padrão) que mostra só o essencial e conta os ajustes escondidos; troca de "jeito" dentro da família; frases nos Marcos; dano por contato. O formato salvo não mudou.
- O portão (todos os golpes e habilidades, todos os clipes, dois modos) achou dois defeitos antigos e corrigidos: o inspetor gravava um acerto padrão em projéteis só visuais, e transformar numa forma tirada quebrava o motor.
- Falta: fase 5 (cenas e tabela de estados), 6 (pontos com nome, coluna Projeto, Biblioteca), 7 (edições pequenas e salvamento verificável).

## 10/12 — fase 5 (cenas ligadas e tabela de estados)
- `FF.Estados` usa o código do próprio lutador para dizer a pose de cada estado; Personagens ganhou a aba 🗂 Estados (ações × formas/buffs/Sparking, herdadas marcadas, trocar a animação de uma camada) e a prévia passou a usar a mesma resposta.
- O golpe aberto mostra as cenas ligadas a ele (entrada, saída, KO do alvo), com padrão/própria e abrir direto.
- Portão: tabela = luta = prévia em 216 casos. Observação: no projeto do usuário o Goku está sem SSJ e sem Kaioken (edições dele), por isso a parte do buff é testada com o Goku do arquivo.
- Falta: fases 6 (pontos com nome, coluna Projeto, Biblioteca) e 7 (edições pequenas e salvamento verificável).

## 10/12 — fase 6 (pontos com nome, Ir para…, Biblioteca)
- Sprites: Mão/Peito/Boca por quadro (nomesPontos); o motor e os efeitos usam peito/boca quando marcados. "Preso em: boca de quem solta" novo.
- Golpes: ⚓ Revisar origens dos efeitos (lista o que está desenhado em cima de outro lutador, para revisar).
- 🔎 Ir para… (Ctrl+K): uma busca para tudo, em qualquer aba. A "coluna Projeto única" do plano virou esta busca — trocar todas as colunas seria uma mudança grande e arriscada para pouco ganho a mais.
- Sprites: salvar animação usada em vários lugares pergunta antes (mudar em todos ou criar cópia).
- Portão na cópia do projeto: restaurar, mover entre pastas, trocar retrato — tudo volta idêntico.
- Falta: fase 7 (edições pequenas e salvamento verificável).

## 10/12 — fase 7: salvamento verificável + repaginação do Estúdio
- Edições divididas: `data/edicoes.js` virou só o cabeçalho (revisão) e cada seção mora em `data/edicoes/<seção>.js` (golpes 67 KB, sons 51 KB, o resto menor). Salvar um favorito agora grava só `favoritos.js` + o cabeçalho, não os 200 KB inteiros. Conferido: o conteúdo carregado é idêntico ao arquivo único de antes.
- Envio seção por seção; rede caindo no meio: o que foi fica, o resto espera no aparelho e sai sozinho (5 s, 15 s, 1 min, 2 min e quando a internet volta).
- Conflito entre aparelhos: cada mudança guarda a assinatura do que o aparelho conhecia; se o GitHub tem outra coisa no mesmo item, não sobrescreve — aparece "⚠ conflito" na barra de baixo e uma janela lado a lado (Ficar com o deste aparelho / com o do outro); o lado que perde vai para as cópias de segurança.
- Barra de status nova (Godot/Construct): Rascunho neste aparelho · Enviando · Sincronizado · Conflito, e a dica do botão sob o mouse.
- Repaginação: tema grafite neutro com acento dourado só no que está escolhido e nas ações principais, abas do topo como espaços de trabalho, docks com o mesmo cabeçalho, barras planas, inspetor em seções de largura total, roxos antigos trocados.
- Sessão da fase 1 repetida: edicoes_base_lixeira, separar_ref, estudio_organizar, repetidas e biblioteca_projeto passam; a auditoria de telas não acusa nada (antes acusava 4 falsos "sobrepostos" na aba Sons — eram botões cortados pela lista que rola).
- Falta (ideias): dividir golpes por personagem se a seção crescer muito; fotos do visual no celular.

## 10/12 — revisão geral depois das 7 fases
- Suíte inteira (75 testes) rodada: 3 desatualizados consertados (cartao_entrada esperava o clipe 🪪 antigo — hoje 🎌 anúncio; acervo esperava cenários soltos no Twiss e não forçava a fonte do seletor; cena_entrada media o tempo pelo relógio que o laço do Estúdio reposiciona em máquina lenta). Nenhum erro de console em nenhuma aba.
- Otimizações: a previsão da ordem da rodada (a cada quadro) transformava o roteiro do golpe em texto toda vez — agora guarda o resultado; o jogo não carrega mais as 4 seções que só o Estúdio usa (favoritos e pastas, ~20 KB); o service worker passou a guardar os 11 arquivos do Estúdio que faltavam para abrir sem internet.
- Medidas: jogo pronto em ~0,8 s (10 MB de memória); Estúdio ~0,6–1,8 s por aba (36–45 MB); luta 3×3 a 60 fps no PC; com CPU 4× 49–60 fps (ver ROADMAP: barras animando depois do golpe).

## 10/12 — grupos sempre fechados e duplo clique abre o arquivo
- Todos os grupos que abrem para baixo começam fechados em todas as abas e janelas; o que o usuário abre fica aberto até recarregar.
- Duplo clique num clipe (efeito, projétil, acerto, raio, animação, movimento, cutscene, camada) abre a animação na aba Sprites, no arquivo dela; Shift + duplo clique troca o conteúdo.
- Ajuste (mesmo dia): o duplo clique no clipe abre a biblioteca (seletor) na pasta onde a animação mora, com o cartão dela marcado — não a aba Sprites.

## 11/12 — carga: efeitos somindo e pose no fim do teste
- Relato do usuário (Kamehameha): a poeira embaixo do Goku sumia no meio da carga e não voltava; a energia da mão só aparecia depois de soltar; no fim do Testar na batalha ele ficava "carregando".
- Causa: só um efeito era ligado à carga (e só se fosse o único); os outros venciam pelo relógio enquanto a cena estava parada. Agora todos ficam durante a carga e continuam pelo tempo que tinham. A pose do fim era a do Sparking (Fúria cheia = "CarregarKi"), porque o teste começava com a Fúria em 100; agora só começa cheia se o golpe precisa.

## 11/12 — rumo ao Godot/Construct (sessão sem o usuário, ramo de volta `restauracao-2026-12-11`)
- Feito: abas ⚔ Batalhas e 📖 História; regras "quando… então…" (batalha e personagem) com balões de fala; curvas e pontos-chave (efeito, câmera, camada); somar luz; partículas; pedaços reutilizáveis; herança de personagens; 🕘 versões por item; 🐞 depurador no Testar na batalha; 🎚 mixer com música que abaixa na fala; HUD guardado no Sparking; 🎓 guias; ajustes de toque.
- Bugs achados pelos testes: o `FF.Linha.trecho(id)` novo era apagado pelo `trecho(set, …)` antigo (mesmo nome no objeto) → renomeado `pedaco`; herança em ciclo entrava em laço → cadeia passada por `loadCharacter(id, _cadeia)`.
- Não feito: dividir battle.js/golpes.js (risco alto, sem ganho visível).
- Testes: `motor_novidades.js`, `batalhas_historia.js` + suíte inteira.
- 11/12: Arco de ações com Corpo a corpo, Golpes de Ki, carga, Supremo, transformações e buffs. Impulso junto do menu e escolha de aliado durante o planejamento.

## 11/12 (2ª rodada, com o usuário) — partículas fora, Batalhas e História refeitas, revisão
- Pedido: tirar partículas; Batalhas/História estavam "superficiais" → estudar Godot/Construct; revisar o projeto.
- Partículas tiradas do motor, Estúdio, esquema e testes.
- Batalhas: Projeto + Cena (outliner) + vista com o motor real + Inspetor + painel de baixo (Eventos em folha condição|ação, Falas, Apresentação, Problemas); arrastar troca fileira; fileira escolhida (`def.fileiras`) vale no motor; ensaio da abertura com som.
- História: árvore, mapa da saga, capítulo, cena com linha do tempo de eventos estilo Dialogic (16 tipos, escolhas com desvio) e prévia com o MESMO tocador do jogo (`js/ui/dialogo.js`), elenco com expressões.
- Revisão: jogar sem salvar (rascunho de teste), rascunho automático, Ctrl+K com batalhas/capítulos, telas pequenas, regras com transformar/música/vencer/perder, artes em WebP.
- Bugs achados no caminho: nome da aba virava código (método `nome` sobrescrevia a propriedade), título do inspetor apagava os botões » ⇤, a prévia cancelava o próprio "tocar", Esc não saía de uma escolha, o sprite cenarios_preview do usuário não tem mais a animação "cenarios".
- Sugestões não feitas (mexem em conteúdo do usuário): converter as artes PNG antigas para WebP (−90%) e reduzir as músicas de 130 para ~96 kbps (−30%).
- 11/12: O menu distingue técnicas de suporte e ações que aplicam um buff cadastrado. O arco reage ao foco e usa controles nativos.

## 11/12/2026 — seletor de ações estilo Octopath Traveler II
- Pedido: um seletor como o do Octopath Traveler II (o personagem dá um passo à frente e o menu aparece AO CLICAR NELE), seguindo a arte de referência (arco de medalhões com fio dourado, placa com o nome, triângulo sobre a cabeça, barra do Impulso embaixo). O vídeo do YouTube não abriu daqui (limite do serviço e depois erro); usei o funcionamento conhecido do jogo + a arte.
- Feito: `js/ui/comando.js` + `css/comando.css` (veja CLAUDE.md). Espera o clique com setinhas; passo à frente com anel no chão; arco com ícones vetoriais; lista ao lado com prévia tática; Impulso; trocar/refazer o plano clicando nos lutadores; teclado completo; cabe em 1280×720, Full HD, tela ultralarga e celular deitado, sem cobrir os painéis de vida.
- Consertos no caminho: Esc abria a pausa em vez de voltar no seletor (pausa.js); a dica do rodapé ficava embaixo da barra do Impulso.
- Testes: novo `comando_octopath.js`; `menu_treino.js` e `jogo_112.js` atualizados. `estudio_seletor.js` já falhava antes desta mudança (tempo esgotado no 🖼 do campo Efeito) — não mexi.
- Ponto de restauração: ramo `restauracao-2026-12-11c`.

## 11/12/2026 — cartas e medalhões (2ª rodada do seletor)
- O usuário achou o seletor "genérico". Fiz 4 modelos com base na pasta Interfaces da biblioteca e na arte dele (Arcade Z Legends, Painel Tático, Pop Mini Champion, Leque de Cartas); ele gostou do 1 e do 4, pediu tom mais sério, depois a mistura (medalhões do 1 + cartas do 4) e escala 80%. Aprovado e implementado "de um jeito que eu possa editar os cartões".
- Feito: `js/ui/cartas.js` + `css/cartas.css` (desenhista compartilhado), seletor refeito (`comando.js`/`comando.css`), seção de edições `interface`, Estúdio `js/estudio/cartas_ui.js` (🃏 Carta do golpe + ⚙ Estilo das cartas e medalhões), fonte Anton local. Detalhes no CLAUDE.md.
- Testes: novo `cartas.js`; passaram `comando_octopath`, `menu_treino`, `jogo_112`, `experimentos`, `edicoes_secoes` (24 seções), `edicoes_enviar`, `estudio`, `replay`, `inspetor_todos` (59 golpes), auditoria do jogo e a luta do portão.
- Ponto de restauração: ramo `restauracao-2026-12-11d`.

## 14/12/2026 — sombra no passo à frente
- A sombra ficava parada quando o lutador dava o passo à frente no seletor: `Battle.deslocPasso(f)` (o mesmo deslocamento do desenho) agora também vale em `desenharSombras`.


## 14/12 — 🎵 Trilha sonora (modelos aprovados)
- Pesquisa de como o Construct (Audio por layout, tags, fade) e o Godot (música que continua entre cenas, AudioStreamInteractive com transições no compasso, loop com introdução) tratam música → 3 modelos aprovados pelo usuário.
- Motor `FF.Musica` (js/core/musica.js): música por tela, introdução + loop, marcadores, ritmo, música que reage na luta (Perigo/Sparking/Supremo/Vitória/Derrota) com transições no tempo/compasso; seção de edições nova `trilha`.
- Estúdio: Sons → 🎵 Trilha sonora com as 3 vistas (Música por tela, Ajuste das músicas, Música que reage na luta + simulador).
- Testes: `tools/testes/trilha.js` novo; regressão ok (batalha, áudio, replay, edições, cartas, seletor, treino, jogo_112, estudio).
- Falta: o usuário conferir BPM/clímax estimados; músicas novas só entram pelo acervo (＋ Escolher outra música).

### História — Ilha do Mestre, etapa 1
- Integração local da arte V4 e cinco destinos ao capítulo 1. “Seguir história” mantém a abertura e batalha existentes. Sem alteração de progresso, novas missões ou mudanças no Estúdio.
- Teste em navegador dos destinos, retorno ao diálogo, capítulo 2 e prévia do Estúdio. O teste de batalha aceita FF_TEST_URL para rodar em servidor local.

### História — O resgate de Gohan
- O capítulo 1 usa o marcador ilha_mestre entre o rapto e a cena da cratera. A gruta dá acesso ao lobo e, depois da vitória, ao confronto de Goku e Piccolo com Raditz. A cena final libera o capítulo 2.
- A pesca concede 15 de Ki inicial para Goku e a vitória sobre Piccolo dá 10 de ataque contra Raditz. Os dois bônus são opcionais e não acumulam. As fichas originais permanecem intactas.
- Arte da gruta da prévia de cenários, lobo de Mini Champion (mc_lobo) e Gohan de Power Warrior (pw_gohankidaltstand), com quadros e pivôs locais. Treino e lobo usam o mesmo sistema de combate sem conceder AP ou liberar capítulos.
- Restauração no GitHub antes da integração: restauracao-pre-resgate-gohan (b8e2fb51). Base com o capítulo integrado: restauracao-resgate-gohan. Para voltar à versão anterior sem apagar edições posteriores do Estúdio, reverta somente o commit de integração e regenere o bundle.

## 15/12 — Ilha do Mestre: ajustes da análise
- Imagens da ilha e da gruta em WebP (3,2 MB → 622 KB; 1,8 MB → 362 KB).
- Trilha sonora ganhou a tela 🗺 Mapa (8 telas); o mapa usa ela.
- Chão da gruta sem degraus (projeção suavizada na resolução real).
- Texto de depuração do Z Legends 3 ("FRAMES… / PLAYER 0 DISABLED") apagado de 2 prévias de cenário (6 e 12); cópias em tools/backup.
- Perdeu para o Raditz: "Tentar de novo" vai direto à luta. Capítulo 1 pelo menu no meio da missão: a abertura toca de novo.
- História → ⚠ Problemas avisa se o marcador ilha_mestre sumir. Teste novo `tools/testes/ilha.js`; `batalhas_historia.js` ajustado ao capítulo novo.
- Em modelo para aprovação: editor visual da ilha no Estúdio e personagens livres nas cenas (qualquer sprite da biblioteca, arrastar/tamanho/espelhar na prévia).

## 15/12 (tarde) — caixa de fala C, personagens livres nas cenas e editor de mapas
- Caixa de fala sem rosto, nome numa etiqueta em cima (opção C escolhida pelo usuário), no jogo e na prévia da História.
- Modelo 1 aprovado: qualquer sprite da biblioteca por cena, animações com busca, arrastar/tamanho/virar/camada na prévia, evento 🧍 Mover/Ajustar, "daqui em diante" ou "só nesta fala".
- Modelo 2 aprovado: Ilha do Mestre guiada por dados (sem números fixos no código) e editor visual em História → 🏝 Mapas (pontos, caminhos, áreas, personagens, atividades, prêmios, missão, testar). Seção de edições `mapas`.
- Testes: `mapas_estudio.js` novo; ilha, batalhas_historia, trilha, edicoes_secoes/enviar, estudio, audio e o portão da batalha (também pelo capítulo 1) passando.
- Falta (próximas ideias): criar mapa novo com arte importada; padrão de posição/tamanho por personagem no Elenco (o usuário não respondeu ainda); dificuldade da luta do Raditz (2.300 de vida) sem resposta.

### Pesca na cachoeira da Ilha do Mestre
- Integração da prévia aprovada. A linha pode ser lançada pela água, pelo botão ou com Espaço. A contagem começa na primeira puxada. A faixa verde se move mais rápido nas raridades altas.
- Diário com 15 espécies, uma isca gratuita e quatro compráveis. Cada vitória em combate com recompensa rende 100 Z, inclusive nos encontros da ilha. O saldo, o estoque e o diário continuam entre capítulos. Goku equipa um bônus por vez na missão.
- Estúdio com as duas modalidades de pesca e seis animações na pasta Pesca/Goku. O teste de mapa começa com 100 Z fictícios.
- Restauração antes da integração no ramo restauracao-pre-pesca-v3, commit 51a26a85.
- Chão das cenas mais baixo (`FF.Dialogo.CHAO` 0,74 → 0,9): pés na areia do cenário, os personagens podem ficar atrás da caixa de fala (pedido do usuário).

### 15/12 (tarde) — Cais com pescaria: conserto e prévias
- O usuário pôs pescaria no Cais e disse que o editor quebrava ao testar. Não reproduziu aqui (arquivo e servidor local, com as edições dele): o Cais abre a pesca nas duas modalidades e o editor continua funcionando. Causa provável: o site estava no meio da atualização (a pesca subiu às 14:46) e carregou parte do código sem `FF.Pesca`/`data/pesca.json`. Agora `FF.pescaDiario(a)` (ilha_mestre.js) e `FF.Pesca.pronto()` protegem mapa, editor e fim de luta: sem os dados da pesca, o lugar vira pesca da faixa dourada em vez de quebrar.
- Observado nas edições dele: a Kame House também ficou com "Pesca · Diário" (marca `casa`) — perguntar se foi de propósito.
- Prévias (não implementado): cenário do cais recortado da própria arte do mapa (x 100, y 500, 780 px → 1672×941), zonas da água (Raso / Pedras / Fundo), arremesso com força, fisgada com beliscadas e anel, duas opções de disputa (A linha tensa com comportamentos por peixe e Puxão de Ki · B barra do peixe), diário com abas por lugar e 15 peixes do mar (desenhados em código, 64×36), recorde de tamanho e repetidos virando Zeni. Esperando a escolha do usuário.
- Usuário testou o protótipo (artifact "Protótipo: pesca no cais") e pediu o mesmo estilo na cachoeira, no jogo de verdade, com a opção A (linha tensa). Feito: pescaria.js reescrita (mira e força, zonas, beliscadas e fisgada, linha tensa com comportamentos e Puxão de Ki, tamanho/recorde, repetido vira Zeni, diário com abas Cachoeira/Cais), 15 peixes do mar em `js/ui/peixes_mar.js`, `data/pesca.json → locais` (zonas e água por lugar, `tools/pesca_agua.py`), "Lugar da pesca" no editor de mapas. O Cais das edições do usuário passou para a pesca nova (`modalidade: diario`, `local: cais`), texto dele mantido. Ritmo: disputas de ~7–10 s jogando bem (comuns/raros). Teste novo `tools/testes/pesca.js`; `ilha.js` atualizado. A Kame House continua com pesca nas edições dele (pergunta sem resposta).

### 15/12 — Praia da Kame House e 25 espécies marinhas
- Integrada a versão 4ba79521 da pescaria com linha tensa à praia do mapa-múndi. O jogador lança da areia. O atlas tem voo em dupla, subida pela Torre de Karin, templo e ambiente por lugar. Os ajustes ficam no Estúdio.
- A pesca do mar tem 7 comuns, 6 incomuns, 5 raros, 4 épicos e 3 lendários. Os dez novos peixes têm desenhos próprios, comportamentos, tamanhos e bônus. As chances de lendário no Recife e no Fundo vão de 0,1% com minhoca a 18% com pérola. A cachoeira conserva suas 15 espécies e chances.
- O diário preserva os índices de captura, recordes e bônus do jogo. A leitura do mapa traduz o destino antigo sem alterar data/edicoes/mapas.js. A marca de progresso anterior continua válida.
- Ponto de retorno local restauracao/antes-praia25. Testes de captura, inventário, migração, editor e batalha em tools/testes.

### 16/12 — Mapa-múndi no lugar do mapa da ponte; pesca da praia consertada
- Pedido do usuário: o jogo se dá pelo mapa-múndi; o mapa da ilha com a ponte sai do jogo (mecânicas e editor ficam); na Kame House do atlas só a imagem da ilha; aprimorar a pesca que o GPT tinha passado para a praia.
- Feito: `abrir: "mundo"` no ilha_mestre.json + `FF.viajarMundo`; atlas sem Casa/Praia e com botão da missão (Chegada de Raditz → "Resgatar Gohan ▶"); três falas do cap. 1 ajustadas; editor de mapas com "No jogo abre". Pesca da praia: água/zonas refeitas, sombras, numeração do diário, rótulos. Lobo e treino com Piccolo ficaram fora do caminho do capítulo (só existiam no mapa da ponte).
- (manhã, 2ª parte) O usuário abriu o editor e viu o mapa antigo: pediu que o editor fosse o do mapa-múndi e que linhas/pontos/lugares ficassem habilitados para todos os mapas ("experimental, só para começar a história"). Feito: `data/mapas/mundo.json` (11 lugares como destinos), atlas lendo os lugares do mapa, marcador `mundo` no cap. 1, mapa da ponte apagado (ramo `restauracao-2026-12-16`), ＋ Novo mapa no editor, campos do lugar (nome em cima/embaixo, vista ao pousar, texto ao pousar da missão). O "Erro" no ☁ do Estúdio do usuário = envio ao GitHub falhando (pedir para clicar e ver o motivo).

### 16/12 — Estúdio mais leve e responsivo
- Pedido do usuário: guardar as pendências (foram para o topo do `docs/ROADMAP.md`, "📌 Pendências guardadas") e deixar o editor com desempenho melhor.
- Medidor novo `tools/testes/estudio_desempenho_geral.js` (abrir, cada aba aberta e parada, arrastar no mapa, eventos da cena; CPU 4×).
- Mudanças: base das edições guardada + cópia rápida (salvar 42 → 22 ms), colunas sem medir a tela ao montar, seguir do cursor no próximo quadro, repetidas só onde há pastas, sons da pré-carga em fila no ocioso e sem varrer a mesma ficha, prévia da cena sem reescrever o DOM a cada quadro, vista de Batalhas a 30 fps. Abrir o Estúdio 1.090 → ~600 ms de CPU (4×), aba Golpes 1.114 → ~770.
- `trilha.js` contava 8 telas (o GPT acrescentou Mapa-múndi e Acima das nuvens): agora confere todas as de `FF.Musica.TELAS`.
- Fica para depois: aba Sprites ainda ~950 ms na 1ª abertura (montar a coluna com a contagem de todas as pastas + abrir o último sprite).

### 16/12 (tarde) — Mapa da Kame House e voltar no editor
- Usuário: faltava um botão para voltar às opções anteriores no editor de mapas e ele queria o mapa da Kame House para pôr interações.
- Feito: `data/mapas/kame.json` (casa, guarda-sol, praia com a pesca, coqueiros, Kuririn); atividade "🗺 Entrar num mapa" (mapa-múndi → Kame House → "🌐 Mapa-múndi" volta); progresso compartilhado (peixe da praia vale na luta do Raditz); editor com "← Opções do mapa", trocar de mapa na barra, "↩ Mapa-múndi", "＋ Criar mapa para este lugar". Testes ilha.js (caminho novo pela Kame House), pesca.js e mapas_estudio.js atualizados.

### 16/12 (tarde) — Bonecos animados e quem anda junto nos mapas
- Usuário: escolher parado/andando de qualquer sprite, animação tocando no mapa (estava parada) e quem anda junto; "o motor deve ser bom e intuitivo".
- Feito: `FF.Mapas.quadroEm` (fps real, repete) no jogo e no editor; cartões Parado/Andando com prévia animada e biblioteca; andar adivinhado ao trocar o personagem; acompanhantes seguindo o rastro; "Ver andando no mapa". Teste mapas_estudio.js ganhou as conferências.
- (tarde) Tamanho/sombra: "Goku_Repouso" (quadro 493 px, origem 82 px acima dos pés) ficava 1.035 px e sem sombra. Tamanho 5–400% com px, 📏 Tamanho sugerido, altura mantida ao trocar parado/sprite, `escAndar`, pés no caminho e sombra do corpo pelos pixels (`FF.Mapas.visivel`), suavizado ao encolher; clique em quem anda consertado.
- (tarde) "Testar mapa trava": não reproduzido (kame, mundo, pesca, entrar/voltar, telas 1280×600 a 1920×950). Blindado: teclas não vão ao editor com o teste aberto, ✕ Fechar teste + Esc, erro do laço aparece e não congela, carga com tempo-limite, um teste por vez, aviso de versão velha. Se acontecer de novo: pedir ao usuário o texto que aparece (aviso/erro) e F12 → Console.
- (fim da tarde) Usuário: "Testar mapa" ainda trava; e sem os botões "Entrar na Kame House", "← História" e a barra embaixo do mapa — os lugares devem ser etiquetas no mapa (clique e vai). Travamento: de novo não reproduzido, agora com as edições dele (Kame House com andar `mc_b_0`) e o acervo servido como no site, clicando lugares e medindo tarefas longas (nenhuma). Feito: etiquetas fixas dos lugares no mapa (ação dourada em cima da etiqueta de onde ele está, acima da cabeça), canto pequeno com "🌐 Mapa-múndi"/Menu; no mapa-múndi pousar na Kame House entra direto no mapa dela, atlas abre no globo, "Entrar ▶" no globo, sem "← História"; teste do atlas com ✕ e Esc. Testes ilha/mapas_estudio/pesca/batalha atualizados.
- (fim da tarde) Usuário: ao acabar o diálogo do começo a tela já deve estar na ilha do Kame. Feito: `FF.viajarMundo` entra direto no mapa do lugar de começo quando ele tem mapa próprio (só no jogo; o teste do Estúdio do mapa-múndi continua abrindo o globo). Teste ilha.js atualizado.
