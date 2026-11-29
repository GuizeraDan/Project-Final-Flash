#!/usr/bin/env python3
"""🎨 Cor padrão dos efeitos do Beyond Jump Ultimate Stars (sprites bjus_*_efeitos).

No jogo original os efeitos são desenhados em cinza e pintados na hora: cada Explod do .cns troca a paleta do desenho
por uma paleta colorida do próprio .sff ("remappal = 3, N" → paleta grupo 3, item N). Aqui: para cada ação de efeito,
a paleta mais usada nos Explods dela vira uma cor (matiz médio das cores saturadas da paleta) e é gravada na animação
(`cor`, `corModo`: "brilho" se o claro da paleta é quase branco, senão "tingir"). O motor pinta por FF.Pintura;
o clipe do golpe pode trocar a cor. Animações sem Explod com paleta fixa (ou com paleta cinza) ficam sem cor.

Uso: python3 -I tools/bjus_cores.py <pasta do personagem (spr.sff + .cns)> --id <nome igual ao da extração>
     [--registro tools/bjus_cores.json]  (guarda o resultado para reaplicar sem o .sff: --reaplicar)
"""
import colorsys, json, math, os, re, struct, sys
from collections import Counter, defaultdict

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import acervo_comum as A


def arg(n, p=None):
    a = sys.argv
    return a[a.index(n) + 1] if n in a else p


def paletas(sff):
    with open(sff, 'rb') as fh: b = fh.read(64)
    if b[15] != 2: return {}   # SFF v1: sem tabela de paletas (os do BJUS são v2)
    u16 = lambda bb, o: struct.unpack_from('<H', bb, o)[0]
    u32 = lambda bb, o: struct.unpack_from('<I', bb, o)[0]
    pal_off, npal, ldata = u32(b, 0x2C), u32(b, 0x30), u32(b, 0x34)
    with open(sff, 'rb') as fh:
        fh.seek(pal_off); tab = fh.read(npal * 16)
        nos = [(u16(tab, k * 16), u16(tab, k * 16 + 2), u16(tab, k * 16 + 4), u16(tab, k * 16 + 6), u32(tab, k * 16 + 8), u32(tab, k * 16 + 12)) for k in range(npal)]
        cores, out = [], {}
        for g, i, ncol, link, doff, dlen in nos:
            if dlen == 0 and link < len(cores): c = cores[link]
            else:
                fh.seek(ldata + doff); d = fh.read(ncol * 4)
                c = [tuple(d[k * 4:k * 4 + 3]) for k in range(len(d) // 4)]
            cores.append(c); out[(g, i)] = c
    return out


def cor_da_paleta(pal):
    """matiz médio (círculo) das cores saturadas, pesado por saturação × brilho; None se a paleta é cinza"""
    sx = sy = peso = 0.0
    claros = []
    for r, g, b in pal[1:]:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if v > 0.85: claros.append(s)
        if s < 0.25 or v < 0.2: continue
        w = s * v
        sx += math.cos(h * 2 * math.pi) * w; sy += math.sin(h * 2 * math.pi) * w; peso += w
    if peso < 3: return None
    h = (math.degrees(math.atan2(sy, sx)) + 360) % 360
    modo = 'brilho' if claros and sorted(claros)[len(claros) // 4] < 0.3 else 'tingir'
    return round(h), modo


def explods(pasta):
    """ação → Counter(item da paleta do grupo 3). Fontes: Explods (anim + remappal fixo; Cond: o 1º número),
    estados de helper (anim do Statedef — "stateno" = o número do estado — com um RemapPal "dest = 3,N" dentro, ou o
    Helper que cria o estado com remappal). "3,0" e "3,var(53)" = a paleta da cor de ki do personagem: o jogo troca a
    3,0 pela 3,var(53) e var(53) começa no valor de "var(53) := cond(var(2), a, b)" (b) da paleta padrão."""
    txts = []
    for r, _, fs in os.walk(pasta):
        for f in fs:
            if f.lower().endswith(('.cns', '.zss', '.st')): txts.append(open(os.path.join(r, f), 'rb').read().decode('latin-1'))
    tudo = '\n'.join(txts)
    m = re.search(r'var\(53\)\s*:=\s*cond\(\s*var\(2\)\s*,\s*\d+\s*,\s*(\d+)\s*\)', tudo, re.I) or re.search(r'var\(53\)\s*:=\s*(\d+)', tudo, re.I)
    ki = int(m.group(1)) if m else None
    num = r'(?:Cond\([^,]*,\s*)?(\d+)'
    def item(txt):   # "3, N" / "3, var(53)" / "3,(root,var(53))" → N (0 e var(53) = cor de ki)
        mm = re.match(r'\s*3\s*,\s*' + num, txt, re.I)
        if mm: n = int(mm.group(1)); return ki if (n == 0 and ki is not None) else n
        if re.match(r'\s*3\s*,\s*\(?\s*(?:root\s*,\s*)?var\(53\)', txt, re.I): return ki
        return None
    uso = defaultdict(Counter)
    estados = {}
    for bloco in re.split(r'\n\s*\[', '\n' + tudo):
        cab = bloco.split(']', 1)[0]
        ms = re.match(r'\s*statedef\s+(-?\d+)', cab, re.I)
        if ms:
            st = int(ms.group(1)); cur = estados.setdefault(st, {'anim': None, 'pal': Counter()})
            ma = re.search(r'^\s*anim\s*=\s*(\d+|stateno)\s*(?:;|$)', bloco, re.I | re.M)
            if ma: cur['anim'] = st if ma.group(1).lower() == 'stateno' else int(ma.group(1))
            continue
        if not estados: continue
        cur = estados[list(estados)[-1]]
        tp = re.search(r'^\s*type\s*=\s*(\w+)', bloco, re.I | re.M)
        tp = tp.group(1).lower() if tp else ''
        if tp == 'explod':
            ma = re.search(r'^\s*anim\s*=\s*(\d+)\s*(?:;|$)', bloco, re.I | re.M)
            mp = re.search(r'^\s*remappal\s*=(.*)$', bloco, re.I | re.M)
            n = item(mp.group(1)) if mp else None
            if ma and n is not None: uso[int(ma.group(1))][n] += 1
        elif tp == 'remappal':
            md = re.search(r'^\s*dest\s*=(.*)$', bloco, re.I | re.M)
            n = item(md.group(1)) if md else None
            if n is not None: cur['pal'][n] += 1
        elif tp == 'helper':
            mst = re.search(r'^\s*stateno\s*=\s*(\d+)', bloco, re.I | re.M)
            mp = re.search(r'^\s*remappal\s*=(.*)$', bloco, re.I | re.M)
            n = item(mp.group(1)) if mp else None
            if mst and n is not None: estados.setdefault(int(mst.group(1)), {'anim': None, 'pal': Counter()})['pal'][n] += 1
    for st, e in estados.items():
        if e['anim'] is not None and e['pal'] and e['anim'] not in uso: uso[e['anim']] = e['pal']
    return uso, ki


def aplicar(sid, cores):
    p = os.path.join(RAIZ, 'data/acervo', sid + '.js')
    t = open(p, encoding='utf-8').read()
    pre = t[:t.index(',') + 1]; d = json.loads(t[len(pre):t.rindex(')')])
    n = 0
    for nome, a in d['anims'].items():
        for k in ('cor', 'corModo'): a.pop(k, None)
        c = cores.get(nome)
        if c: a['cor'], a['corModo'] = c[0], c[1]; n += 1
    with open(p, 'w', encoding='utf-8') as fh:
        fh.write(pre); json.dump(d, fh, ensure_ascii=False, separators=(',', ':')); fh.write(');\n')
    return n, len(d['anims'])


if __name__ == '__main__':
    regp = arg('--registro', os.path.join(AQUI, 'bjus_cores.json'))
    reg = json.load(open(regp)) if os.path.exists(regp) else {}
    if '--reaplicar' in sys.argv:
        for sid, cores in reg.items(): print(sid, *aplicar(sid, cores))
        sys.exit()
    pasta, nome = sys.argv[1], arg('--id')
    sid = 'bjus_' + A.slug(nome) + '_efeitos'
    sff = next((os.path.join(r, f) for r, _, fs in os.walk(pasta) for f in fs if f.lower().endswith('.sff')), None)
    pals = paletas(sff) if sff else {}
    cores = {}
    uso, ki = explods(pasta)
    for acao, cont in uso.items():
        item = cont.most_common(1)[0][0]
        pal = pals.get((3, item))
        c = cor_da_paleta(pal) if pal else None
        if c: cores['Acao_%d' % acao] = c
    reg[sid] = cores
    json.dump(reg, open(regp, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
    n, tot = aplicar(sid, cores)
    print('%-36s %3d de %3d efeitos com cor (%d paletas no .sff, cor de ki = 3,%s)' % (sid, n, tot, len(pals), ki))
