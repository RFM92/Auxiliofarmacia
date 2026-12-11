#!/usr/bin/env python3
"""
Unidade do resultado: "mg/kg/dia" virava so "mg", ambiguo com "mg/dose".
Agora preserva o sufixo: mg/kg/dia -> mg/dia, mg/kg/dose -> mg/dose.
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)
B = chr(92)

ANTIGO = (
    "    const semPorKg = (u) => String(u)" + NL +
    "      .replace(/" + B + "s*" + B + "/" + B + "s*kg" + B + "b[^,]*/i, '')" + NL +
    "      .replace(/" + B + "s*" + B + "/" + B + "s*m2" + B + "b[^,]*/i, '')" + NL +
    "      .replace(/" + B + "s*" + B + "/" + B + "s*m" + B + "u00b2" + B + "b[^,]*/i, '')" + NL +
    "      .trim();"
)

NOVO = (
    "    const semPorKg = (u) => {" + NL +
    "      const s = String(u);" + NL +
    "      const sufixo = /" + B + "/dose/i.test(s) ? '/dose' : (/" + B + "/dia/i.test(s) ? '/dia' : '');" + NL +
    "      const base = s" + NL +
    "        .replace(/" + B + "s*" + B + "/" + B + "s*kg" + B + "b[^,]*/i, '')" + NL +
    "        .replace(/" + B + "s*" + B + "/" + B + "s*m2" + B + "b[^,]*/i, '')" + NL +
    "        .replace(/" + B + "s*" + B + "/" + B + "s*m" + B + "u00b2" + B + "b[^,]*/i, '')" + NL +
    "        .trim();" + NL +
    "      return (base + sufixo).trim() || s;" + NL +
    "    };"
)

n = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    if ANTIGO in c:
        c = c.replace(ANTIGO, NOVO)
        p.write_text(c, encoding='utf-8')
        n += 1
        print('  OK ' + p.name)
    else:
        print('  =  ' + p.name + ' (ancora nao encontrada)')

print(NL + '  ' + str(n) + ' dashboard(s) com a unidade do resultado ajustada')
