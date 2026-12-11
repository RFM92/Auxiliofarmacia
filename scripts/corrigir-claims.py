#!/usr/bin/env python3
"""
Corrige afirmacoes publicas falsas / desatualizadas.

index.html:
  10 Classes -> 20 (ha 20 classes na base)
  11 Videos  -> 9  (ha 9 videos na biblioteca)

landing.html:
  "5+ Casos Clinicos" -> nao existe nenhum caso clinico no site (a aba "Casos"
      na verdade contem "Cursos Farmaceuticos") -> troca por "2 Cursos Completos"
  "3 Idiomas (PT/EN/ES)" -> nao ha i18n; o site e so PT-BR -> troca por
      "20 Classes Terapeuticas"
  "100% Offline" -> o service worker so existe no build FREE e cacheia apenas o
      proprio HTML; o site carrega fontes do Google e depende da API
      -> troca por "9 Videos Educacionais"
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'

INDEX = [
    ('<div class="stat-value">10</div>
        <div class="stat-label">Classes</div>',
     '<div class="stat-value">20</div>
        <div class="stat-label">Classes</div>'),
    ('<div class="stat-value">11</div>
        <div class="stat-label">Vídeos</div>',
     '<div class="stat-value">9</div>
        <div class="stat-label">Vídeos</div>'),
]

LANDING = [
    ('<div class="stat-number">5+</div>
        <div class="stat-label">Casos Clínicos</div>',
     '<div class="stat-number">2</div>
        <div class="stat-label">Cursos Completos</div>'),
    ('<div class="stat-number">3</div>
        <div class="stat-label">Idiomas (PT/EN/ES)</div>',
     '<div class="stat-number">20</div>
        <div class="stat-label">Classes Terapêuticas</div>'),
    ('<div class="stat-number">100%</div>
        <div class="stat-label">Offline</div>',
     '<div class="stat-number">9</div>
        <div class="stat-label">Vídeos Educacionais</div>'),
]

for nome, pares in (('index.html', INDEX), ('landing.html', LANDING)):
    p = SITE / nome
    c = p.read_text(encoding='utf-8')
    antes = c
    n = 0
    for a, b in pares:
        if a in c:
            c = c.replace(a, b)
            n += 1
        else:
            print('  !! ' + nome + ': ancora nao encontrada -> ' + a.split(chr(10))[0][:60])
    if c != antes:
        p.write_text(c, encoding='utf-8')
        print('  OK ' + nome + ' (' + str(n) + ' correcao(oes))')
