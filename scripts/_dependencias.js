const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const B = String.fromCharCode(92);
const NL = String.fromCharCode(10);

const free = fs.readFileSync(SITE + '/dashboard-auxfarmacia-FREE.html', 'utf8');
const pro = fs.readFileSync(SITE + '/dashboard-auxfarmacia-PRO.html', 'utf8');

const RX_FN = new RegExp('function' + B + 's+([A-Za-z_$][' + B + 'w$]*)' + B + 's*' + B + '(', 'g');
const RX_ARR = new RegExp('const' + B + 's+([A-Z][A-Z0-9_]{2,})' + B + 's*=', 'g');
const RX_CONST = new RegExp('(?:const|let|var)' + B + 's+([a-zA-Z_$][' + B + 'w$]*)' + B + 's*=', 'g');

const nomes = (c, rx) => new Set([...c.matchAll(rx)].map((m) => m[1]));

const fF = nomes(free, RX_FN), fP = nomes(pro, RX_FN);
const aF = nomes(free, RX_ARR), aP = nomes(pro, RX_ARR);
const cF = nomes(free, RX_CONST), cP = nomes(pro, RX_CONST);

const faltamFn = [...fF].filter((n) => !fP.has(n));
const faltamArr = [...aF].filter((n) => !aP.has(n));

// extrai o corpo de uma funcao (balanceamento de chaves)
function corpoFuncao(c, nome) {
  const i = c.search(new RegExp('function' + B + 's+' + nome + B + 's*' + B + '('));
  if (i < 0) return null;
  const abre = c.indexOf('{', i);
  let d = 0, s = null, e = false;
  for (let k = abre; k < c.length; k++) {
    const ch = c[k];
    if (e) { e = false; continue; }
    if (s) { if (ch === B) { e = true; continue; } if (ch === s) s = null; continue; }
    if (ch === "'" || ch === '"' || ch === String.fromCharCode(96)) { s = ch; continue; }
    if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return c.slice(i, k + 1); }
  }
  return null;
}

function corpoArray(c, nome) {
  const i = c.search(new RegExp('const' + B + 's+' + nome + B + 's*='));
  if (i < 0) return null;
  const abre = c.indexOf('[', i);
  if (abre < 0) return null;
  let d = 0, s = null, e = false;
  for (let k = abre; k < c.length; k++) {
    const ch = c[k];
    if (e) { e = false; continue; }
    if (s) { if (ch === B) { e = true; continue; } if (ch === s) s = null; continue; }
    if (ch === "'" || ch === '"' || ch === String.fromCharCode(96)) { s = ch; continue; }
    if (ch === '[' || ch === '{' || ch === '(') d++;
    else if (ch === ']' || ch === '}' || ch === ')') { d--; if (d === 0) return c.slice(i, k + 1) + ';'; }
  }
  return null;
}

// extrai tudo e procura dependencias nao atendidas
const blocos = [];
faltamFn.forEach((n) => { const b = corpoFuncao(free, n); if (b) blocos.push({ tipo: 'fn', nome: n, codigo: b }); });
faltamArr.forEach((n) => { const b = corpoArray(free, n); if (b) blocos.push({ tipo: 'arr', nome: n, codigo: b }); });

console.log('blocos extraidos: ' + blocos.length + ' (fn ' + faltamFn.length + ', arr ' + faltamArr.length + ')');
const semCodigo = [...faltamFn, ...faltamArr].filter((n) => !blocos.some((b) => b.nome === n));
if (semCodigo.length) console.log('  sem codigo extraido: ' + semCodigo.join(', '));

// dependencias: identificadores usados nos blocos que nao existem no PRO nem nos blocos
const fornecidos = new Set([...faltamFn, ...faltamArr]);
const tudoPro = new Set([...fP, ...aP, ...cP]);
const RX_ID = new RegExp('(?<![.' + B + 'w$])([a-zA-Z_$][' + B + 'w$]{2,})(?![(' + B + 'w$])', 'g');
const deps = new Map();
blocos.forEach((b) => {
  for (const m of b.codigo.matchAll(RX_ID)) {
    const id = m[1];
    if (fornecidos.has(id) || tudoPro.has(id)) continue;
    if (['true', 'false', 'null', 'undefined', 'this', 'window', 'document', 'Math', 'JSON', 'Object',
      'Array', 'String', 'Number', 'Boolean', 'Date', 'RegExp', 'Promise', 'Set', 'Map', 'console',
      'localStorage', 'sessionStorage', 'navigator', 'location', 'fetch', 'setTimeout', 'setInterval',
      'clearTimeout', 'alert', 'confirm', 'prompt', 'event', 'return', 'const', 'let', 'var', 'function',
      'new', 'typeof', 'instanceof', 'else', 'for', 'while', 'if', 'break', 'continue', 'try', 'catch',
      'finally', 'throw', 'case', 'switch', 'default', 'class', 'extends', 'super', 'import', 'export',
      'async', 'await', 'of', 'in', 'do', 'void', 'delete', 'with', 'yield', 'static', 'get', 'set'].includes(id)) continue;
    deps.set(id, (deps.get(id) || 0) + 1);
  }
});

const faltando = [...deps.entries()].sort((a, b) => b[1] - a[1]);
console.log(NL + '=== identificadores usados que NAO existem no PRO nem nos blocos ===');
if (!faltando.length) console.log('  nenhum ✅');
faltando.slice(0, 40).forEach(([id, n]) => console.log('  ' + id.padEnd(28) + ' x' + n));
