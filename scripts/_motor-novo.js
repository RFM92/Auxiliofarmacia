  // Motor de calculo
  function calcular() {
    console.log('[CalcEngine] Iniciando calculo...');

    const meds = (typeof window.meds !== 'undefined' && Array.isArray(window.meds)) ? window.meds : [];
    if (meds.length === 0) {
      console.warn('[CalcEngine] Sem medicamentos disponiveis');
      return;
    }

    const peso = parseFloat(document.getElementById('peso')?.value) || 0;
    const idade = parseFloat(document.getElementById('idade')?.value) || 0;
    const altura = parseFloat(document.getElementById('altura')?.value) || 0;
    const medId = document.getElementById('medSelect')?.value;
    const regimenIdx = parseInt(document.getElementById('regimenSelect')?.value) || 0;

    if (!medId) {
      showCalcResult('⚠️', 'Selecione um medicamento primeiro', 'Use o campo "Medicamento" ou "Buscar" para escolher.');
      return;
    }
    if (!peso || peso <= 0) {
      showCalcResult('⚠️', 'Informe o peso do paciente', 'Digite o peso em kg no campo acima.');
      return;
    }

    const med = meds.find(m => m.id === medId);
    if (!med) {
      showCalcResult('❌', 'Medicamento não encontrado', '');
      return;
    }

    const regimen = med.regimens?.[regimenIdx] || med.regimens?.[0];
    if (!regimen) {
      showCalcResult('⚠️', 'Sem regime de dose definido', 'Este medicamento não tem regimes cadastrados.');
      return;
    }

    const un = String(regimen.unidade || '');
    const unLow = un.toLowerCase();
    const tipo = String(regimen.tipo || '');
    const idadeMeses = idade * 12;

    // ---------- helpers ----------
    const baseDe = (u) => { const m = String(u).match(/^\s*([a-zA-Z\u00b5]+)/); return m ? m[1].toLowerCase() : ''; };
    const semPorKg = (u) => String(u)
      .replace(/\s*\/\s*kg\b[^,]*/i, '')
      .replace(/\s*\/\s*m2\b[^,]*/i, '')
      .replace(/\s*\/\s*m\u00b2\b[^,]*/i, '')
      .trim();
    const fmt = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? String(Math.round(n)) : n.toFixed(2).replace('.', ','));
    const ORDEM = { g: 1000, mg: 1, mcg: 0.001, '\u00b5g': 0.001 };

    const cabecalho = '<div style="background:linear-gradient(135deg,#0f766e,#14b8a6);color:white;padding:20px;border-radius:12px 12px 0 0;margin:-20px -20px 20px;">' +
      '<h3 style="margin:0 0 4px;font-size:18px;">💊 ' + escapeHtml(med.nome) + '</h3>' +
      '<div style="opacity:0.9;font-size:13px;">' + escapeHtml(med.classe) + (med.subclasse ? ' • ' + escapeHtml(med.subclasse) : '') + '</div></div>';

    const rodape = '<p style="color:#64748b;font-size:11px;margin-top:16px;padding-top:12px;border-top:1px solid #334155;">' +
      '⚠️ Conteúdo educacional. Sempre confirme a bula vigente da ANVISA, a apresentação do frasco, idade/peso autorizados, função renal/hepática e protocolo local. <strong>Não fazemos recomendação de uso.</strong></p>';

    const blocoAlertas = () => {
      let h = '';
      if (med.alertas && med.alertas.length > 0) {
        h += '<div style="margin-top:12px;"><strong style="color:#fbbf24;font-size:13px;">⚠️ Alertas importantes:</strong>';
        med.alertas.slice(0, 4).forEach(a => {
          h += '<div style="background:rgba(251,191,36,0.1);border-left:3px solid #fbbf24;padding:8px 12px;margin-top:6px;color:#fde68a;font-size:12px;border-radius:0 6px 6px 0;">' + escapeHtml(a) + '</div>';
        });
        h += '</div>';
      }
      if (med.diferencial) {
        h += '<div style="background:rgba(20,184,166,0.1);border-left:3px solid #14b8a6;padding:10px;margin-top:12px;color:#99f6e4;font-size:12px;border-radius:0 8px 8px 0;"><strong>💡 Diferencial:</strong> ' + escapeHtml(med.diferencial) + '</div>';
      }
      if (regimen.memoria) {
        h += '<div style="background:rgba(148,163,184,0.1);border-left:3px solid #94a3b8;padding:10px;margin-top:12px;color:#cbd5e1;font-size:12px;border-radius:0 8px 8px 0;"><strong>📌 Memória de cálculo:</strong> ' + escapeHtml(regimen.memoria) + '</div>';
      }
      return h;
    };

    const parametros = () => '<div style="background:#0f172a;padding:12px;border-radius:8px;margin-bottom:12px;border:1px solid #334155;font-size:12px;color:#94a3b8;">' +
      '<strong style="color:#cbd5e1;">⚙️ Parâmetros:</strong> Peso ' + peso + ' kg' +
      (idade ? ' • Idade ' + idade + ' anos' : '') +
      (altura ? ' • Altura ' + altura + ' cm' : '') +
      (med.conc && med.conc.valor ? ' • Concentração ' + med.conc.valor + ' ' + escapeHtml(med.conc.unidade || '') : '') +
      '</div>';

    const caixa = (titulo, conteudo) => '<div style="background:rgba(20,184,166,0.1);border:2px solid #14b8a6;border-radius:10px;padding:16px;margin-bottom:16px;text-align:center;">' +
      '<div style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">' + titulo + '</div>' +
      '<div style="color:white;font-size:28px;font-weight:800;line-height:1.25;">' + conteudo + '</div></div>';

    const detalheRegime = () => {
      let h = '<div style="background:#0f172a;padding:14px;border-radius:8px;margin-bottom:12px;border:1px solid #334155;">';
      h += '<div style="color:white;font-weight:600;font-size:14px;margin-bottom:8px;">📋 ' + escapeHtml(regimen.rotulo || '') + '</div>';
      h += '<div style="color:#cbd5e1;font-size:13px;line-height:1.7;">';
      if (typeof regimen.min === 'number' && typeof regimen.max === 'number') {
        h += '• <strong>Faixa:</strong> ' + regimen.min + ' a ' + regimen.max + ' ' + escapeHtml(un || '') + '<br>';
      }
      const freq = regimen.freq || (regimen.tomas ? regimen.tomas + 'x ao dia' : '');
      if (freq) h += '• <strong>Frequência:</strong> ' + escapeHtml(freq) + '<br>';
      const duracao = regimen.duracao || (regimen.dias ? regimen.dias.join('-') + ' dias' : 'Conforme orientação médica');
      h += '• <strong>Duração:</strong> ' + escapeHtml(duracao);
      if (regimen.idadeMinMeses) h += '<br>• <strong>Idade mínima:</strong> ' + regimen.idadeMinMeses + ' meses';
      h += '</div></div>';
      return h;
    };

    const aviso = (txt) => '<div style="background:rgba(239,68,68,0.1);border-left:3px solid #ef4444;padding:10px;margin-top:12px;color:#fca5a5;font-size:12px;border-radius:0 6px 6px 0;">' + txt + '</div>';
    const nota = (txt) => '<div style="background:rgba(251,191,36,0.1);border-left:3px solid #fbbf24;padding:10px 12px;margin-top:12px;color:#fde68a;font-size:12px;border-radius:0 6px 6px 0;">' + txt + '</div>';

    // ================= 1) REGIME LOCAL (sem dose por peso) =================
    if (tipo === 'local' || typeof regimen.local === 'string') {
      let html = cabecalho;
      html += caixa('ORIENTAÇÃO DE USO', '<span style="font-size:16px;font-weight:600;line-height:1.5;display:block;">' + escapeHtml(regimen.local) + '</span>');
      html += detalheRegime();
      html += nota('Uso tópico/local: <strong>não há dose por peso</strong>. Siga a bula e o protocolo local.');
      html += parametros() + blocoAlertas() + rodape;
      showCalcResult('✅', null, html);
      return;
    }

    // ================= 2) REGIME POR FAIXA (idade ou peso) =================
    if (Array.isArray(regimen.bandas) && regimen.bandas.length) {
      const porPeso = tipo === 'pesoFaixa' || regimen.bandas.some(b => ('minPeso' in b) || ('maxPeso' in b));
      const banda = regimen.bandas.find(b => {
        if (porPeso) {
          const min = (b.minPeso !== undefined) ? b.minPeso : 0;
          const max = (b.maxPeso !== undefined) ? b.maxPeso : Infinity;
          return peso >= min && peso <= max;
        }
        const min = (b.minMeses !== undefined) ? b.minMeses : 0;
        const max = (b.maxMeses !== undefined) ? b.maxMeses : Infinity;
        return idadeMeses >= min && idadeMeses <= max;
      });

      const unB = semPorKg(un) || un;
      let html = cabecalho;

      if (!banda) {
        html += '<div style="background:rgba(239,68,68,0.12);border:2px solid #ef4444;border-radius:10px;padding:16px;margin-bottom:16px;color:#fca5a5;font-size:14px;line-height:1.6;">';
        html += '<strong>⚠️ Nenhuma faixa cadastrada para este paciente.</strong><br>';
        html += porPeso ? ('Peso informado: ' + peso + ' kg.') : ('Idade informada: ' + idade + ' anos (' + Math.round(idadeMeses) + ' meses).');
        html += '<br>Não há dose automática para este caso — consulte a bula e o protocolo local.';
        html += '</div>';
      } else {
        const temDose = typeof banda.min === 'number';
        let doseTxt = '';
        if (temDose) {
          doseTxt = '<span style="font-size:26px;">' + fmt(banda.min) +
            (typeof banda.max === 'number' && banda.max !== banda.min ? ' a ' + fmt(banda.max) : '') +
            ' <span style="font-size:16px;color:#14b8a6;">' + escapeHtml(unB) + '</span></span>';
        }
        html += caixa('DOSE PARA ESTA FAIXA',
          (banda.texto ? '<span style="display:block;font-size:15px;color:#99f6e4;margin-bottom:8px;line-height:1.5;">' + escapeHtml(banda.texto) + '</span>' : '') + doseTxt);

        // volume, se a concentracao for compativel
        if (temDose && med.conc && med.conc.valor > 0) {
          const bD = baseDe(unB), bC = baseDe(med.conc.unidade || '');
          if (bD && bC && (bD === bC || (ORDEM[bD] && ORDEM[bC]))) {
            const f = (ORDEM[bD] && ORDEM[bC]) ? (ORDEM[bD] / ORDEM[bC]) : 1;
            html += '<div style="color:#cbd5e1;font-size:14px;margin:-8px 0 16px;text-align:center;">Volume: <strong>' +
              (banda.min * f / med.conc.valor).toFixed(2) +
              (typeof banda.max === 'number' && banda.max !== banda.min ? ' a ' + (banda.max * f / med.conc.valor).toFixed(2) : '') +
              ' mL</strong></div>';
          }
        }

        html += detalheRegime();
        html += '<div style="color:#94a3b8;font-size:12px;margin-bottom:12px;">Faixa aplicada: ' +
          (porPeso ? (peso + ' kg') : (Math.round(idadeMeses) + ' meses')) + '</div>';
      }

      if (regimen.idadeMinMeses && idadeMeses < regimen.idadeMinMeses) {
        html += aviso('⚠️ Idade mínima recomendada: ' + regimen.idadeMinMeses + ' meses.');
      }
      html += parametros() + blocoAlertas() + rodape;
      showCalcResult(banda ? '✅' : '⚠️', null, html);
      return;
    }

    // ================= 3) DOSE NUMERICA =================
    if (typeof regimen.min !== 'number' || typeof regimen.max !== 'number') {
      showCalcResult('⚠️', 'Esquema sem faixa numérica',
        'Este esquema não tem dose numérica cadastrada. Consulte a bula e o protocolo local.');
      return;
    }

    const porKg = /\/kg/i.test(unLow);
    const porM2 = /m2|m\u00b2/i.test(unLow);
    let doseMin, doseMax, unidade, bsa = null;

    if (porKg) {
      doseMin = regimen.min * peso;
      doseMax = regimen.max * peso;
      unidade = semPorKg(un) || un;
    } else if (porM2) {
      if (!altura || altura <= 0) {
        showCalcResult('⚠️', 'Informe a altura (cm)',
          'Este esquema é por superfície corporal (mg/m²). Preencha o campo <strong>Altura</strong> para calcular.');
        return;
      }
      bsa = Math.sqrt((peso * altura) / 3600);   // Mosteller
      doseMin = regimen.min * bsa;
      doseMax = regimen.max * bsa;
      unidade = semPorKg(un) || un;
    } else {
      // dose absoluta: NAO multiplicar pelo peso
      doseMin = regimen.min;
      doseMax = regimen.max;
      unidade = un || 'mg';
    }

    // ---------- volume (so se a base da dose for compativel com a concentracao) ----------
    let volumeMin = '', volumeMax = '';
    const bDose = baseDe(unidade);
    const bConc = (med.conc && med.conc.valor > 0) ? baseDe(med.conc.unidade || '') : '';
    if (bDose && bConc && (bDose === bConc || (ORDEM[bDose] && ORDEM[bConc]))) {
      const f = (ORDEM[bDose] && ORDEM[bConc]) ? (ORDEM[bDose] / ORDEM[bConc]) : 1;
      volumeMin = (doseMin * f / med.conc.valor).toFixed(2);
      volumeMax = (doseMax * f / med.conc.valor).toFixed(2);
    }

    // ---------- limite de dose (unidade-aware) ----------
    const ehDia = /\/dia/i.test(unLow);
    let limite = null, limiteRotulo = '';
    if (ehDia) {
      if (typeof regimen.maxDia === 'number') { limite = regimen.maxDia; limiteRotulo = 'dose máxima diária'; }
      else if (typeof regimen.maxDose === 'number' && regimen.tomas) { limite = regimen.maxDose * regimen.tomas; limiteRotulo = 'dose máxima diária'; }
    } else {
      if (typeof regimen.maxDose === 'number') { limite = regimen.maxDose; limiteRotulo = 'dose máxima por tomada'; }
      else if (typeof regimen.maxDia === 'number' && regimen.tomas) { limite = regimen.maxDia / regimen.tomas; limiteRotulo = 'dose máxima por tomada'; }
    }

    // ---------- render ----------
    let html = cabecalho;

    if (tipo === 'azitro5') {
      const d1 = regimen.max * peso;      // D1
      const d25 = regimen.min * peso;     // D2-D5
      html += caixa('ESQUEMA DE 5 DIAS',
        '<span style="display:block;font-size:15px;color:#99f6e4;margin-bottom:8px;">Dose de ataque e manutenção</span>' +
        '<span style="display:block;font-size:22px;">D1: <strong>' + fmt(d1) + '</strong> <span style="font-size:15px;color:#14b8a6;">' + escapeHtml(unidade) + '</span></span>' +
        '<span style="display:block;font-size:22px;margin-top:6px;">D2 a D5: <strong>' + fmt(d25) + '</strong> <span style="font-size:15px;color:#14b8a6;">' + escapeHtml(unidade) + '</span></span>');
      if (volumeMin) {
        html += '<div style="color:#cbd5e1;font-size:14px;margin:-8px 0 16px;text-align:center;">Volume: D1 <strong>' + (d1 / med.conc.valor).toFixed(2) +
          ' mL</strong> • D2-D5 <strong>' + (d25 / med.conc.valor).toFixed(2) + ' mL</strong></div>';
      }
    } else {
      html += caixa('DOSE CALCULADA',
        fmt(doseMin) + ' a ' + fmt(doseMax) + ' <span style="font-size:18px;color:#14b8a6;">' + escapeHtml(unidade) + '</span>');
      if (volumeMin) {
        html += '<div style="color:#cbd5e1;font-size:14px;margin:-8px 0 16px;text-align:center;">Volume: <strong>' + volumeMin + ' a ' + volumeMax + ' mL</strong></div>';
      }
      if (ehDia && regimen.tomas > 1) {
        html += '<div style="color:#cbd5e1;font-size:14px;margin:-8px 0 16px;text-align:center;">Por tomada (' + regimen.tomas + 'x/dia): <strong>' +
          fmt(doseMin / regimen.tomas) + ' a ' + fmt(doseMax / regimen.tomas) + ' ' + escapeHtml(unidade.replace(/\/dia/i, '/dose')) + '</strong></div>';
      }
    }

    html += detalheRegime();

    if (bsa) {
      html += '<div style="color:#94a3b8;font-size:12px;margin-bottom:12px;">Superfície corporal (Mosteller): <strong>' + bsa.toFixed(2) + ' m²</strong></div>';
    }
    if (!porKg && !porM2) {
      html += nota('Dose <strong>absoluta</strong> (não varia com o peso). Confirme a indicação e a faixa etária na bula.');
    }
    if (limite !== null && doseMax > limite) {
      html += aviso('⚠️ Dose calculada excede a ' + limiteRotulo + ' (' + fmt(limite) + ' ' + escapeHtml(unidade) + '). Ajuste para a dose máxima.');
    }
    if (regimen.idadeMinMeses && idadeMeses < regimen.idadeMinMeses) {
      html += aviso('⚠️ Idade mínima recomendada: ' + regimen.idadeMinMeses + ' meses.');
    }

    html += parametros() + blocoAlertas() + rodape;
    showCalcResult('✅', null, html);
  }
