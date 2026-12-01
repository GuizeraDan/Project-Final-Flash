# Os 26 itens que dependem de você — o que ficou pronto e o que falta decidir

Trabalho feito na madrugada de 01/12/2026, sem perguntas (você estava dormindo). Nada aqui mudou o jogo sozinho:
- **🧪 Experimento** = já funciona, mas começa **desligado**. Liga em **Opções → 🧪 Experimentos** (cada um sozinho) e joga.
- **🛠 Ferramenta** = algo para você (ou quem testar) avaliar mais rápido; a decisão continua sua.
- **📄 Proposta** = só texto: precisa da sua arte, do seu gosto ou de gente jogando.

Testes: `node tools/testes/experimentos.js` (todos os experimentos ligados numa luta), `pixel_camadas.js`, `ritmo.js`, `replay.js` (as regras sem experimentos não mudaram).

## Arte e visual

| # | Item | O que ficou pronto | O que falta (você) |
|---|---|---|---|
| 017 | Arena com hierarquia de contraste | 🛠 Palco do Estúdio: seletor **🎨 Cor / ◐ Cinza / ◐ Cinza borrado** ("apertar os olhos"). | Olhar o campo em cinza borrado: lutadores, anel e golpe precisam se destacar do cenário. Se não, escurecer/dessaturar o fundo (arte do cenário). |
| 018 | Regras para incorporar assets do acervo | 📄 Regras abaixo ("Regras do acervo"). | Aprovar ou mudar as regras. |
| 019 | Aprovar poses pela silhueta | 🛠 **⬛ Silhueta** no palco (lutadores pretos) e na aba Sprites (quadro preto). | Passar pelas poses-chave de cada golpe: a ação se lê só pelo contorno? |
| 020 | Duração dos desenhos comunica força | 🛠 `node tools/relatorio_golpes.js` → `docs/RELATORIO_GOLPES.md` (antecipação × poder de cada golpe). Achou 2 golpes fortes rápidos demais (os dois Sparking, por causa dos passos em paralelo). | Decidir se esses golpes ganham mais preparação. |
| 022 | Linguagem visual para perigo, defesa e crítico | 🧪 **Sinais**: anel de guarda com escudo no meio, de crítico com estrela; inimigo com golpe forte/Supremo pisca vermelho. | Jogar e dizer se ficou claro (ou se prefere outra forma/cor). |
| 023 | Enquadrar a informação do input | 🛠 Golpes → 🩺 Diagnóstico → **🎥 Conferir enquadramento**: simula cada contato e a abertura do anel com a câmera e avisa se o alvo sai da tela ou se o zoom atrapalha o anel. | Corrigir os golpes que aparecerem. |
| 024 | Pixels estáveis em movimento | 🧪 **Pixels firmes**: o desenho anda de pixel de arte em pixel de arte (sem o padrão "andando"). | Comparar ligado/desligado num golpe com avanço; se gostar, vira padrão. |
| 025 | Peso próprio para leve/forte/energia | 🛠 O relatório mostra a força de cada acerto e quantos têm som/efeito próprio. | Escolher sons/impactos por força onde faltar. |
| 028 | Amostra visual autoral completa | 📄 Proposta: uma arena (campo) + um personagem (Goku base, 6 poses) + um golpe (Kamehameha) feitos por você, para fixar estilo antes de produzir mais. | Precisa da sua arte. |
| 109 | Arena em três estados | 🛠 Use o palco em: normal, com ◐ Cinza, e no Supremo (escurecer) — os três estados do item. | Aprovar os três. |
| 006 | HUD organizado pela decisão | ✅ Topo do menu de golpes agora junta o que decide o turno: Ki, Impulso, Fúria e o escudo/fraqueza do inimigo provável. | Se quiser mais (ex.: esconder partes do HUD no planejamento), decidir o layout. |

## Som

| # | Item | O que ficou pronto | O que falta |
|---|---|---|---|
| 026 | Áudio organizado pela função | 🧪 **Áudio por função**: a música abaixa enquanto o anel está aberto, para o aviso do toque se destacar. | Jogar e dizer se ajuda; depois dá para separar volumes por função (aviso, impacto, voz). |
| 110 | Música indica mudança de situação | 🧪 **Música da virada**: herói com pouca vida ou Fúria cheia → a música acelera um pouco e toca um aviso. Só existe uma música de batalha no jogo; com outra faixa, a troca pode ser de música. | Gostou? Quer uma faixa própria para a virada? |

## Jogar e testar

| # | Item | O que ficou pronto | O que falta |
|---|---|---|---|
| 012 | 1ª luta ensina uma decisão por vez | 🧪 **Uma dica por rodada**: rodada 1 guarda, 2 crítico, 3 escudos e fraqueza, 4 Impulso, 5 Fúria. | Ver com alguém que nunca jogou. |
| 016 | Ritmo em lutas completas e revanches | 🛠 `node tools/testes/ritmo.js` → `docs/RITMO.md`. **Achado:** cada ação leva ~4 s do comando ao 1º contato (cartão + entrada + aproximação). Acima de ~2,5 s a repetição cansa. | Decidir onde encurtar (ex.: cartão mais curto nos golpes comuns, `esperarCartao: false` nos rápidos). |
| 091 | Paridade clássico × planejado | 🛠 O mesmo simulador compara os dois modos com a mesma semente: o mesmo golpe dá o mesmo dano (×1,02). As lutas ficam diferentes só porque o Ki é gasto em outra ordem. | Nada, a não ser que queira os modos iguais também na ordem. |
| 111 | Encontro de equipe como prova | 🛠 O simulador roda um 3×3 (Goku, Piccolo, Kuririn × Raditz, Nappa, Saibaman): 11 rodadas, ~6,5 min de jogo a 1×. | Jogar o 3×3 e ver se a revisão do plano ajuda a entender a sequência. |
| 112 | Medir entendimento e melhora na revanche | ✅ Tela do fim da luta mostra **Revanche**: rodadas, guardas perfeitas, críticos, quebras, dano recebido e % de toques na janela, comparado com a última tentativa da mesma luta, e uma dica se os toques saíram cedo ou tarde. | Ver se alguém melhora de uma luta para a outra. |
| 004 | Intenção inimiga muda a melhor resposta | 🧪 **Firmar guarda**: com intenção de golpe forte/Supremo aparece "🛡 Firmar guarda (F)": não ataca, leva metade do dano daquele inimigo na rodada e ganha 1 Impulso. | Jogar: vale a pena firmar? Está forte ou fraco demais? |

## Design e balanceamento

| # | Item | O que ficou pronto | O que falta |
|---|---|---|---|
| 008 | Separar os componentes da dificuldade | ✅ Treinamento → pausa → **⚙ Dificuldade em partes**: CPU defende, defesas perfeitas, contra-ataque e sua janela perfeita, cada um num controle (vale na hora). | Usar para achar os números de cada nível. |
| 009 | Uma função por input cronometrado | 📄 Proposta: **guarda = sobreviver** (anel azul, escudo), **crítico = recompensa** (anel dourado, estrela), **desafio de botão = o Supremo** (só nele). O experimento 022 já separa pela forma. | Aprovar a regra (e cortar inputs que não seguem). |
| 013 | Identidade tática dos personagens | 🧪 **Passivas**: Goku +1 Impulso na guarda perfeita · Piccolo recupera 4%/rodada · Kuririn janela de crítico 50% maior · Vegeta +6 Fúria no crítico perfeito · Raditz/Nappa +10% em quem está quebrado. | Escolher a identidade de cada um (as passivas são um ponto de partida). |
| 098 | Explorar Corpo e Energia antes de mais tipos | 🛠 O relatório mostra golpes 👊/🔥 de cada personagem × fraquezas: energia ×5, corpo ×4 entre quem tem escudo; Saibaman não tem golpe de energia. | Decidir se faltam golpes de algum tipo antes de criar tipos novos. |
| 102 | Funções diferentes para Ki, Impulso e Fúria | 🧪 **Impulso para agir antes**: ⏩ no menu troca o Impulso de dano para tempo (+30 de iniciativa por ponto). Ki paga a técnica, Impulso escolhe dano OU tempo, Fúria é a virada. | Jogar: a escolha dano × tempo é interessante? |
| 064 | Priorizar ferramentas pelo custo real | 📄 Regra adotada: anotar em `docs/DIARIO.md`, ao montar cada golpe, o que obrigou a sair do Estúdio ou repetir trabalho. A próxima ferramenta é a que mais aparecer. | Seguir a regra nas próximas técnicas. |

## Editor

| # | Item | O que ficou pronto |
|---|---|---|
| 059 | Camadas no editor de pixels | ✅ 🖌 Pixels → **Camadas**: ＋ camada (Arma, Sombra, Aura…), escolher a ativa, 👁 ocultar, 🔒 travar, ▲▼ ordem, opacidade, juntar com a de baixo, apagar. Transformações levam todas juntas. Ao aplicar, as camadas são juntadas num desenho só (o jogo continua recebendo um quadro por desenho). Teste `pixel_camadas.js`. |

## Regras do acervo (018) — proposta

1. **Escala:** personagem do acervo usado em luta fica com a altura do corpo parecida com a dos lutadores do ZL3 (ajuste em `spritesInfo[id].escala` ou `FF.Elenco.ajustes`, nunca redimensionando pixels).
2. **Origem nos pés e disparo marcado** antes de entrar em golpe (🖌 Pixels → 🔍 Conferir ajuda).
3. **Contorno e paleta:** efeitos em tons de cinza recebem cor pelo 🎨 do clipe (não pintar pixels); personagens mantêm a paleta original.
4. **Pixels firmes:** não usar escala fracionada abaixo de 1 em personagens (fica serrilhado).
5. **Nome e pasta:** todo sprite usado num golpe vai para uma pasta 📁 com nome legível (o 🔎 Onde é usado mostra quem depende dele).
6. **Contraste:** conferir no palco em ◐ Cinza borrado que o efeito novo não some no cenário.
