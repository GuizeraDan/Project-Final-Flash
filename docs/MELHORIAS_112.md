# 112 melhorias — situação

Lista enviada em 30/11/2026. Legenda: ✅ feito e testado · 🟡 parcial · 🧪 experimento pronto (desligado; Opções → 🧪 Experimentos) · 🛠 ferramenta pronta, decisão sua · 📄 proposta escrita (precisa da sua arte/decisão). Detalhes dos 26 que dependiam de você: `docs/PROPOSTAS_26.md`.

**Resumo:** ✅ 89 · 🟡 1 · 🧪 8 · 🛠 10 · 📄 4

Testes: `melhorias_112.js`, `menu_treino.js`, `estudio_pixel.js`, `estudio_linha_112.js`, `estudio_projeto_112.js`, `estudio_medidas.js`, `jogo_112.js`, `parciais_112.js`, `replay.js` (regras) e `rodada.js` (rodada completa), todos em `tools/testes/`.

| # | Item | Situação | O que foi feito / falta |
|---|---|---|---|
| 001 | (G01) — Corrigir o clique que fecha o menu de Ataques. | ✅ | 1º clique numa esfera aberta pelo mouse fixa a lista; tirar o mouse não fecha mais (js/ui/menu_golpes.js). Teste: menu_treino.js |
| 002 | (G02) — Escrever a intenção inimiga no momento do planejamento. | ✅ | Balão da intenção agora escreve: "🔥 Energia → Goku", "💥 Supremo", "Carregar Ki", "forte" com Impulso (Battle.textoIntencao) |
| 003 | (G03) — Mostrar por que dois golpes de 30 Ki são escolhas diferentes. | ✅ | Prévia tática no menu do jogo (dano, % da vida, afinidade, contatos, fraqueza, iniciativa) e 📋 Ficha no Estúdio |
| 004 | (G04) — Fazer a intenção inimiga mudar a melhor resposta. | 🧪 | Experimento "Firmar guarda" (Opções → 🧪): contra intenção forte, não ataca, metade do dano e +1 Impulso — docs/PROPOSTAS_26.md |
| 005 | (G05) — Explicar exatamente por que uma ação está indisponível. | ✅ | Motivo "🚫 …" aparece no foco (teclado) e pisca no toque de um golpe bloqueado (celular) |
| 006 | (G06) — Organizar o HUD pela decisão do turno. | ✅ | Topo do menu junta Ki, Impulso, Fúria e escudo/fraqueza do inimigo provável |
| 007 | (G07) — Rever o bloqueio após uma tentativa de guarda adiantada. | ✅ | Tolerância de 60 ms na borda; bloqueio por toque cedo caiu de 350 para 150 ms; cada toque registrado em b.tentativas |
| 008 | (G08) — Separar os componentes da dificuldade durante o balanceamento. | ✅ | Treino → ⚙ Dificuldade em partes (CPU defende, perfeitas, contra-ataque, sua janela perfeita) |
| 009 | (G09) — Dar uma função específica a cada pedido de input cronometrado. | 📄 | Proposta: guarda = sobreviver, crítico = recompensa, desafio de botão = Supremo (docs/PROPOSTAS_26.md) |
| 010 | (G10) — Explicar o resultado da guarda e do crítico. | ✅ | Treinamento: popup "±N ms" a cada toque e lista "⏱ Seus toques" na pausa |
| 011 | (G11) — Reduzir o tempo repetitivo entre escolher e voltar a jogar. | ✅ | 🔁 Repetir (R) no treino, 🥋 Treinar com o rascunho direto do Estúdio, revisão do plano com ✏ só no herói certo |
| 012 | (G12) — Usar a primeira luta para ensinar uma decisão por vez. | 🧪 | Experimento "Uma dica por rodada" |
| 013 | (G13) — Dar identidade tática aos personagens. | 🧪 | Experimento "Passivas" (Goku, Piccolo, Kuririn, Vegeta, Raditz/Nappa) — escolha a identidade de cada um |
| 014 | (G14) — Dar personalidade à IA e tornar o sorteio verificável. | ✅ | Peso 0 desativa, vazio = 1; FF.AI.historico/ultimo com sorteio; "🤖 Por que a CPU escolheu" na pausa do treino; Estúdio → IA → 🤖 Simular a escolha |
| 015 | (G15) — Definir o que acontece quando um plano deixa de ser válido. | ✅ | Plano inválido: troca pelo que faz sentido para a causa real (Carregar Ki só se faltou Ki); popup com a causa |
| 016 | (G16) — Avaliar o ritmo em lutas completas e revanches. | 🛠 | tools/testes/ritmo.js → docs/RITMO.md: ~4 s do comando ao 1º contato por ação (decidir onde encurtar) |
| 017 | (A01) — Criar uma arena piloto com hierarquia de contraste. | 🛠 | Palco: ◐ Cinza / Cinza borrado para julgar o contraste |
| 018 | (A02) — Definir regras visuais para incorporar assets ao acervo. | 📄 | Regras do acervo propostas (docs/PROPOSTAS_26.md) |
| 019 | (A03) — Aprovar as poses de um golpe olhando só a silhueta. | 🛠 | ⬛ Silhueta no palco e na aba Sprites |
| 020 | (A04) — Usar duração dos desenhos para comunicar força e intenção. | 🛠 | tools/relatorio_golpes.js → docs/RELATORIO_GOLPES.md (antecipação × poder) |
| 021 | (A05) — Conferir pivô, pé de apoio, mão e ponto de disparo. | ✅ | 🖌 Pixels: 〰 trajetória do pé (verde) e do disparo (rosa) em todos os quadros; 🔍 Conferir acusa pé deslizando e disparo longe do desenho; prévia espelhada e em escala do jogo |
| 022 | (A06) — Definir uma linguagem visual para perigo, defesa e crítico. | 🧪 | Experimento "Sinais" (escudo/estrela nos anéis, intenção forte pisca) |
| 023 | (A07) — Enquadrar a informação relevante para o input. | 🛠 | 🩺 → 🎥 Conferir enquadramento (alvo/anel fora da tela com a câmera) |
| 024 | (A08) — Verificar estabilidade dos pixels em movimento. | 🧪 | Experimento "Pixels firmes" |
| 025 | (A09) — Dar peso próprio a golpes leves, fortes e de energia. | 🛠 | Relatório mostra força dos acertos e som/efeito próprio |
| 026 | (A10) — Organizar o áudio pela função na decisão. | 🧪 | Experimento "Áudio por função" (música abaixa com o anel aberto) |
| 027 | (A11) — Oferecer ajustes independentes para flash e tremor. | ✅ | Opções: "Clarão" e "Tremor" separados (0–100%), com prévia na hora (FF.Conforto) |
| 028 | (A12) — Produzir uma amostra visual autoral completa. | 📄 | Proposta de amostra (campo + Goku + Kamehameha) — precisa da sua arte |
| 029 | (E01) — Criar um modo Animar com mais espaço para trabalhar. | ✅ | ⛶ Animar recolhe biblioteca e propriedades (voltam passando o mouse na borda); palco e linha do tempo ganham espaço |
| 030 | (E02) — Impedir que o nome de um clipe invada o próximo. | ✅ | Rótulo do clipe para antes do próximo clipe da mesma fileira |
| 031 | (E03) — Melhorar o zoom e a navegação de precisão. | ✅ | ⤢ tudo, ⤢▣ seleção, ◂◆/◆▸ contato anterior/seguinte (Shift: começo de clipe); zoom no cursor já existia |
| 032 | (E04) — Nomear fases e repetir um trecho com poucos gestos. | ✅ | 🏷 Fases nomeadas na régua; clique repete só a fase; duplo clique renomeia/ajusta/apaga |
| 033 | (E05) — Comparar evento previsto com evento executado. | ✅ | ⚖ Regras: chegada prevista × real dos projéteis (±ms) e clique abre o projétil |
| 034 | (E06) — Mostrar a referência capturada pelo encaixe. | ✅ | Ímã diz o que encaixou (contato, início/fim de clipe, quadro, cursor); contato ganha no empate |
| 035 | (E07) — Facilitar edição de uma sequência como grupo. | ✅ | Vários clipes: Ctrl+D/C/V em grupo com os mesmos intervalos, 1 Desfazer; props listam quem anda junto |
| 036 | (E08) — Priorizar os campos mais usados no inspetor. | ✅ | Afinidade e ficha no topo; unidades nos rótulos (s, px/s, quadros de arte/s); "quem manda na chegada" do projétil |
| 037 | (E09) — Abrir o Treinamento com o contexto exato da edição. | ✅ | 🎮 abre o Treinamento com o golpe do rascunho (sem publicar), forma, alvo e lado; a aba do Estúdio fica no mesmo clipe |
| 038 | (E10) — Permitir inspecionar os componentes da cena isoladamente. | ✅ | Palco: 🏞 cenário, 🎥 câmera/tremor, ✺ efeitos, 🔊 som — só visualização (preferência do autor) |
| 039 | (E11) — Organizar Sprites pelo percurso de edição mais frequente. | ✅ | Aba Sprites: animação → quadro → 🔁 Conferir o loop juntos; recorte/atlas/folha/mesclar em "🧱 Recorte, atlas e montagem" e tamanho em grupo próprio (fechados); nomes em 2 linhas na coluna estreita |
| 040 | (E12) — Fazer a tira de quadros mostrar tempo e reutilização. | ✅ | Tira mostra o tempo real em ms e bolinha nos quadros que repetem o mesmo desenho; ⧉ Repetir alonga pose sem copiar pixels |
| 041 | (E13) — Adicionar prévia em 1× independente do canvas ampliado. | ✅ | Prévia 1× / 2,5× jogo / cenário sempre à vista na aba Sprites; e no 🖌 Pixels com a duração real de cada quadro |
| 042 | (E14) — Dar contexto visual à origem, à escala e ao disparo. | ✅ | 🖌 Pixels → Referência: o original do quadro (antes/depois) ou um quadro de qualquer sprite por baixo, alinhado na origem, com espelho e opacidade |
| 043 | (E15) — Corrigir o estado vazio de Organizar acervo. | ✅ | Organizar: "✔ Os N sprites já estão em pastas" + botão "Mostrar os N" |
| 044 | (E16) — Tornar movimentações em lote visíveis e reversíveis. | ✅ | Mover em lote mostra de quantos lugares veio; ↶ Desfazer movimentação devolve cada um à pasta de origem |
| 045 | (E17) — Abrir Favoritos com os itens que o autor quer reencontrar. | ✅ | 🕘 Usados por último (sprites e sons) e capas que só carregam quando aparecem |
| 046 | (E18) — Implementar Onde é usado com referências precisas. | ✅ | 🔎 Onde é usado: personagem, forma, golpe, trilha e clipe pelo campo (sprite+animação); ➜ Ir e 🔁 Trocar |
| 047 | (E19) — Ligar a pose de Personagens ao sprite e ao golpe. | ✅ | Poses em Personagens: ✂ abre o quadro na aba Sprites e 🔎 mostra onde a pose é usada |
| 048 | (E20) — Mostrar o estado real de persistência. | ✅ | Painel ☁ com as camadas: na tela, neste aparelho, enviando e publicado (revisão confirmada) |
| 049 | (E21) — Transformar Projeto em ferramenta de recuperação. | ✅ | Projeto: busca e filtro por tipo; revisão (criar/substituir/igual) antes de importar; aplicar aqui × publicar |
| 050 | (E22) — Fazer os fluxos principais funcionarem por teclado e toque. | ✅ | Nome acessível nos botões de ícone, janelas role=dialog, foco entra e volta, foco visível; atalhos não agem digitando |
| 051 | (E23) — Atualizar o guia pelo comportamento real da interface. | ✅ | docs/ESTUDIO.md atualizado (Pixels, ida e volta por formato com o que cada um guarda, Onde é usado, linha do tempo) |
| 052 | (P01) — Criar um canvas de edição pixel a pixel. | ✅ | 🖌 Editor de pixels: zoom inteiro, grade, mover, coordenadas, cursor no pixel exato |
| 053 | (P02) — Entregar primeiro o conjunto de desenho essencial. | ✅ | Lápis, borracha, conta-gotas, balde, seleção móvel, linha e espelho; traços sem buracos; teclado e toque |
| 054 | (P03) — Usar a paleta real do personagem. | ✅ | Cor atual, recentes e cores do sprite; 🔁 trocar cor na seleção/quadro/animação |
| 055 | (P04) — Desfazer por gesto e preservar metadados relacionados. | ✅ | Desfazer por traço; origem e pixels desfazem juntos; refazer depois de trocar de quadro |
| 056 | (P05) — Animar quadro a quadro com controle de duração. | ✅ | Quadros: vazio, duplicar desenho, repetir exposição, mover, duração; papel vegetal; prévia 1× no mesmo ritmo |
| 057 | (P06) — Deixar explícito o alcance da edição dos pixels. | ✅ | Alcance: o desenho (todas as exposições) ou só este quadro; aviso de outras animações que usam o desenho (não mudam) |
| 058 | (P07) — Aplicar o retoque no rascunho da cena imediatamente. | ✅ | ✔ Aplicar / 💾 Aplicar e salvar: o golpe já usa os quadros; teste pinta, desfaz, refaz, salva e reabre |
| 059 | (P08) — Adicionar camadas depois de estabilizar quadros e histórico. | ✅ | 🖌 Pixels → Camadas (ativa, ver, travar, ordem, opacidade, juntar); juntadas ao aplicar. Teste pixel_camadas.js |
| 060 | (P09) — Nomear trechos e criar variantes sem duplicação excessiva. | ✅ | Trechos nomeados guardados na animação (anim.tags), na tira da aba Sprites e no ⬇/⬆; clique repete só o trecho; ＋ Variante |
| 061 | (P10) — Dar prévia às transformações que mexem nos pontos. | ✅ | Espelhar, virar, 90°, ×2, ½ em volta da origem, com origem e disparo à vista e indo junto |
| 062 | (P11) — Garantir a ida e volta com editores externos. | ✅ | ⬆ Trazer de volta mantém um último quadro transparente de propósito (usa a contagem do anim.json/tEXt) |
| 063 | (P12) — Exportar de acordo com o uso do arquivo. | ✅ | ⬇ Baixar mostra quadros, célula, origem, fps e duração total, e para que serve cada formato |
| 064 | (P13) — Priorizar ferramentas avançadas por custo real de produção. | 📄 | Regra: anotar no DIARIO o que obrigou a sair do Estúdio; a próxima ferramenta é a mais citada |
| 065 | (M01) — Definir um contrato de tempo para o motor. | ✅ | docs/TEMPO.md: tempo real, de jogo, passo do palco e duração do desenho; o que congela e o que escala |
| 066 | (M02) — Registrar o input quando ele chega. | ✅ | FF.Clock.agora(event.timeStamp): toque medido quando chega; decisão da janela em tempo de jogo documentada |
| 067 | (M03) — Passar as dependências da simulação explicitamente. | ✅ | Battle recebe serviços (audio, rndVisual, entrada); o palco não troca mais Math.random nem FF.Audio do jogo inteiro e continua determinístico; tempo segue em FF.Clock (docs/TEMPO.md) |
| 068 | (M04) — Separar aleatoriedade visual de aleatoriedade de combate. | ✅ | b.rnd com semente (b.semente/def.semente) para dano, IA, alvo e guarda da CPU; visual com Math.random |
| 069 | (M05) — Criar replays pequenos para pegar regressões. | ✅ | tools/testes/replay.js: 5 cenários gravados; mostra o primeiro evento diferente |
| 070 | (M06) — Criar um registro de eventos compartilhado. | ✅ | Battle.registrar: eventos ia, acao, contato, quebra, input, substituicao, voltar (b.eventos, b.aoEvento) |
| 071 | (M07) — Tornar o salto no tempo correto e responsivo. | ✅ | Arrastar o cursor simula uma vez por quadro; cenas de até 150 s (teste de 5, 30 e 90 s) |
| 072 | (M08) — Evitar trabalho de desenho quando nada mudou. | ✅ | Palco parado não redesenha sem mudança (55 de 57 quadros evitados por segundo no teste) |
| 073 | (M09) — Carregar o que o autor já consegue usar primeiro. | ✅ | Lista de sons entra ao rolar (sem o limite de 400), grade do Organizar carrega o próximo lote sozinha, capas por visibilidade |
| 074 | (M10) — Medir antes de trocar a tecnologia de renderização. | ✅ | E.Perf (média, p95, pior, memória) e Projeto → 📊 Medidas; tools/testes/estudio_medidas.js |
| 075 | (M11) — Dar ciclo de vida aos listeners de entrada. | ✅ | FF.Input.onAction devolve um remover; a batalha tira o seu ouvinte ao acabar |
| 076 | (M12) — Corrigir a política de fallback da IA. | ✅ | IA sem regra válida usa uma reserva válida (grátis de preferência) ou espera |
| 077 | (M13) — Usar IDs estáveis e versionar o formato de dados. | ✅ | Renomear qualquer animação: o nome antigo vira apelido (edicoes.aliasAnim, sprite.anim() acha) e as referências são trocadas pelo 🔎; formato das edições versionado |
| 078 | (M14) — Aplicar importação de projeto de forma recuperável. | ✅ | Importação valida o pacote inteiro, aplica com volta (falha no meio = aparelho como antes); aplicar × publicar |
| 079 | (M15) — Comprovar que um backup restaura um projeto utilizável. | ✅ | Teste exporta/importa com mídia boa e com defeito; diferenças criar/substituir conferidas |
| 080 | (M16) — Resolver conflitos por revisão do documento e da mídia. | ✅ | V2 gravada durante o envio da V1 continua pendente e é enviada na sequência (imagens e documento) |
| 081 | (M17) — Controlar o crescimento de atlas e caches. | ✅ | Projeto → 🧹 Imagens sem uso: atlas que nenhuma edição usa, com tirar do aparelho |
| 082 | (M18) — Separar arte, composição de cena e resolução de combate. | ✅ | Regras de combate explícitas e separadas da coreografia: Afinidade e Iniciativa fixáveis no golpe (automáticas só sem valor) |
| 083 | (T01) — Repetir a última ação em condições idênticas. | ✅ | Treinamento: botão "🔁 Repetir: <golpe> (R)" com o mesmo Impulso |
| 084 | (T02) — Fixar um golpe da CPU. | ✅ | Treinamento: "Golpe fixo da CPU" na pausa |
| 085 | (T03) — Mostrar a última tentativa com evidência temporal. | ✅ | Ver 010 |
| 086 | (T04) — Comparar versões A e B do mesmo golpe. | ✅ | ⚖ A/B no rodapé do golpe: eventos de regra lado a lado (Δ ms, dano) e aviso se a regra de combate mudou |
| 087 | (O01) — Substituir “Impulso ×4” pelo efeito real da ação. | ✅ | Impulso mostra o efeito real: "+50% dano · 3 escudos" (e a dica completa) |
| 088 | (O02) — Definir a precedência entre guarda perfeita e quebra. | ✅ | Guarda perfeita vem antes da quebra: protege o escudo |
| 089 | (O03) — Impedir gasto silencioso de reserva em ação substituta. | ✅ | Ação substituída não gasta o Impulso reservado |
| 090 | (O04) — Fazer Voltar desfazer o plano por inteiro. | ✅ | ↩ Voltar limpa ícone ✔, aura e Impulso do herói anterior |
| 091 | (O05) — Conferir a paridade entre modo clássico e planejado. | 🛠 | ritmo.js compara os modos: mesmo golpe, mesmo dano (×1,02) |
| 092 | (O06) — Dar semântica explícita a poder e fração iguais a zero. | ✅ | Poder/fração 0 = sem dano (finta); vazio = 1 |
| 093 | (O07) — Dar uma prévia tática ao selecionar golpe e alvo. | ✅ | Prévia tática no menu e ao destacar o alvo (dano, % da vida, escudos, quebra, derruba, iniciativa) |
| 094 | (O08) — Balancear separadamente abrir a guarda e aproveitar a abertura. | 🟡 | Com a guarda perfeita antes da quebra, o bônus ×1,6 vale só para os contatos depois da quebra |
| 095 | (O09) — Mostrar na fila quando a vulnerabilidade termina. | ✅ | Linha "próx." com a ordem da rodada seguinte enquanto planeja |
| 096 | (O10) — Explicar a pressão de escudo dos golpes multi-hit. | ✅ | Ficha explica: a fraqueza tira 1 escudo por ação (+Impulso/supremo), não por contato |
| 097 | (O11) — Fixar a afinidade sem prender a coreografia. | ✅ | Campo "Afinidade" (automática mostra a inferida); projétil/raio continua Energia mesmo com movimento |
| 098 | (O12) — Explorar Corpo e Energia antes de ampliar a lista de tipos. | 🛠 | Relatório: golpes 👊/🔥 por personagem × fraquezas |
| 099 | (O13) — Mostrar a ordem seguinte antes de confirmar. | ✅ | Linha "próx." com o golpe planejado já contando na iniciativa |
| 100 | (O14) — Permitir revisar o plano do time em equipes maiores. | ✅ | Times de 2+: revisão do plano (ação, alvo, Ki, Impulso, ordem) com ✏ e aviso de alvo que já cai antes; 1×1 continua curto |
| 101 | (O15) — Tornar Ataque Z uma escolha com custo de oportunidade. | ✅ | Botão do Ataque Z diz quem participa, quem é atingido e que usa a rodada do time |
| 102 | (O16) — Dar funções distintas a Ki, Impulso e Fúria. | 🧪 | Experimento "Impulso para agir antes" (⏩ dano ou tempo) |
| 103 | (O17) — Medir as esperas que se acumulam antes do golpe. | ✅ | Treino → ⏳ Espera até o 1º contato (do começo da ação ao contato, com cartão e entrada) |
| 104 | (O18) — Criar uma ficha calculada para o golpe inteiro. | ✅ | Estúdio: 📋 Ficha do golpe (custo, contatos, janelas, 1º aviso/contato, iniciativa, escudos, tabela Impulso 0–3) |
| 105 | (O19) — Sincronizar timeline de direção e timeline de regras. | ✅ | ⚖ Faixa de regras embaixo das trilhas (anel, contato, escudo, quebra) com clique até o clipe responsável |
| 106 | (O20) — Simular uma rodada completa, além de executar um golpe. | ✅ | tools/testes/rodada.js: quebra antes/depois do chefe e parceiro que cai com Impulso reservado (achou e corrigiu: o substituto podia ser um golpe escondido) |
| 107 | (O21) — Criar diagnósticos com acesso direto à causa. | ✅ | Estúdio: 🩺 Diagnóstico (acerto depois do fim, fração 0, contato cedo demais, animações disputando o ator, sprite/animação inexistente); clique seleciona o clipe |
| 108 | (O22) — Fazer a edição de pixels terminar numa verificação de combate. | ✅ | Teste do editor: pinta 3 pixels, quadro transparente com outra duração, aplica, salva e reabre igual |
| 109 | (O23) — Aprovar a arena em três estados visuais. | 🛠 | Palco: normal, ◐ Cinza e Supremo (escurecer) = os três estados |
| 110 | (O24) — Usar música e som para indicar mudança de situação. | 🧪 | Experimento "Música da virada" |
| 111 | (O25) — Usar um encontro de equipe como prova do sistema. | 🛠 | ritmo.js roda um 3×3 completo (11 rodadas) |
| 112 | (O26) — Medir entendimento e capacidade de melhorar na revanche. | ✅ | Fim da luta mostra a Revanche (antes × agora) e dica de toques cedo/tarde |
