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

console.log('=== CLASSES REAIS ===');
const cl = [...new Set(arr.map((m) => m.classe))].sort();
console.log('  distintas: ' + cl.length);
cl.forEach((x) => console.log('   - ' + x));
const sc = [...new Set(arr.map((m) => m.subclasse).filter(Boolean))];
console.log('  subclasses distintas: ' + sc.length);

console.log('\n=== MEDICAMENTOS SEM CONCENTRACAO ===');
arr.filter((m) => !m.conc || typeof m.conc.valor !== 'number').forEach((m) => {
  console.log('   ' + m.id + ' | ' + m.nome + ' | classe=' + m.classe);
  console.log('     regimens: ' + JSON.stringify(m.regimens).slice(0, 220));
});

console.log('\n=== REGIMENS: tipos/unidades ===');
const tipos = {}, unidades = {};
arr.forEach((m) => (m.regimens || []).forEach((r) => {
  tipos[r.tipo || '(sem)'] = (tipos[r.tipo || '(sem)'] || 0) + 1;
  unidades[r.unidade || '(sem)'] = (unidades[r.unidade || '(sem)'] || 0) + 1;
}));
console.log('  tipos:', JSON.stringify(tipos));
console.log('  unidades:', JSON.stringify(unidades));

console.log('\n=== STATUS ===');
const st = {};
arr.forEach((m) => { st[m.status || '(sem)'] = (st[m.status || '(sem)'] || 0) + 1; });
console.log('  ', JSON.stringify(st));

console.log('\n=== PRO (bloqueados no FREE) ===');
const PRO = ['Antibióticos', 'Controlados', 'Psicotrópicos', 'Benzodiazepínicos', 'Opióides', 'Estimulantes'];
const pro = arr.filter((m) => PRO.includes(m.classe));
console.log('  por classe Pro: ' + pro.length);
pro.forEach((m) => console.log('   - ' + m.id + ' (' + m.classe + ')'));

console.log('\n=== CAMPOS PRESENTES ===');
const campos = {};
arr.forEach((m) => Object.keys(m).forEach((k) => { campos[k] = (campos[k] || 0) + 1; }));
Object.entries(campos).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('   ' + k + ': ' + v + '/' + arr.length));
