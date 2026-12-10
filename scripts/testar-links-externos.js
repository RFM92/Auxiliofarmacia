#!/usr/bin/env node
/**
 * Testa todos os links externos do site (com UA de navegador).
 *   node scripts/testar-links-externos.js
 */
const fs = require('fs');
const path = require('path');
const SITE = path.resolve(__dirname, '..', 'site');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const urls = new Set();
fs.readdirSync(SITE).filter((f) => f.endsWith('.html')).forEach((f) => {
  const c = fs.readFileSync(path.join(SITE, f), 'utf8');
  for (const m of c.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)) urls.add(m[1]);
});

(async () => {
  const lista = [...urls].sort();
  console.log('\nlinks externos unicos: ' + lista.length + '\n');
  const ruins = [];
  for (const u of lista) {
    let st = 0, err = '';
    try {
      const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      st = r.status;
    } catch (e) { st = -1; err = String(e.message).slice(0, 50); }
    if (st !== 200) ruins.push({ url: u, status: st, err });
    process.stdout.write('.');
  }
  console.log('\n');
  if (!ruins.length) console.log('  ✅ todos os links externos respondem 200');
  ruins.forEach((r) => console.log('  ⚠️  ' + String(r.status).padEnd(5) + r.url + (r.err ? '  (' + r.err + ')' : '')));
  fs.writeFileSync('/tmp/links-externos.json', JSON.stringify({ total: lista.length, ruins }, null, 2));
})();
