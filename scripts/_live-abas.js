const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const U = 'https://auxilio-farmacia.pages.dev';
  for (const f of ['dashboard-auxfarmacia-FREE.html', 'dashboard-auxfarmacia-PRO.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
    await p.goto(U + '/' + f, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(4000);
    const r = await p.evaluate(() => {
      const ids = ['tabPosologia','tabEducacao','tabComparacao','tabClinicas','tabPueri','tabFluxos',
        'tabAvancadas','tabComparador','tabCasos','tabInteracoes','tabVisual','tabTabCursos','tabTabPrescricao'];
      const vazias = [], ausentes = [], ok = [];
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) { ausentes.push(id); return; }
        const t = (el.textContent || '').replace(/s+/g, ' ').trim();
        if (t.length < 50) vazias.push(id); else ok.push(id);
      });
      return { ok: ok.length, vazias, ausentes, meds: (window.meds || []).length };
    });
    console.log('--- ' + f + ' ---');
    console.log('  meds=' + r.meds + ' | abas com conteudo=' + r.ok + '/13 | vazias=' + r.vazias.length + ' | ausentes=' + r.ausentes.length + ' | erros=' + errs.length);
    if (r.vazias.length) console.log('  vazias: ' + r.vazias.join(', '));
    await p.close();
  }
  await b.close();
})();
