const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);

  console.log('=== interacao REAL do usuario ===');

  // 1) seleciona um medicamento pelo select
  await p.selectOption('#medSelect', 'amoxicilina-250');
  await p.waitForTimeout(800);
  console.log('  apos selecionar medicamento: erros=' + errs.length);

  // 2) digita o peso (como o usuario)
  await p.fill('#peso', '20');
  await p.waitForTimeout(800);
  console.log('  apos digitar peso: erros=' + errs.length);

  // 3) digita a idade
  await p.fill('#idade', '5');
  await p.waitForTimeout(800);
  console.log('  apos digitar idade: erros=' + errs.length);

  // 4) troca o esquema
  const temReg = await p.evaluate(() => {
    const rs = document.getElementById('regimenSelect');
    return rs ? rs.options.length : 0;
  });
  console.log('  opcoes de esquema: ' + temReg);
  if (temReg > 1) {
    await p.selectOption('#regimenSelect', { index: 1 });
    await p.waitForTimeout(800);
    console.log('  apos trocar esquema: erros=' + errs.length);
  }

  // 5) clica em Calcular
  const btn = await p.$('#calcularBtn');
  if (btn) { await btn.click(); await p.waitForTimeout(900); console.log('  apos clicar Calcular: erros=' + errs.length); }

  const estado = await p.evaluate(() => ({
    locked: document.querySelectorAll('.med-list-item-locked').length,
    tabPosologia: (document.getElementById('tabPosologia') || {}).innerHTML ? document.getElementById('tabPosologia').innerHTML.length : 0,
    resultado: (document.getElementById('resultado') || {}).innerText ? document.getElementById('resultado').innerText.replace(/\s+/g, ' ').slice(0, 90) : '(vazio)',
  }));
  console.log('\n  estado final: ' + JSON.stringify(estado));
  console.log('\n  erros capturados (' + errs.length + '):');
  [...new Set(errs)].slice(0, 5).forEach((e) => console.log('   - ' + e));
  await b.close();
})();
