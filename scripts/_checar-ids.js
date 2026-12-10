const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['dashboard-auxfarmacia-FREE.html', 'dashboard-auxfarmacia.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      const ids = ['tabPosologia', 'tabEducacao', 'tabComparacao', 'tabClinicas', 'tabPueri', 'tabFluxos', 'tabVisual', 'tabInteracoes', 'tabCasos', 'tabAvancadas', 'tabConta', 'tabCursos'];
      const out = {};
      ids.forEach((i) => { out[i] = !!document.getElementById(i); });
      return out;
    });
    console.log('=== ' + f + ' ===');
    Object.entries(r).forEach(([k, v]) => console.log('   ' + (v ? 'OK  ' : 'FALTA') + ' ' + k));
    await p.close();
  }
  await b.close();
})();
