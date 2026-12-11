#!/usr/bin/env python3
"""🔁 Varredura de animações repetidas (acervo + sprites do jogo + sprites importados no Estúdio).

Cada quadro vira uma "impressão" de 64 bits: o desenho (claridade × opacidade, sobre preto) é dividido numa grade 8×8
(média de cada célula, limites inteiros: linha i = floor(i*h/8) .. floor((i+1)*h/8)) e cada bit diz se a célula é mais
clara que a média. O mesmo cálculo está em js/estudio/repetidas.js (FF.EstudioRepetidas.impressao), para conferir no
navegador animações que não estão no índice (editadas/novas).

Duas animações são "iguais" quando têm o mesmo número de quadros, os quadros amostrados (até 8, espalhados) diferem em
no máximo LIMITE bits e a proporção (largura/altura) de cada quadro é parecida — pega cópias em outro tamanho
(ex.: o mesmo efeito em meia resolução num sprite e inteiro em outro).

Saída: data/acervo/repetidas.js  (window.FF_REPETIDAS = {v, limite, grupos: [["sprite#anim", ...], ...]}; só grupos com
2+ animações; o Estúdio carrega quando precisa). Cache das impressões em tools/.cache/impressoes.pkl (por atlas + data).

Uso: python3 -I tools/anims_repetidas.py [--sem-cache] [--resumo]
"""
import glob, json, os, pickle, sys, time
from multiprocessing import Pool

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'tools', '.cache', 'impressoes3.pkl')
SAIDA = os.path.join(RAIZ, 'data', 'acervo', 'repetidas.js')
LIMITE = 6          # bits diferentes tolerados por quadro (de 64)
AMOSTRAS = 8        # quadros comparados por animação
VAZIO = 3.0         # média (0–255) abaixo disso = quadro vazio
PROPORCAO = 0.15    # diferença tolerada na proporção largura/altura
COR = 7.0           # diferença média tolerada por célula/canal da grade de cor (0–255)


def impressao(px):
    """px: array HxWx4 uint8 → (bits 64, vazio?, grade 8×8×3 bytes da cor sobre preto)"""
    al = px[..., 3] > 8 if px.size else None
    if al is None or not al.any():
        return 0, True, b'', 0, 0
    ys_, xs_ = np.nonzero(al)   # só a parte desenhada (quadros com muita borda vazia não ficam "iguais" por serem pretos)
    px = px[ys_.min():ys_.max() + 1, xs_.min():xs_.max() + 1]
    h, w = px.shape[:2]
    if h * w < 36:
        return 0, True, b'', w, h
    a = px[..., 3:4].astype(np.float64) / 255.0
    rgb = px[..., :3].astype(np.float64) * a
    lum = rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114
    ys = [(i * h) // 8 for i in range(9)]
    xs = [(i * w) // 8 for i in range(9)]
    cel = np.zeros(64)
    cor = np.zeros((64, 3))
    for i in range(8):
        y0, y1 = ys[i], max(ys[i + 1], ys[i] + 1)
        for j in range(8):
            x0, x1 = xs[j], max(xs[j + 1], xs[j] + 1)
            cel[i * 8 + j] = lum[y0:min(y1, h), x0:min(x1, w)].mean()
            cor[i * 8 + j] = rgb[y0:min(y1, h), x0:min(x1, w)].reshape(-1, 3).mean(axis=0)
    media = cel.mean()
    grade = np.clip(np.round(cor), 0, 255).astype(np.uint8).tobytes()
    if media < VAZIO:
        return 0, True, grade, w, h
    bits = 0
    for k in range(64):
        if cel[k] > media:
            bits |= 1 << k
    return bits, False, grade, w, h


def trabalhar(arg):
    caminho, rets = arg
    out = {}
    try:
        im = np.asarray(Image.open(caminho).convert('RGBA'))
    except Exception:
        return caminho, None
    H, W = im.shape[:2]
    for (x, y, w, h) in rets:
        cr = im[max(0, y):min(H, y + h), max(0, x):min(W, x + w)]
        out[(x, y, w, h)] = impressao(cr)
    return caminho, out


def ler_defs():
    defs = {}
    for p in glob.glob(os.path.join(RAIZ, 'data', 'acervo', '*.js')):
        s = open(p, encoding='utf-8').read()
        if not s.startswith('FF_ACERVO_DEF'):
            continue
        try:
            j = json.loads(s[s.index(',') + 1:s.rindex(')')])
        except Exception:
            continue
        defs[j['id']] = j
    for p in glob.glob(os.path.join(RAIZ, 'data', 'sprites', '*.json')):
        j = json.load(open(p, encoding='utf-8'))
        defs[j.get('id') or os.path.splitext(os.path.basename(p))[0]] = j
    # sprites importados/separados no Estúdio (data/edicoes.js → spritesNovos), com os quadros editados (sprites[id][anim])
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import edicoes_arquivos
        ed = edicoes_arquivos.ler(RAIZ)
    except Exception:
        ed = {}
    for sid, d in (ed.get('spritesNovos') or {}).items():
        if isinstance(d, dict) and d.get('atlases') and d.get('anims'):
            defs[sid] = d
    for sid, anims in (ed.get('sprites') or {}).items():
        if sid not in defs or not isinstance(anims, dict):
            continue
        d = defs[sid] = dict(defs[sid], anims=dict(defs[sid].get('anims') or {}))
        for a, v in anims.items():
            if not isinstance(v, dict):
                continue
            if v.get('apagada'):
                d['anims'].pop(a, None)
            elif v.get('frames') and not v.get('atlases'):   # quadros editados no mesmo atlas
                d['anims'][a] = v
    return defs


def main():
    t0 = time.time()
    sem_cache = '--sem-cache' in sys.argv
    defs = ler_defs()
    # atlas → retângulos necessários
    pedidos = {}
    for sid, d in defs.items():
        atl = d.get('atlases') or []
        for a, an in (d.get('anims') or {}).items():
            for f in an.get('frames') or []:
                if len(f) < 5 or f[0] >= len(atl):
                    continue
                pedidos.setdefault(atl[f[0]], set()).add((f[1], f[2], f[3], f[4]))
    cache = {}
    if not sem_cache and os.path.exists(CACHE):
        try:
            cache = pickle.load(open(CACHE, 'rb'))
        except Exception:
            cache = {}
    tarefas = []
    for rel, rets in pedidos.items():
        cam = os.path.join(RAIZ, rel)
        if not os.path.exists(cam):
            continue
        mt = os.path.getmtime(cam)
        c = cache.get(rel)
        falta = rets if not c or c[0] != mt else {r for r in rets if r not in c[1]}
        if not c or c[0] != mt:
            cache[rel] = (mt, {})
        if falta:
            tarefas.append((cam, sorted(falta)))
    print('sprites', len(defs), '· atlas', len(pedidos), '· atlas a ler', len(tarefas), flush=True)
    feitos = 0
    with Pool(max(1, os.cpu_count() or 1)) as pool:
        for cam, out in pool.imap_unordered(trabalhar, tarefas, chunksize=4):
            feitos += 1
            if out is not None:
                cache[os.path.relpath(cam, RAIZ)][1].update(out)
            if feitos % 500 == 0:
                print('  ', feitos, '/', len(tarefas), round(time.time() - t0), 's', flush=True)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    pickle.dump(cache, open(CACHE, 'wb'))

    # assinatura de cada animação
    itens = []   # (chave, n, [bits], [prop])
    for sid, d in defs.items():
        atl = d.get('atlases') or []
        for a, an in (d.get('anims') or {}).items():
            fr = [f for f in (an.get('frames') or []) if len(f) >= 5 and f[0] < len(atl)]
            n = len(fr)
            if not n:
                continue
            idx = sorted({round(i * (n - 1) / (AMOSTRAS - 1)) for i in range(AMOSTRAS)}) if n > AMOSTRAS else list(range(n))
            bits, props, grades, vazios = [], [], [], 0
            ok = True
            for i in idx:
                f = fr[i]
                c = cache.get(atl[f[0]])
                v = c and c[1].get((f[1], f[2], f[3], f[4]))
                if v is None:
                    ok = False
                    break
                bits.append(v[0]); props.append(v[3] / max(1, v[4])); grades.append(v[2])
                # quadro liso (retângulo de uma cor só — clarões de tela, quadrados de teste) conta como vazio
                vazios += v[1] or (len(v[2]) == 192 and float(np.frombuffer(v[2], dtype=np.uint8).reshape(64, 3).std(axis=0).max()) < 3.0)
            if not ok or vazios == len(idx):
                continue
            itens.append((sid + '#' + a, n, bits, props, grades))
    print('animações com impressão', len(itens), flush=True)

    # grupos: cópias exatas juntas de uma vez; depois candidatos pelo mesmo nº de quadros + um dos 8 bytes do 1º quadro
    # amostrado igual (≤ 7 bits diferentes garante um byte igual), conferidos com numpy (todos os quadros amostrados)
    N = len(itens)
    pai = list(range(N))

    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    def unir(i, j):
        ri, rj = raiz(i), raiz(j)
        if ri != rj:
            pai[rj] = ri

    exatos = {}
    reps = []
    for k, (_, n, bits, _, gr) in enumerate(itens):
        ch = (n, tuple(bits), b''.join(gr))
        if ch in exatos:
            unir(exatos[ch], k)
        else:
            exatos[ch] = k
            reps.append(k)
    print('sem cópias exatas', len(reps), flush=True)
    B = np.zeros((len(reps), AMOSTRAS), dtype=np.uint64)
    P = np.zeros((len(reps), AMOSTRAS))
    G = np.zeros((len(reps), AMOSTRAS, 192), dtype=np.int16)
    for r, k in enumerate(reps):
        _, _, bits, props, gr = itens[k]
        B[r, :len(bits)] = np.array(bits, dtype=np.uint64)
        P[r, :len(props)] = props
        for q, g in enumerate(gr):
            if len(g) == 192:
                G[r, q] = np.frombuffer(g, dtype=np.uint8)
    baldes = {}
    for r, k in enumerate(reps):
        _, n, bits, _, _ = itens[k]
        b0 = bits[0]
        for banda in range(8):
            baldes.setdefault((n, len(bits), banda, (b0 >> (banda * 8)) & 0xFF), []).append(r)
    pos = {k: r for r, k in enumerate(reps)}

    def rep_de(k):   # linha (em B/P/G) do representante do grupo: a raiz pode ser uma cópia exata, que tem a mesma linha
        return pos.get(k, pos.get(raiz(k)))

    def perto(a, b):
        if a is None or a == b:
            return True
        if int(np.bitwise_count(B[a] ^ B[b]).max()) > LIMITE:
            return False
        if not (np.abs(P[a] - P[b]) <= PROPORCAO * np.maximum(P[a], P[b]) + 1e-9).all():
            return False
        return float(np.abs(G[a] - G[b]).mean(axis=1).max()) <= COR

    pares = 0
    for lista in baldes.values():
        if len(lista) < 2:
            continue
        ix = np.array(lista)
        Bb, Pb, Gb = B[ix], P[ix], G[ix]
        for x in range(len(ix) - 1):
            dif = np.bitwise_count(Bb[x + 1:] ^ Bb[x]).max(axis=1)
            mx = np.maximum(Pb[x + 1:], Pb[x])
            prop = (np.abs(Pb[x + 1:] - Pb[x]) <= PROPORCAO * mx + 1e-9).all(axis=1)
            cand = np.nonzero((dif <= LIMITE) & prop)[0]
            if not len(cand):
                continue
            cor = np.abs(Gb[x + 1 + cand] - Gb[x]).mean(axis=2).max(axis=1)   # pior quadro amostrado
            for y in cand[cor <= COR]:
                i, j = ix[x], ix[x + 1 + y]
                # sem corrente: só junta se também fica perto de quem abriu cada grupo (A≈B e B≈C não basta para A≈C)
                if all(perto(rep_de(raiz(reps[t])), u) for t in (i, j) for u in (i, j)):
                    unir(reps[i], reps[j])
                    pares += 1
    grupos = {}
    for k in range(len(itens)):
        grupos.setdefault(raiz(k), []).append(itens[k][0])
    lista = sorted((sorted(g) for g in grupos.values() if len(g) > 1), key=lambda g: (-len(g), g[0]))
    with open(SAIDA, 'w', encoding='utf-8') as fp:
        fp.write('// 🔁 Animações repetidas (gerado por tools/anims_repetidas.py — não edite à mão)\n')
        # compacto: sprites numa tabela; cada item = "<nº do sprite>#<animação>"
        tab, num = [], {}
        comp = []
        for g in lista:
            cg = []
            for k in g:
                sid, a = k.split('#', 1)
                if sid not in num:
                    num[sid] = len(tab); tab.append(sid)
                cg.append(str(num[sid]) + '#' + a)
            comp.append(cg)
        fp.write('window.FF_REPETIDAS = ' + json.dumps({'v': int(time.time()), 'limite': LIMITE, 'sprites': tab, 'grupos': comp}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('grupos', len(lista), '· animações repetidas', sum(len(g) for g in lista), '·', round(time.time() - t0), 's')
    if '--resumo' in sys.argv:
        for g in lista[:15]:
            print(' ', len(g), g[:4])


if __name__ == '__main__':
    main()
