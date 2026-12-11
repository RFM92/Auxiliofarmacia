#!/usr/bin/env node
/**
 * AUDITORIA DE CONTEUDO — dados, coerencia e qualidade textual.
 *
 *   node scripts/auditoria-conteudo.js [pasta-do-site]
 *
 * Cobre:
 *   1. base de medicamentos (contagem, campos, classes, doses, duplicatas)
 *   2. coerencia entre paginas (numeros, versao, marca, contato)
 *   3. aviso medico em todas as paginas
 *   4. residuos de encoding (mojibake) e placeholders
 *   5. datas desatualizadas / promessas quebradas
 *   6. links externos (ANVISA, YouTube) que nao resolvem
 *   7. conteudo duplicado entre paginas (copy-paste)
 */
const fs = require('fs');
const path = require('path');

const SITE = path.resolve(process.argv[2] || path.join(__dirname, '..', 'site'));
const RELATORIO = process.env.RELATORIO || '/tmp/auditoria-conteudo.json';

const achados = [];
const add = (sev, tipo, msg, extra) => achados.push(Object.assign({ sev, tipo, msg }, extra || {}));

function extrairArray(c, nome) {
  const i = c.indexOf('const ' + nome + ' = [');
  if (i < 0) return null;
  const p = c.indexOf('[', i);
  let depth = 0, inStr = null, esc = false;
  for (let k = p; k < c.length; k++) {
    const ch = c[k];
    if (esc) { esc = false; continue; }
    if (inStr) {
      if (ch === '\\') { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = ch; continue; }
    if (ch === '[' || ch === '{' || ch === '(') depth++;
    else if (ch === ']' || ch === '}' || ch === ')') {
      depth--;
      if (depth === 0) return c.slice(p, k + 1);
    }
  }
  return null;
}

function avaliar(lit) {
  try { return new Function('return ' + lit)(); } catch (e) { return { __erro: e.message }; }
}

const htmls = fs.readdirSync(SITE).filter((f) => f.endsWith('.html')).sort();
const textos = {};

// =================================================================
// 1) BASE DE MEDICAMENTOS
// =================================================================
const CLASSES_PERMITIDAS = new Set([
  'Antibióticos', 'Analgésicos', 'Anti-inflamatórios', 'Antialérgicos',
  'Gastrintestinal', 'Cardiovascular', 'Respiratório', 'Endócrino',
  'Controlados', 'Dermatológico', 'Neurológico', 'Psicotrópicos',
  'Benzodiazepínicos', 'Opióides', 'Estimulantes', 'Vitaminas',
  'Antiparasitários', 'Antifúngicos', 'Antivirais', 'Imunobiológicos',
]);

const medsPorArquivo = {};
for (const f of htmls) {
  if (!/dashboard/.test(f)) continue;
  const c = fs.readFileSync(path.join(SITE, f), 'utf8');
  const lit = extrairArray(c, 'meds');
  if (!lit) { add('ALTO', 'dados', f + ': array meds nao encontrado'); continue; }
  let arr = avaliar(lit);
  if (arr.__erro) { add('ALTO', 'dados', f + ': array meds nao avaliavel', { erro: arr.__erro.slice(0, 120) }); continue; }

  // o build concatena MEDS_DROGARIA em window.meds no runtime: contar tambem
  const litExtra = extrairArray(c, 'MEDS_DROGARIA');
  if (litExtra) {
    const extra = avaliar(litExtra);
    if (Array.isArray(extra)) {
      const jaTem = new Set(arr.map((m) => m.id));
      arr = arr.concat(extra.filter((m) => !jaTem.has(m.id)));
    }
  }
  medsPorArquivo[f] = arr;

  const ids = arr.map((m) => m.id);
  const dup = [...new Set(ids.filter((x, n) => ids.indexOf(x) !== n))];
  if (dup.length) add('CRITICO', 'dados', f + ': IDs de medicamento duplicados', { ids: dup });

  const semNome = arr.filter((m) => !m.nome || !m.nome.trim()).map((m) => m.id);
  if (semNome.length) add('CRITICO', 'dados', f + ': medicamento sem nome', { ids: semNome });

  const semClasse = arr.filter((m) => !m.classe).map((m) => m.id);
  if (semClasse.length) add('ALTO', 'dados', f + ': medicamento sem classe', { ids: semClasse });

  const semReg = arr.filter((m) => !Array.isArray(m.regimens) || !m.regimens.length).map((m) => m.id);
  if (semReg.length) add('CRITICO', 'dados', f + ': medicamento sem posologia (regimens)', { ids: semReg });

  const semAlerta = arr.filter((m) => !Array.isArray(m.alertas) || !m.alertas.length).map((m) => m.id);
  if (semAlerta.length) add('MEDIO', 'dados', f + ': medicamento sem alertas', { ids: semAlerta });

  const semConc = arr.filter((m) => !m.conc || typeof m.conc.valor !== 'number').map((m) => m.id);
  if (semConc.length) add('MEDIO', 'dados', f + ': medicamento sem concentracao', { ids: semConc });

  // dose: sanity
  const dosesEstranhas = [];
  arr.forEach((m) => {
    (m.regimens || []).forEach((r) => {
      if (typeof r.min === 'number' && typeof r.max === 'number') {
        if (r.min > r.max) dosesEstranhas.push(m.id + ' min>max (' + r.min + '>' + r.max + ')');
        if (r.min <= 0 || r.max <= 0) dosesEstranhas.push(m.id + ' dose <= 0');
        if (r.max > 5000 && /mg\/kg/i.test(r.unidade || '')) dosesEstranhas.push(m.id + ' dose absurda ' + r.max + ' ' + r.unidade);
      }
      if (typeof r.tomas === 'number' && r.tomas <= 0) dosesEstranhas.push(m.id + ' tomas <= 0');
      if (typeof r.maxDose === 'number' && r.maxDose <= 0) dosesEstranhas.push(m.id + ' maxDose <= 0');
    });
  });
  if (dosesEstranhas.length) add('CRITICO', 'dados', f + ': posologia inconsistente', { itens: dosesEstranhas.slice(0, 15) });

  const classes = [...new Set(arr.map((m) => m.classe))].sort();
  const foraDoPadrao = classes.filter((c) => !CLASSES_PERMITIDAS.has(c));
  if (foraDoPadrao.length) add('MEDIO', 'dados', f + ': classes fora da taxonomia', { classes: foraDoPadrao });
}

// coerencia da base entre os dashboards
const arquivosMed = Object.keys(medsPorArquivo);
if (arquivosMed.length > 1) {
  const base = medsPorArquivo[arquivosMed[0]];
  arquivosMed.slice(1).forEach((f) => {
    const a = medsPorArquivo[f];
    if (a.length !== base.length) {
      add('ALTO', 'dados', 'base de medicamentos diferente entre builds', {
        a: arquivosMed[0] + ' = ' + base.length, b: f + ' = ' + a.length,
      });
    }
    const idsA = new Set(base.map((m) => m.id));
    const faltando = a.filter((m) => !idsA.has(m.id)).map((m) => m.id);
    if (faltando.length) add('ALTO', 'dados', f + ': medicamentos diferentes de ' + arquivosMed[0], { ids: faltando.slice(0, 12) });
  });
}

// =================================================================
// 2) COERENCIA ENTRE PAGINAS
// =================================================================
const NUMEROS = [
  { rx: /(\d+)\s+medicamentos/gi, esperado: 61, nome: 'medicamentos' },
  { rx: /(\d+)\s+classes\s+terap[êe]uticas/gi, esperado: 10, nome: 'classes' },
  { rx: /(\d+)\s+calculadoras/gi, esperado: 9, nome: 'calculadoras' },
  { rx: /(\d+)\s+v[íi]deos/gi, esperado: 11, nome: 'videos' },
];
const contagemRealMeds = arquivosMed.length ? medsPorArquivo[arquivosMed[0]].length : null;

for (const f of htmls) {
  const c = fs.readFileSync(path.join(SITE, f), 'utf8');
  const texto = c.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  textos[f] = texto;

  NUMEROS.forEach((n) => {
    const ms = [...texto.matchAll(n.rx)];
    ms.forEach((m) => {
      const v = parseInt(m[1], 10);
      if (n.nome === 'medicamentos' && contagemRealMeds && v !== contagemRealMeds && v < 200) {
        add('ALTO', 'numeros', f + ': diz "' + v + ' medicamentos" mas a base tem ' + contagemRealMeds, { trecho: m[0] });
      } else if (n.nome !== 'medicamentos' && v !== n.esperado && v < 100) {
        add('MEDIO', 'numeros', f + ': numero possivelmente errado', { trecho: m[0], esperado: n.esperado });
      }
    });
  });

  // versao
  const versoes = [...c.matchAll(/v?20\d\d\.\d{2}(?:\.\d+)?/g)].map((m) => m[0].replace(/^v/, ''));
  const vUnicas = [...new Set(versoes)];
  if (vUnicas.length > 1) add('BAIXO', 'versao', f + ': versoes diferentes na mesma pagina', { versoes: vUnicas });

  // marca
  const marcas = [...new Set([...c.matchAll(/Aux[íi]lio\s+Farm[áa]cia|PedDose|Auxilio\s+Farmacia/gi)].map((m) => m[0].toLowerCase()))];
  if (marcas.some((m) => /peddose/.test(m))) add('ALTO', 'marca', f + ': marca antiga PedDose ainda presente');

  // contato
  const emails = [...new Set([...c.matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/g)].map((m) => m[0].toLowerCase()))];
  const dominios = [...new Set(emails.map((e) => e.split('@')[1]))];
  const suspeitos = dominios.filter((d) => /exemplo|example|teste|test|localhost|seudominio|seu-dominio/.test(d));
  if (suspeitos.length) add('MEDIO', 'contato', f + ': e-mail com dominio de exemplo', { dominios: suspeitos });

  // aviso medico
  const temAviso = /n[ãa]o\s+(faz|realiza)\s+(recomenda|indic)/i.test(texto)
    || /apoio\s+[àa]\s+posologia/i.test(texto)
    || /n[ãa]o\s+substitui/i.test(texto)
    || /uso\s+educacional|educacional|informativo/i.test(texto);
  if (!temAviso) add('ALTO', 'aviso', f + ': SEM aviso medico/educacional no texto visivel');

  const temConsultar = /consulte\s+(o\s+)?(m[ée]dico|farmac[êe]utico)/i.test(texto) || /m[ée]dico\s+ou\s+farmac[êe]utico/i.test(texto);
  if (!temConsultar) add('MEDIO', 'aviso', f + ': nao reforca consultar medico/farmaceutico');

  // encoding
  const mojibake = [...new Set([...c.matchAll(/[\u00c3][\u0080-\u00bf]|[\u00e2][\u0080-\u0099][\u0080-\u0099]/g)].map((m) => m[0]))];
  if (mojibake.length) add('ALTO', 'encoding', f + ': possivel mojibake', { amostra: mojibake.slice(0, 6) });

  // placeholders
  const ph = [];
  if (/lorem ipsum/i.test(texto)) ph.push('Lorem ipsum');
  if (/\bTODO\b/.test(texto)) ph.push('TODO');
  if (/\bFIXME\b/.test(texto)) ph.push('FIXME');
  if (/\bundefined\b/.test(texto)) ph.push('undefined');
  if (/\[object Object\]/.test(texto)) ph.push('[object Object]');
  if (/\bNaN\b/.test(texto)) ph.push('NaN');
  if (/\bnull\b/.test(texto)) ph.push('null');
  if (ph.length) add('MEDIO', 'placeholder', f + ': placeholders no texto visivel', { itens: ph });

  // datas futuras/passadas
  const anos = [...new Set([...texto.matchAll(/\b(20\d\d)\b/g)].map((m) => parseInt(m[1], 10)))];
  const anoAtual = new Date().getFullYear();
  const futuros = anos.filter((a) => a > anoAtual + 1);
  if (futuros.length) add('BAIXO', 'data', f + ': ano no futuro', { anos: futuros });

  // promessas de prazo
  if (/at[ée]\s+24h\s+[úu]teis/i.test(texto)) {
    // contato.html promete retorno em 24h uteis — verificar se ha canal real
  }
}

// =================================================================
// 3) LINKS EXTERNOS
// =================================================================
(async () => {
  const externos = new Set();
  for (const f of htmls) {
    const c = fs.readFileSync(path.join(SITE, f), 'utf8');
    [...c.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].forEach((m) => externos.add(m[1]));
  }
  const lista = [...externos];
  add('INFO', 'links', lista.length + ' links externos unicos encontrados');

  const resultados = [];
  for (const u of lista) {
    try {
      const r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000) });
      resultados.push({ url: u, status: r.status });
    } catch (e) {
      resultados.push({ url: u, status: 'erro: ' + String(e.message).slice(0, 60) });
    }
  }
  const ruins = resultados.filter((r) => typeof r.status === 'number' ? r.status >= 400 : true);
  if (ruins.length) add('ALTO', 'links', 'links externos quebrados', { itens: ruins.slice(0, 20) });

  // =================================================================
  // 4) CONTEUDO DUPLICADO
  // =================================================================
  const norm = (t) => t.toLowerCase().replace(/[^a-zà-ú0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const blocos = {};
  for (const f of htmls) {
    const t = norm(textos[f] || '');
    blocos[f] = t;
  }
  const pares = [];
  const fs2 = Object.keys(blocos);
  for (let a = 0; a < fs2.length; a++) {
    for (let b = a + 1; b < fs2.length; b++) {
      const A = blocos[fs2[a]], B = blocos[fs2[b]];
      if (A.length < 400 || B.length < 400) continue;
      const setA = new Set(A.split(' ').filter((w) => w.length > 4));
      const setB = new Set(B.split(' ').filter((w) => w.length > 4));
      if (!setA.size || !setB.size) continue;
      let inter = 0;
      setA.forEach((w) => { if (setB.has(w)) inter++; });
      const jac = inter / (setA.size + setB.size - inter);
      if (jac > 0.85) pares.push([fs2[a], fs2[b], jac.toFixed(2)]);
    }
  }
  if (pares.length) add('BAIXO', 'duplicado', 'paginas quase identicas', { pares: pares.slice(0, 10) });

  // =================================================================
  // SAIDA
  // =================================================================
  const ordem = { CRITICO: 0, ALTO: 1, MEDIO: 2, BAIXO: 3, INFO: 4 };
  achados.sort((a, b) => ordem[a.sev] - ordem[b.sev]);
  const tot = { CRITICO: 0, ALTO: 0, MEDIO: 0, BAIXO: 0, INFO: 0 };
  achados.forEach((a) => { tot[a.sev] = (tot[a.sev] || 0) + 1; });

  fs.writeFileSync(RELATORIO, JSON.stringify({
    site: SITE, geradoEm: new Date().toISOString(),
    medicamentos: Object.fromEntries(Object.entries(medsPorArquivo).map(([k, v]) => [k, v.length])),
    totais: tot, achados, linksExternos: resultados,
  }, null, 2));

  console.log('\n================= AUDITORIA DE CONTEUDO =================');
  console.log('pasta: ' + SITE);
  console.log('medicamentos por build: ' + JSON.stringify(Object.fromEntries(Object.entries(medsPorArquivo).map(([k, v]) => [k, v.length]))));
  console.log('CRITICO: ' + tot.CRITICO + '  ALTO: ' + tot.ALTO + '  MEDIO: ' + tot.MEDIO + '  BAIXO: ' + tot.BAIXO);
  console.log('relatorio: ' + RELATORIO);
  console.log('==========================================================\n');
  achados.forEach((a) => {
    console.log('  [' + a.sev + '] ' + a.tipo + ': ' + a.msg);
    const det = Object.assign({}, a); delete det.sev; delete det.tipo; delete det.msg;
    const s = JSON.stringify(det);
    if (s !== '{}') console.log('        ' + s.slice(0, 900));
  });
})();
