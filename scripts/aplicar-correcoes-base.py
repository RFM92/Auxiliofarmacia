#!/usr/bin/env python3
"""
Padroniza a resolucao da URL do backend em todo o site.

Antes:
  - admin.html tinha 3 URLs hardcoded em http://localhost:8000 (login e stats
    do painel admin NUNCA chegavam ao backend em producao);
  - os dashboards resolviam a base da ativacao de licenca sem olhar o
    config.js (ia para a origem do proprio site, que nao tem API).

Depois: tudo le window.AUXF_CONFIG.apiBase primeiro.
"""
from pathlib import Path
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'

HELPER = """function auxfApiBase() {
  var cfg = (typeof window !== 'undefined' && window.AUXF_CONFIG) ? window.AUXF_CONFIG : {};
  if (cfg && cfg.apiBase) return String(cfg.apiBase).replace(/\/+$/, '');
  if (window.location.origin.indexOf('localhost') !== -1 || window.location.protocol === 'file:') {
    return 'http://localhost:8000';
  }
  return window.location.origin;
}"""

# ---------------------------------------------------------------- admin.html
p = SITE / 'admin.html'
c = p.read_text(encoding='utf-8')
antes = c

c = c.replace("await fetch('http://localhost:8000/api/auth/login', {",
              "await fetch(auxfApiBase() + '/api/auth/login', {")
c = c.replace("await fetch('http://localhost:8000/api/admin/stats', {",
              "await fetch(auxfApiBase() + '/api/admin/stats', {")
c = c.replace("""const API_BASE = window.location.origin.includes('localhost') || window.location.protocol === 'file:'
  ? 'http://localhost:8000'
  : window.location.origin;""",
              "const API_BASE = auxfApiBase();")

if HELPER not in c:
    # insere o helper antes do primeiro uso
    c = c.replace("const API_BASE = auxfApiBase();", HELPER + "

const API_BASE = auxfApiBase();", 1)

if c != antes:
    p.write_text(c, encoding='utf-8')
    print('  OK admin.html: 3 bases hardcoded -> auxfApiBase()')
else:
    print('  !! admin.html: nada alterado')

# ---------------------------------------------------------------- dashboards
LICENCA_ANTIGO = """    const base = (window.location.origin.indexOf('localhost') !== -1 || window.location.protocol === 'file:')
      ? 'http://localhost:8000'
      : window.location.origin;"""
LICENCA_NOVO = """    const base = (function () {
      var cfg = (typeof window !== 'undefined' && window.AUXF_CONFIG) ? window.AUXF_CONFIG : {};
      if (cfg && cfg.apiBase) return String(cfg.apiBase).replace(/\/+$/, '');
      if (window.location.origin.indexOf('localhost') !== -1 || window.location.protocol === 'file:') {
        return 'http://localhost:8000';
      }
      return window.location.origin;
    })();"""

n = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    antes = c
    c = c.replace(LICENCA_ANTIGO, LICENCA_NOVO)
    if c != antes:
        p.write_text(c, encoding='utf-8')
        n += 1
        print('  OK ' + p.name + ': base da ativacao de licenca le o config.js')

print('\n  ' + str(n) + ' dashboard(s) corrigido(s).')
