const fs = require('fs');
const path = require('path');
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
const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia.html', 'utf8');
const arr = new Function('return ' + extrair(c, 'meds'))();

console.log('=== REGIMES SEM min/max (provavel NaN na calculadora) ===');
let n = 0;
arr.forEach((m) => {
  (m.regimens || []).forEach((r, i) => {
    if (typeof r.min !== 'number' || typeof r.max !== 'number') {
      n++;
      console.log('  ' + m.id + ' reg#' + i + '  tipo=' + r.tipo + '  unidade=' + (r.unidade || '(sem)'));
      console.log('     chaves: ' + Object.keys(r).join(', '));
    }
  });
});
console.log('  total: ' + n);

console.log('\n=== REGIMES POR TIPO (com exemplo de unidade) ===');
const porTipo = {};
arr.forEach((m) => (m.regimens || []).forEach((r) => {
  const k = r.tipo + ' | ' + (r.unidade || '(sem)');
  porTipo[k] = (porTipo[k] || 0) + 1;
}));
Object.entries(porTipo).sort().forEach(([k, v]) => console.log('  ' + k + '  x' + v));

console.log('\n=== REGIMES tipo idade / pesoFaixa / fixo / local / volumeKg (detalhe) ===');
arr.forEach((m) => (m.regimens || []).forEach((r, i) => {
  if (['idade', 'pesoFaixa', 'fixo', 'local', 'volumeKg', 'azitro5'].includes(r.tipo)) {
    console.log('  ' + m.id + ' reg#' + i + ' [' + r.tipo + '] ' + JSON.stringify(r).slice(0, 260));
  }
}));
