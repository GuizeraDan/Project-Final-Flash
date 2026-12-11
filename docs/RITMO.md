# Ritmo das lutas (016, 111) e paridade dos modos (091)

Gerado por `node tools/testes/ritmo.js` em 2026-12-11. Lutas automáticas no motor real (golpe mais forte que dá para pagar, toques sempre dentro da janela, velocidade 3×). Tempo de jogo em segundos de jogo (a 1× é o tempo real).

| Cenário | Resultado | Rodadas | Tempo de jogo | Ações | Espera média do comando ao 1º contato | Pior espera |
|---|---|---|---|---|---|---|
| 1×1 Goku × Raditz | vitória | 10 | 138,7 s | 19 | 4,15 s | 5,05 s |
| Equipe 3×3 (111) | vitória | 12 | 413,3 s | 55 | 4,07 s | 7,7 s |
| Paridade — planejado | vitória | 11 | 153,4 s | 21 | 4,25 s | 5,1 s |
| Paridade — clássico | vitória | 10 | 131 s | 19 | 4,09 s | 5,1 s |

**Paridade (091):** mesmo primeiro golpe nos dois modos: sim; dano por contato do MESMO golpe (sem guarda), planejado ÷ clássico = 0,99 (1 = igual) — Sequência de Golpes: 62.4 × 63.3. A mistura de golpes muda entre os modos porque o Ki é gasto em ordens diferentes.

O que olhar: espera média acima de ~2,5 s por ação começa a cansar na repetição (cartão + entrada da cena + aproximação); luta 1×1 acima de ~12 rodadas fica longa; no 3×3 confira se as rodadas não se arrastam pela soma das esperas.
