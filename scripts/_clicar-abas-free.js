const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 90)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(4000);

  const botoes = await p.evaluate(() =>
    [...document.querySelectorAll('.tab-btn[data-tab]')].map((x) => ({
      tab: x.getAttribute('data-tab'), texto: (x.innerText || '').trim().slice(0, 26),
    })));

  console.log('=== clicar em cada aba e medir o conteudo ===');
  for (const bt of botoes) {
    await p.evaluate((tab) => {
      const el = document.querySelector('.tab-btn[data-tab="' + tab + '"]');
      if (el) el.click();
    }, bt.tab);
    await p.waitForTimeout(700);
    const r = await p.evaluate((tab) => {
      const el = document.getElementById(tab);
      if (!el) return { estado: 'SEM ALVO' };
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const vis = getComputedStyle(el).display !== 'none';
      return { txt: txt.length, vis, amostra: txt.slice(0, 70) };
    }, bt.tab);
    if (r.estado) { console.log('  ' + bt.texto.padEnd(28) + ' -> ' + r.estado); continue; }
    console.log('  ' + bt.texto.padEnd(28) + ' -> ' + String(r.txt).padStart(6) + ' chars' + (r.vis ? ' (visivel)' : ' (oculta)'));
    if (r.txt) console.log('        "' + r.amostra + '"');
  }
  console.log('\n  erros de JS: ' + (errs.length ? [...new Set(errs)].slice(0, 3).join(' | ') : 'nenhum'));
  await b.close();
})();
