const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(4000);

  const abas = ['tabPosologia', 'tabClinicas', 'tabPueri', 'tabFluxos', 'tabAvancadas',
    'tabComparador', 'tabCasos', 'tabInteracoes', 'tabVisual', 'tabEducacao', 'tabComparacao'];

  console.log('=== conteudo real das abas ===');
  for (const id of abas) {
    const r = await p.evaluate((id) => {
      const el = document.getElementById(id);
      if (!el) return { estado: 'AUSENTE' };
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      const inputs = el.querySelectorAll('input, select, textarea').length;
      const botoes = el.querySelectorAll('button').length;
      return { chars: t.length, inputs, botoes, amostra: t.slice(0, 90) };
    }, id);
    if (r.estado) { console.log('  ' + id + ': AUSENTE'); continue; }
    console.log('  ' + id + ': ' + r.chars + ' chars | ' + r.inputs + ' inputs | ' + r.botoes + ' botoes');
    console.log('      "' + r.amostra + '"');
  }

  // quantas calculadoras com inputs existem no dashboard inteiro?
  const total = await p.evaluate(() => {
    const secoes = [];
    document.querySelectorAll('input[type=number], input[type=text]').forEach((i) => {
      const sec = i.closest('[id]');
      if (sec) secoes.push(sec.id);
    });
    return { inputs: document.querySelectorAll('input').length, porSecao: [...new Set(secoes)].slice(0, 20) };
  });
  console.log('\n  inputs no dashboard: ' + total.inputs);
  console.log('  secoes com inputs: ' + total.porSecao.join(', '));
  await b.close();
})();
