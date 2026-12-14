const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const B = String.fromCharCode(92);
const NL = String.fromCharCode(10);
const Q = String.fromCharCode(39);

const free = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const pro = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

const RX_ARR = new RegExp('const' + B + 's+([A-Z][A-Z0-9_]{2,})' + B + 's*=', 'g');
const arr = (c) => new Set([...c.matchAll(RX_ARR)].map((m) => m[1]));
const soFree = [...arr(free)].filter((n) => !arr(pro).has(n)).sort();

console.log('=== o PRO referencia algum array que so existe no FREE? ===');
let algum = false;
soFree.forEach((n) => {
  const rx = new RegExp('(?<![A-Za-z0-9_$.])' + n + '(?![A-Za-z0-9_$])', 'g');
  const usos = (pro.match(rx) || []).length;
  if (usos > 0) { console.log('  ' + n.padEnd(24) + ' usado ' + usos + 'x no PRO'); algum = true; }
});
if (!algum) console.log('  nenhum ✅');

console.log(NL + '=== funcoes que o PRO chama (typeof === function) mas nao tem ===');
const RX_CH = new RegExp('typeof' + B + 's+([A-Za-z_$][' + B + 'w$]*)' + B + 's*===?' + B + 's*' + Q + 'function' + Q, 'g');
const chamadas = [...new Set([...pro.matchAll(RX_CH)].map((m) => m[1]))];
const RX_FN = new RegExp('function' + B + 's+([A-Za-z_$][' + B + 'w$]*)' + B + 's*' + B + '(', 'g');
const fnPro = new Set([...pro.matchAll(RX_FN)].map((m) => m[1]));
const fnFree = new Set([...free.matchAll(RX_FN)].map((m) => m[1]));
let n = 0;
chamadas.forEach((f) => {
  if (!fnPro.has(f) && fnFree.has(f)) { console.log('  ' + f.padEnd(26) + ' existe no FREE -> portar'); n++; }
});
if (!n) console.log('  nenhuma');
console.log(NL + '  total de chamadas guardadas no PRO: ' + chamadas.length);
