# 112 melhorias — situação

Lista enviada em 30/11/2026. Legenda: ✅ feito e testado · 🟡 parcial · ⏳ pendente (dá para fazer em código) · 📝 registrado (precisa de arte, playtest ou decisão de design).

**Resumo:** ✅ 28 · 🟡 12 · ⏳ 43 · 📝 29

Testes: `node tools/testes/melhorias_112.js` (motor + Estúdio) e `node tools/testes/menu_treino.js` (menu, treino, IA, eventos).

| # | Item | Situação | O que foi feito / falta |
|---|---|---|---|
| 001 | (G01) — Corrigir o clique que fecha o menu de Ataques. | ✅ | 1º clique numa esfera aberta pelo mouse fixa a lista; tirar o mouse não fecha mais (js/ui/menu_golpes.js). Teste: menu_treino.js |
| 002 | (G02) — Escrever a intenção inimiga no momento do planejamento. | ✅ | Balão da intenção agora escreve: "🔥 Energia → Goku", "💥 Supremo", "Carregar Ki", "forte" com Impulso (Battle.textoIntencao) |
| 003 | (G03) — Mostrar por que dois golpes de 30 Ki são escolhas diferentes. | 🟡 | Estúdio: 📋 Ficha do golpe compara custo, contatos, janelas, iniciativa e pressão de escudo. No menu do jogo ainda não |
| 004 | (G04) — Fazer a intenção inimiga mudar a melhor resposta. | 📝 | Depende de balanceamento/playtest (a intenção já mostra tipo e alvo) |
| 005 | (G05) — Explicar exatamente por que uma ação está indisponível. | ✅ | Motivo "🚫 …" aparece no foco (teclado) e pisca no toque de um golpe bloqueado (celular) |
| 006 | (G06) — Organizar o HUD pela decisão do turno. | 📝 | Reorganização visual do HUD: precisa de arte/decisão de layout |
| 007 | (G07) — Rever o bloqueio após uma tentativa de guarda adiantada. | ✅ | Tolerância de 60 ms na borda; bloqueio por toque cedo caiu de 350 para 150 ms; cada toque registrado em b.tentativas |
| 008 | (G08) — Separar os componentes da dificuldade durante o balanceamento. | 📝 | Balanceamento: registrar só |
| 009 | (G09) — Dar uma função específica a cada pedido de input cronometrado. | 📝 | Design de input: registrar só |
| 010 | (G10) — Explicar o resultado da guarda e do crítico. | ✅ | Treinamento: popup "±N ms" a cada toque e lista "⏱ Seus toques" na pausa |
| 011 | (G11) — Reduzir o tempo repetitivo entre escolher e voltar a jogar. | 🟡 | 🔁 Repetir (R) no treino reduz o vai-e-volta; o resto depende de playtest |
| 012 | (G12) — Usar a primeira luta para ensinar uma decisão por vez. | 📝 | Tutorial/1ª luta: precisa de playtest |
| 013 | (G13) — Dar identidade tática aos personagens. | 📝 | Design de personagens |
| 014 | (G14) — Dar personalidade à IA e tornar o sorteio verificável. | ✅ | Peso 0 desativa, vazio = 1; FF.AI.historico/ultimo com sorteio; "🤖 Por que a CPU escolheu" na pausa do treino; Estúdio → IA → 🤖 Simular a escolha |
| 015 | (G15) — Definir o que acontece quando um plano deixa de ser válido. | ✅ | Plano inválido: troca pelo que faz sentido para a causa real (Carregar Ki só se faltou Ki); popup com a causa |
| 016 | (G16) — Avaliar o ritmo em lutas completas e revanches. | 📝 | Playtest de lutas completas |
| 017 | (A01) — Criar uma arena piloto com hierarquia de contraste. | 📝 | Arte |
| 018 | (A02) — Definir regras visuais para incorporar assets ao acervo. | 📝 | Arte/processo |
| 019 | (A03) — Aprovar as poses de um golpe olhando só a silhueta. | 📝 | Arte |
| 020 | (A04) — Usar duração dos desenhos para comunicar força e intenção. | 📝 | Arte |
| 021 | (A05) — Conferir pivô, pé de apoio, mão e ponto de disparo. | ⏳ | Conferência de pivô/disparo no Estúdio: pendente |
| 022 | (A06) — Definir uma linguagem visual para perigo, defesa e crítico. | 📝 | Arte/linguagem visual |
| 023 | (A07) — Enquadrar a informação relevante para o input. | 📝 | Direção de câmera por golpe |
| 024 | (A08) — Verificar estabilidade dos pixels em movimento. | 📝 | Arte |
| 025 | (A09) — Dar peso próprio a golpes leves, fortes e de energia. | 📝 | Arte/som |
| 026 | (A10) — Organizar o áudio pela função na decisão. | 📝 | Áudio |
| 027 | (A11) — Oferecer ajustes independentes para flash e tremor. | ✅ | Opções: "Clarão" e "Tremor" separados (0–100%), com prévia na hora (FF.Conforto) |
| 028 | (A12) — Produzir uma amostra visual autoral completa. | 📝 | Arte autoral |
| 029 | (E01) — Criar um modo Animar com mais espaço para trabalhar. | ⏳ | Modo Animar maior: pendente |
| 030 | (E02) — Impedir que o nome de um clipe invada o próximo. | ✅ | Rótulo do clipe para antes do próximo clipe da mesma fileira |
| 031 | (E03) — Melhorar o zoom e a navegação de precisão. | ✅ | Botão ⤢▣ = zoom na seleção (⤢ = tudo já existia) |
| 032 | (E04) — Nomear fases e repetir um trecho com poucos gestos. | 🟡 | 🔁 Trecho já existia; nomear fases: pendente |
| 033 | (E05) — Comparar evento previsto com evento executado. | ⏳ | Pendente (os eventos do motor já ficam em b.eventos — base para isso) |
| 034 | (E06) — Mostrar a referência capturada pelo encaixe. | ⏳ | Pendente |
| 035 | (E07) — Facilitar edição de uma sequência como grupo. | ⏳ | Pendente |
| 036 | (E08) — Priorizar os campos mais usados no inspetor. | 🟡 | Afinidade e ficha no topo das propriedades do golpe |
| 037 | (E09) — Abrir o Treinamento com o contexto exato da edição. | ⏳ | Pendente |
| 038 | (E10) — Permitir inspecionar os componentes da cena isoladamente. | ⏳ | Pendente |
| 039 | (E11) — Organizar Sprites pelo percurso de edição mais frequente. | ⏳ | Pendente |
| 040 | (E12) — Fazer a tira de quadros mostrar tempo e reutilização. | ⏳ | Pendente |
| 041 | (E13) — Adicionar prévia em 1× independente do canvas ampliado. | ⏳ | Pendente |
| 042 | (E14) — Dar contexto visual à origem, à escala e ao disparo. | ⏳ | Pendente |
| 043 | (E15) — Corrigir o estado vazio de Organizar acervo. | ✅ | Organizar: "✔ Os N sprites já estão em pastas" + botão "Mostrar os N" |
| 044 | (E16) — Tornar movimentações em lote visíveis e reversíveis. | ⏳ | Pendente |
| 045 | (E17) — Abrir Favoritos com os itens que o autor quer reencontrar. | ⏳ | Pendente |
| 046 | (E18) — Implementar Onde é usado com referências precisas. | ⏳ | Pendente |
| 047 | (E19) — Ligar a pose de Personagens ao sprite e ao golpe. | ⏳ | Pendente |
| 048 | (E20) — Mostrar o estado real de persistência. | ⏳ | Pendente |
| 049 | (E21) — Transformar Projeto em ferramenta de recuperação. | ⏳ | Pendente |
| 050 | (E22) — Fazer os fluxos principais funcionarem por teclado e toque. | ⏳ | Pendente |
| 051 | (E23) — Atualizar o guia pelo comportamento real da interface. | ⏳ | Pendente (atualizar docs/ESTUDIO.md junto com os itens novos) |
| 052 | (P01) — Criar um canvas de edição pixel a pixel. | ⏳ | Editor de pixels: pendente (bloco grande, fica para uma rodada própria) |
| 053 | (P02) — Entregar primeiro o conjunto de desenho essencial. | ⏳ | idem |
| 054 | (P03) — Usar a paleta real do personagem. | ⏳ | idem |
| 055 | (P04) — Desfazer por gesto e preservar metadados relacionados. | ⏳ | idem |
| 056 | (P05) — Animar quadro a quadro com controle de duração. | ⏳ | idem |
| 057 | (P06) — Deixar explícito o alcance da edição dos pixels. | ⏳ | idem |
| 058 | (P07) — Aplicar o retoque no rascunho da cena imediatamente. | ⏳ | idem |
| 059 | (P08) — Adicionar camadas depois de estabilizar quadros e histórico. | ⏳ | idem |
| 060 | (P09) — Nomear trechos e criar variantes sem duplicação excessiva. | ⏳ | idem |
| 061 | (P10) — Dar prévia às transformações que mexem nos pontos. | ⏳ | idem |
| 062 | (P11) — Garantir a ida e volta com editores externos. | ✅ | ⬆ Trazer de volta mantém um último quadro transparente de propósito (usa a contagem do anim.json/tEXt) |
| 063 | (P12) — Exportar de acordo com o uso do arquivo. | ⏳ | Pendente |
| 064 | (P13) — Priorizar ferramentas avançadas por custo real de produção. | 📝 | Priorização |
| 065 | (M01) — Definir um contrato de tempo para o motor. | 📝 | Arquitetura: registrar |
| 066 | (M02) — Registrar o input quando ele chega. | 🟡 | Toques registrados com o horário da chegada (b.tentativas) |
| 067 | (M03) — Passar as dependências da simulação explicitamente. | 📝 | Arquitetura |
| 068 | (M04) — Separar aleatoriedade visual de aleatoriedade de combate. | 🟡 | IA usa battle.rnd quando existir (gancho para separar o sorteio de combate) |
| 069 | (M05) — Criar replays pequenos para pegar regressões. | ⏳ | Pendente (b.eventos é a base) |
| 070 | (M06) — Criar um registro de eventos compartilhado. | ✅ | Battle.registrar: eventos ia, acao, contato, quebra, input, substituicao, voltar (b.eventos, b.aoEvento) |
| 071 | (M07) — Tornar o salto no tempo correto e responsivo. | ⏳ | Pendente |
| 072 | (M08) — Evitar trabalho de desenho quando nada mudou. | 🟡 | O HUD já tinha cache; nada novo |
| 073 | (M09) — Carregar o que o autor já consegue usar primeiro. | 🟡 | Prévias leves já existiam |
| 074 | (M10) — Medir antes de trocar a tecnologia de renderização. | 📝 | Medir antes (tools/testes/desempenho.js) |
| 075 | (M11) — Dar ciclo de vida aos listeners de entrada. | ✅ | FF.Input.onAction devolve um remover; a batalha tira o seu ouvinte ao acabar |
| 076 | (M12) — Corrigir a política de fallback da IA. | ✅ | IA sem regra válida usa uma reserva válida (grátis de preferência) ou espera |
| 077 | (M13) — Usar IDs estáveis e versionar o formato de dados. | ⏳ | Pendente |
| 078 | (M14) — Aplicar importação de projeto de forma recuperável. | ⏳ | Pendente |
| 079 | (M15) — Comprovar que um backup restaura um projeto utilizável. | ⏳ | Pendente |
| 080 | (M16) — Resolver conflitos por revisão do documento e da mídia. | ⏳ | Pendente |
| 081 | (M17) — Controlar o crescimento de atlas e caches. | ⏳ | Pendente |
| 082 | (M18) — Separar arte, composição de cena e resolução de combate. | 🟡 | Afinidade explícita separada da coreografia (ver 097) |
| 083 | (T01) — Repetir a última ação em condições idênticas. | ✅ | Treinamento: botão "🔁 Repetir: <golpe> (R)" com o mesmo Impulso |
| 084 | (T02) — Fixar um golpe da CPU. | ✅ | Treinamento: "Golpe fixo da CPU" na pausa |
| 085 | (T03) — Mostrar a última tentativa com evidência temporal. | ✅ | Ver 010 |
| 086 | (T04) — Comparar versões A e B do mesmo golpe. | ⏳ | Pendente |
| 087 | (O01) — Substituir “Impulso ×4” pelo efeito real da ação. | ✅ | Impulso mostra o efeito real: "+50% dano · 3 escudos" (e a dica completa) |
| 088 | (O02) — Definir a precedência entre guarda perfeita e quebra. | ✅ | Guarda perfeita vem antes da quebra: protege o escudo |
| 089 | (O03) — Impedir gasto silencioso de reserva em ação substituta. | ✅ | Ação substituída não gasta o Impulso reservado |
| 090 | (O04) — Fazer Voltar desfazer o plano por inteiro. | ✅ | ↩ Voltar limpa ícone ✔, aura e Impulso do herói anterior |
| 091 | (O05) — Conferir a paridade entre modo clássico e planejado. | 📝 | Conferir com playtest |
| 092 | (O06) — Dar semântica explícita a poder e fração iguais a zero. | ✅ | Poder/fração 0 = sem dano (finta); vazio = 1 |
| 093 | (O07) — Dar uma prévia tática ao selecionar golpe e alvo. | 🟡 | Ficha no Estúdio; no jogo, pendente |
| 094 | (O08) — Balancear separadamente abrir a guarda e aproveitar a abertura. | 🟡 | Com a guarda perfeita antes da quebra, o bônus ×1,6 vale só para os contatos depois da quebra |
| 095 | (O09) — Mostrar na fila quando a vulnerabilidade termina. | 🟡 | Linha "próx." no planejamento mostra a ordem da rodada seguinte |
| 096 | (O10) — Explicar a pressão de escudo dos golpes multi-hit. | ✅ | Ficha explica: a fraqueza tira 1 escudo por ação (+Impulso/supremo), não por contato |
| 097 | (O11) — Fixar a afinidade sem prender a coreografia. | ✅ | Campo "Afinidade" (automática mostra a inferida); projétil/raio continua Energia mesmo com movimento |
| 098 | (O12) — Explorar Corpo e Energia antes de ampliar a lista de tipos. | 📝 | Design |
| 099 | (O13) — Mostrar a ordem seguinte antes de confirmar. | ✅ | Linha "próx." com o golpe planejado já contando na iniciativa |
| 100 | (O14) — Permitir revisar o plano do time em equipes maiores. | ⏳ | Pendente |
| 101 | (O15) — Tornar Ataque Z uma escolha com custo de oportunidade. | 📝 | Design |
| 102 | (O16) — Dar funções distintas a Ki, Impulso e Fúria. | 📝 | Design |
| 103 | (O17) — Medir as esperas que se acumulam antes do golpe. | ⏳ | Pendente |
| 104 | (O18) — Criar uma ficha calculada para o golpe inteiro. | ✅ | Estúdio: 📋 Ficha do golpe (custo, contatos, janelas, 1º aviso/contato, iniciativa, escudos, tabela Impulso 0–3) |
| 105 | (O19) — Sincronizar timeline de direção e timeline de regras. | ⏳ | Pendente |
| 106 | (O20) — Simular uma rodada completa, além de executar um golpe. | ⏳ | Pendente |
| 107 | (O21) — Criar diagnósticos com acesso direto à causa. | ✅ | Estúdio: 🩺 Diagnóstico (acerto depois do fim, fração 0, contato cedo demais, animações disputando o ator, sprite/animação inexistente); clique seleciona o clipe |
| 108 | (O22) — Fazer a edição de pixels terminar numa verificação de combate. | ⏳ | Pendente (depende do editor de pixels) |
| 109 | (O23) — Aprovar a arena em três estados visuais. | 📝 | Arte/playtest |
| 110 | (O24) — Usar música e som para indicar mudança de situação. | 📝 | Áudio |
| 111 | (O25) — Usar um encontro de equipe como prova do sistema. | 📝 | Playtest |
| 112 | (O26) — Medir entendimento e capacidade de melhorar na revanche. | 📝 | Playtest |
