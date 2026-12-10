const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const stacks = new Map();
  p.on('pageerror', (e) => {
    const st = (e.stack || '').split('\n').slice(0, 4).join(' | ').replace(/\s+/g, ' ');
    stacks.set(st, (stacks.get(st) || 0) + 1);
  });
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3000);
  const meds = await p.evaluate(() => (window.meds || []).map((m) => m.id));
  for (const id of meds.slice(0, 12)) {
    await p.evaluate((id) => {
      const set = (i, v) => { const e = document.getElementById(i); if (!e) return; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      set('medSelect', id); set('peso', 20); set('idade', 5);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      try { window.AuxCalc.calcular(); } catch (e) {}
    }, id);
  }
  await p.waitForTimeout(600);
  console.log('=== stacks (primeiros 12 medicamentos) ===');
  [...stacks.entries()].slice(0, 6).forEach(([k, v]) => console.log('  x' + v + '  ' + k.slice(0, 420)));
  await b.close();
})();
