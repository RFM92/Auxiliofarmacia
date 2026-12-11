const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  for (const f of ['dashboard-auxfarmacia.html', 'dashboard-auxfarmacia-PRO.html', 'dashboard-auxfarmacia-FREE.html']) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
    await p.goto('http://localhost:9091/' + f, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(3500);
    const r = await p.evaluate(() => {
      const m = window.meds || [];
      const classes = [...new Set(m.map((x) => x.classe))];
      const sub = [...new Set(m.map((x) => x.subclasse).filter(Boolean))];
      const semReg = m.filter((x) => !Array.isArray(x.regimens) || !x.regimens.length).map((x) => x.id);
      const semConc = m.filter((x) => !x.conc || typeof x.conc.valor !== 'number').map((x) => x.id);
      return {
        total: m.length, classes: classes.length, subclasses: sub.length,
        locked: document.querySelectorAll('.med-list-item-locked').length,
        cards: document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length,
        semReg, semConc,
      };
    });
    console.log('  ' + f);
    console.log('     meds=' + r.total + ' | classes=' + r.classes + ' | subclasses=' + r.subclasses +
      ' | bloqueados=' + r.locked + ' | cards=' + r.cards + ' | erros=' + errs.length);
    if (r.semReg.length) console.log('     sem regimens: ' + r.semReg.join(', '));
    if (r.semConc.length) console.log('     sem conc: ' + r.semConc.join(', '));
    await p.close();
  }
  await b.close();
})();
