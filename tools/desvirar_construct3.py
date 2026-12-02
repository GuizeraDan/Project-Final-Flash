#!/usr/bin/env python3
"""Conserta no lugar os quadros GIRADOS 90° das folhas do Construct 3 no acervo.

O Construct 3 guarda parte dos quadros deitados na folha (7º campo do quadro = true): o retângulo (x, y, w, h) do
data.json é o do quadro em pé; na folha ele ocupa h × w e está girado no sentido horário. O extrator antigo recortava
w × h sem desvirar (quadro de lado com pedaço do vizinho). O quadro desvirado tem o mesmo w × h do retângulo que já está
no atlas do acervo, então ele é regravado por cima, sem mudar nenhuma posição (pastas, golpes, edições e os
"Separados no Estúdio" que apontam para esses atlas continuam valendo).

Uso: python3 -I tools/desvirar_construct3.py <pasta www com data.json> <prefixo, ex. mc> [--simular] [--copia <pasta>]
"""
import json, os, sys, glob, argparse
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('www'); ap.add_argument('prefixo')
ap.add_argument('--simular', action='store_true')
ap.add_argument('--copia', help='outra pasta com assets/img/acervo para regravar também (ex.: clone do Final-Flash-Acervo)')
a = ap.parse_args()
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
proj = json.load(open(os.path.join(a.www, 'data.json'), encoding='utf-8-sig'))['project']
objs = {t[0]: t for t in proj[3] if len(t) > 7 and isinstance(t[7], list)}
folhas = {}
def folha(f):
    if f not in folhas:
        if len(folhas) > 40: folhas.clear()
        folhas[f] = Image.open(os.path.join(a.www, f)).convert('RGBA')
    return folhas[f]

mudados = set(); quadros = 0; atlas_mod = 0
for arq in sorted(glob.glob(os.path.join(RAIZ, 'data/acervo', a.prefixo + '_*.js'))):
    s = open(arq, encoding='utf-8').read(); d = json.loads(s[s.index(',') + 1:s.rindex(')')])
    t = objs.get(d.get('acervo', {}).get('origem'))
    if not t: continue
    oan = {an[0]: an for an in t[7] if isinstance(an, list) and len(an) > 7 and isinstance(an[0], str) and isinstance(an[7], list)}
    ims = {}; feitos = set()
    for nome, an in d['anims'].items():
        o = oan.get(nome)
        if not o: continue
        # todas as folhas existiam na extração: a lista não filtra por arquivo (dá para rodar só com as folhas dos girados)
        ofr = [f for f in o[7] if isinstance(f, list) and isinstance(f[0], str)]
        for i, f in enumerate(an['frames']):
            if i >= len(ofr) or ofr[i][6] is not True: continue
            if not os.path.exists(os.path.join(a.www, ofr[i][0])): print('folha faltando:', ofr[i][0]); continue
            of = ofr[i]; x, y, w, h = of[2], of[3], of[4], of[5]
            if (f[3], f[4]) != (w, h): print('tamanho diferente, pulado', d['id'], nome, i); continue
            chave = (f[0], f[1], f[2])
            if chave in feitos: continue
            feitos.add(chave)
            certo = folha(of[0]).crop((x, y, x + h, y + w)).transpose(Image.ROTATE_90)
            p = os.path.join(RAIZ, d['atlases'][f[0]])
            if p not in ims: ims[p] = Image.open(p).convert('RGBA')
            ims[p].paste(certo, (f[1], f[2]))   # substitui (sem misturar com o errado)
            quadros += 1
    for p, im in ims.items():
        atlas_mod += 1; mudados.add(os.path.relpath(p, RAIZ))
        if not a.simular:
            im.save(p, optimize=True)
            if a.copia:
                q = os.path.join(a.copia, os.path.relpath(p, RAIZ))
                if os.path.exists(os.path.dirname(q)): im.save(q, optimize=True)
print('quadros desvirados:', quadros, '· atlas regravados:', atlas_mod, '(simulação)' if a.simular else '')
open('/tmp/desvirados_' + a.prefixo + '.txt', 'w').write('\n'.join(sorted(mudados)))
