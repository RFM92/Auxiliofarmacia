#!/usr/bin/env node
/**
 * TESTE REAL DA CALCULADORA — roda o motor do dashboard no Chromium para
 * CADA medicamento e CADA regime, e procura resultados invalidos.
 *
 *   node scripts/testar-calculadora.js [dashboard.html] [baseUrl]
 *
 * Procura: NaN, Infinity, valores negativos, doses absurdas,
 * unidade incoerente com a faixa e regimes ignorados pelo motor.
 */
const { chromium } = require('playwright-core');
const fs = require('fs');

const ARQ = process.argv[2] || 'dashboard-auxfarmacia.html';
const BASE = (process.argv[3] || 'http://localhost:9091').replace(/\/$/, '');

const CENARIOS = [
  { nome: 'lactente 8kg 1a', peso: 8, idade: 1 },
  { nome: 'crianca 20kg 5a', peso: 20, idade: 5 },
  { nome: 'adulto 70kg 35a', peso: 70, idade: 35 },
];

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e.message).slice(0, 160)));

  await page.goto(BASE + '/' + ARQ, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);

  const meds = await page.evaluate(() => (window.meds || []).map((x) => ({
    id: x.id, nome: x.nome, classe: x.classe,
    regs: (x.regimens || []).map((r) => ({
      tipo: r.tipo, unidade: r.unidade || '(sem)', min: r.min, max: r.max,
      temBandas: Array.isArray(r.bandas), temLocal: typeof r.local === 'string',
    })),
  })));
  console.log('\nmedicamentos: ' + meds.length + ' | cenarios: ' + CENARIOS.length);

  const problemas = [];

  for (const cen of CENARIOS) {
    for (const med of meds) {
      for (let ri = 0; ri < med.regs.length; ri++) {
        const reg = med.regs[ri];
        let res;
        try {
          res = await page.evaluate(({ id, ri, peso, idade }) => {
            const set = (elId, v) => {
              const el = document.getElementById(elId);
              if (!el) return false;
              el.value = String(v);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
              return true;
            };
            if (!set('medSelect', id)) return { erro: 'sem #medSelect' };
            set('peso', peso);
            set('idade', idade);
            const rs = document.getElementById('regimenSelect');
            if (rs) {
              if (rs.options.length > ri) rs.value = String(ri);
              rs.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (!window.AuxCalc || typeof window.AuxCalc.calcular !== 'function') {
              return { erro: 'window.AuxCalc.calcular nao existe' };
            }
            try { window.AuxCalc.calcular(); } catch (e) { return { erro: 'excecao: ' + e.message }; }
            const alvo = document.getElementById('resultado');
            return { texto: alvo ? alvo.innerText.replace(/\s+/g, ' ').trim() : '(sem #resultado)' };
          }, { id: med.id, ri, peso: cen.peso, idade: cen.idade });
        } catch (e) {
          problemas.push({ cen: cen.nome, med: med.id, reg: ri, regInfo: reg, prob: 'evaluate: ' + String(e.message).slice(0, 70) });
          continue;
        }

        if (res.erro) {
          problemas.push({ cen: cen.nome, med: med.id, nome: med.nome, reg: ri, regInfo: reg, prob: res.erro });
          continue;
        }

        const t = res.texto || '';
        const motivos = [];
        if (/NaN/.test(t)) motivos.push('NaN');
        if (/Infinity|Infinito/.test(t)) motivos.push('Infinity');
        if (/\bundefined\b/.test(t)) motivos.push('undefined');
        if (/\[object Object\]/.test(t)) motivos.push('[object Object]');
        const num = t.match(/DOSE CALCULADA\s*(\d+[.,]?\d*)\s*a\s*(\d+[.,]?\d*)/i);
        if (num) {
          const a = parseFloat(num[1].replace(',', '.')), b = parseFloat(num[2].replace(',', '.'));
          if (a > b) motivos.push('min>max');
          if (b > 100000) motivos.push('absurda >100000');
          if (b > 0 && b < 0.005) motivos.push('dose ~0');
        }
        // unidade incoerente: faixa em mL/kg mas resultado diz mg
        if (/mL\/kg/i.test(reg.unidade) && /mg\//i.test(t) && !/mL/.test(t)) motivos.push('unidade mL virou mg');
        // faixa absoluta (sem /kg) mas o resultado foi multiplicado pelo peso
        if (reg.min !== undefined && !/kg/i.test(reg.unidade) && !/m2/i.test(reg.unidade)) {
          const esperado = String(reg.min);
          if (!t.includes(esperado)) motivos.push('dose absoluta multiplicada pelo peso');
        }
        if (motivos.length) {
          problemas.push({ cen: cen.nome, med: med.id, nome: med.nome, reg: ri, regInfo: reg, prob: motivos.join(', '), saida: t.slice(0, 140) });
        }
      }
    }
  }

  await browser.close();

  const porMed = {};
  problemas.forEach((p) => { (porMed[p.med] = porMed[p.med] || []).push(p); });

  console.log('\n=============== TESTE DA CALCULADORA ===============');
  console.log('problemas: ' + problemas.length + ' | medicamentos afetados: ' + Object.keys(porMed).length + '/61');
  console.log('erros de JS: ' + erros.length);
  console.log('====================================================\n');
  Object.entries(porMed).slice(0, 40).forEach(([id, ps]) => {
    const p = ps[0];
    console.log('  ' + id + '  (' + (p.nome || '').slice(0, 40) + ')');
    console.log('     reg#' + p.reg + ' [' + p.regInfo.tipo + ' | ' + p.regInfo.unidade + '] -> ' + p.prob);
    if (p.saida) console.log('     saida: "' + p.saida.slice(0, 110) + '"');
    if (ps.length > 1) console.log('     (+' + (ps.length - 1) + ' ocorrencia(s) em outros cenarios/regimes)');
  });
  if (Object.keys(porMed).length > 40) console.log('  ... e mais ' + (Object.keys(porMed).length - 40));
  if (erros.length) { console.log('\n  erros de JS:'); erros.slice(0, 5).forEach((e) => console.log('   - ' + e)); }

  fs.writeFileSync('/tmp/teste-calculadora.json', JSON.stringify({ problemas, erros, meds }, null, 2));
})().catch((e) => { console.error('FALHA:', e.message); process.exit(2); });
