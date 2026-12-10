#!/usr/bin/env node
/**
 * Aplica o motor de calculo corrigido em todos os dashboards.
 *
 *   node scripts/aplicar-motor-novo.js
 *
 * O motor novo esta em scripts/_motor-novo.js e trata:
 *   - regimes por faixa (idade / peso) com 'bandas'
 *   - regimes locais (sem dose por peso)
 *   - doses absolutas (UI/dia, mg/dia, mg/dose) que antes eram
 *     multiplicadas pelo peso
 *   - unidade do resultado derivada da unidade da faixa
 *   - volume so quando a base da dose bate com a da concentracao
 *   - limite de dose por unidade (maxDose x maxDia)
 *   - BSA com altura real (campo novo)
 *   - esquema azitro5 (D1 e D2-D5 separados)
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const SITE = path.join(RAIZ, 'site');
const MOTOR = fs.readFileSync(path.join(__dirname, '_motor-novo.js'), 'utf8');

const DASHBOARDS = fs.readdirSync(SITE).filter((f) => /^dashboard-auxfarmacia.*\.html$/.test(f));

const INICIO = '  // Motor de calculo\n  function calcular() {';
const FIM = "    showCalcResult('✅', null, html);\n  }\n";

const CAMPO_ALTURA = '<label for="altura"><span>Altura (cm)</span><input id="altura" type="number" min="20" max="220" step="0.5" placeholder="só p/ mg/m²" inputmode="decimal"></label>';
const ANCORA_IDADE = '<label for="idade"><span>Idade (anos)</span><input id="idade" type="number" min="0" step="0.1" value="3" inputmode="decimal"></label>';

let ok = 0;
for (const f of DASHBOARDS) {
  const p = path.join(SITE, f);
  let c = fs.readFileSync(p, 'utf8');
  const antes = c;

  // 1) troca o motor
  const i = c.indexOf(INICIO);
  const j = c.indexOf(FIM, i);
  if (i < 0 || j < 0) {
    console.log('  ⚠️  ' + f + ': motor nao encontrado (inicio=' + (i >= 0) + ', fim=' + (j >= 0) + ')');
    continue;
  }
  c = c.slice(0, i) + MOTOR + c.slice(j + FIM.length);

  // 2) campo de altura
  if (!c.includes('id="altura"')) {
    if (c.includes(ANCORA_IDADE)) {
      c = c.replace(ANCORA_IDADE, ANCORA_IDADE + '\n          ' + CAMPO_ALTURA);
    } else {
      console.log('  ⚠️  ' + f + ': ancora do campo idade nao encontrada — altura NAO inserida');
    }
  }

  if (c !== antes) {
    fs.writeFileSync(p, c);
    ok++;
    console.log('  ✅ ' + f);
  } else {
    console.log('  =  ' + f + ' (sem mudanca)');
  }
}
console.log('\n' + ok + '/' + DASHBOARDS.length + ' dashboard(s) atualizado(s).');
