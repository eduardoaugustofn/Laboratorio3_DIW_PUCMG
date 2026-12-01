import { protegerPagina } from '../auth.js';
import { escaparHTML, mostrarAlerta, mensagemErro, BADGE_STATUS } from '../ui.js';
import { MAX_ALUNOS_POR_DISCIPLINA } from '../regras.js';

let professor = null;

async function iniciar() {
  professor = await protegerPagina('professor');
  if (!professor) return;

  try {
    const ofertas = await professor.listarDisciplinas();
    // Semestres mais recentes primeiro
    ofertas.sort((a, b) => (b.curriculo?.semestre ?? '').localeCompare(a.curriculo?.semestre ?? '')
      || a.disciplinaNome.localeCompare(b.disciplinaNome));
    renderizar(ofertas);
  } catch (erro) {
    mostrarAlerta(mensagemErro(erro));
  }
}

function renderizar(ofertas) {
  const alvo = document.getElementById('lista-disciplinas');
  if (!ofertas.length) {
    alvo.innerHTML = '<div class="card card-body text-body-secondary">Você ainda não tem disciplinas atribuídas.</div>';
    return;
  }

  alvo.innerHTML = ofertas.map((o) => `
    <div class="accordion-item">
      <h2 class="accordion-header">
        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse"
                data-bs-target="#oferta-${o.id}" data-oferta="${o.id}">
          <div class="d-flex flex-wrap align-items-center gap-2 w-100 me-3">
            <strong>${escaparHTML(o.disciplinaNome)}</strong>
            <span class="text-body-secondary small">
              ${escaparHTML(o.curriculo?.cursoNome ?? '')} &middot; ${escaparHTML(o.curriculo?.semestre ?? '')}
            </span>
            <span class="ms-auto d-flex gap-2 align-items-center">
              ${BADGE_STATUS[o.statusExibicao()]}
              <span class="badge text-bg-light border"><i class="bi bi-people me-1"></i>${o.totalInscritos}/${MAX_ALUNOS_POR_DISCIPLINA}</span>
            </span>
          </div>
        </button>
      </h2>
      <div id="oferta-${o.id}" class="accordion-collapse collapse" data-bs-parent="#lista-disciplinas">
        <div class="accordion-body p-0" id="alunos-${o.id}">
          <div class="p-3 text-body-secondary">Carregando...</div>
        </div>
      </div>
    </div>`).join('');
}

// Busca os alunos só quando o professor abre a disciplina.
document.addEventListener('show.bs.collapse', async (evento) => {
  const ofertaId = Number(evento.target.id.replace('oferta-', ''));
  const alvo = document.getElementById(`alunos-${ofertaId}`);
  try {
    const matriculas = await professor.listarAlunos(ofertaId);
    if (!matriculas.length) {
      alvo.innerHTML = '<div class="p-3 text-body-secondary">Nenhum aluno matriculado.</div>';
      return;
    }
    alvo.innerHTML = `
      <div class="table-responsive">
        <table class="table table-striped mb-0">
          <thead><tr><th>#</th><th>Nome</th><th>Matrícula</th><th>E-mail</th><th>Tipo</th></tr></thead>
          <tbody>
            ${matriculas.map((m, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${escaparHTML(m.aluno?.nome)}</td>
                <td>${escaparHTML(m.aluno?.matricula ?? '-')}</td>
                <td>${escaparHTML(m.aluno?.email)}</td>
                <td>${m.tipo === 'obrigatoria' ? '1ª opção' : 'Optativa'}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (erro) {
    alvo.innerHTML = `<div class="p-3 text-danger">${escaparHTML(mensagemErro(erro))}</div>`;
  }
});

iniciar();
