const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['dashboard-auxfarmacia.html', 'dashboard-auxfarmacia-PRO.html', 'dashboard-auxfarmacia-FREE.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 80)));
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({
      fn: typeof window.switchSettingsTab === 'function',
      apiBase: (window.AUXF_CONFIG && window.AUXF_CONFIG.apiBase) || '(sem config)',
    }));
    console.log('  ' + f);
    console.log('     switchSettingsTab global: ' + (r.fn ? 'SIM' : 'NAO') + ' | erros JS: ' + errs.length);
    await p.close();
  }
  await b.close();
})();
