#!/usr/bin/env python3
"""
Atualiza os numeros publicos apos a integracao dos 36 extras:
  61 medicamentos -> 97
  10 classes terapeuticas -> 20
  40 sub-classes -> 70
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)

SUBS = [
    ('61 medicamentos', '97 medicamentos'),
    ('61 Medicamentos', '97 Medicamentos'),
    ('10 Classes terapêuticas', '20 Classes terapêuticas'),
    ('10 classes terapêuticas', '20 classes terapêuticas'),
    ('10 Classes Terapeuticas', '20 Classes Terapeuticas'),
    ('para os 61 medicamentos', 'para os 97 medicamentos'),
    ('<div class="stat-value">61</div><div class="stat-label">Medicamentos</div>',
     '<div class="stat-value">97</div><div class="stat-label">Medicamentos</div>'),
    ('<div class="stat-value">10</div><div class="stat-label">Classes Terapêuticas</div>',
     '<div class="stat-value">20</div><div class="stat-label">Classes Terapêuticas</div>'),
    ('40 sub-classes', '70 sub-classes'),
    ('40 subclasses', '70 subclasses'),
]

total = 0
for p in sorted(SITE.glob('*.html')):
    c = p.read_text(encoding='utf-8')
    antes = c
    n = 0
    for a, b in SUBS:
        if a in c:
            n += c.count(a)
            c = c.replace(a, b)
    if c != antes:
        p.write_text(c, encoding='utf-8')
        total += n
        print('  OK ' + p.name + ' (' + str(n) + ' substituicao(oes))')

print(NL + '  ' + str(total) + ' numero(s) atualizado(s)')
