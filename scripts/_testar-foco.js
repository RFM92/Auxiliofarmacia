const { chromium } = require('playwright-core');
const BASE = (process.argv[2] || 'http://localhost:9091').replace(/\/$/, '');
const ARQ = process.argv[3] || 'dashboard-auxfarmacia.html';

const CASOS = [
  ['vitamina-d-200ui', 20, 5],
  ['vitamina-d-200ui', 70, 35],
  ['lactulose', 20, 5],
  ['sro', 20, 5],
  ['tmp-smx', 20, 5],
  ['albendazol-40', 20, 5],
  ['nistatina-100k', 20, 5],
  ['azitromicina-200', 20, 5],
  ['amoxicilina-250', 20, 5],
  ['paracetamol-200', 20, 5],
];

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
  await p.goto(BASE + '/' + ARQ, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(2500);

  for (const [id, peso, idade] of CASOS) {
    const out = await p.evaluate(({ id, peso, idade }) => {
      const set = (elId, v) => {
        const el = document.getElementById(elId);
        if (!el) return;
        el.value = String(v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      set('medSelect', id); set('peso', peso); set('idade', idade);
      const rs = document.getElementById('regimenSelect');
      if (rs && rs.options.length) { rs.value = '0'; rs.dispatchEvent(new Event('change', { bubbles: true })); }
      let exc = null;
      try { window.AuxCalc.calcular(); } catch (e) { exc = e.message; }
      const el = document.getElementById('resultado');
      const t = el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
      const m = t.match(/DOSE CALCULADA\s*([\s\S]{0,90})/i);
      const med = (window.meds || []).find((x) => x.id === id);
      const reg = med && med.regimens && med.regimens[0];
      return {
        id, peso, idade,
        faixa: reg ? (reg.min + '-' + reg.max + ' ' + (reg.unidade || '(sem)')) : '?',
        tipo: reg ? reg.tipo : '?',
        dose: m ? m[1].trim() : (exc ? 'EXCECAO: ' + exc : '(sem resultado)'),
      };
    }, { id, peso, idade });
    console.log('  ' + out.id + '  [' + out.tipo + ']  faixa=' + out.faixa);
    console.log('     peso ' + out.peso + 'kg -> ' + out.dose.slice(0, 95));
  }
  console.log('\n  erros de JS: ' + (errs.length ? errs.join(' | ') : 'nenhum'));
  await b.close();
})();
