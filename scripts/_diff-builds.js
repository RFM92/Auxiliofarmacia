const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');

const free = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const pro = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

const funcs = (c) => new Set([...c.matchAll(/functions+([A-Za-z_$][w$]*)s*(/g)].map((m) => m[1]));
const arrays = (c) => new Set([...c.matchAll(/consts+([A-Z][A-Z0-9_]{3,})s*=/g)].map((m) => m[1]));

const ff = funcs(free), fp = funcs(pro);
const soFree = [...ff].filter((x) => !fp.has(x)).sort();
const soPro = [...fp].filter((x) => !ff.has(x)).sort();

console.log('=== funcoes so no FREE: ' + soFree.length + ' ===');
console.log('  ' + soFree.slice(0, 60).join(', '));
console.log('\n=== funcoes so no PRO: ' + soPro.length + ' ===');
console.log('  ' + soPro.slice(0, 30).join(', '));

const af = arrays(free), ap = arrays(pro);
console.log('\n=== arrays de dados so no FREE ===');
console.log('  ' + [...af].filter((x) => !ap.has(x)).sort().join(', '));
console.log('=== arrays de dados so no PRO ===');
console.log('  ' + [...ap].filter((x) => !af.has(x)).sort().join(', '));

console.log('\n  tamanho: FREE=' + Math.round(free.length / 1024) + ' KB | PRO=' + Math.round(pro.length / 1024) +
  ' KB | delta=' + Math.round((free.length - pro.length) / 1024) + ' KB');

// blocos de codigo do FREE ausentes no PRO
const blocos = ['CALCULADORAS', 'PUERICULTURA', 'FLUXOGRAMAS', 'INTERACOES', 'CASOS_CLINICOS', 'COMPARADOR'];
console.log('\n=== marcadores de secao ===');
blocos.forEach((b) => {
  const nf = (free.match(new RegExp(b, 'g')) || []).length;
  const np = (pro.match(new RegExp(b, 'g')) || []).length;
  console.log('  ' + b.padEnd(18) + ' FREE=' + nf + '  PRO=' + np);
});
