const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['dashboard-auxfarmacia-PRO.html', 'dashboard-auxfarmacia-FREE.html', 'dashboard-auxfarmacia.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const ids = {};
      document.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
      return Object.entries(ids).filter(([, n]) => n > 1).map(([k, n]) => k + ' x' + n);
    });
    console.log('  ' + f + ': ' + (r.length ? r.join(', ') : 'nenhum duplicado') + ' | erros=' + errs.length);
    await p.close();
  }
  await b.close();
})();
