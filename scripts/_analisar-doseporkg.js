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
const extras = [];
for (const n of ['MEDS_TOPICOS', 'MEDS_DERMICOS', 'MEDS_DROGARIA']) {
  const lit = extrair(c, n);
  if (lit) extras.push(...new Function('return ' + lit)());
}

console.log('=== shapes de dosePorKg ===');
const shapes = {};
extras.forEach((m) => (m.regimens || []).forEach((r) => {
  const d = r.dosePorKg;
  const k = d ? Object.keys(d).sort().join(',') : '(sem dosePorKg)';
  shapes[k] = (shapes[k] || 0) + 1;
}));
Object.entries(shapes).forEach(([k, v]) => console.log('  ' + k + '  x' + v));

console.log('\n=== unidades em dosePorKg.unit ===');
const units = {};
extras.forEach((m) => (m.regimens || []).forEach((r) => {
  const u = r.dosePorKg && r.dosePorKg.unit;
  units[u || '(sem)'] = (units[u || '(sem)'] || 0) + 1;
}));
Object.entries(units).forEach(([k, v]) => console.log('  ' + k + '  x' + v));

console.log('\n=== status dos extras ===');
const st = {};
extras.forEach((m) => { st[m.status || '(sem)'] = (st[m.status || '(sem)'] || 0) + 1; });
Object.entries(st).forEach(([k, v]) => console.log('  ' + k + '  x' + v));

console.log('\n=== concentracao.unidade ===');
const cu = {};
extras.forEach((m) => { const u = m.concentracao && m.concentracao.unidade; cu[u || '(sem)'] = (cu[u || '(sem)'] || 0) + 1; });
Object.entries(cu).forEach(([k, v]) => console.log('  ' + k + '  x' + v));

console.log('\n=== chaves de regimen nos extras ===');
const rk = {};
extras.forEach((m) => (m.regimens || []).forEach((r) => Object.keys(r).forEach((k) => { rk[k] = (rk[k] || 0) + 1; })));
Object.entries(rk).forEach(([k, v]) => console.log('  ' + k + ': ' + v));

console.log('\n=== exemplos de cada shape ===');
const vistos = new Set();
extras.forEach((m) => (m.regimens || []).forEach((r) => {
  const d = r.dosePorKg;
  const k = d ? Object.keys(d).sort().join(',') : 'sem';
  if (vistos.has(k)) return;
  vistos.add(k);
  console.log('  [' + k + '] ' + m.id + ': ' + JSON.stringify(r).slice(0, 260));
}));
