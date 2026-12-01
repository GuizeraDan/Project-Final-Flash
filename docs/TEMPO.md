# Contrato de tempo do motor (melhoria 065)

Quatro relógios diferentes aparecem no jogo e no Estúdio. Sempre que um campo fala em "tempo", ele está num destes:

| Relógio | O que é | Onde | Para no hitstop? | Escala com a velocidade (1×/1,5×/2×)? |
|---|---|---|---|---|
| **Tempo real** | `performance.now()`, o relógio do aparelho | laço de quadros (`main.js`), toque do jogador (`event.timeStamp`) | não | não |
| **Tempo de jogo** | `FF.Clock.t` (segundos) | lutas, linha do tempo dos golpes, anéis de guarda/crítico, esperas (`FF.Clock.wait`) | **sim** (`FF.Clock.freeze`) | **sim** |
| **Passo do palco** | 1/60 s fixo (`FF.EstudioPalco.DT`) | simulação determinística do Estúdio (pular para um instante, ⚖ Regras) | sim (é tempo de jogo) | não (o palco roda a 1×) |
| **Duração do desenho** | `quadro[7]` em "tempos": 1 tempo = 1/fps da animação | sprites (`data/sprites`, aba Sprites, 🖌 Pixels) | sim | sim |

- **"q" na régua da linha do tempo** = passo de 60 Hz (q60 = 1 s). **"×2" num quadro do sprite** = 2 tempos da animação
  (com fps 10 = 0,2 s). São coisas diferentes: o campo "fps (quadros de arte/s)" deixa isso escrito.
- **Hitstop** congela o tempo de jogo (`FF.Clock.hitstop(s)`): animações, projéteis, anéis e esperas param juntos.
  O tempo real continua (música, interface).
- **Pausa** (`FF.Clock.pausado`) para tudo que é tempo de jogo.

## Em qual relógio a guarda e o crítico são julgados

No **tempo de jogo**. O anel abre `FF.Linha.LEAD` (0,55 s) antes do contato e a janela (`FF.janela`, padrão 0,30 s;
perfeita = `Dificuldade.janelaPerf`) é contada em tempo de jogo.

- **Decisão:** acelerar a batalha (1,5×, 2×) encurta a janela real na mesma proporção, porque a janela acompanha a
  animação que o jogador vê. Quem quer mais folga usa a velocidade 1× ou a janela "Mais fácil" (pausa → Opções).
- **Toque medido quando chega** (melhoria 066): `FF.Clock.agora(event.timeStamp)` interpola o tempo de jogo entre o
  último quadro e o instante real do evento. Uma queda de FPS ou um quadro longo não atrasa o toque; durante o hitstop
  e a pausa o tempo fica parado (o toque conta no instante congelado).
- Cada toque fica em `b.tentativas` (`ms` = quanto antes do contato) e em `b.eventos` (`input`).

## Sorteio (melhoria 068)

- `b.rnd()` — sorteio do **combate** (dano ±10%, escolha da IA, alvo do inimigo, guarda/contra-ataque da CPU),
  com semente registrada em `b.semente` (ou `def.semente` para fixar). Mesma semente + mesmas entradas = mesmo resultado,
  com efeitos ligados ou desligados.
- `Math.random()` — só o **visual** (tremor, partículas, posição de textos, sorteio de voz e de som de impacto).
- Replays: `node tools/testes/replay.js` (melhoria 069).
