const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const B = String.fromCharCode(92);

const free = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const pro = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

const RX_FN = new RegExp('function' + B + 's+([A-Za-z_$][' + B + 'w$]*)' + B + 's*' + B + '(', 'g');
const RX_ARR = new RegExp('const' + B + 's+([A-Z][A-Z0-9_]{2,})' + B + 's*=', 'g');

const fns = (c) => {
  const m = new Map();
  for (const x of c.matchAll(RX_FN)) {
    if (!m.has(x[1])) m.set(x[1], c.slice(0, x.index).split(String.fromCharCode(10)).length);
  }
  return m;
};

const ff = fns(free), fp = fns(pro);
const faltam = [...ff].filter(([n]) => !fp.has(n)).sort((a, b) => a[1] - b[1]);

console.log('=== funcoes ausentes no PRO, por linha no FREE ===');
faltam.forEach(([n, l]) => console.log('  ' + String(l).padStart(6) + '  ' + n));

const linhas = faltam.map(([, l]) => l);
console.log(String.fromCharCode(10) + '  total: ' + faltam.length);
console.log('  primeira: ' + Math.min(...linhas) + ' | ultima: ' + Math.max(...linhas));

const faixas = [];
let ini = null, ant = null;
linhas.forEach((l) => {
  if (ini === null) { ini = l; ant = l; return; }
  if (l - ant > 60) { faixas.push([ini, ant]); ini = l; }
  ant = l;
});
if (ini !== null) faixas.push([ini, ant]);
console.log(String.fromCharCode(10) + '=== faixas (saltos > 60 linhas) ===');
faixas.forEach(([a, b]) => console.log('  linhas ' + a + '-' + b + '  (' + (b - a + 1) + ' linhas)'));

const arr = (c) => new Set([...c.matchAll(RX_ARR)].map((m) => m[1]));
const af = arr(free), ap = arr(pro);
const soFree = [...af].filter((x) => !ap.has(x)).sort();
console.log(String.fromCharCode(10) + '=== arrays de dados so no FREE (' + soFree.length + ') ===');
soFree.forEach((n) => {
  const i = free.indexOf('const ' + n + ' =');
  const linha = free.slice(0, i).split(String.fromCharCode(10)).length;
  console.log('  ' + String(linha).padStart(6) + '  ' + n);
});
