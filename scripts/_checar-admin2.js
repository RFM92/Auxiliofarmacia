const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext()).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 80)));
  await p.goto('http://localhost:9091/admin.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => ({
    refresh: typeof window.refreshAudit === 'function',
    csv: typeof window.exportAuditCSV === 'function',
    base: typeof window.AUXF_API_BASE === 'function' ? window.AUXF_API_BASE() : '(sem)',
  }));
  console.log('  refreshAudit=' + r.refresh + ' | exportAuditCSV=' + r.csv + ' | base=' + r.base + ' | erros=' + errs.length);
  await b.close();
})();
