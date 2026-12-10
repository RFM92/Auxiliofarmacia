const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 110)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);

  const abas = ['tabPosologia', 'tabEducacao', 'tabComparacao', 'tabPueri', 'tabFluxos', 'tabVisual', 'tabInteracoes', 'tabCasos', 'tabConta'];
  const rel = async (rot) => {
    const r = await p.evaluate((ids) => ids.map((i) => {
      const el = document.getElementById(i);
      if (!el) return i + ': AUSENTE';
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      return i + ': ' + (t.length ? t.length + ' chars' : 'VAZIO');
    }), abas);
    console.log(rot);
    r.forEach((x) => console.log('   ' + x));
  };

  await rel('=== no carregamento ===');
  await p.selectOption('#medSelect', 'amoxicilina-250');
  await p.waitForTimeout(900);
  await p.fill('#peso', '20');
  await p.waitForTimeout(700);
  await rel('\n=== depois de selecionar medicamento e digitar peso ===');

  console.log('\n  erros: ' + errs.length);
  [...new Set(errs)].slice(0, 4).forEach((e) => console.log('   - ' + e));
  await b.close();
})();
