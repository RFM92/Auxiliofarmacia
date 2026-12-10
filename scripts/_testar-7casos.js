const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 90)));
  await p.goto('http://localhost:9091/dashboard-auxfarmacia.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(2500);

  const casos = [
    ['cetirizina-1', 5, 2], ['desloratadina-05', 5, 2], ['loratadina-1', 20, 5],
    ['oseltamivir-6', 20, 5], ['nitazoxanida-20', 5, 2], ['cloreto-sodio-nasal', 20, 5],
    ['permetrina-5', 20, 5], ['azitromicina-200', 20, 5],
  ];

  for (const [id, peso, idade] of casos) {
    const o = await p.evaluate(({ id, peso, idade }) => {
      const set = (i, v) => {
        const e = document.getElementById(i);
        if (!e) return;
        e.value = String(v);
        e.dispatchEvent(new Event('input', { bubbles: true }));
        e.dispatchEvent(new Event('change', { bubbles: true }));
      };
      set('medSelect', id); set('peso', peso); set('idade', idade);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      let exc = null;
      try { window.AuxCalc.calcular(); } catch (e) { exc = e.message; }
      const el = document.getElementById('resultado');
      const t = el ? el.innerText.replace(/\s+/g, ' ').trim() : '(vazio)';
      const m = t.match(/(DOSE CALCULADA|DOSE PARA ESTA FAIXA|ORIENTAÇÃO DE USO|ESQUEMA DE 5 DIAS)[\s\S]{0,150}/i);
      return { exc, t: m ? m[0] : t.slice(0, 170) };
    }, { id, peso, idade });
    console.log('  ' + id + '  (' + peso + 'kg, ' + idade + 'a)');
    console.log('     ' + (o.exc ? 'EXCECAO: ' + o.exc : o.t));
  }
  console.log('\n  erros de JS: ' + (errs.length ? errs.join(' | ') : 'nenhum'));
  await b.close();
})();
