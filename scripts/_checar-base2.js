const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['admin.html', 'dashboard-auxfarmacia-PRO.html', 'dashboard-auxfarmacia-FREE.html', 'login.html', 'checkout.html']) {
    const p = await (await b.newContext()).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => ({
      cfg: (window.AUXF_CONFIG && window.AUXF_CONFIG.apiBase) || '(sem config)',
      helper: typeof window.auxfApiBase === 'function' ? window.auxfApiBase() : '(sem helper)',
    }));
    console.log('  ' + f);
    console.log('     config=' + r.cfg + ' | helper=' + r.helper + ' | erros=' + errs.length);
    await p.close();
  }
  await b.close();
})();
