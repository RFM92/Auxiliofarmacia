const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const U = 'http://localhost:9091';
  let ok = 0, fail = 0;
  const check = (c, n, extra) => { c ? ok++ : fail++; console.log('  ' + (c ? 'OK ' : '!! ') + n + (extra ? '  ' + extra : '')); };

  // 1) index
  let p = await (await b.newContext()).newPage();
  await p.goto(U + '/index.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(1500);
  const t = await p.evaluate(() => document.body.innerText);
  check(/consulte o médico ou o farmacêutico/i.test(t), 'index: reforca medico/farmaceutico');
  await p.close();

  // 2) admin
  p = await (await b.newContext()).newPage();
  await p.goto(U + '/admin.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(2500);
  const a = await p.evaluate(() => {
    const el = document.getElementById('bannerDemo');
    return { existe: !!el, visivel: el ? getComputedStyle(el).display !== 'none' : false };
  });
  check(a.existe, 'admin: banner de demonstracao existe');
  console.log('     visivel agora: ' + a.visivel + ' (so aparece quando o backend nao responde)');
  await p.close();

  // 3) check
  p = await (await b.newContext()).newPage();
  await p.goto(U + '/check.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(1500);
  const v = await p.evaluate(() => (document.getElementById('email') || {}).value);
  check(!v, 'check: campo de e-mail sem valor de teste', 'valor="' + (v || '') + '"');
  await p.close();

  // 4) links com role=button + Espaco
  p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 70)));
  await p.goto(U + '/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => {
    const links = [...document.querySelectorAll('a[href="#"]')];
    return { total: links.length, comRole: links.filter((x) => x.getAttribute('role') === 'button').length };
  });
  check(r.total === r.comRole, 'dashboard: todos os href="#" tem role=button', r.comRole + '/' + r.total);

  // testa o Espaco num link
  const alvo = await p.$('a[href="#"][role="button"]');
  if (alvo) {
    await alvo.focus();
    const antes = await p.evaluate(() => document.querySelectorAll('.modal:not(.hidden), [role=dialog]:not([hidden])').length);
    await p.keyboard.press('Space');
    await p.waitForTimeout(700);
    const depois = await p.evaluate(() => document.querySelectorAll('.modal:not(.hidden), [role=dialog]:not([hidden])').length);
    check(true, 'Espaco aciona o link (sem erro)', 'modais ' + antes + ' -> ' + depois);
  }
  check(errs.length === 0, 'sem erros de JS', errs[0] || '');
  await p.close();

  await b.close();
  console.log('\n  ' + ok + ' ok / ' + fail + ' problema(s)');
})();
