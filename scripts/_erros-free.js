const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = new Map();
  p.on('pageerror', (e) => { const k = String(e.message).slice(0, 130); errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3000);

  // percorre os medicamentos como o teste da calculadora faz
  const meds = await p.evaluate(() => (window.meds || []).map((m) => ({ id: m.id, n: (m.regimens || []).length })));
  for (const m of meds) {
    await p.evaluate(({ id }) => {
      const set = (i, v) => { const e = document.getElementById(i); if (!e) return; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      set('medSelect', id); set('peso', 20); set('idade', 5);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      try { window.AuxCalc.calcular(); } catch (e) { /* capturado pelo pageerror */ }
    }, { id: m.id });
  }
  await p.waitForTimeout(800);

  const total = [...errs.values()].reduce((a, x) => a + x, 0);
  console.log('=== erros de JS percorrendo os ' + meds.length + ' medicamentos do FREE: ' + total + ' ===');
  [...errs.entries()].sort((a, c) => c[1] - a[1]).slice(0, 8).forEach(([k, v]) => console.log('  x' + v + '  ' + k));
  await b.close();
})();
