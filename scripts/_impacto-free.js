const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 90)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);

  const antes = await p.evaluate(() => ({
    tabPosologia: !!document.getElementById('tabPosologia'),
    tabEducacao: !!document.getElementById('tabEducacao'),
    tabComparacao: !!document.getElementById('tabComparacao'),
    locked: document.querySelectorAll('.med-list-item-locked').length,
    cards: document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length,
    tabPosologiaHTML: (document.getElementById('tabPosologia') || {}).innerHTML ? (document.getElementById('tabPosologia').innerHTML.length) : 0,
  }));
  console.log('ANTES de trocar de medicamento:');
  console.log('  ' + JSON.stringify(antes));

  // troca de medicamento (como o usuario faria)
  await p.evaluate(() => {
    const s = document.getElementById('medSelect');
    s.value = 'amoxicilina-250';
    s.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await p.waitForTimeout(1500);

  const depois = await p.evaluate(() => ({
    tabPosologia: !!document.getElementById('tabPosologia'),
    tabEducacao: !!document.getElementById('tabEducacao'),
    tabComparacao: !!document.getElementById('tabComparacao'),
    locked: document.querySelectorAll('.med-list-item-locked').length,
    cards: document.querySelectorAll('.med-card[data-id], .med-item[data-id]').length,
    tabPosologiaHTML: (document.getElementById('tabPosologia') || {}).innerHTML ? (document.getElementById('tabPosologia').innerHTML.length) : 0,
  }));
  console.log('\nDEPOIS de trocar de medicamento:');
  console.log('  ' + JSON.stringify(depois));
  console.log('\n  erros de JS: ' + errs.length);
  errs.slice(0, 3).forEach((e) => console.log('   - ' + e));

  // o paywall ainda bloqueia?
  const bloqueados = await p.evaluate(() => document.querySelectorAll('.med-list-item-locked').length);
  console.log('\n  itens bloqueados depois da troca: ' + bloqueados + (bloqueados === 0 ? '  ❌ PAYWALL PERDIDO' : '  ✅'));
  await b.close();
})();
