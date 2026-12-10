#!/usr/bin/env python3
"""
BUG CRITICO: os dashboards e o admin NAO carregavam site/config.js.
Sem ele, window.AUXF_CONFIG nao existe e toda chamada de API resolvia para
localhost:8000 (dev) ou para a origem do proprio site (producao, sem API).

Adiciona <script src="config.js"></script> como primeiro script do <head>.
"""
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
TAG = '<script src="config.js"></script>'

ALVOS = [
    'admin.html',
    'dashboard-auxfarmacia.html',
    'dashboard-auxfarmacia-FREE.html',
    'dashboard-auxfarmacia-PRO.html',
    'dashboard-auxfarmacia-PREMIUM.html',
    'dashboard-auxfarmacia-ENTERPRISE.html',
    'dashboard-auxfarmacia-educativo.html',
    'downloads.html',
    'contato.html',
]

n = 0
for nome in ALVOS:
    p = SITE / nome
    if not p.exists():
        print('  !! ' + nome + ' nao existe')
        continue
    c = p.read_text(encoding='utf-8')
    if TAG in c:
        print('  =  ' + nome + ' (ja carrega)')
        continue

    m = re.search(r'<head[^>]*>', c, re.I)
    if not m:
        print('  !! ' + nome + ': sem <head>')
        continue

    # logo apos o <head>, antes de qualquer outro script
    c = c[:m.end()] + '\n' + TAG + c[m.end():]
    p.write_text(c, encoding='utf-8')
    n += 1
    print('  OK ' + nome)

print('\n  ' + str(n) + ' pagina(s) passaram a carregar config.js')
