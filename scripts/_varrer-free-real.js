const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = new Map();
  p.on('pageerror', (e) => { const k = String(e.message).slice(0, 100); errs.set(k, (errs.get(k) || 0) + 1); });
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);

  const ids = await p.evaluate(() => (window.meds || []).map((m) => m.id));
  console.log('varrendo ' + ids.length + ' medicamentos com interacao real...');

  for (const id of ids) {
    await p.selectOption('#medSelect', id).catch(() => {});
    await p.waitForTimeout(120);
  }
  await p.fill('#peso', '20');
  await p.fill('#idade', '5');
  await p.waitForTimeout(500);

  const total = [...errs.values()].reduce((a, x) => a + x, 0);
  console.log('\n=== erros de JS: ' + total + ' ===');
  [...errs.entries()].sort((a, c) => c[1] - a[1]).slice(0, 6).forEach(([k, v]) => console.log('  x' + v + '  ' + k));

  const fim = await p.evaluate(() => ({
    locked: document.querySelectorAll('.med-list-item-locked').length,
    cards: document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length,
    tabPosologia: (document.getElementById('tabPosologia') || { innerText: '' }).innerText.length,
  }));
  console.log('\n  estado final: ' + JSON.stringify(fim));
  await b.close();
})();
