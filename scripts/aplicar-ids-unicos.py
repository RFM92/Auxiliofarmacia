#!/usr/bin/env python3
"""
IDs duplicados nos dashboards.

accountName / accountEmail / accountPlanBadge existiam duas vezes: no card da
barra lateral e no cabecalho da aba "Minha Conta". getElementById devolve
sempre o primeiro, entao o cabecalho da aba NUNCA era preenchido — o usuario
via "Usuário" e "FREE" fixos na aba da conta.

Renomeia o segundo conjunto para accountTab* e aponta o writer da aba para ele.
"""
from pathlib import Path
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
DASHBOARDS = sorted(SITE.glob('dashboard-auxfarmacia*.html'))

# 1) markup do cabecalho da aba (o 2o conjunto)
MARKUP = [
    ('<h2 id="accountName" style="margin:0 0 4px;font-size:24px;">Usuário</h2>',
     '<h2 id="accountTabName" style="margin:0 0 4px;font-size:24px;">Usuário</h2>'),
    ('<p id="accountEmail" style="margin:0 0 12px;opacity:0.9;">user@email.com</p>',
     '<p id="accountTabEmail" style="margin:0 0 12px;opacity:0.9;">user@email.com</p>'),
    ('<span id="accountPlanBadge" style="display:inline-block;background:rgba(255,255,255,0.2);',
     '<span id="accountTabPlanBadge" style="display:inline-block;background:rgba(255,255,255,0.2);'),
]

# 2) o writer da aba (usa nameEl/emailEl/planBadge)
WRITER = [
    ("const nameEl = document.getElementById('accountName');",
     "const nameEl = document.getElementById('accountTabName');"),
    ("const emailEl = document.getElementById('accountEmail');",
     "const emailEl = document.getElementById('accountTabEmail');"),
    ("const planBadge = document.getElementById('accountPlanBadge');",
     "const planBadge = document.getElementById('accountTabPlanBadge');"),
]

n = 0
for p in DASHBOARDS:
    c = p.read_text(encoding='utf-8')
    antes = c
    for a, b in MARKUP + WRITER:
        c = c.replace(a, b)
    if c != antes:
        p.write_text(c, encoding='utf-8')
        n += 1
        print('  OK ' + p.name)

print('\n  ' + str(n) + ' dashboard(s) com IDs da aba Conta unificados')
