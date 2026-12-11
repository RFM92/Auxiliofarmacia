#!/usr/bin/env python3
"""
Volume: so existe quando a concentracao e POR VOLUME (mg/mL, mg/g, mg/5mL).
Antes, um comprimido com concentracao "mg" (sem /mL) gerava um "volume" sem
sentido (dose / mg = "mL").

Tambem trata "mg/5mL" convertendo para mg por mL.
"""
from pathlib import Path
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)

ALVO_1 = "    const bConc = (med.conc && med.conc.valor > 0) ? baseDe(med.conc.unidade || '') : '';"
NOVO_1 = (
    "    const bConc = (med.conc && med.conc.valor > 0) ? baseDe(med.conc.unidade || '') : '';" + NL +
    "    // so existe volume quando a concentracao e por volume (mg/mL, mg/g, mg/5mL)" + NL +
    "    const concUn = (med.conc && med.conc.unidade) ? String(med.conc.unidade) : '';" + NL +
    "    const concPorVolume = /" + chr(47) + "(mL|g)/i.test(concUn);" + NL +
    "    let concValor = (med.conc && med.conc.valor > 0) ? med.conc.valor : 0;" + NL +
    "    const m5 = concUn.match(/" + chr(47) + chr(92) + "s*(" + chr(92) + "d+)" + chr(92) + "s*mL/i);" + NL +
    "    if (m5) concValor = concValor / Number(m5[1]);   // mg/5mL -> mg por mL"
)

ALVO_2 = "    if (bDose && bConc && (bDose === bConc || (ORDEM[bDose] && ORDEM[bConc]))) {"
NOVO_2 = "    if (concPorVolume && bDose && bConc && (bDose === bConc || (ORDEM[bDose] && ORDEM[bConc]))) {"

ALVO_3 = "      volumeMin = (doseMin * f / med.conc.valor).toFixed(2);"
NOVO_3 = "      volumeMin = (doseMin * f / concValor).toFixed(2);"

ALVO_4 = "      volumeMax = (doseMax * f / med.conc.valor).toFixed(2);"
NOVO_4 = "      volumeMax = (doseMax * f / concValor).toFixed(2);"

n = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    antes = c
    for a, b in ((ALVO_1, NOVO_1), (ALVO_2, NOVO_2), (ALVO_3, NOVO_3), (ALVO_4, NOVO_4)):
        c = c.replace(a, b)
    if c != antes:
        p.write_text(c, encoding='utf-8')
        n += 1
        print('  OK ' + p.name)
    else:
        print('  =  ' + p.name + ' (sem mudanca)')

print(NL + '  ' + str(n) + ' dashboard(s) com o calculo de volume ajustado')
sys.exit(0)
