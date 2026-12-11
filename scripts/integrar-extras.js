#!/usr/bin/env node
/**
 * Integra os 36 medicamentos extras (que so existiam no build FREE, com schema
 * antigo) em TODOS os 6 builds, convertendo para o schema da base.
 *
 *   concentracao             -> conc {valor, unidade, base}
 *   dosePorKg {min,max,unit} -> regimens {tipo, min, max, unidade}
 *   dosePorKg {fixo,unit}    -> regimens {tipo:'fixo', min:fixo, max:max||fixo}
 *   dosePorKg {fixo:'texto'} -> regimens {tipo:'local', local:texto}
 *   status usual             -> ok
 *   idadeMin/idadeMax (anos) -> idadeMinMeses
 */
const fs = require('fs');
const path = require('path');

const SITE = path.resolve(__dirname, '..', 'site');
const DASHBOARDS = fs.readdirSync(SITE).filter((f) => /^dashboard-auxfarmacia.*\.html$/.test(f));

function extrair(c, nome) {
  const i = c.indexOf('const ' + nome + ' =');
  if (i < 0) return null;
  const p = c.indexOf('[', i);
  let d = 0, s = null, e = false;
  for (let k = p; k < c.length; k++) {
    const ch = c[k];
    if (e) { e = false; continue; }
    if (s) { if (ch === String.fromCharCode(92)) { e = true; continue; } if (ch === s) s = null; continue; }
    if (ch === "'" || ch === '"' || ch === String.fromCharCode(96)) { s = ch; continue; }
    if ('[{('.includes(ch)) d++;
    else if (']})'.includes(ch)) { d--; if (d === 0) return c.slice(p, k + 1); }
  }
  return null;
}

const STATUS = { usual: 'ok', ok: 'ok', cautela: 'cautela', restrito: 'restrito' };

function normalizaUnidade(u) {
  const s = String(u || '').trim();
  if (!s) return null;
  if (/mcg\/kg\/dia/i.test(s)) return 'mcg/kg/dia';
  if (/mg\/kg\/dia/i.test(s)) return 'mg/kg/dia';
  if (/mg\/kg\/dose/i.test(s)) return 'mg/kg/dose';
  if (/ui\/kg/i.test(s)) return 'UI/kg/dia';
  if (/^mg\/dia/i.test(s)) return 'mg/dia';
  if (/^mg\s*2x\/dia/i.test(s)) return 'mg/dose';
  if (/^mg\s*dose\s*[úu]nica/i.test(s)) return 'mg/dose';
  if (/^mg$/i.test(s)) return 'mg/dose';
  if (/^mcg$/i.test(s)) return 'mcg/dose';
  return s;
}

function tomasDe(u, freq) {
  const s = String(u || '') + ' ' + String(freq || '');
  const m = s.match(/(\d+)\s*x\s*\/\s*dia/i);
  if (m) return Number(m[1]);
  if (/dose\s*[úu]nica/i.test(s)) return 1;
  const m2 = s.match(/(\d+)\/(\d+)h/);
  if (m2 && Number(m2[2]) > 0) return Math.round(24 / Number(m2[2]));
  return null;
}

function converter(extra, idx) {
  const m = {
    id: extra.id,
    originalId: 1000 + idx,
    nome: extra.nome,
    classe: extra.classe,
    subclasse: extra.subclasse || '',
    indicacoes: Array.isArray(extra.indicacoes) ? extra.indicacoes : [],
    status: STATUS[extra.status] || 'ok',
    diferencial: extra.diferencial || '',
    alertas: Array.isArray(extra.alertas) ? extra.alertas : [],
    fontes: Array.isArray(extra.fontes) ? extra.fontes : [],
    regimens: [],
  };

  if (extra.concentracao && typeof extra.concentracao.valor === 'number') {
    m.conc = {
      valor: extra.concentracao.valor,
      unidade: String(extra.concentracao.unidade || 'mg'),
      base: extra.concentracao.base || '',
    };
  }
  if (typeof extra.idadeMin === 'number') m.idadeMinMeses = Math.round(extra.idadeMin * 12);

  ['mecanismo', 'pk', 'eficacia', 'contraindicacoes', 'gravidez', 'lactacao',
    'pediatria', 'interacoes', 'efeitos_adversos', 'monitorizacao', 'custos', 'evidencias']
    .forEach((k) => { if (extra[k] !== undefined) m[k] = extra[k]; });

  (extra.regimens || []).forEach((r) => {
    const d = r.dosePorKg || {};
    const novo = { rotulo: r.rotulo || '', freq: r.freq || '', duracao: r.duracao || '' };
    const unidade = normalizaUnidade(d.unit);
    const tomas = tomasDe(d.unit, r.freq);

    if (typeof d.min === 'number' && typeof d.max === 'number') {
      novo.tipo = /\/kg/i.test(unidade || '') ? 'dose' : 'fixo';
      novo.min = d.min;
      novo.max = d.max;
      novo.unidade = unidade;
    } else if (typeof d.fixo === 'number') {
      novo.tipo = 'fixo';
      novo.min = d.fixo;
      novo.max = typeof d.max === 'number' ? d.max : d.fixo;
      novo.unidade = unidade || 'mg/dose';
      if (d.faixa) novo.faixa = d.faixa;
    } else if (typeof d.fixo === 'string') {
      novo.tipo = 'local';
      novo.local = d.fixo;
    } else {
      novo.tipo = 'local';
      novo.local = r.rotulo || 'Consultar a bula.';
    }

    if (tomas) novo.tomas = tomas;
    if (typeof r.maxDose === 'number') novo.maxDose = r.maxDose;
    m.regimens.push(novo);
  });

  return m;
}

const free = fs.readFileSync(path.join(SITE, 'dashboard-auxfarmacia-FREE.html'), 'utf8');
const brutos = [];
for (const n of ['MEDS_TOPICOS', 'MEDS_DERMICOS', 'MEDS_DROGARIA']) {
  const lit = extrair(free, n);
  if (lit) brutos.push(...new Function('return ' + lit)());
}
const convertidos = brutos.map(converter);

const classes = [...new Set(convertidos.map((m) => m.classe))].sort();
console.log('extras brutos: ' + brutos.length + ' | convertidos: ' + convertidos.length);
console.log('classes dos extras: ' + classes.length);
classes.forEach((c) => console.log('   - ' + c));

const semUnidade = convertidos.filter((m) => m.regimens.some((r) => r.tipo !== 'local' && !r.unidade));
if (semUnidade.length) console.log('  ⚠️  sem unidade: ' + semUnidade.map((m) => m.id).join(', '));

const literais = JSON.stringify(convertidos, null, 2)
  .replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:')
  .replace(/"/g, "'");

const BLOCO = 'const MEDS_DROGARIA = ' + literais + ';';

let n = 0;
for (const f of DASHBOARDS) {
  const p = path.join(SITE, f);
  let c = fs.readFileSync(p, 'utf8');

  const NL = String.fromCharCode(10);

  const lit = extrair(c, 'MEDS_DROGARIA');
  if (lit) {
    const ini = c.indexOf('const MEDS_DROGARIA =');
    const fim = ini + 'const MEDS_DROGARIA = '.length + lit.length;
    c = c.slice(0, ini) + BLOCO + c.slice(fim);
  } else if (c.includes('const MEDS_DROGARIA = [];')) {
    c = c.replace('const MEDS_DROGARIA = [];', BLOCO);
  } else {
    console.log('  !! ' + f + ': MEDS_DROGARIA nao encontrado');
    continue;
  }

  // remove os arrays separados (agora tudo esta em MEDS_DROGARIA)
  for (const nome of ['MEDS_TOPICOS', 'MEDS_DERMICOS']) {
    const l2 = extrair(c, nome);
    if (l2) {
      const i2 = c.indexOf('const ' + nome + ' =');
      c = c.slice(0, i2) + c.slice(i2 + ('const ' + nome + ' = ').length + l2.length + 1);
    }
  }

  fs.writeFileSync(p, c);
  n++;
  console.log('  OK ' + f);
}

console.log('\n' + n + ' dashboard(s) com os ' + convertidos.length + ' extras integrados');
