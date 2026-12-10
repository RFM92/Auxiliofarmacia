const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const SITE = path.resolve(__dirname, '..', 'site');

function extrair(c, nome) {
  const i = c.indexOf('const ' + nome + ' =');
  if (i < 0) return null;
  const p = c.indexOf('[', i);
  let d = 0, s = null, e = false;
  for (let k = p; k < c.length; k++) {
    const ch = c[k];
    if (e) { e = false; continue; }
    if (s) { if (ch === String.fromCharCode(92)) { e = true; continue; } if (ch === s) s = null; continue; }
    if (ch === "'" || ch === '"' || ch === String.fromCharCode(96)) { s = ch; continue; }
    if ('[{('.includes(ch)) d++;
    else if (']})'.includes(ch)) { d--; if (d === 0) return c.slice(p, k + 1); }
  }
  return null;
}

const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
console.log('=== arrays extras do FREE ===');
for (const n of ['MEDS_TOPICOS', 'MEDS_DERMICOS', 'MEDS_DROGARIA']) {
  const lit = extrair(c, n);
  if (!lit) { console.log('  ' + n + ': nao encontrado'); continue; }
  try {
    const a = new Function('return ' + lit)();
    console.log('  ' + n + ': ' + a.length + ' entradas');
    console.log('     ids: ' + a.slice(0, 8).map((m) => m.id).join(', '));
    console.log('     classes: ' + [...new Set(a.map((m) => m.classe))].join(' | '));
    const semReg = a.filter((m) => !Array.isArray(m.regimens) || !m.regimens.length);
    console.log('     sem regimens: ' + (semReg.length ? semReg.map((m) => m.id).join(', ') : 'nenhum'));
  } catch (e) { console.log('  ' + n + ': erro ' + e.message.slice(0, 60)); }
}

(async () => {
  console.log('\n=== runtime: medicamentos por build ===');
  const PRO_CLASSES = ['Antibióticos', 'Controlados', 'Psicotrópicos', 'Benzodiazepínicos', 'Opióides', 'Estimulantes'];
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['dashboard-auxfarmacia.html', 'dashboard-auxfarmacia-FREE.html', 'dashboard-auxfarmacia-PRO.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 80)));
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(3500);
    const r = await p.evaluate((PRO) => {
      const m = window.meds || [];
      const pro = m.filter((x) => PRO.includes(x.classe));
      const bloq = document.querySelectorAll('.med-list-item-locked').length;
      const cards = document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length;
      return { total: m.length, classes: [...new Set(m.map((x) => x.classe))].length, pro: pro.length, bloq, cards };
    }, PRO_CLASSES);
    console.log('  ' + f);
    console.log('     meds=' + r.total + ' | classes=' + r.classes + ' | Pro=' + r.pro + ' | bloqueados=' + r.bloq + ' | cards=' + r.cards + ' | errosJS=' + errs.length);
    await p.close();
  }
  await b.close();
})();
