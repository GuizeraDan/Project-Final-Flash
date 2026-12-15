"""Edições do Estúdio divididas em um arquivo por seção (fase 7, 10/12).

  data/edicoes.js            → cabeçalho pequeno: {"versao", "formato": 3, "rev", "divididas": true}
  data/edicoes/<seção>.js     → window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, {"<seção>": {...}});

ler(raiz)            → dicionário inteiro (cabeçalho + todas as seções); entende também o arquivo único antigo.
gravar(raiz, obj)    → grava o cabeçalho e uma seção por arquivo (só reescreve o que mudou).
python3 -I tools/edicoes_arquivos.py --dividir   → transforma um data/edicoes.js antigo (inteiro) nos arquivos novos.
"""
import json, os, sys

SECOES = ['estadoGolpes', 'golpes', 'habilidades', 'sprites', 'personagens', 'spritesNovos', 'spritesInfo', 'ko', 'entrada',
          'saida', 'sparking', 'artes', 'artesSupremo', 'favoritos', 'favSons', 'sons', 'favoritosPastas', 'favSonsPastas', 'aliasAnim', 'batalhas', 'historia', 'trechos', 'audio', 'interface', 'trilha', 'mapas']
CAB = ('// Edições feitas no Estúdio — cabeçalho (revisão). As seções moram em data/edicoes/<seção>.js (um arquivo cada).\n'
       '// Gravado pelo próprio Estúdio via GitHub (botão ☁). Não edite à mão sem necessidade.\n')


def _json(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def texto_cabecalho(cab):
    return CAB + 'window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, ' + _json(cab) + ');\n'


def texto_secao(sec, v):
    return ('// Edições do Estúdio — seção "%s" (gravado pelo Estúdio; um arquivo por seção)\n' % sec +
            'window.FF_EDICOES = Object.assign(window.FF_EDICOES || {}, ' + _json({sec: v or {}}) + ');\n')


def _obj(txt, depois=None):
    i = txt.index(depois) + len(depois) if depois else txt.index('{')
    i = txt.index('{', i)
    return json.loads(txt[i:txt.rindex('}') + 1])


def ler(raiz):
    p = os.path.join(raiz, 'data', 'edicoes.js')
    txt = open(p, encoding='utf-8').read()
    if 'Object.assign(window.FF_EDICOES' in txt:
        obj = _obj(txt, 'window.FF_EDICOES || {},')
    else:
        return _obj(txt)          # arquivo único antigo
    pasta = os.path.join(raiz, 'data', 'edicoes')
    for s in SECOES:
        f = os.path.join(pasta, s + '.js')
        if os.path.exists(f):
            t = open(f, encoding='utf-8').read()
            obj[s] = _obj(t, '] =') if '] =' in t[:400] else (_obj(t, 'window.FF_EDICOES || {},').get(s) or {})
    return obj


def gravar(raiz, obj):
    pasta = os.path.join(raiz, 'data', 'edicoes')
    os.makedirs(pasta, exist_ok=True)
    for s in SECOES:
        f = os.path.join(pasta, s + '.js')
        t = texto_secao(s, obj.get(s) or {})
        if not os.path.exists(f) or open(f, encoding='utf-8').read() != t:
            with open(f, 'w', encoding='utf-8') as fh:
                fh.write(t)
    cab = {k: v for k, v in obj.items() if k not in SECOES}
    cab['formato'] = 3
    cab['divididas'] = True
    with open(os.path.join(raiz, 'data', 'edicoes.js'), 'w', encoding='utf-8') as fh:
        fh.write(texto_cabecalho(cab))


if __name__ == '__main__':
    raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if '--dividir' in sys.argv:
        o = ler(raiz)
        gravar(raiz, o)
        print('edicoes divididas:', ', '.join('%s %d KB' % (s, len(_json(o.get(s) or {})) // 1024) for s in SECOES))
