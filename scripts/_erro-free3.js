const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 150) + ' || ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3500);
  console.log('erros: ' + errs.length);
  errs.slice(0, 3).forEach((e) => console.log('  ' + e));
  await b.close();
})();
