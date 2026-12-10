const fs = require('fs');
const path = require('path');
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
const base = new Function('return ' + extrair(c, 'meds'))();
const extras = [];
for (const n of ['MEDS_TOPICOS', 'MEDS_DERMICOS', 'MEDS_DROGARIA']) {
  const lit = extrair(c, n);
  if (lit) extras.push(...new Function('return ' + lit)());
}

console.log('=== SCHEMA: base vs extras ===');
const chavesBase = new Set(); const chavesRegBase = new Set();
base.forEach((m) => { Object.keys(m).forEach((k) => chavesBase.add(k)); (m.regimens || []).forEach((r) => Object.keys(r).forEach((k) => chavesRegBase.add(k))); });
const chavesExt = new Set(); const chavesRegExt = new Set();
extras.forEach((m) => { Object.keys(m).forEach((k) => chavesExt.add(k)); (m.regimens || []).forEach((r) => Object.keys(r).forEach((k) => chavesRegExt.add(k))); });

console.log('  med — so na base: ' + [...chavesBase].filter((k) => !chavesExt.has(k)).join(', '));
console.log('  med — so nos extras: ' + [...chavesExt].filter((k) => !chavesBase.has(k)).join(', '));
console.log('  regimen — so na base: ' + [...chavesRegBase].filter((k) => !chavesRegExt.has(k)).join(', '));
console.log('  regimen — so nos extras: ' + [...chavesRegExt].filter((k) => !chavesRegBase.has(k)).join(', '));

console.log('\n=== exemplo de regimen da base ===');
console.log('  ' + JSON.stringify(base[0].regimens[0]));
console.log('\n=== exemplo de regimen dos extras (sinvastatina) ===');
const sinv = extras.find((m) => m.id === 'sinvastatina');
console.log('  ' + JSON.stringify(sinv.regimens[0]));
console.log('\n=== conc / concentracao ===');
console.log('  base: ' + JSON.stringify(base[0].conc));
console.log('  extra: ' + JSON.stringify(sinv.concentracao));

console.log('\n=== o master tem calcDose? ===');
const cm = fs.readFileSync(SITE + '/dashboard-auxfarmacia.html', 'utf8');
console.log('  master tem calcDose: ' + /function calcDose/.test(cm));
console.log('  FREE tem calcDose: ' + /function calcDose/.test(c));
console.log('  master tem renderPosologia: ' + /function renderPosologia/.test(cm));
