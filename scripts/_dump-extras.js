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

console.log('=== MEDICAMENTO EXTRA COMPLETO (sinvastatina) ===');
console.log(JSON.stringify(extras.find((m) => m.id === 'sinvastatina'), null, 2).slice(0, 2200));

console.log('\n=== MEDICAMENTO BASE COMPLETO (paracetamol) ===');
console.log(JSON.stringify(base.find((m) => m.id === 'paracetamol-200'), null, 2).slice(0, 1600));

console.log('\n=== TODOS OS REGIMENS DOS EXTRAS (unidades/tipos) ===');
extras.forEach((m) => {
  (m.regimens || []).forEach((r, i) => {
    console.log('  ' + m.id + ' reg#' + i + ': ' + JSON.stringify(r).slice(0, 230));
  });
});

console.log('\n=== concentracao dos extras ===');
extras.forEach((m) => console.log('  ' + m.id + ': ' + JSON.stringify(m.concentracao)));

console.log('\n=== idadeMin/idadeMax ===');
extras.forEach((m) => console.log('  ' + m.id + ': min=' + m.idadeMin + ' max=' + m.idadeMax));
