const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const NL = String.fromCharCode(10);

const free = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const pro = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

// identificadores de topo (estado, elementos, singletons) que o motor usa
const CANDIDATOS = ['estado', 'meds', 'pesoEl', 'idadeEl', 'alturaEl', 'medSelect', 'regimenSelect',
  'buscaEl', 'indicacaoFiltro', 'arredondaEl', 'activeMed', 'activeRegimen', 'fmt', 'fmtRange',
  'roundStep', 'capValue', 'durationAverage', 'idadeMeses', 'doseToVolume', 'calcDose',
  'regimenText', 'filteredMeds', 'renderAll', 'renderResult', 'initTabs', 'escapeHtml',
  'showToast', 'applyPaywall', 'expandirMedicamentos', 'planoPermite', 'LIMITES_PLANOS',
  'PLANOS', 'ORDEM_PLANOS', 'PROMO', 'SESSION_KEY', 'DB_KEY', 'CACHE'];

const temNoPro = (id) => {
  const B = String.fromCharCode(92);
  const rx = new RegExp('(?:const|let|var|function)' + B + 's+' + id + B + 'b');
  return rx.test(pro);
};
const temNoFree = (id) => {
  const B = String.fromCharCode(92);
  const rx = new RegExp('(?:const|let|var|function)' + B + 's+' + id + B + 'b');
  return rx.test(free);
};

console.log('=== dependencias do motor ===');
console.log('  ' + 'identificador'.padEnd(24) + 'FREE  PRO');
CANDIDATOS.forEach((id) => {
  const f = temNoFree(id), p = temNoPro(id);
  const marca = (f && !p) ? '  <-- FALTA NO PRO' : '';
  console.log('  ' + id.padEnd(24) + (f ? 'sim  ' : 'nao  ') + (p ? 'sim' : 'NAO') + marca);
});
