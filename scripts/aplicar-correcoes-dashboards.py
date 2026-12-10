#!/usr/bin/env python3
"""
Correcoes dos dashboards (dez/2026):

  A. switchSettingsTab estava FORA da tag <script> em 5 builds -> JS orfao,
     nunca executava: as abas Perfil/Senha/Preferencias do modal de
     configuracoes nao funcionavam.
  B. API_BASE ignorava window.AUXF_CONFIG.apiBase -> em producao as chamadas
     iam para a origem do proprio site (sem API) em vez do backend.
"""
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
DASHBOARDS = sorted(SITE.glob('dashboard-auxfarmacia*.html'))

API_ANTIGO = """const API_BASE = window.location.origin.includes('localhost') || window.location.protocol === 'file:'
  ? 'http://localhost:8000'
  : window.location.origin;"""

API_NOVO = """const API_BASE = (function () {
  // 1) URL do backend definida em site/config.js (fonte de verdade)
  var cfg = (typeof window !== 'undefined' && window.AUXF_CONFIG) ? window.AUXF_CONFIG : {};
  if (cfg && cfg.apiBase) return String(cfg.apiBase).replace(/\/+$/, '');
  // 2) desenvolvimento local
  if (window.location.origin.includes('localhost') || window.location.protocol === 'file:') {
    return 'http://localhost:8000';
  }
  // 3) fallback: mesma origem (so funciona com proxy /api)
  return window.location.origin;
})();"""

# a funcao orfa: comeca em "function switchSettingsTab" e termina na chave de
# fechamento seguida de linhas em branco antes do proximo "<script"
ORFAO_RX = re.compile(
    r'(?<![<\w])function switchSettingsTab\(tabName\) \{[\s\S]*?\n\}\n+',
    re.M)

n_a = n_b = 0
for p in DASHBOARDS:
    c = p.read_text(encoding='utf-8')
    antes = c

    # ---- B: API_BASE
    if API_ANTIGO in c:
        c = c.replace(API_ANTIGO, API_NOVO)
        n_b += 1

    # ---- A: switchSettingsTab orfao
    m = ORFAO_RX.search(c)
    if m:
        ini = m.start()
        # so e orfao se nao houver um <script> aberto imediatamente antes
        antes_bloco = c[:ini]
        if antes_bloco.rfind('</script>') > antes_bloco.rfind('<script'):
            bloco = m.group(0)
            c = c[:ini] + '<script>\n' + bloco.rstrip() + '\n</script>\n\n' + c[m.end():]
            n_a += 1

    if c != antes:
        p.write_text(c, encoding='utf-8')
        print('  OK ' + p.name)

print('\n  switchSettingsTab corrigido em ' + str(n_a) + ' build(s)')
print('  API_BASE corrigido em ' + str(n_b) + ' build(s)')
