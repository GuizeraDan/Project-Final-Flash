# Estúdio Final Flash — guia de uso

Abra `estudio.html` (no jogo: **⚙ Estúdio**, no canto da tela de título).
Online: https://guizeradan.github.io/Project-Final-Flash/estudio.html

O Estúdio é pensado para PC (tela cheia), mas funciona no celular deitado. Ele substituiu o antigo
Editor de cenas e o visualizador (removidos); os endereços antigos abrem o Estúdio.

## Abas

| Aba | Para quê |
|---|---|
| 🎬 **Golpes e cenas** | Linha do tempo + palco ao vivo + propriedades de qualquer golpe/habilidade |
| 🖼 **Sprites** | Editar quadros de qualquer animação (efeitos também), criar/renomear/apagar animações, tamanho |
| 🧑 **Personagens** | Atributos, formas, ordem dos golpes, buffs/aura, IA, criar personagem novo |
| 📦 **Projeto** | Tudo o que foi mudado, voltar ao original, exportar/importar o projeto inteiro |

Em todo o Estúdio: **Ctrl+Z / Ctrl+Y** desfazem/refazem; o trabalho em andamento fica num
**rascunho automático** no aparelho (se fechar a página, ele volta).

## Criar uma habilidade nova (passo a passo)

1. Aba **Golpes e cenas**. À esquerda escolha **Personagem** e **Forma** (e, em *Palco*, o **Alvo**,
   se quem solta é herói ou inimigo e um **Parceiro** para Sparking Combo).
2. Clique **＋ Novo**. Aparece um golpe com uma animação e um acerto.
3. **Animação do lutador:** clique no clipe azul da trilha *Quem solta*; em *Propriedades* troque a
   animação (🖼 mostra as miniaturas), fps, trecho de quadros (*do quadro / até o quadro*), duração,
   “segurar 1º quadro”, posição X/Y, tamanho, opacidade. Arrastar o lutador no palco muda a posição
   deste clipe. Para andar até o alvo/voltar: **＋** da trilha → *Mover* ou *Teleporte*.
4. Todo campo de animação ou efeito tem uma **miniatura animada** ao lado (clique nela ou no 🖼 para escolher
   vendo todos; no seletor, passe o mouse para animar; os efeitos do próprio lutador vêm primeiro).
   **Efeito posicionado:** **＋** na trilha *Efeitos* (ou duplo clique na trilha, no tempo desejado).
   Escolha o efeito (🖼), onde ele fica preso (pés, peito, ponto de disparo, alvo, tela) e **arraste no
   palco**: alça branca = posição, amarela = tamanho, azul = giro (a roda do mouse também muda o tamanho).
5. **Projétil:** trilha *Projéteis*: escolha o desenho, velocidade, arco, rastro… No palco, a alça verde é
   a saída e a vermelha a chegada. Em *Acerto ao chegar* defina dano/força e a explosão.
6. **Acerto:** trilha *Acertos*: dano (fração do poder), força, lançar, empurrão, explosão (e posição).
   O primeiro acerto de cada grupo abre o anel de guarda/crítico automaticamente (campo *Anel* muda isso).
7. **Reação do alvo:** trilha *Alvo* → animação (ex.: `lancado`, `dano1`, `caido`) com empurrão e
   “voltar ao normal”.
8. **Som/voz:** trilha *Sons e vozes* (🎧 abre a lista com todos os áudios para ouvir).
9. Tela: tremor, flash, **câmera** (zoom/foco) e mensagens. Ações: ki, buff, transformar, curar, atordoar,
   **criar objeto** (uma esfera que cresce presa ao golpe — tamanho inicial/final, tempo, posição) e **lançar objeto**
   (tempo até chegar, tremor, flash, som), cada uma com campos próprios; o JSON fica logo abaixo para o resto.
   As **explosões do impacto** do objeto lançado ficam na trilha **Efeitos** como clipes normais (efeito, tamanho,
   posição, giro, duração — arraste no palco), **presos** ao lançamento (🔗 e linha tracejada): mudando o início ou
   o tempo até chegar, elas acompanham; arrastar a explosão muda só o ajuste. "＋ Explosão no impacto" cria outra;
   "Soltar" deixa o tempo fixo. As explosões de projéteis e acertos aparecem como marca tracejada na trilha Efeitos
   (clique para abrir o projétil/acerto dono — elas dependem da distância e se editam no próprio clipe).
10. **Linha do tempo:** arraste clipes para mover, a borda direita para esticar, a régua para mover o
    cursor (scrub). 🧲 Ímã encaixa nos quadros das animações (Alt solta). Ctrl+roda = zoom. Shift+arrastar
    na régua marca um trecho para repetir (🔁 Trecho). ← → anda quadro a quadro; Espaço toca/pausa;
    velocidade de 0,25× a 2×; 🧅 casca de cebola, ▦ grade, ✚ pontos de referência. **▤ Compacto** deixa as trilhas
    mais baixas (cabem todas sem rolar); arrastar a borda de cima da linha do tempo muda a altura dela.
    Clipes que acontecem ao mesmo tempo na mesma trilha ficam **um embaixo do outro** (camadas, como num editor de
    vídeo); a trilha cresce sozinha. É só visual: o tempo de cada clipe continua o mesmo.
11. **⚔ Na batalha** roda o golpe de verdade (dano, anéis — aperte Espaço/toque no palco).
12. Sem clipe escolhido, o painel da direita mostra o **golpe**: nome, descrição, tipo, custo de ki,
    poder, supremo, regras (mostrar/esconder com buff ou forma, requer parceiro).
13. **💾 Salvar no jogo** (Ctrl+S): golpe novo vira uma **⭐ habilidade** já equipada (aparece no menu de
    golpes em qualquer batalha). 🎮 abre uma Batalha Livre para testar.
   Marque **"Acompanha o lutador"** para o efeito andar junto com ele (aura ou rastro durante um "→ até o alvo").

## Editar um golpe que já existe

Escolha na lista (✎ = já alterado por você). Golpes antigos (roteiro em passos) são convertidos
automaticamente para a linha do tempo. Salvar substitui o golpe no jogo todo; **↺ Original** desfaz.
**⧉** duplica como habilidade nova. **{ }** mostra/aceita o JSON (inclusive os do Editor antigo).

## Sprites

**Sprites novos:** mande as imagens (PNG soltos, sprite sheet, ZIP…) na conversa com o Claude. Ele separa as
animações, tira o fundo, alinha, cria o sprite, o personagem e os golpes (receita em `tools/receitas/<id>.json`,
montada por `tools/importar_sprites.py`). Esta aba é para **ajustar** o que já está no jogo: não importa sprites novos,
mas baixa e traz de volta animações (veja "Ida e volta" abaixo) e tem um editor de pixels (🖌 Pixels).

Escolha o sprite e a animação. 📥 = sprite importado pelo Estúdio antigo.

**Editar:** na tira de baixo: apagar, duplicar, mover (arrastar), inverter, inserir quadros de outras animações do
mesmo sprite, "＋ Nova" animação. **Aa** renomeia (suas animações e as de sprites importados). **🗑 Apagar** (no topo
ou a lixeira de cada animação da lista) apaga a animação do jogo em todos os aparelhos: criadas por você somem; as do
jogo original vão para "🗑 Apagadas", no fim da lista, com "↺ Trazer de volta". O aviso mostra quais golpes usam a
animação. No palco: **✥ Origem** (arraste o desenho), **▭ Recorte** (caixa no atlas), **✂ Cortar** (marque um retângulo e crie uma animação nova só com aquele pedaço — por exemplo, o raio de um golpe sem o personagem; escolha a nova origem: centro, borda esquerda ou a mesma), **🎯 Disparo** (ponto de onde
saem os projéteis). À direita: fps, loop, "repetir do quadro", duração de cada quadro e **📐 Tamanho e sprite**:
escala no jogo (não mexe nos pixels) e **Redimensionar** os pixels dos quadros (todos ou os escolhidos, 25% a 400%;
origem e disparo acompanham — as imagens novas vão para um atlas extra, `spritesInfo[id].atlas`).
Observação: abrindo pelo arquivo (`file://`) o navegador não deixa ler os pixels dos sprites do jogo para
redimensionar — use o site do GitHub Pages.

### 🖌 Editor de pixels

Botão **🖌 Pixels** na barra da aba Sprites. Abre a animação em células do mesmo tamanho, com a origem (pés)
sempre no mesmo ponto.

- **Ferramentas:** ✏ lápis 1 px (B), ⌫ borracha (E), 💧 conta-gotas (I, ou Alt+clique), 🪣 balde (G),
  ╱ linha (L), ⬚ seleção (M: arraste para marcar, arraste dentro para mover, Del apaga), ✥ origem (O),
  🎯 ponto de disparo (P), ⇋ pintar espelhado (X). Traços rápidos não deixam buracos.
- **Navegação:** roda do mouse = zoom inteiro no cursor; espaço ou botão do meio/direito + arrastar = mover; 0 = caber;
  `,` e `.` trocam de quadro; setas movem a seleção (ou o quadro) 1 px, com Shift 8 px.
- **Cor:** cor atual, recentes e as cores do sprite (por frequência). **🔁 Trocar uma cor** troca na seleção, no quadro
  ou na animação inteira.
- **Alcance:** um desenho pode aparecer em vários quadros (bolinha da mesma cor na tira). "O desenho" pinta todas as
  exposições; "Só este quadro" separa. Outras animações que usam o mesmo desenho não mudam (a edição grava uma
  imagem nova).
- **Quadros:** ＋ Vazio (quadro transparente — pausa/sumir), ⧉ Duplicar (desenho novo), ↻ Repetir (o mesmo desenho
  de novo, sem ocupar espaço), ◀ ▶ mover, ⏱ duração (de um ou dos marcados com Shift+clique), fps e loop.
- **Ver:** grade, papel vegetal (anterior em vermelho, seguinte em azul, com opacidade), fundo, **prévia em 1× /
  2× / escala do jogo** tocando com a duração real de cada quadro (🔁 Só os marcados repete um trecho).
- **Transformar:** espelhar, virar, girar 90°, ×2 e ½ (vizinho mais próximo) em volta da origem; o ponto de
  disparo vai junto. Com Shift: todos os quadros.
- **Desfazer:** Ctrl+Z / Ctrl+Y; cada traço é um passo; mudar origem ou ponto desfaz junto com os pixels.
- **Gravar:** ✔ Aplicar (troca os quadros; salve na aba), 💾 Aplicar e salvar no jogo (Ctrl+S) ou ＋ Variante
  (animação nova, a original fica igual). Desenhos iguais viram uma imagem só no atlas.
- Como no Redimensionar, por `file://` o navegador não deixa ler os pixels: use o site.

### ⬇ Baixar / ⬆ Trazer de volta (ida e volta com outro programa)

| Formato | Para quê | Guarda duração | Guarda origem e disparo |
|---|---|---|---|
| Folha PNG | editar no Aseprite/Photoshop/Piskel | ✅ (bloco tEXt "FinalFlash") | ✅ |
| ZIP de quadros | um PNG por quadro + `anim.json` | ✅ | ✅ |
| PNG animado (APNG) | ver e também trazer de volta | ✅ | ✅ (tEXt) |
| GIF | só para ver (perde cores) | aproximada | ❌ |

As células têm todas o mesmo tamanho, com os pés no mesmo ponto: edite sem mudar o tamanho da folha. Se o programa
apagar o bloco de dados, o Estúdio usa o tamanho e a origem da animação aberta. Um quadro totalmente transparente
no fim é mantido quando os dados dizem quantos quadros a animação tem. Testado de verdade em
`tools/testes/estudio_baixar.js` (folha, ZIP e APNG: mesmos quadros, mesma origem, mesmos pixels) e
`tools/testes/estudio_pixel.js` (pintar, quadro transparente com outra duração, aplicar, salvar e reabrir).

### 🔎 Onde é usado

Lista personagens (poses das formas), golpes, habilidades e cenas que usam a animação, com trilha e clipe. Procura
pelo campo (sprite + animação), então dois sprites com uma animação de mesmo nome não se confundem. **➜ Ir** abre a
referência; **🔁 Trocar as marcadas** troca por outra animação (grava como edição).

## Linha do tempo (aba Golpes)

- **◂◆ / ◆▸** pulam para o contato anterior/seguinte (Shift: qualquer começo de clipe); **⤢▣** dá zoom na seleção.
- **🏷 Fase:** dá nome a um trecho (Preparação, Guarda abre, Contato, Hitstop, Recuperação). Clique na faixa da
  fase para repetir só ela; duplo clique renomeia, ajusta ao trecho marcado ou apaga.
- **⚖ Regras:** simula o golpe inteiro e mostra embaixo o que o motor fez: anel de guarda/crítico, contato (◆),
  escudo (🛡) e quebra (💥), e a diferença entre a chegada prevista e a real dos projéteis. Clicar num evento
  seleciona o clipe que o causou.
- **🧲 Ímã:** ao arrastar, a etiqueta diz no que encaixou (contato, início/fim de um clipe, quadro, cursor).
- **Vários clipes** (Shift+clique ou caixa): andam juntos; Ctrl+D duplica o trecho com os mesmos intervalos; Ctrl+C/V
  cola no cursor; um Ctrl+Z desfaz tudo.
- **⛶ Animar** esconde as laterais (aparecem passando o mouse na borda). **🏞 🎥 ✺ 🔊** desligam cenário, câmera,
  efeitos e som só na visualização.
- Propriedades: **📋 Ficha do golpe** (custo, contatos, janelas, iniciativa, escudos, Impulso 0–3) e **🩺 Diagnóstico**.

## Personagens

Atributos, formas (sprite, multiplicadores, animações básicas, **pose de vitória** (passos com animação, duração e
voz/som; ▶ Ver mostra na prévia), vozes, retrato, **ordem dos golpes no
menu**), buffs (turnos, multiplicadores, vida por turno, cor, **aura**, pose) e IA (pesos). **＋ Novo**
cria um personagem a partir de qualquer sprite (inclusive importado): ele aparece na Batalha Livre.

## Sincronizar (valer em todos os aparelhos)

Botão **☁** no topo (verde = sincronizado, laranja = só neste aparelho, vermelho = erro). Cole a chave
do GitHub uma vez por aparelho (a mesma de antes). Tudo vai para `data/edicoes.js` e as imagens
importadas (sprites novos e atlas extras) para `assets/img/usr/`. Sem chave/internet, fica guardado no aparelho e é enviado depois.
A aba **Projeto** exporta/importa tudo (inclusive imagens e sons) num único JSON. Ao importar, o Estúdio confere
o pacote inteiro antes de gravar (mídia com defeito = nada é gravado), mostra o que será criado ou substituído e deixa
aplicar só no aparelho ou aplicar e publicar. Se algo falhar no meio, o aparelho volta ao estado de antes.
O painel ☁ mostra as quatro camadas: na tela (não salvo), neste aparelho, enviando e publicado (revisão confirmada).

## Pendente / limitações conhecidas

- Câmera, teleporte e movimento são simulados, mas a prévia de “Na batalha” não mostra a câmera de um
  golpe em outro lado da tela de forma especial (usa o mesmo motor).
- No celular: arrastar quadros na tira do Sprites não reordena (use ◀ Mover ▶); o palco fica pequeno.
- Personagens: IA por forma e `reverter` só em JSON; prévia sem sons.
- Renomear uma animação não atualiza golpes sozinho: use 🔎 Onde é usado → Trocar.
- Sprites: cada redimensionar cria um atlas extra (nos importados, 🧹 Juntar imagens junta tudo).
- Batalhas/estágios (posições, escala, ajustes de vida) ainda não têm aba.
