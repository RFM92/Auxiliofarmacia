#!/usr/bin/env python3
"""
Itens medios da auditoria:

1. index.html — o aviso diz "consulte um profissional de saude"; o requisito e
   reforcar explicitamente "consulte o medico ou o farmaceutico".

2. admin.html — as tabelas mostram dados de demonstracao (usuarios, pagamentos
   e logs de 2024) sem nenhum aviso visivel. Quando o backend nao responde, o
   painel entra em modo demo: precisa deixar isso explicito na tela.

3. check.html — o campo de e-mail ja vinha preenchido com "teste@x.com".

4. dashboards — 11 links <a href="#"> por build, acionados por JS. Ganham
   role="button" + handler de tecla Espaco (Enter ja funciona nativamente).
"""
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
NL = chr(10)
B = chr(92)

# ------------------------------------------------------------------ 1
p = SITE / 'index.html'
c = p.read_text(encoding='utf-8')
antes = c
c = c.replace(
    'Não fazemos recomendação de uso — sempre consulte um profissional de saúde.',
    'Não fazemos recomendação de uso — sempre consulte o médico ou o farmacêutico.')
if c != antes:
    p.write_text(c, encoding='utf-8')
    print('  OK index.html: aviso reforca "medico ou farmaceutico"')
else:
    print('  !! index.html: ancora nao encontrada')

# ------------------------------------------------------------------ 2
p = SITE / 'admin.html'
c = p.read_text(encoding='utf-8')
antes = c

# banner visivel de modo demonstracao
BANNER = (
    '<div id="bannerDemo" role="status" style="display:none;margin:0 0 16px;padding:12px 16px;'
    'background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.4);'
    'border-left:4px solid #f59e0b;border-radius:8px;color:#fde68a;font-size:13px;line-height:1.6;">'
    '<strong>Modo demonstração:</strong> o backend não respondeu, então os dados abaixo são '
    'exemplos fixos (não são usuários nem pagamentos reais). '
    'Assim que a API estiver no ar, esta tela passa a mostrar os dados verdadeiros.'
    '</div>'
)

# insere o banner logo apos a abertura do container principal
if 'id="bannerDemo"' not in c:
    m = re.search(r'<main[^>]*>', c)
    if m:
        c = c[:m.end()] + NL + BANNER + c[m.end():]
    else:
        m = re.search(r'<body[^>]*>', c)
        if m:
            c = c[:m.end()] + NL + BANNER + c[m.end():]

# mostra o banner quando entra em modo demo
c = c.replace(
    "  toast('Modo demo (backend offline)', 'info');",
    "  toast('Modo demo (backend offline)', 'info');" + NL +
    "  var bd = document.getElementById('bannerDemo');" + NL +
    "  if (bd) bd.style.display = 'block';")

if c != antes:
    p.write_text(c, encoding='utf-8')
    print('  OK admin.html: banner de modo demonstracao')
else:
    print('  !! admin.html: nada alterado')

# ------------------------------------------------------------------ 3
p = SITE / 'check.html'
c = p.read_text(encoding='utf-8')
antes = c
c = c.replace('placeholder="email@teste.com" value="teste@x.com"',
              'placeholder="seu@email.com"')
if c != antes:
    p.write_text(c, encoding='utf-8')
    print('  OK check.html: e-mail de teste removido do valor')
else:
    print('  !! check.html: ancora nao encontrada')

# ------------------------------------------------------------------ 4
HANDLER = (
    NL +
    '<script>' + NL +
    '/* <a href="#"> acionados por JS: Enter funciona nativamente, Espaco nao. */' + NL +
    "document.addEventListener('keydown', function (e) {" + NL +
    "  if (e.key !== ' ' && e.code !== 'Space') return;" + NL +
    '  var el = e.target;' + NL +
    "  if (el && el.getAttribute && el.getAttribute('role') === 'button' && el.tagName === 'A') {" + NL +
    '    e.preventDefault();' + NL +
    '    el.click();' + NL +
    '  }' + NL +
    '});' + NL +
    '</script>' + NL
)

n_links = 0
for p in sorted(SITE.glob('dashboard-auxfarmacia*.html')):
    c = p.read_text(encoding='utf-8')
    antes = c

    # adiciona role="button" aos <a href="#"> que tem onclick
    def add_role(m):
        tag = m.group(0)
        if 'role=' in tag:
            return tag
        return tag.replace('<a href="#"', '<a href="#" role="button"', 1)

    c, qtd = re.subn(r'<a href="#"[^>]*>', add_role, c)
    n_links += qtd

    if 'role="button"' in c and 'e.code !== ' not in c:
        c = c.replace('</body>', HANDLER + '</body>', 1)

    if c != antes:
        p.write_text(c, encoding='utf-8')
        print('  OK ' + p.name + ' (' + str(qtd) + ' link(s))')

print(NL + '  ' + str(n_links) + ' link(s) com role="button"')
sys.exit(0)
