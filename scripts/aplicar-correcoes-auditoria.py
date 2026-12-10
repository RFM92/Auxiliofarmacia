#!/usr/bin/env python3
"""
Correcoes da auditoria (dez/2026).

  A. sobre.html   numero publico de videos errado (11 -> 9)
  B. contato.html formulario falso (so dava alert) + CNPJ/endereco ficticios
  C. aviso educacional no rodape das paginas que nao tinham
  D. index.html   probe de saude da API sem cache
  E. success.html polling infinito a cada 6s mesmo sem pagamento
  F. login.html   overflow horizontal no mobile
"""
from pathlib import Path
import sys

SITE = Path(__file__).resolve().parent.parent / 'site'
relato = []


def log(ok, msg):
    relato.append(msg)
    print('  ' + ('OK ' if ok else '!! ') + msg)


# ---------------------------------------------------------------- A
p = SITE / 'sobre.html'
c = p.read_text(encoding='utf-8')
antes = c
c = c.replace('<div class="stat-value">11</div><div class="stat-label">Vídeos</div>',
              '<div class="stat-value">9</div><div class="stat-label">Vídeos</div>')
c = c.replace('<div class="stat-value">11</div><div class="stat-label">Videos</div>',
              '<div class="stat-value">9</div><div class="stat-label">Videos</div>')
if c != antes:
    p.write_text(c, encoding='utf-8')
    log(True, 'sobre.html: 11 Videos -> 9 Videos (ha 9 videos na biblioteca)')
else:
    log(False, 'sobre.html: ancora de videos nao encontrada')


# ---------------------------------------------------------------- B
p = SITE / 'contato.html'
c = p.read_text(encoding='utf-8')
antes = c

FORM_ANTIGO = """<form onsubmit="event.preventDefault(); alert('Mensagem enviada! Entraremos em contato em até 24h úteis.'); this.reset();">"""
FORM_NOVO = """<form id="formContato" onsubmit="enviarContato(event)">"""
c = c.replace(FORM_ANTIGO, FORM_NOVO)

c = c.replace(
    """<input type="text" required placeholder="Seu nome" aria-label="Seu nome">""",
    """<input type="text" id="ctNome" name="nome" required placeholder="Seu nome" aria-label="Seu nome">""")
c = c.replace(
    """<input type="email" required placeholder="seu@email.com" aria-label="seu@email.com">""",
    """<input type="email" id="ctEmail" name="email" required placeholder="seu@email.com" aria-label="seu@email.com">""")
c = c.replace("""<select required>""", """<select id="ctAssunto" name="assunto" required>""")
c = c.replace(
    """<textarea required placeholder="Descreva sua dúvida, sugestão ou solicitação..."></textarea>""",
    """<textarea id="ctMensagem" name="mensagem" required placeholder="Descreva sua dúvida, sugestão ou solicitação..."></textarea>""")
c = c.replace(
    """<button type="submit" class="submit-btn">📤 Enviar Mensagem</button>""",
    """<button type="submit" class="submit-btn">📤 Preparar e-mail</button>
          <div id="contatoMsg" role="status" aria-live="polite" style="margin-top:12px;font-size:13px;line-height:1.6;"></div>""")

# B2 — remove os dados corporativos ficticios (CNPJ 00.000.000/0001-00 e endereco)
BLOCO_FALSO = """      Av. Paulista, 1000 — Sala 1501<br>
      Bela Vista — São Paulo/SP<br>
      CEP: 01310-100<br>
      CNPJ: 00.000.000/0001-00
"""
BLOCO_NOVO = """      <span style="color:#64748b;">Endereço e CNPJ: dados corporativos pendentes de publicação.</span>
"""
c = c.replace(BLOCO_FALSO, BLOCO_NOVO)
c = c.replace('CNPJ: 00.000.000/0001-00', 'CNPJ: pendente de publicação')

# B3 — script do formulario
if 'function enviarContato' not in c:
    script = """
<script>
/**
 * Formulario de contato: abre o cliente de e-mail do visitante com a mensagem
 * preenchida. Nao finge envio — nao existe backend de contato ainda.
 */
function enviarContato(e) {
  e.preventDefault();
  var nome = (document.getElementById('ctNome').value || '').trim();
  var email = (document.getElementById('ctEmail').value || '').trim();
  var assunto = (document.getElementById('ctAssunto').value || '').trim();
  var msg = (document.getElementById('ctMensagem').value || '').trim();
  var alvo = document.getElementById('contatoMsg');
  if (!nome || !email || !assunto || !msg) {
    alvo.textContent = 'Preencha nome, e-mail, assunto e mensagem.';
    return;
  }
  var cfg = (typeof window.AUXF_CONFIG !== 'undefined') ? window.AUXF_CONFIG : {};
  var destino = (cfg && cfg.supportEmail) ? cfg.supportEmail : 'suporte@auxfarmacia.com.br';
  var corpo = 'Nome: ' + nome + '\nE-mail: ' + email + '\nAssunto: ' + assunto + '\n\n' + msg;
  var href = 'mailto:' + destino +
    '?subject=' + encodeURIComponent('[Contato] ' + assunto) +
    '&body=' + encodeURIComponent(corpo);
  try { window.location.href = href; } catch (err) {}
  alvo.innerHTML = '✅ Abrimos seu aplicativo de e-mail com a mensagem pronta. ' +
    'Se ele não abriu, envie para <a href="mailto:' + destino + '">' + destino + '</a>.';
}
</script>
"""
    c = c.replace('</body>', script + '\n</body>')

if c != antes:
    p.write_text(c, encoding='utf-8')
    log(True, 'contato.html: formulario honesto (mailto) + CNPJ/endereco ficticios removidos')
else:
    log(False, 'contato.html: nada alterado')


# ---------------------------------------------------------------- C
AVISO = """
<!-- Aviso educacional (rodape) -->
<div role="note" style="max-width:900px;margin:32px auto 8px;padding:14px 18px;
background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);
border-left:4px solid #f59e0b;border-radius:8px;font-size:12.5px;line-height:1.6;">
  ⚠️ <strong>Conteúdo educacional.</strong> O Auxílio Farmácia
  <strong>não faz recomendação de uso</strong> e não substitui o julgamento clínico.
  Confirme sempre a bula vigente da ANVISA e o protocolo local.
  <strong>Consulte o médico ou o farmacêutico.</strong>
</div>
"""

ALVOS = ['sobre.html', 'contato.html', 'ajuda.html', 'privacidade.html', 'termos.html',
         'login.html', 'downloads.html', 'anvisa.html', 'checkout.html', 'success.html',
         'landing.html', '404.html', 'admin.html', 'check.html', 'ABRA-AQUI.html']

for nome in ALVOS:
    p = SITE / nome
    if not p.exists():
        continue
    c = p.read_text(encoding='utf-8')
    if 'não faz recomendação de uso' in c:
        continue
    if '</body>' in c:
        c = c.replace('</body>', AVISO + '</body>', 1)
        p.write_text(c, encoding='utf-8')
        log(True, nome + ': aviso educacional adicionado')
    else:
        log(False, nome + ': sem </body>')


# ---------------------------------------------------------------- D
p = SITE / 'index.html'
c = p.read_text(encoding='utf-8')
antes = c
PROBE_ANTIGO = """  if (typeof fetch !== 'function') return;
  fetch(base.replace(/\\/+$/, '') + '/api/health', { method: 'GET' })
    .then((r) => { if (r.ok) hide(); })
    .catch(() => {});   // backend fora do ar: mantem o aviso"""
PROBE_NOVO = """  if (typeof fetch !== 'function') return;
  // 1 tentativa por sessao: evita um 404 no console a cada carga de pagina
  try {
    if (sessionStorage.getItem('auxf_api_probe') === '1') return;
    sessionStorage.setItem('auxf_api_probe', '1');
  } catch (e) { /* storage bloqueado: segue sem cache */ }
  fetch(base.replace(/\\/+$/, '') + '/api/health', { method: 'GET' })
    .then((r) => { if (r.ok) hide(); })
    .catch(() => {});   // backend fora do ar: mantem o aviso"""
c = c.replace(PROBE_ANTIGO, PROBE_NOVO)
if c != antes:
    p.write_text(c, encoding='utf-8')
    log(True, 'index.html: probe de saude da API com cache de sessao')
else:
    log(False, 'index.html: ancora do probe nao encontrada')


# ---------------------------------------------------------------- E
p = SITE / 'success.html'
c = p.read_text(encoding='utf-8')
antes = c

PEND_ANTIGO = """  function mostrarPendente(msg) {
    icon.textContent = '⏳';
    icon.className = 'icon';
    title.textContent = 'Pagamento em andamento';
    sub.textContent = msg || 'O gateway ainda não confirmou o pagamento. Se você já pagou, aguarde alguns minutos.';
    statusEl.textContent = 'Aguardando confirmação…';
    setTimeout(verificar, 6000);
  }"""

PEND_NOVO = """  var tentativas = 0;
  var MAX_TENTATIVAS = 20;   // ~2 min de polling e para

  function mostrarPendente(msg) {
    icon.textContent = '⏳';
    icon.className = 'icon';
    title.textContent = 'Pagamento em andamento';
    sub.textContent = msg || 'O gateway ainda não confirmou o pagamento. Se você já pagou, aguarde alguns minutos.';
    statusEl.textContent = 'Aguardando confirmação…';
    tentativas++;
    if (tentativas < MAX_TENTATIVAS) {
      setTimeout(verificar, 6000);
    } else {
      statusEl.textContent = 'Não foi possível confirmar automaticamente. Verifique no painel do gateway ou fale com o suporte.';
      sub.textContent = 'Se o pagamento foi feito, o acesso é liberado assim que o gateway confirmar. Recarregue a página para tentar de novo.';
    }
  }

  function semPagamento() {
    icon.textContent = 'ℹ️';
    icon.className = 'icon';
    title.textContent = 'Nenhum pagamento para verificar';
    sub.textContent = 'Esta página confirma um pagamento que você acabou de fazer. Não encontramos nenhum pagamento em aberto nesta sessão.';
    statusEl.textContent = 'Nada a consultar.';
    box.style.display = 'block';
    box.innerHTML = '<a href="checkout.html" style="color:#14b8a6;font-weight:600;">Ir para o checkout →</a>' +
      ' &nbsp;·&nbsp; <a href="index.html" style="color:#14b8a6;font-weight:600;">Voltar ao início</a>';
  }"""

c = c.replace(PEND_ANTIGO, PEND_NOVO)

FALLBACK_ANTIGO = """    // 2) fallback: consulta o pagamento mais recente do usuario
    try {
      const r = await fetch(base() + '/api/payments/my', {
        headers: token ? { 'Authorization': 'Bearer ' + token } : {}
      });
      if (r.ok) {
        const lista = await r.json();
        const pago = (lista || []).find(p => p.status === 'paid' || p.status === 'confirmed');
        if (pago) { mostrarPago(pago); return; }
      }
    } catch (e) {}

    mostrarPendente();
  }"""

FALLBACK_NOVO = """    // 2) fallback: so consulta o historico se o usuario estiver autenticado
    if (!token) { semPagamento(); return; }
    try {
      const r = await fetch(base() + '/api/payments/my', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (r.ok) {
        const lista = await r.json();
        const pago = (lista || []).find(p => p.status === 'paid' || p.status === 'confirmed');
        if (pago) { mostrarPago(pago); return; }
      } else if (r.status === 401 || r.status === 403) {
        semPagamento();
        return;
      }
    } catch (e) {}

    mostrarPendente();
  }"""

c = c.replace(FALLBACK_ANTIGO, FALLBACK_NOVO)

if c != antes:
    p.write_text(c, encoding='utf-8')
    log(True, 'success.html: polling limitado (20x) + estado "nenhum pagamento"')
else:
    log(False, 'success.html: ancora nao encontrada')


# ---------------------------------------------------------------- F
p = SITE / 'login.html'
c = p.read_text(encoding='utf-8')
antes = c
if 'overflow-x:hidden' not in c.split('</style>')[0]:
    c = c.replace('</style>', """
/* evita estouro horizontal no mobile (user-bar e botoes passavam da largura) */
html, body { max-width: 100%; overflow-x: hidden; }
.user-bar { max-width: 100%; flex-wrap: wrap; }
.user-bar .btn { max-width: 100%; }
@media (max-width: 420px) { .user-bar { gap: 8px; padding-left: 12px; padding-right: 12px; } }
</style>""", 1)
if c != antes:
    p.write_text(c, encoding='utf-8')
    log(True, 'login.html: overflow horizontal no mobile corrigido')
else:
    log(False, 'login.html: nada alterado')

print('\n' + str(len(relato)) + ' acao(oes).')
sys.exit(0)
