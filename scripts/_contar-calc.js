const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-FREE.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3500);

  const r = await p.evaluate(() => {
    const out = {};
    ['tabClinicas', 'tabAvancadas'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) { out[id] = 'AUSENTE'; return; }
      const inputs = el.querySelectorAll('input').length;
      const botoes = el.querySelectorAll('button').length;
      const titulos = [...el.querySelectorAll('h3, h4, .calc-title, strong')].map((x) => x.innerText.trim()).filter((t) => t.length > 2 && t.length < 60);
      out[id] = { inputs, botoes, titulos: [...new Set(titulos)].slice(0, 20) };
    });
    // CALC_AVANCADAS
    out.definidas = (typeof CALC_AVANCADAS !== 'undefined') ? Object.keys(CALC_AVANCADAS).length : 'n/a';
    out.nomes = (typeof CALC_AVANCADAS !== 'undefined')
      ? Object.values(CALC_AVANCADAS).map((c) => c.nome || c.titulo || '?')
      : [];
    return out;
  });

  console.log('=== calculadoras clinicas ===');
  console.log('  ' + JSON.stringify(r.tabClinicas, null, 1).slice(0, 500));
  console.log('\n=== calculadoras avancadas ===');
  console.log('  ' + JSON.stringify(r.tabAvancadas, null, 1).slice(0, 600));
  console.log('\n  CALC_AVANCADAS definidas: ' + r.definidas);
  if (r.nomes.length) console.log('  nomes: ' + r.nomes.join(' | '));
  await b.close();
})();
