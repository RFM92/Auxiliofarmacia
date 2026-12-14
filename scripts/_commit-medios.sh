#!/bin/bash
cd /workspace/repo_github
git add -A
git commit -q -F - <<'MSG'
fix: itens medios da auditoria

- index.html: o aviso agora reforca explicitamente consultar o medico ou
  o farmaceutico (antes dizia apenas "profissional de saude")
- admin.html: banner visivel quando o painel entra em modo demonstracao
  (as tabelas mostravam usuarios, pagamentos e logs de 2024 ficticios
  sem nenhum aviso na tela)
- check.html: campo de e-mail nao vem mais preenchido com teste@x.com
- dashboards: 61 links href="#" acionados por JS ganharam role="button"
  e handler da tecla Espaco (Enter ja funcionava nativamente)
MSG
git log --oneline -1
