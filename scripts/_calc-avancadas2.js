const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');

const i = c.indexOf('const CALC_AVANCADAS');
console.log('CALC_AVANCADAS existe: ' + (i > -1));
if (i > -1) {
  // conta as chaves de primeiro nivel
  const bloco = c.slice(i, i + 30000);
  const chaves = [...bloco.matchAll(/^s{2,4}([a-zA-Z_][w]*):s*{/gm)].map((m) => m[1]);
  console.log('  calculadoras definidas: ' + chaves.length);
  console.log('  ' + chaves.slice(0, 20).join(', '));
  const nomes = [...bloco.matchAll(/nome:s*'([^']+)'/g)].map((m) => m[1]);
  console.log('  nomes: ' + [...new Set(nomes)].slice(0, 20).join(' | '));
}

// onde o container das calculadoras deveria estar?
['tabClinicas', 'tabAvancadas'].forEach((id) => {
  const j = c.indexOf('id="' + id + '"');
  console.log('\n  id="' + id + '" no HTML estatico: ' + (j > -1 ? 'sim (char ' + j + ')' : 'NAO'));
  if (j > -1) console.log('    ' + c.slice(j - 60, j + 120).replace(/s+/g, ' '));
});
