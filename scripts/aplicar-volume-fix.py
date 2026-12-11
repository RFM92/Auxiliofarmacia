#!/usr/bin/env python3
"""Replica a correcao do bloco de volume nos outros dashboards."""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)

QUEBRADO = [
    "    const concPorVolume = //(mL|g)/i.test(concUn);",
    "    let concValor = (med.conc && med.conc.valor > 0) ? med.conc.valor : 0;",
    "    const m5 = concUn.match(//" + chr(92) + "s*(" + chr(92) + "d+)" + chr(92) + "s*mL/i);",
    "    if (m5) concValor = concValor / Number(m5[1]);   // mg/5mL -> mg por mL",
]

CORRIGIDO = [
    "    const concLow = concUn.toLowerCase();",
    "    const concPorVolume = concLow.indexOf('/ml') !== -1 || concLow.indexOf('/g') !== -1;",
    "    let concValor = (med.conc && med.conc.valor > 0) ? med.conc.valor : 0;",
    "    // mg/5mL -> mg por mL",
    "    var iBarra = concUn.indexOf('/');",
    "    if (iBarra !== -1) {",
    "      var divisor = parseFloat(concUn.slice(iBarra + 1));",
    "      if (!isNaN(divisor) && divisor > 0) concValor = concValor / divisor;",
    "    }",
]

n = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    if p.name == 'dashboard-auxfarmacia-PRO.html':
        continue
    c = p.read_text(encoding='utf-8')
    if QUEBRADO[0] not in c:
        print('  =  ' + p.name + ' (ja corrigido ou sem o bloco)')
        continue
    # substitui as 4 linhas quebradas pelo bloco corrigido
    linhas = c.split(NL)
    saida = []
    i = 0
    while i < len(linhas):
        if linhas[i].strip() == QUEBRADO[0].strip():
            saida.extend(CORRIGIDO)
            i += 4
            continue
        saida.append(linhas[i])
        i += 1
    p.write_text(NL.join(saida), encoding='utf-8')
    n += 1
    print('  OK ' + p.name)

print(NL + '  ' + str(n) + ' dashboard(s) corrigido(s)')
