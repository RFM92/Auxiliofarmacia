#!/usr/bin/env python3
"""
O merge dos extras era descartado: ele rodava ANTES de "window.meds = meds",
entao empurrava os extras num array local vazio e logo depois o array da base
(61) sobrescrevia window.meds.

Torna a juncao idempotente (filtra ids ja presentes) e a aplica no proprio
"window.meds = meds".
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)

ANTIGO_1 = 'window.meds = meds;;'
ANTIGO_2 = 'window.meds = meds;'

NOVO = (
    'window.meds = meds.concat(' + NL +
    "  (typeof MEDS_DROGARIA !== 'undefined' && Array.isArray(MEDS_DROGARIA))" + NL +
    "    ? MEDS_DROGARIA.filter(function (x) { return !meds.some(function (m) { return m.id === x.id; }); })" + NL +
    '    : []);'
)

n = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    antes = c

    # remove a atribuicao duplicada (com dois ';')
    c = c.replace(ANTIGO_1 + NL, '')
    # troca a atribuicao principal pela juncao
    c = c.replace(ANTIGO_2, NOVO, 1)

    if c != antes:
        p.write_text(c, encoding='utf-8')
        n += 1
        print('  OK ' + p.name)
    else:
        print('  =  ' + p.name + ' (sem mudanca)')

print(NL + '  ' + str(n) + ' dashboard(s) com o merge corrigido')
