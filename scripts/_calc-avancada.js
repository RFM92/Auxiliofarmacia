const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');

console.log('=== a funcao calcularAvancada existe e o que ela calcula? ===');
const i = c.indexOf('function calcularAvancada');
if (i > -1) {
  console.log('  ' + c.slice(i, i + 700).replace(/s+/g, ' ').slice(0, 600));
} else {
  console.log('  nao encontrada');
}

console.log('\n=== renderCalcAvancada / renderAvancadas ===');
['renderCalcAvancada', 'renderAvancadas', 'renderClinicas'].forEach((f) => {
  const j = c.indexOf('function ' + f);
  if (j > -1) {
    const alvo = c.slice(j, j + 400).match(/getElementById(['"]([^'"]+)['"])/);
    console.log('  ' + f + ': alvo=' + (alvo ? alvo[1] : '(sem getElementById no inicio)'));
  }
});

console.log('\n=== os elementos alvo existem no HTML? ===');
['tabClinicas', 'tabAvancadas', 'clinicasContent', 'avancadasContent'].forEach((id) => {
  const n = (c.match(new RegExp('id="' + id + '"', 'g')) || []).length;
  console.log('  id="' + id + '": ' + n + ' ocorrencia(s)');
});
