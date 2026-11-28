#!/usr/bin/env python3
"""Corrige o contorno preto dos efeitos do KODAIKA (kaw_*) sem mudar a posição de nada nos atlas.

No M.U.G.E.N, quadros marcados com "A" (ou "AS…D…") na 7ª coluna do .air são desenhados com mistura aditiva:
o preto some. A extração antiga ignorava essa marca (só convertia quadros com muito preto puro), e as bordas
escuras desses efeitos ficaram opacas. Aqui: para cada quadro marcado (fora das ações do corpo: 0–199 e
5000–5999), acha o retângulo dele no atlas pelas definições do acervo (a versão com todas as animações, de antes
das edições assadas: --ref <commit>) e converte só aquele retângulo: alfa = canal mais forte, cor normalizada.

Uso: python3 -I tools/mugen/corrigir_aditivos.py --kaw <pasta out da extração> --chars <pasta chars do KODAIKA>
       --atlas <pasta com assets/img/acervo> [--ref restauracao-2026-11-28] [--simular]
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, AQUI)
import air_parse

def arg(n, p=None):
    a = sys.argv; return a[a.index(n) + 1] if n in a else p

def ler_air(caminho):
    """{acao: [(g, i, aditivo)]}"""
    out, cur = {}, None
    for raw in open(caminho, 'rb').read().decode('latin-1').splitlines():
        l = raw.split(';', 1)[0].strip()
        if not l: continue
        m = air_parse.HDR.match(l)
        if m: cur = int(m.group(1)); out[cur] = []; continue
        if l.startswith('['): cur = None; continue
        if cur is None or l.lower().startswith(('clsn', 'interpolate', 'loopstart')): continue
        p = [x.strip() for x in l.split(',')]
        if len(p) < 5: continue
        try: g, i = int(float(p[0])), int(float(p[1])); [int(float(x)) for x in p[2:5]]
        except ValueError: continue
        out[cur].append((g, i, len(p) > 6 and p[6].upper().startswith('A')))
    return {k: v for k, v in out.items() if v}

def achar_air(pasta):
    defs = [f for f in os.listdir(pasta) if f.lower().endswith('.def')]
    for d in defs:
        for l in open(os.path.join(pasta, d), 'rb').read().decode('latin-1').splitlines():
            m = re.match(r'\s*anim\s*=\s*(.+?)\s*$', l.split(';', 1)[0], re.I)
            if m:
                c = os.path.join(pasta, m.group(1).replace('\\', '/'))
                if os.path.exists(c): return c
                alvo = os.path.basename(c).lower()   # nome com maiúsculas diferentes
                for r, _, fs in os.walk(pasta):
                    for f in fs:
                        if f.lower() == alvo: return os.path.join(r, f)
    airs = [f for f in os.listdir(pasta) if f.lower().endswith('.air')]
    return os.path.join(pasta, airs[0]) if airs else None

def def_ref(sid, ref):
    try: s = subprocess.run(['git', '-C', RAIZ, 'show', '%s:data/acervo/%s.js' % (ref, sid)], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError: return None
    return json.loads(s[s.index('{'):s.rindex(')')])

def converter(reg):
    c = reg.astype(np.float32)
    a = c[:, :, 3]; mx = c[:, :, :3].max(axis=2)
    al = np.minimum(mx, a)
    rgb = np.clip(c[:, :, :3] * 255.0 / np.maximum(mx, 1)[:, :, None], 0, 255)
    return np.dstack([rgb, al]).astype(np.uint8)

def main():
    kaw, chars, atl_raiz = arg('--kaw'), arg('--chars'), arg('--atlas', RAIZ)
    ref, simular = arg('--ref', 'restauracao-2026-11-28'), '--simular' in sys.argv
    retang = {}   # atlas → set(x, y, w, h)
    total = semair = faltou = 0
    for cid in sorted(os.listdir(kaw)):
        info = json.load(open(os.path.join(kaw, cid, 'info.json')))
        air = achar_air(os.path.join(chars, info['pasta']))
        if not air: semair += 1; print('sem .air:', cid); continue
        m = {(s['g'], s['i']) for s in json.load(open(os.path.join(kaw, cid, 'sprites.json')))}
        defs = [d for d in (def_ref(cid, ref), def_ref(cid + '_efeitos', ref)) if d]
        for acao, qs in sorted(ler_air(air).items()):
            if acao < 200 or 5000 <= acao < 6000: continue
            qs = [q for q in qs if (q[0], q[1]) in m]
            if not qs or not any(q[2] for q in qs): continue
            nome = air_parse.NOMES.get(acao) or 'Acao_%s' % acao
            achou = None
            for d in defs:
                an = d['anims'].get(nome)
                if an and len(an['frames']) == len(qs): achou = (d, an); break
            if not achou: faltou += 1; continue
            d, an = achou
            for q, f in zip(qs, an['frames']):
                if q[2]:
                    retang.setdefault(d['atlases'][f[0]], set()).add(tuple(f[1:5])); total += 1
    print('quadros marcados: %d · atlas: %d · retângulos: %d · ações não achadas: %d · sem .air: %d' % (
        total, len(retang), sum(len(v) for v in retang.values()), faltou, semair), flush=True)
    if simular: return
    for n, (rel, rs) in enumerate(sorted(retang.items())):
        p = os.path.join(atl_raiz, rel)
        im = Image.open(p)
        mod = np.array(im.convert('RGBA'))
        for x, y, w, h in rs:
            mod[y:y + h, x:x + w] = converter(mod[y:y + h, x:x + w])
        novo = Image.fromarray(mod, 'RGBA')
        if im.mode == 'P': novo = novo.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        novo.save(p, optimize=True)
        if n % 100 == 0: print('  %d/%d' % (n, len(retang)), flush=True)
    print('pronto')

if __name__ == '__main__':
    main()
