const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const stacks = new Map();
  const culpados = [];
  p.on('pageerror', (e) => {
    const st = (e.stack || '').split('\n').slice(0, 3).join(' | ').replace(/\s+/g, ' ');
    stacks.set(st, (stacks.get(st) || 0) + 1);
  });
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);

  const ids = await p.evaluate(() => (window.meds || []).map((m) => m.id));
  for (const id of ids) {
    const antes = [...stacks.values()].reduce((a, x) => a + x, 0);
    await p.selectOption('#medSelect', id).catch(() => {});
    await p.waitForTimeout(110);
    const depois = [...stacks.values()].reduce((a, x) => a + x, 0);
    if (depois > antes) culpados.push(id);
  }

  console.log('=== medicamentos que causam erro (' + culpados.length + ') ===');
  console.log('  ' + culpados.join(', '));
  console.log('\n=== stacks ===');
  [...stacks.entries()].slice(0, 4).forEach(([k, v]) => console.log('  x' + v + '  ' + k.slice(0, 400)));

  // dados dos culpados
  const dados = await p.evaluate((ids) => ids.slice(0, 6).map((id) => {
    const m = (window.meds || []).find((x) => x.id === id);
    return { id, classe: m.classe, subclasse: m.subclasse, indicacoes: Array.isArray(m.indicacoes) ? m.indicacoes.length : String(m.indicacoes), chaves: Object.keys(m).join(',') };
  }), culpados);
  console.log('\n=== dados dos primeiros culpados ===');
  dados.forEach((d) => console.log('  ' + JSON.stringify(d)));
  await b.close();
})();
