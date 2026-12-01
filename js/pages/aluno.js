import { protegerPagina } from '../auth.js';
import {
  escaparHTML, mostrarAlerta, mensagemErro, formatarMoeda, formatarData,
  comCarregamento, BADGE_STATUS,
} from '../ui.js';
import { MAX_OBRIGATORIAS, MAX_OPTATIVAS, MAX_ALUNOS_POR_DISCIPLINA } from '../regras.js';

let aluno = null;
let curriculo = null;

async function iniciar() {
  aluno = await protegerPagina('aluno');
  if (!aluno) return;

  try {
    curriculo = await aluno.buscarCurriculoAtual();
    mostrarPeriodo();
    if (curriculo) await carregarDados();
    else document.getElementById('area-matricula').classList.add('d-none');
  } catch (erro) {
    mostrarAlerta(mensagemErro(erro));
  }
}

function mostrarPeriodo() {
  const alvo = document.getElementById('info-periodo');
  if (!aluno.cursoId) {
    alvo.innerHTML = '<p class="mb-0 text-body-secondary">Você ainda não está vinculado a um curso. Procure a secretaria.</p>';
    return;
  }
  if (!curriculo) {
    alvo.innerHTML = '<p class="mb-0 text-body-secondary">Nenhum currículo foi gerado para o seu curso ainda.</p>';
    return;
  }
  const situacao = curriculo.situacao();
  alvo.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <div>
        <h2 class="h5 mb-1">${escaparHTML(curriculo.cursoNome)} &middot; Semestre ${escaparHTML(curriculo.semestre)}</h2>
        <span class="text-body-secondary">
          <i class="bi bi-calendar-event me-1"></i>
          Matrículas de ${formatarData(curriculo.inicioMatriculas)} até ${formatarData(curriculo.fimMatriculas)}
        </span>
      </div>
      <span class="badge fs-6 text-bg-${situacao.cor}">${situacao.texto}</span>
    </div>`;
}

async function carregarDados() {
  const [ofertas, matriculas, cobranca] = await Promise.all([
    aluno.listarDisciplinasOferecidas(curriculo.id),
    aluno.listarMinhasMatriculas(curriculo.id),
    aluno.consultarCobranca(curriculo.id),
  ]);

  const obrigatorias = matriculas.filter((m) => m.tipo === 'obrigatoria').length;
  const optativas = matriculas.filter((m) => m.tipo === 'optativa').length;
  document.getElementById('qtd-obrigatorias').textContent = `${obrigatorias}/${MAX_OBRIGATORIAS}`;
  document.getElementById('qtd-optativas').textContent = `${optativas}/${MAX_OPTATIVAS}`;

  const idsMatriculados = new Set(matriculas.map((m) => m.ofertaId));
  const aberto = curriculo.periodoAberto();

  renderizarOfertas(ofertas, {
    idsMatriculados,
    aberto,
    podeObrigatoria: obrigatorias < MAX_OBRIGATORIAS,
    podeOptativa: optativas < MAX_OPTATIVAS,
  });
  renderizarMatriculas(matriculas, aberto);
  renderizarCobranca(cobranca);
}

function renderizarOfertas(ofertas, { idsMatriculados, aberto, podeObrigatoria, podeOptativa }) {
  const tbody = document.getElementById('tabela-ofertas');
  if (!ofertas.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-body-secondary py-4">Nenhuma disciplina no currículo.</td></tr>';
    return;
  }

  tbody.innerHTML = ofertas.map((o) => {
    const porcentagem = Math.round((o.totalInscritos / MAX_ALUNOS_POR_DISCIPLINA) * 100);
    let acoes;
    if (idsMatriculados.has(o.id)) {
      acoes = '<span class="badge text-bg-success"><i class="bi bi-check-lg"></i> Matriculado</span>';
    } else if (o.status !== 'aberta' || o.estaLotada()) {
      acoes = BADGE_STATUS[o.statusExibicao()];
    } else {
      const bloqueado = !aberto || !o.aceitaMatriculas();
      acoes = `
        <div class="btn-group btn-group-sm text-nowrap">
          <button class="btn btn-primary" data-matricular="${o.id}" data-tipo="obrigatoria"
            ${bloqueado || !podeObrigatoria ? 'disabled' : ''} title="Obrigatória (1ª opção)">1ª opção</button>
          <button class="btn btn-outline-primary" data-matricular="${o.id}" data-tipo="optativa"
            ${bloqueado || !podeOptativa ? 'disabled' : ''} title="Optativa (alternativa)">Optativa</button>
        </div>`;
    }
    return `
      <tr>
        <td><strong>${escaparHTML(o.disciplinaNome)}</strong><br><small class="text-body-secondary">${formatarMoeda(o.valor)}</small></td>
        <td>${escaparHTML(o.professorNome ?? 'A definir')}</td>
        <td class="text-center">${o.creditos}</td>
        <td>
          <small>${o.totalInscritos}/${MAX_ALUNOS_POR_DISCIPLINA}</small>
          <div class="progress barra-vagas" role="progressbar" aria-valuenow="${porcentagem}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-bar ${o.estaLotada() ? 'bg-danger' : ''}" style="width: ${porcentagem}%"></div>
          </div>
        </td>
        <td class="text-end">${acoes}</td>
      </tr>`;
  }).join('');
}

function renderizarMatriculas(matriculas, aberto) {
  const lista = document.getElementById('lista-matriculas');
  if (!matriculas.length) {
    lista.innerHTML = '<li class="list-group-item text-body-secondary">Você ainda não escolheu disciplinas.</li>';
    return;
  }
  lista.innerHTML = matriculas.map((m) => `
    <li class="list-group-item d-flex justify-content-between align-items-center gap-2">
      <div>
        <div class="fw-semibold">${escaparHTML(m.oferta.disciplinaNome)}</div>
        <span class="badge ${m.tipo === 'obrigatoria' ? 'text-bg-primary' : 'text-bg-secondary'}">
          ${m.tipo === 'obrigatoria' ? '1ª opção' : 'Optativa'}
        </span>
        ${m.oferta.status !== 'aberta' ? BADGE_STATUS[m.oferta.status] : ''}
      </div>
      ${aberto ? `<button class="btn btn-sm btn-outline-danger" data-cancelar="${m.id}" title="Cancelar matrícula">
        <i class="bi bi-x-lg"></i></button>` : ''}
    </li>`).join('');
}

function renderizarCobranca(cobranca) {
  const alvo = document.getElementById('info-cobranca');
  if (!cobranca || cobranca.qtdDisciplinas === 0) {
    alvo.innerHTML = '<p class="mb-0 text-body-secondary">Nenhum valor a pagar neste semestre.</p>';
    return;
  }
  alvo.innerHTML = `
    <div class="contador mb-1">${formatarMoeda(cobranca.valorTotal)}</div>
    <small class="text-body-secondary">
      ${cobranca.qtdDisciplinas} disciplina(s) &middot; enviado ao sistema de cobranças em ${formatarData(cobranca.atualizadoEm)}
    </small>`;
}

// Delegação de eventos: um único "ouvinte" para todos os botões da página.
document.addEventListener('click', async (evento) => {
  const botaoMatricular = evento.target.closest('[data-matricular]');
  const botaoCancelar = evento.target.closest('[data-cancelar]');

  if (botaoMatricular) {
    await comCarregamento(botaoMatricular, async () => {
      try {
        await aluno.matricular(Number(botaoMatricular.dataset.matricular), botaoMatricular.dataset.tipo);
        mostrarAlerta('Matrícula realizada com sucesso!', 'success');
      } catch (erro) {
        mostrarAlerta(mensagemErro(erro));
      }
    });
    await recarregar();
  }

  if (botaoCancelar) {
    if (!confirm('Deseja cancelar esta matrícula?')) return;
    await comCarregamento(botaoCancelar, async () => {
      try {
        await aluno.cancelarMatricula(Number(botaoCancelar.dataset.cancelar));
        mostrarAlerta('Matrícula cancelada.', 'success');
      } catch (erro) {
        mostrarAlerta(mensagemErro(erro));
      }
    });
    await recarregar();
  }
});

async function recarregar() {
  try {
    await carregarDados();
  } catch (erro) {
    mostrarAlerta(mensagemErro(erro));
  }
}

iniciar();
