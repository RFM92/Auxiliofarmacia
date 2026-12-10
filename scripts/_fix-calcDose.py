#!/usr/bin/env python3
"""
FREE: calcDose quebrava com os 36 medicamentos de schema antigo
(regimens sem min/max/unidade -> reg.unidade.includes lanca TypeError),
o que impedia a aba de Posologia de renderizar.

Degrada com aviso em vez de lancar excecao.
"""
from pathlib import Path
import sys

p = Path(__file__).resolve().parent.parent / 'site' / 'dashboard-auxfarmacia-FREE.html'
c = p.read_text(encoding='utf-8')

ANTIGO = """    function calcDose(med, reg, peso, meses) {
      const warnings = [];
      if (!Number.isFinite(peso) || peso <= 0) return { erro: "Informe um peso válido." };"""

NOVO = """    function calcDose(med, reg, peso, meses) {
      const warnings = [];
      if (!Number.isFinite(peso) || peso <= 0) return { erro: "Informe um peso válido." };

      // Esquemas de schema antigo (dosePorKg/concentracao) nao tem min/max/unidade.
      // Sem eles nao ha calculo possivel: degrada com aviso em vez de lancar
      // excecao e deixar a aba de Posologia vazia.
      if (reg.tipo !== "local" && reg.tipo !== "volumeKg" &&
          (typeof reg.min !== "number" || typeof reg.max !== "number" || !reg.unidade)) {
        return {
          modo: "sem-calculo",
          warnings: ["Este esquema está em formato de dados antigo e não tem faixa numérica calculável. Consulte a bula e o protocolo local."],
          formula: [],
          doseLabel: "Consultar a bula",
          volumeLabel: "-",
          gotasLabel: "-",
          dailyLabel: "-",
          courseLabel: "-",
          doseMin: null,
          doseMax: null
        };
      }
"""

if ANTIGO not in c:
    print('  !! ancora do calcDose nao encontrada')
    sys.exit(1)

c = c.replace(ANTIGO, NOVO, 1)

# doseToVolume: aceita tambem o campo legado 'concentracao'
c = c.replace(
    """    function doseToVolume(med, dose) {
      if (!med.conc || !med.conc.valor || dose === null || dose === undefined) return null;
      return dose / med.conc.valor;
    }""",
    """    function doseToVolume(med, dose) {
      if (dose === null || dose === undefined) return null;
      // schema atual: med.conc.valor | schema antigo: med.concentracao
      const v = (med.conc && med.conc.valor) ? med.conc.valor
              : (typeof med.concentracao === 'number' ? med.concentracao : null);
      if (!v) return null;
      return dose / v;
    }""")

p.write_text(c, encoding='utf-8')
print('  OK FREE: calcDose degrada com aviso + doseToVolume aceita schema antigo')
