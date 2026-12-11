const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 80)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia-PRO.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3000);
  const total = await p.evaluate(() => (window.meds || []).length);
  console.log('  medicamentos no PRO: ' + total);
  for (const id of ['sinvastatina', 'cetirizina', 'tobramicina_colirio', 'amoxicilina-250', 'paracetamol-200']) {
    const o = await p.evaluate((id) => {
      const set = (i, v) => { const e = document.getElementById(i); if (!e) return; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      set('medSelect', id); set('peso', 20); set('idade', 5);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      let exc = null;
      try { window.AuxCalc.calcular(); } catch (e) { exc = e.message; }
      const el = document.getElementById('resultado');
      const t = el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
      const m = t.match(/(DOSE CALCULADA|ORIENTAÇÃO DE USO|DOSE PARA ESTA FAIXA|ESQUEMA DE 5 DIAS)[\s\S]{0,110}/i);
      return { exc, txt: m ? m[0] : t.slice(0, 110) };
    }, id);
    console.log('  ' + id + ': ' + (o.exc ? 'EXCECAO ' + o.exc : o.txt));
  }
  console.log('  erros: ' + errs.length);
  await b.close();
})();
