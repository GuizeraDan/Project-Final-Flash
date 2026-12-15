#!/usr/bin/env python3
"""Pesca (15/12): calcula onde é água em cada lugar de pesca de data/pesca.json.

Lê `locais[<id>].fundo` (imagem 1672×941 ou menor, esticada para 1672×941), marca como água as células de 8 px
em que o azul passa do vermelho (b > r + 25 e b > 90) e grava `locais[<id>].agua` como trechos por linha:
[[x0, n], …] em células. `locais[<id>].tirar` = retângulos [x, y, w, h] (pixels da tela) que nunca são água
(ex.: janelas azuis da Kame House). Rode de novo ao trocar a arte de um lugar.
Uso: python3 -I tools/pesca_agua.py
"""
import json, os, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQ = os.path.join(RAIZ, 'data', 'pesca.json')
C = 8


def agua(caminho, tirar, camera=None):
    im = Image.open(os.path.join(RAIZ, caminho)).convert('RGB')
    if camera:
        x, y, w = camera
        k = im.width / 668
        im = im.crop((x*k, y*k, (x+w)*k, y*k+w*im.height/668))
    im = im.resize((1672, 941), Image.NEAREST)
    px = im.load()
    linhas = []
    for j in range(941 // C + 1):
        trechos, ini = [], None
        for i in range(1672 // C + 2):
            ok = False
            if i <= 1672 // C:
                n = 0
                for dy in (1, 4, 7):
                    for dx in (1, 4, 7):
                        x, y = min(1671, i * C + dx), min(940, j * C + dy)
                        r, g, b = px[x, y]
                        if b > r + 25 and b > 90:
                            n += 1
                cx, cy = i * C + 4, j * C + 4
                ok = n >= 5 and not any(a <= cx < a + w and c <= cy < c + h for a, c, w, h in tirar)
            if ok and ini is None:
                ini = i
            if not ok and ini is not None:
                trechos.append([ini, i - ini])
                ini = None
        linhas.append(trechos)
    return linhas


def main():
    d = json.load(open(ARQ, encoding='utf-8'))
    for k, L in d['locais'].items():
        L['agua'] = agua(L['fundo'], L.get('tirar', []), L.get('camera'))
        print(k, sum(n for l in L['agua'] for _, n in l), 'células de água')
    txt = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    open(ARQ, 'w', encoding='utf-8').write(txt + '\n')


if __name__ == '__main__':
    sys.exit(main())
