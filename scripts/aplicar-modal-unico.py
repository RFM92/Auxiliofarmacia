#!/usr/bin/env python3
"""
Remove o segundo modal de detalhes (medDetailModal / medDetailContent) que era
injetado dentro da aba de posologia. O modal real e criado sob demanda no body,
com guarda "if (!document.getElementById('medDetailModal'))". Com os dois,
havia IDs duplicados e um no morto no DOM.
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
DASHBOARDS = sorted(SITE.glob('dashboard-auxfarmacia*.html'))

COMENTARIO = '// Modal de detalhes (vazio, sera preenchido ao clicar)'

n = 0
for p in DASHBOARDS:
    linhas = p.read_text(encoding='utf-8').split(chr(10))
    saida = []
    removidos = 0
    i = 0
    while i < len(linhas):
        l = linhas[i]
        if COMENTARIO in l and i + 3 < len(linhas):
            bloco = chr(10).join(linhas[i + 1:i + 4])
            if 'medDetailModal' in bloco and 'medDetailContent' in bloco:
                removidos += 1
                i += 4
                continue
        saida.append(l)
        i += 1

    if removidos:
        p.write_text(chr(10).join(saida), encoding='utf-8')
        n += 1
        print('  OK ' + p.name + ' (' + str(removidos) + ' bloco removido)')
    else:
        print('  =  ' + p.name + ' (nao tinha o bloco)')

print(chr(10) + '  ' + str(n) + ' dashboard(s) corrigido(s)')
