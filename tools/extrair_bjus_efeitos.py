#!/usr/bin/env python3
"""Acervo: só os EFEITOS dos personagens do Beyond Jump Ultimate Stars (IKEMEN GO, formato M.U.G.E.N), ids bjus_*.

Efeito = ação do .air em que pelo menos metade dos quadros tem a marca de mistura aditiva ("A"/"AS…D…", 7ª coluna):
auras, raios, explosões, impactos, telas de especial. O corpo do personagem não entra (fica para depois).
Cada quadro aditivo perde o fundo escuro (alfa = canal mais forte, cor normalizada — sem contorno preto), é recortado
e guardado em meia resolução (o sprite tem "escala": 2). Imagens iguais entre personagens são guardadas uma vez só:
o sprite de um personagem pode usar o atlas de outro (estado em --estado, para rodar um personagem por vez).

Uso: python3 -I tools/extrair_bjus_efeitos.py <pasta do personagem (com o .def)> --id <nome> [--serie <série>] [--estado arq.json]
     python3 -I tools/extrair_bjus_efeitos.py --fechar [--estado arq.json]   (grava a ficha da fonte e o índice)
"""
import hashlib, io, json, math, os, sys, tempfile, shutil
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI); sys.path.insert(0, os.path.join(AQUI, 'mugen'))
import acervo_comum as A
import sff_extract, air_parse

FONTE, NOME_FONTE = 'bjus', 'Beyond Jump Ultimate Stars'
RES = 0.5
MAX_ATLAS = 2048


def arg(n, p=None):
    a = sys.argv
    return a[a.index(n) + 1] if n in a else p


def ler_estado(p):
    if p and os.path.exists(p): return json.load(open(p))
    return {'imgs': {}, 'sprites': {}}


PISO = 14   # quase-preto do fundo (ruído, cinza muito escuro) vira transparente — senão sobra um "véu" em caixa


def aditivo(im):
    c = np.asarray(im, dtype=np.float32)
    mx = c[:, :, :3].max(axis=2)
    al = np.minimum(np.clip((mx - PISO) * 255.0 / (255.0 - PISO), 0, 255), c[:, :, 3])
    rgb = np.clip(c[:, :, :3] * 255.0 / np.maximum(mx, 1)[:, :, None], 0, 255)
    return Image.fromarray(np.dstack([rgb, al]).astype(np.uint8), 'RGBA')


def ritmo(ticks):
    t = [max(1, x) if x >= 0 else -1 for x in ticks]
    pos = [x for x in t if x > 0] or [1]
    g = 0
    for x in pos: g = math.gcd(g, x)
    g = min(g, 60)
    return 60.0 / g, [(x // g if x > 0 else max(1, round(60 / g))) for x in t]


def achar(pasta, ext):
    for r, _, fs in os.walk(pasta):
        for f in fs:
            if f.lower().endswith(ext): return os.path.join(r, f)
    return None


def personagem(pasta, nome, est):
    sid = 'bjus_' + A.slug(nome) + '_efeitos'
    sff, air = achar(pasta, '.sff'), achar(pasta, '.air')
    if not sff or not air: raise SystemExit('faltam .sff/.air em ' + pasta)
    tmp = tempfile.mkdtemp(prefix='bjus_')
    try:
        b = open(sff, 'rb').read()
        linhas, falhas = (sff_extract.extract_v2(b, tmp) if b[15] == 2 else sff_extract.extract_v1(b, tmp))
        del b
        spr = {(g, i): dict(ex=ax, ey=ay, arq=f) for g, i, ax, ay, w, h, f in linhas}
        acoes = air_parse.parse(open(air, 'rb').read().decode('latin-1'))
        efeitos = []
        for acao in sorted(acoes, key=int):
            q = [x for x in acoes[acao]['quadros'] if (x[0], x[1]) in spr]
            if not q: continue
            na = sum(1 for x in q if len(x) > 6 and str(x[6]).startswith('A'))
            if na * 2 >= len(q): efeitos.append((acao, acoes[acao], q))
        cache = {}   # (arq, aditivo) → (md5, bb, tamanho, origem relativa)

        def quadro(x):
            s = spr[(x[0], x[1])]
            ad = len(x) > 6 and str(x[6]).startswith('A')
            ch = (s['arq'], ad)
            if ch not in cache:
                im = Image.open(os.path.join(tmp, s['arq'])).convert('RGBA')
                if ad: im = aditivo(im)
                bb = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
                if not bb: cache[ch] = None; return None
                im = im.crop(bb)
                w, h = max(1, round(im.width * RES)), max(1, round(im.height * RES))
                im = im.resize((w, h), Image.LANCZOS)
                if max(w, h) > MAX_ATLAS - 4:   # tela inteira gigante: cabe num atlas
                    k = (MAX_ATLAS - 4) / max(w, h); im = im.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
                md5 = hashlib.md5(im.tobytes() + bytes(str(im.size), 'ascii')).hexdigest()
                cache[ch] = (md5, bb, im)
            return cache[ch]

        # imagens novas (não vistas em personagens anteriores) → atlas deste personagem
        novas = {}
        anims = []
        for acao, a, q in efeitos:
            fr, ticks = [], []
            for x in q:
                r = quadro(x)
                if not r: continue
                md5, bb, im = r
                if md5 not in est['imgs'] and md5 not in novas: novas[md5] = im
                s = spr[(x[0], x[1])]
                fr.append((md5, round((s['ex'] - x[2] - bb[0]) * RES), round((s['ey'] - x[3] - bb[1]) * RES)))
                ticks.append(x[4])
            if not fr: continue
            fps, durs = ritmo(ticks)
            loop = acoes[acao]['loop'] is not None or all(t >= 0 for t in ticks)
            rep = a['loop'] if a['loop'] is not None and a['loop'] < len(fr) else 0
            anims.append(('Acao_%s' % acao, dict(fps=round(fps, 3), loop=loop, repeatTo=rep, pingpong=False, durs=durs, fr=fr)))
        if not anims:
            print('%s: nenhum efeito' % nome); return
        pos, tam = A.empacotar([(m, im.width, im.height) for m, im in novas.items()])
        n0 = sum(1 for k in est['imgs'].values() if k['rel'].startswith('assets/img/acervo/' + sid + '_'))
        atl_imgs = [Image.new('RGBA', t, (0, 0, 0, 0)) for t in tam]
        for m, (ai, x, y) in pos.items(): atl_imgs[ai].paste(novas[m], (x, y))
        for i, at in enumerate(atl_imgs):
            rel = 'assets/img/acervo/%s_%d.png' % (sid, n0 + i)
            q = at.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
            q.save(os.path.join(RAIZ, rel), optimize=True)
        for m, (ai, x, y) in pos.items():
            im = novas[m]
            est['imgs'][m] = dict(rel='assets/img/acervo/%s_%d.png' % (sid, n0 + ai), x=x, y=y, w=im.width, h=im.height)
        # definição
        atl, d = [], dict(id=sid, atlases=[], escala=round(1 / RES, 3), tipo='efeito',
                          acervo=dict(nome=nome + ' · efeitos', fonte=NOME_FONTE, tipo='efeitos', origem=nome), anims={})
        for an, a in anims:
            frames = []
            for (m, ox, oy), du in zip(a['fr'], a['durs']):
                L = est['imgs'][m]
                if L['rel'] not in atl: atl.append(L['rel'])
                frames.append([atl.index(L['rel']), L['x'], L['y'], L['w'], L['h'], ox, oy, du])
            d['anims'][an] = dict(fps=a['fps'], loop=a['loop'], repeatTo=a['repeatTo'], pingpong=False, frames=frames)
        d['atlases'] = atl
        with open(os.path.join(RAIZ, 'data/acervo', sid + '.js'), 'w', encoding='utf-8') as fh:
            fh.write('FF_ACERVO_DEF(%s,' % json.dumps(sid)); json.dump(d, fh, ensure_ascii=False, separators=(',', ':')); fh.write(');\n')
        nq = len({tuple(f[:3]) for a in d['anims'].values() for f in a['frames']})
        est['sprites'][sid] = dict(nome=nome + ' · efeitos', cat=FONTE, tipo='efeitos', quadros=nq, atlas=len(atl), **({'serie': SERIE} if SERIE else {}),
                                   objs=[nome], anims={n: len(v['frames']) for n, v in d['anims'].items()})
        kb = sum(os.path.getsize(os.path.join(RAIZ, 'assets/img/acervo/%s_%d.png' % (sid, n0 + i))) for i in range(len(atl_imgs))) // 1024
        print('%-36s %4d efeitos %5d quadros (%d novos) %2d atlas novos %6d KB' % (sid, len(anims), nq, len(novas), len(atl_imgs), kb), flush=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def fechar(est):
    f = A.Fonte(RAIZ, FONTE, NOME_FONTE, folha=None)
    f.sprites = est['sprites']
    f.fechar({FONTE: NOME_FONTE}, extra=dict(obs='Só efeitos (ações de mistura aditiva), sem o fundo escuro, em meia resolução.'))
    A.recompor(RAIZ)


SERIE = arg('--serie', '')   # série do personagem (Naruto, One Piece…): subgrupo no Estúdio


if __name__ == '__main__':
    estp = arg('--estado', os.path.join(RAIZ, 'tools/bjus_estado.json'))
    est = ler_estado(estp)
    if '--fechar' in sys.argv:
        fechar(est)
    else:
        personagem(sys.argv[1], arg('--id'), est)
        json.dump(est, open(estp, 'w'))
