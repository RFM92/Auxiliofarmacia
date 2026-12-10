const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 80)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => {
    const modais = document.querySelectorAll('#medDetailModal');
    const visiveis = [...modais].filter((m) => getComputedStyle(m).display !== 'none');
    return { total: modais.length, visiveis: visiveis.length };
  });
  console.log('  modais no DOM: ' + r.total + ' | visiveis: ' + r.visiveis + ' | erros=' + errs.length);
  // tenta abrir e fechar
  const abriu = await p.evaluate(() => {
    if (typeof window.showMedDetail !== 'function') return 'sem showMedDetail';
    const cards = document.querySelectorAll('.med-card[data-id]');
    if (!cards.length) return 'sem cards';
    cards[0].click();
    return 'clicou';
  });
  await p.waitForTimeout(700);
  const dep = await p.evaluate(() => {
    const modais = [...document.querySelectorAll('#medDetailModal')];
    return modais.map((m) => getComputedStyle(m).display);
  });
  console.log('  apos clicar num card (' + abriu + '): displays=' + JSON.stringify(dep));
  await b.close();
})();
