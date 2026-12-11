#!/usr/bin/env python3
"""
Corrige tags <div> malformadas que quebravam 4 abas do dashboard.

Antes (o id ficava DENTRO da tag, depois de um <span>):
    <div class="tab-content" <span id="clinicas" ...></span>id="tabClinicas">

O parser nunca criava o elemento -> as abas "Calculadoras clinicas",
"Calculadoras Avancadas", "Cursos" e "Prescricao" nao existiam no DOM.

Depois (as ancoras ficam fora e o id vai para o <div>):
    <span id="clinicas" ...></span>
    <div class="tab-content" id="tabClinicas">
"""
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)
B = chr(92)          # barra invertida
S = B + 's'          # \s

PADRAO = re.compile(
    '(?P<esquerda><div' + S + '+class="tab-content")' + S + '+' +
    '(?P<ancoras>(?:<span[^>]*></span>' + S + '*)+)' +
    '(?P<id>id="[^"]+")' +
    '(?P<resto>(?:' + S + '+[^>]*)?)>'
)


def corrigir(texto):
    def sub(m):
        return (m.group('ancoras').rstrip() + NL +
                '            ' + m.group('esquerda') + ' ' +
                m.group('id') + m.group('resto') + '>')
    return PADRAO.subn(sub, texto)


total = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    novo, n = corrigir(c)
    if n:
        p.write_text(novo, encoding='utf-8')
        total += n
        print('  OK ' + p.name + ' (' + str(n) + ' tag(s) corrigida(s))')
    else:
        print('  =  ' + p.name + ' (nada a corrigir)')

print(NL + '  ' + str(total) + ' tag(s) malformada(s) corrigida(s)')
sys.exit(0)
