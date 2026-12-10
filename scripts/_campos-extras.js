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
console.log('=== campos faltantes nos ' + extras.length + ' medicamentos extras ===');
const campos = ['id', 'nome', 'classe', 'subclasse', 'indicacoes', 'conc', 'status', 'diferencial', 'alertas', 'regimens', 'fontes'];
campos.forEach((k) => {
  const faltam = extras.filter((m) => m[k] === undefined || m[k] === null || (Array.isArray(m[k]) && !m[k].length));
  if (faltam.length) console.log('  ' + k + ': ' + faltam.length + ' sem -> ' + faltam.map((m) => m.id).slice(0, 8).join(', '));
});
console.log('\n=== base (61) para comparacao ===');
campos.forEach((k) => {
  const faltam = base.filter((m) => m[k] === undefined || m[k] === null || (Array.isArray(m[k]) && !m[k].length));
  if (faltam.length) console.log('  ' + k + ': ' + faltam.length + ' sem -> ' + faltam.map((m) => m.id).slice(0, 8).join(', '));
});
