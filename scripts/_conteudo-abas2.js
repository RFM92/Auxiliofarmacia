const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(4000);

  const abas = ['tabPosologia', 'tabEducacao', 'tabComparacao', 'tabClinicas', 'tabPueri',
    'tabFluxos', 'tabAvancadas', 'tabComparador', 'tabCasos', 'tabInteracoes', 'tabVisual',
    'tabTabCursos', 'tabTabPrescricao', 'tabConta'];

  console.log('=== abas: innerHTML (independe de visibilidade) ===');
  for (const id of abas) {
    const r = await p.evaluate((id) => {
      const el = document.getElementById(id);
      if (!el) return { estado: 'AUSENTE' };
      const html = el.innerHTML || '';
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      return {
        html: html.length, txt: txt.length,
        inputs: el.querySelectorAll('input, select, textarea').length,
        botoes: el.querySelectorAll('button').length,
        amostra: txt.slice(0, 80),
      };
    }, id);
    if (r.estado) { console.log('  ' + id.padEnd(20) + ' AUSENTE'); continue; }
    console.log('  ' + id.padEnd(20) + ' html=' + String(r.html).padStart(7) + ' txt=' + String(r.txt).padStart(6) +
      ' inputs=' + r.inputs + ' botoes=' + r.botoes);
    console.log('      "' + r.amostra + '"');
  }

  // os botoes de aba existem e quantos?
  const botoes = await p.evaluate(() => {
    return [...document.querySelectorAll('.tab-btn[data-tab]')].map((b) => ({
      tab: b.getAttribute('data-tab'), texto: (b.innerText || '').trim().slice(0, 28),
      existe: !!document.getElementById(b.getAttribute('data-tab')),
    }));
  });
  console.log('\n=== botoes de aba (' + botoes.length + ') ===');
  botoes.forEach((x) => console.log('  ' + (x.existe ? 'OK  ' : 'SEM ALVO') + ' ' + x.tab.padEnd(20) + ' "' + x.texto + '"'));
  await b.close();
})();
