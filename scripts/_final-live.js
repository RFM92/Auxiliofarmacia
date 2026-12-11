const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const U = 'https://auxilio-farmacia.pages.dev';
  let ok = 0, fail = 0;
  const check = (c, n, extra) => { c ? ok++ : fail++; console.log('  ' + (c ? 'OK ' : '!! ') + n + (extra ? '  ' + extra : '')); };

  for (const [f, plano] of [['dashboard-auxfarmacia-PRO.html', 'PRO'], ['dashboard-auxfarmacia-FREE.html', 'FREE']]) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
    await p.goto(U + '/' + f, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(3500);
    const r = await p.evaluate(() => {
      const m = window.meds || [];
      return {
        meds: m.length, classes: [...new Set(m.map((x) => x.classe))].length,
        locked: document.querySelectorAll('.med-list-item-locked').length,
        cards: document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length,
      };
    });
    console.log('--- ' + plano + ' ---');
    check(r.meds === 97, '97 medicamentos', 'meds=' + r.meds);
    check(r.classes === 20, '20 classes', 'classes=' + r.classes);
    check(r.locked === (plano === 'FREE' ? 12 : 0), 'paywall ' + plano, 'bloqueados=' + r.locked);
    check(errs.length === 0, 'sem erros de JS', errs[0] || '');
    await p.close();
  }

  // calculadora no ar
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
  await p.goto(U + '/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3000);
  for (const [id, peso, idade, esperado] of [['vitamina-d-200ui', 20, 5, '400 a 1000'], ['sinvastatina', 20, 5, '10 a 40'], ['amoxicilina-250', 20, 5, '500 a 1000']]) {
    const o = await p.evaluate(({ id, peso, idade }) => {
      const set = (i, v) => { const e = document.getElementById(i); if (!e) return; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      set('medSelect', id); set('peso', peso); set('idade', idade);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      try { window.AuxCalc.calcular(); } catch (e) { return 'EXCECAO ' + e.message; }
      const el = document.getElementById('resultado');
      const t = el ? el.innerText.replace(/\s+/g, ' ') : '';
      const m = t.match(/DOSE CALCULADA\s*([^\n]{0,50})/i);
      return m ? m[1].trim() : t.slice(0, 50);
    }, { id, peso, idade });
    check(o.indexOf(esperado) !== -1, id + ' -> ' + esperado, 'obtido: ' + o.slice(0, 45));
  }
  check(errs.length === 0, 'calculadora sem erros', errs[0] || '');
  await b.close();
  console.log('\n  ' + ok + ' ok / ' + fail + ' problema(s)');
})();
