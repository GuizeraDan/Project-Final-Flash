# Ritmo das lutas (016, 111) e paridade dos modos (091)

Gerado por `node tools/testes/ritmo.js` em 2026-12-01. Lutas automáticas no motor real (golpe mais forte que dá para pagar, toques sempre dentro da janela, velocidade 3×). Tempo de jogo em segundos de jogo (a 1× é o tempo real).

| Cenário | Resultado | Rodadas | Tempo de jogo | Ações | Espera média do comando ao 1º contato | Pior espera |
|---|---|---|---|---|---|---|
| 1×1 Goku × Raditz | vitória | 9 | 100,6 s | 16 | 4,01 s | 4,65 s |
| Equipe 3×3 (111) | vitória | 11 | 389,9 s | 55 | 4,06 s | 7,65 s |
| Paridade — planejado | vitória | 11 | 119,3 s | 20 | 4,14 s | 4,65 s |
| Paridade — clássico | vitória | 9 | 92,2 s | 16 | 3,92 s | 4,65 s |

**Paridade (091):** mesmo primeiro golpe nos dois modos: sim; dano por contato do MESMO golpe (sem guarda), planejado ÷ clássico = 1,02 (1 = igual) — Kamehameha: 97.1 × 94.8. A mistura de golpes muda entre os modos porque o Ki é gasto em ordens diferentes.

O que olhar: espera média acima de ~2,5 s por ação começa a cansar na repetição (cartão + entrada da cena + aproximação); luta 1×1 acima de ~12 rodadas fica longa; no 3×3 confira se as rodadas não se arrastam pela soma das esperas.
