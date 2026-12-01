// Funções de interface reaproveitadas por todas as páginas.

/** Evita que textos vindos do banco virem HTML (proteção contra XSS). */
export function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

/** Mostra um alerta do Bootstrap dentro do elemento #alertas. */
export function mostrarAlerta(mensagem, tipo = 'danger', alvoId = 'alertas') {
  const alvo = document.getElementById(alvoId);
  if (!alvo) return alert(mensagem);
  const icone = tipo === 'success' ? 'check-circle' : tipo === 'warning' ? 'exclamation-triangle' : 'x-circle';
  alvo.innerHTML = `
    <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
      <i class="bi bi-${icone} me-2"></i>${escaparHTML(mensagem)}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fechar"></button>
    </div>`;
  alvo.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/** Traduz os erros mais comuns do Supabase/PostgreSQL para o usuário. */
export function mensagemErro(erro) {
  if (!erro) return 'Erro desconhecido.';
  if (erro.code === '23505') return 'Registro duplicado: isso já foi cadastrado.';
  if (erro.code === '23503') return 'Não é possível excluir: existem registros ligados a este item.';
  if (erro.code === '42501') return 'Você não tem permissão para esta ação.';
  return erro.message || String(erro);
}

export function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarData(iso) {
  return iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-';
}

/** Converte data ISO para o formato aceito por <input type="datetime-local">. */
export function paraInputData(iso) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Desabilita o botão e mostra um spinner enquanto a ação roda. */
export async function comCarregamento(botao, acao) {
  const original = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
  try {
    return await acao();
  } finally {
    botao.disabled = false;
    botao.innerHTML = original;
  }
}

export const BADGE_STATUS = {
  aberta: '<span class="badge text-bg-primary">Aberta</span>',
  lotada: '<span class="badge text-bg-warning">Inscrições encerradas</span>',
  ativa: '<span class="badge text-bg-success">Ativa</span>',
  cancelada: '<span class="badge text-bg-danger">Cancelada</span>',
};
