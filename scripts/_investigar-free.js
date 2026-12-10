const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const SITE = path.resolve(__dirname, '..', 'site');

function extrair(c, nome) {
  const i = c.indexOf('const ' + nome + ' = [');
  if (i < 0) return null;
  const p = c.indexOf('[', i);
  let d = 0, s = null, e = false;
  for (let k = p; k < c.length; k++) {
    const ch = c[k];
    if (e) { e = false; continue; }
    if (s) { if (ch === '\\') { e = true; continue; } if (ch === s) s = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { s = ch; continue; }
    if ('[{('.includes(ch)) d++;
    else if (']})'.includes(ch)) { d--; if (d === 0) return c.slice(p, k + 1); }
  }
  return null;
}

const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const arr = new Function('return ' + extrair(c, 'meds'))();

console.log('=== BUILD FREE ===');
console.log('  meds:', arr.length);
const ids = arr.map((m) => m.id);
const dup = [...new Set(ids.filter((x, n) => ids.indexOf(x) !== n))];
console.log('  ids duplicados:', dup.length);
if (dup.length) console.log('    ' + dup.slice(0, 20).join(', '));
const semReg = arr.filter((m) => !Array.isArray(m.regimens) || !m.regimens.length).map((m) => m.id);
console.log('  sem regimens:', semReg.length ? semReg.slice(0, 12).join(', ') : 'nenhum');
console.log('  classes:', [...new Set(arr.map((m) => m.classe))].length);
console.log('  tem MEDS_DROGARIA?', /MEDS_DROGARIAs*=/.test(c));

// compara com o master
const cm = fs.readFileSync(SITE + '/dashboard-auxfarmacia.html', 'utf8');
const base = new Function('return ' + extrair(cm, 'meds'))();
const idsBase = new Set(base.map((m) => m.id));
const extras = arr.filter((m) => !idsBase.has(m.id)).map((m) => m.id);
console.log('  meds que o FREE tem e o master nao:', extras.length);
console.log('    ' + extras.slice(0, 20).join(', '));
const faltam = base.filter((m) => !new Set(ids).has(m.id)).map((m) => m.id);
console.log('  meds que o master tem e o FREE nao:', faltam.length ? faltam.join(', ') : 'nenhum');

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = new Map();
  p.on('pageerror', (e) => { const k = String(e.message).slice(0, 120); errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(4000);
  const total = [...errs.values()].reduce((a, x) => a + x, 0);
  console.log('\n=== erros de JS na carga do FREE: ' + total + ' ===');
  [...errs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, v]) => console.log('  x' + v + '  ' + k));
  await b.close();
})();
