const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const c = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

const NOMES = ['PEWS', 'PELOD', 'Parkland', 'Dengue', 'Anion Gap', 'IMC', 'Clearance',
  'QTc', 'Glasgow', 'APGAR', 'NEWS', 'CURB-65', 'Wells', 'Bicarbonato',
  'Osmolaridade', 'Gotejamento', 'Furosemida', 'Superfície', 'Mosteller'];

console.log('=== mencoes a calculadoras ===');
NOMES.forEach((n) => {
  const qtd = c.split(n).length - 1;
  if (qtd) console.log('  ' + n + ': ' + qtd);
});

console.log('\n=== abas do dashboard ===');
const tabs = [...new Set([...c.matchAll(/data-tab="(tab[A-Za-z]+)"/g)].map((m) => m[1]))];
console.log('  ' + tabs.join(', '));

console.log('\n=== conteudo da aba de calculadoras clinicas ===');
const i = c.indexOf('id="tabClinicas"');
if (i > -1) {
  const bloco = c.slice(i, i + 5000).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  console.log('  ' + bloco.slice(0, 700));
} else {
  console.log('  sem id="tabClinicas"');
}

console.log('\n=== inputs numericos que parecem calculadoras ===');
const inputs = [...new Set([...c.matchAll(/id="([a-zA-Z]*[Cc]alc[a-zA-Z0-9_]*)"/g)].map((m) => m[1]))];
console.log('  ' + (inputs.length ? inputs.join(', ') : 'nenhum'));

console.log('\n=== cards/secoes com "Calculadora" no titulo ===');
const tits = [...c.matchAll(/>([^<]{0,60}[Cc]alculadora[^<]{0,60})</g)].map((m) => m[1].trim());
[...new Set(tits)].slice(0, 12).forEach((t) => console.log('  - ' + t));
