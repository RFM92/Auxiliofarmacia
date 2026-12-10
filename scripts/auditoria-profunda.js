#!/usr/bin/env node
/**
 * AUDITORIA PROFUNDA — funcionamento e falhas do site.
 *
 *   node scripts/auditoria-profunda.js [baseUrl] [pagina...]
 *
 * Para cada pagina, no Chromium real:
 *   1. erros de console / excecoes de JS
 *   2. requisicoes que falharam (4xx/5xx, rede)
 *   3. IDs duplicados no DOM
 *   4. handlers inline (onclick etc.) apontando para funcao inexistente
 *   5. imagens quebradas
 *   6. links internos quebrados
 *   7. overflow horizontal (desktop + mobile)
 *   8. cliques sem efeito ("botoes mortos")
 *   9. links mortos (href="#", href="", javascript:void)
 *  10. formularios sem acao
 *  11. textos placeholder (Lorem, TODO, undefined, null, NaN)
 */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const BASE = (process.argv[2] || 'http://localhost:9091').replace(/\/$/, '');
const ARGS = process.argv.slice(3);
const RELATORIO = process.env.RELATORIO || '/tmp/auditoria-profunda.json';

const PAGINAS = ARGS.length ? ARGS : [
  'index.html', 'login.html', 'checkout.html', 'success.html', 'downloads.html',
  'sobre.html', 'ajuda.html', 'privacidade.html', 'termos.html', 'contato.html',
  'anvisa.html', 'admin.html', 'check.html', 'landing.html', 'ABRA-AQUI.html', '404.html',
  'dashboard-auxfarmacia.html', 'dashboard-auxfarmacia-FREE.html',
  'dashboard-auxfarmacia-PRO.html', 'dashboard-auxfarmacia-PREMIUM.html',
  'dashboard-auxfarmacia-ENTERPRISE.html', 'dashboard-auxfarmacia-educativo.html',
];

const MAX_CLIQUES = Number(process.env.MAX_CLIQUES || 90);

function assinatura(el) {
  const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const c = (el.className && typeof el.className === 'string') ? el.className.split(/\s+/).slice(0, 3).join('.') : '';
  return [el.tagName, c, t, el.getAttribute('onclick') || ''].join('|');
}

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const relatorio = { base: BASE, geradoEm: new Date().toISOString(), paginas: [] };
  const cacheLinks = new Map();

  async function checaLink(url) {
    if (cacheLinks.has(url)) return cacheLinks.get(url);
    let status = 0;
    try {
      const resp = await fetch(url, { method: 'GET', redirect: 'follow' });
      status = resp.status;
    } catch (e) { status = -1; }
    cacheLinks.set(url, status);
    return status;
  }

  for (const rel of PAGINAS) {
    const url = BASE + '/' + rel;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();

    const erros = [];
    const rede = [];
    const consoleErros = [];

    page.on('pageerror', (e) => erros.push(String(e.message || e).slice(0, 200)));
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const t = m.text();
        // 404 do health check da API e esperado enquanto o backend nao existe
        if (/api\/health/.test(t) && /404/.test(t)) return;
        consoleErros.push(t.slice(0, 200));
      }
    });
    page.on('response', (r) => {
      if (r.status() >= 400) rede.push({ url: r.url().replace(BASE, ''), status: r.status() });
    });
    page.on('requestfailed', (r) => {
      const f = r.failure();
      if (f && /aborted|canceled/i.test(f.errorText)) return;
      rede.push({ url: r.url().replace(BASE, ''), status: 'falha: ' + (f ? f.errorText : '?') });
    });

    const p = { pagina: rel, url, erros: [], achados: [] };
    const add = (sev, tipo, msg, extra) => {
      p.achados.push(Object.assign({ sev, tipo, msg }, extra || {}));
    };

    let carregou = false;
    try {
      const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      p.httpStatus = resp ? resp.status() : 0;
      await page.waitForTimeout(1800);
      carregou = true;
    } catch (e) {
      add('CRITICO', 'carregamento', 'nao carregou: ' + String(e.message).slice(0, 120));
    }

    if (carregou) {
      // ---------- estrutura basica ----------
      const base = await page.evaluate(() => {
        const ids = {};
        document.querySelectorAll('[id]').forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
        const dup = Object.entries(ids).filter(([, n]) => n > 1).map(([k, n]) => k + ' x' + n);

        const handlers = [];
        document.querySelectorAll('*').forEach((el) => {
          for (const a of el.attributes) {
            if (!/^on[a-z]+$/i.test(a.name)) continue;
            const m = a.value.match(/^\s*([A-Za-z_$][\w$]*)\s*\(/);
            if (!m) continue;
            const nome = m[1];
            if (['if', 'for', 'while', 'return', 'function', 'typeof', 'this'].includes(nome)) continue;
            handlers.push({ attr: a.name, fn: nome, tag: el.tagName, ok: typeof window[nome] === 'function' });
          }
        });

        const imgs = [];
        document.querySelectorAll('img').forEach((i) => {
          if (i.getAttribute('src') && i.naturalWidth === 0) imgs.push(i.getAttribute('src'));
        });

        const links = [];
        document.querySelectorAll('a[href]').forEach((a) => {
          const h = a.getAttribute('href');
          if (!h) { links.push({ href: '(vazio)', texto: (a.innerText || '').slice(0, 40) }); return; }
          if (h === '#' || /^javascript:\s*(void\(0\)|;)?$/i.test(h)) {
            links.push({ href: h, texto: (a.innerText || '').slice(0, 40), morto: true });
          }
          links.push({ href: h, texto: (a.innerText || '').slice(0, 40) });
        });

        const forms = [];
        document.querySelectorAll('form').forEach((f) => {
          const semNome = [];
          f.querySelectorAll('input,select,textarea').forEach((c) => {
            if (!c.getAttribute('name') && !c.id && c.type !== 'button' && c.type !== 'submit') {
              semNome.push(c.type + '/' + (c.placeholder || '').slice(0, 20));
            }
          });
          forms.push({
            id: f.id || '',
            action: f.getAttribute('action') || '',
            onsubmit: f.getAttribute('onsubmit') || '',
            camposSemNome: semNome,
          });
        });

        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;

        return {
          titulo: document.title,
          lang: document.documentElement.getAttribute('lang') || '',
          desc: (document.querySelector('meta[name=description]') || {}).content || '',
          dup, handlers, imgs, links, forms, overflow,
          texto: document.body ? document.body.innerText : '',
          temAvisoMedico: /n[ãa]o\s+(faz|realiza)\s+(recomenda|indic)/i.test(document.body ? document.body.innerText : '')
            || /apoio\s+[àa]\s+posologia|educacional|informativo/i.test(document.body ? document.body.innerText : ''),
        };
      });

      if (!base.titulo || base.titulo.trim().length < 5) add('ALTO', 'seo', 'title ausente ou muito curto', { titulo: base.titulo });
      if (!base.lang) add('MEDIO', 'seo', 'atributo lang ausente no <html>');
      if (!base.desc) add('BAIXO', 'seo', 'meta description ausente');
      if (base.dup.length) add('ALTO', 'dom', 'IDs duplicados', { ids: base.dup.slice(0, 12) });
      if (base.imgs.length) add('ALTO', 'recurso', 'imagens quebradas', { imgs: base.imgs.slice(0, 8) });
      if (base.overflow > 2) add('MEDIO', 'layout', 'overflow horizontal no desktop', { px: base.overflow });

      const hRuins = base.handlers.filter((h) => !h.ok);
      if (hRuins.length) {
        add('CRITICO', 'js', 'handlers inline para funcao inexistente', {
          qtd: hRuins.length,
          exemplos: [...new Set(hRuins.map((h) => h.attr + '=' + h.fn + ' (' + h.tag + ')'))].slice(0, 10),
        });
      }

      const mortos = base.links.filter((l) => l.morto);
      if (mortos.length) add('MEDIO', 'link', 'links sem destino (href vazio/#/void)', { qtd: mortos.length, exemplos: mortos.slice(0, 6) });

      const fRuins = base.forms.filter((f) => f.camposSemNome.length);
      if (fRuins.length) add('BAIXO', 'form', 'campos sem name nem id', { forms: fRuins.slice(0, 4) });

      // ---------- placeholders / residuos no texto ----------
      const residuos = [];
      const t = base.texto || '';
      const padroes = [
        [/lorem ipsum/i, 'Lorem ipsum'],
        [/\bTODO\b/, 'TODO'],
        [/\bFIXME\b/, 'FIXME'],
        [/\bundefined\b/, 'undefined'],
        [/\bNaN\b/, 'NaN'],
        [/\[object Object\]/, '[object Object]'],
        [/\bnull\b/, 'null'],
        [/R\$\s*0,00\s*\/\s*ano/i, 'preco zerado'],
        [/0000-0000/, 'telefone placeholder'],
        [/seu\.email@/i, 'email placeholder'],
        [/exemplo\.com\b/i, 'dominio exemplo.com'],
      ];
      for (const [rx, nome] of padroes) {
        const m = t.match(rx);
        if (m) residuos.push(nome + ': "' + m[0].slice(0, 40) + '"');
      }
      if (residuos.length) add('MEDIO', 'conteudo', 'residuos/placeholders visiveis', { itens: residuos });

      // ---------- links internos ----------
      const internos = [...new Set(base.links
        .map((l) => l.href)
        .filter((h) => h && !/^(https?:|mailto:|tel:|javascript:|data:|#)/.test(h) && !h.startsWith('//')))];
      const quebrados = [];
      for (const h of internos) {
        const limpo = h.split('#')[0].split('?')[0];
        if (!limpo) continue;
        const st = await checaLink(BASE + '/' + limpo);
        if (st !== 200 && st !== 308) quebrados.push(h + ' -> ' + st);
      }
      if (quebrados.length) add('ALTO', 'link', 'links internos quebrados', { itens: quebrados.slice(0, 12) });

      // ---------- mobile: overflow ----------
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(700);
      const ovMobile = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (ovMobile > 2) add('ALTO', 'layout', 'overflow horizontal no mobile (390px)', { px: ovMobile });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(400);

      // ---------- cliques sem efeito ----------
      const candidatos = await page.evaluate(() => {
        const sel = 'button, [role="button"], [role="tab"], summary, input[type=button], input[type=submit], a[href^="#"], [onclick]';
        const out = [];
        document.querySelectorAll(sel).forEach((el, i) => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || el.offsetParent === null) return;
          if (el.disabled) return;
          const r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) return;
          el.setAttribute('data-audit-idx', String(i));
          out.push({
            idx: i,
            tag: el.tagName,
            classe: (typeof el.className === 'string' ? el.className : '').slice(0, 60),
            texto: (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 50),
            href: el.getAttribute('href') || '',
            onclick: el.getAttribute('onclick') || '',
          });
        });
        return out;
      });

      const vistos = new Set();
      const unicos = [];
      for (const c of candidatos) {
        const k = [c.tag, c.classe, c.texto, c.onclick].join('|');
        if (vistos.has(k)) continue;
        vistos.add(k);
        unicos.push(c);
        if (unicos.length >= MAX_CLIQUES) break;
      }

      const semEfeito = [];
      const comErro = [];
      const urlInicial = url;

      for (const c of unicos) {
        const errosAntes = erros.length + consoleErros.length;
        let estadoAntes;
        try {
          estadoAntes = await page.evaluate(() => ({
            html: document.body.innerHTML.length,
            url: location.href,
            modais: document.querySelectorAll('.modal:not(.hidden), [role="dialog"]:not([hidden]), .drawer.open, .paywall-modal').length,
            foco: document.activeElement ? document.activeElement.tagName : '',
          }));
        } catch (e) { continue; }

        try {
          await page.click('[data-audit-idx="' + c.idx + '"]', { timeout: 2500 });
        } catch (e) { continue; }
        await page.waitForTimeout(380);

        const errosDepois = erros.length + consoleErros.length;
        let estadoDepois;
        try {
          estadoDepois = await page.evaluate(() => ({
            html: document.body.innerHTML.length,
            url: location.href,
            modais: document.querySelectorAll('.modal:not(.hidden), [role="dialog"]:not([hidden]), .drawer.open, .paywall-modal').length,
            foco: document.activeElement ? document.activeElement.tagName : '',
          }));
        } catch (e) { continue; }

        const mudou = estadoDepois.html !== estadoAntes.html
          || estadoDepois.url !== estadoAntes.url
          || estadoDepois.modais !== estadoAntes.modais
          || estadoDepois.foco !== estadoAntes.foco;

        if (errosDepois > errosAntes) {
          comErro.push({ ...c, erro: (erros[erros.length - 1] || consoleErros[consoleErros.length - 1] || '').slice(0, 120) });
        } else if (!mudou) {
          semEfeito.push(c);
        }

        // restaura o estado
        if (estadoDepois.url !== urlInicial) {
          await page.goto(urlInicial, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(900);
        } else if (estadoDepois.modais > estadoAntes.modais) {
          await page.keyboard.press('Escape').catch(() => {});
          await page.waitForTimeout(250);
        }
      }

      if (comErro.length) add('ALTO', 'js', 'cliques que lancam erro', { qtd: comErro.length, itens: comErro.slice(0, 8) });
      if (semEfeito.length) add('MEDIO', 'funcional', 'cliques sem efeito visivel (possivel botao morto)', {
        qtd: semEfeito.length,
        itens: semEfeito.slice(0, 12).map((c) => c.tag + ' .' + c.classe.split(' ')[0] + ' "' + c.texto + '"' + (c.onclick ? ' onclick=' + c.onclick.slice(0, 30) : '')),
      });

      p.cliquesTestados = unicos.length;
      p.cliquesSemEfeito = semEfeito.length;
      p.cliquesComErro = comErro.length;
    }

    p.errosJS = erros;
    p.consoleErros = consoleErros;
    p.rede = rede;

    if (erros.length) add('CRITICO', 'js', 'excecoes de JS na carga', { itens: erros.slice(0, 6) });
    if (consoleErros.length) add('ALTO', 'js', 'erros de console na carga', { itens: consoleErros.slice(0, 6) });
    const redeReal = rede.filter((r) => !/favicon/.test(r.url));
    if (redeReal.length) add('ALTO', 'recurso', 'requisicoes com falha', { itens: redeReal.slice(0, 10) });

    p.resumo = {
      critico: p.achados.filter((a) => a.sev === 'CRITICO').length,
      alto: p.achados.filter((a) => a.sev === 'ALTO').length,
      medio: p.achados.filter((a) => a.sev === 'MEDIO').length,
      baixo: p.achados.filter((a) => a.sev === 'BAIXO').length,
    };
    relatorio.paginas.push(p);
    await ctx.close();
  }

  await browser.close();

  // ---------- resumo ----------
  const tot = { critico: 0, alto: 0, medio: 0, baixo: 0 };
  relatorio.paginas.forEach((p) => Object.keys(tot).forEach((k) => { tot[k] += p.resumo[k]; }));
  relatorio.total = tot;

  fs.writeFileSync(RELATORIO, JSON.stringify(relatorio, null, 2));

  console.log('\n=================== AUDITORIA PROFUNDA ===================');
  console.log('base: ' + BASE + '  |  paginas: ' + relatorio.paginas.length);
  console.log('CRITICO: ' + tot.critico + '  ALTO: ' + tot.alto + '  MEDIO: ' + tot.medio + '  BAIXO: ' + tot.baixo);
  console.log('relatorio: ' + RELATORIO);
  console.log('=========================================================\n');

  const ordem = { CRITICO: 0, ALTO: 1, MEDIO: 2, BAIXO: 3 };
  relatorio.paginas.forEach((p) => {
    if (!p.achados.length) { console.log('  OK  ' + p.pagina); return; }
    console.log('\n--- ' + p.pagina + '  (' + p.cliquesTestados + ' cliques testados) ---');
    p.achados.sort((a, b) => ordem[a.sev] - ordem[b.sev]).forEach((a) => {
      console.log('  [' + a.sev + '] ' + a.tipo + ': ' + a.msg);
      const det = Object.assign({}, a); delete det.sev; delete det.tipo; delete det.msg;
      const s = JSON.stringify(det);
      if (s !== '{}') console.log('        ' + s.slice(0, 700));
    });
  });
})().catch((e) => { console.error('FALHA:', e.message); process.exit(2); });
