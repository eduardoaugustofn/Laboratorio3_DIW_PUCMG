import { protegerPagina } from '../auth.js';
import {
  escaparHTML, mostrarAlerta, mensagemErro, formatarMoeda, formatarData,
  comCarregamento, BADGE_STATUS,
} from '../ui.js';
import { MAX_ALUNOS_POR_DISCIPLINA, MIN_ALUNOS_PARA_ATIVAR } from '../regras.js';
import Curso from '../models/Curso.js';
import Disciplina from '../models/Disciplina.js';
import Curriculo from '../models/Curriculo.js';
import Oferta from '../models/Oferta.js';
import Cobranca from '../models/Cobranca.js';

// Estado da página
let secretaria = null;
let cursos = [];
let disciplinas = [];
let usuarios = [];
let curriculos = [];
let curriculoNoModal = null;

const $ = (id) => document.getElementById(id);
let modalOfertas;

async function iniciar() {
  secretaria = await protegerPagina('secretaria');
  if (!secretaria) return;
  modalOfertas = new bootstrap.Modal($('modal-ofertas'));
  atualizarCamposUsuario();

  await executar(async () => {
    await Promise.all([carregarCursos(), carregarDisciplinas(), carregarUsuarios(), carregarCurriculos()]);
    await carregarCobrancas();
  });
}

/** Roda uma ação mostrando o erro (se houver) no alerta. Devolve true se deu certo. */
async function executar(acao, alvoAlerta = 'alertas') {
  try {
    await acao();
    return true;
  } catch (erro) {
    mostrarAlerta(mensagemErro(erro), 'danger', alvoAlerta);
    return false;
  }
}

/** Valida um formulário com as classes do Bootstrap. */
function formularioValido(form) {
  form.classList.add('was-validated');
  return form.checkValidity();
}

function opcoes(lista, { vazio = null } = {}) {
  const primeira = vazio !== null ? `<option value="">${vazio}</option>` : '';
  return primeira + lista.map((i) => `<option value="${i.id}">${escaparHTML(i.nome)}</option>`).join('');
}

function botoesAcao(tipo, id) {
  return `
    <button class="btn btn-sm btn-outline-primary" data-editar="${tipo}" data-id="${id}" title="Editar"><i class="bi bi-pencil"></i></button>
    <button class="btn btn-sm btn-outline-danger" data-excluir="${tipo}" data-id="${id}" title="Excluir"><i class="bi bi-trash"></i></button>`;
}

function linhaVazia(colunas, texto) {
  return `<tr><td colspan="${colunas}" class="text-center text-body-secondary py-4">${texto}</td></tr>`;
}

// =====================================================================
// CURSOS
// =====================================================================
async function carregarCursos() {
  cursos = await Curso.listar();
  $('tabela-cursos').innerHTML = cursos.length
    ? cursos.map((c) => `
      <tr>
        <td>${escaparHTML(c.nome)}</td>
        <td class="text-center">${c.creditos}</td>
        <td class="text-end">${botoesAcao('curso', c.id)}</td>
      </tr>`).join('')
    : linhaVazia(3, 'Nenhum curso cadastrado.');

  document.querySelectorAll('[data-lista-cursos]').forEach((select) => {
    const valor = select.value;
    select.innerHTML = opcoes(cursos, { vazio: 'Selecione...' });
    select.value = valor;
  });
}

$('form-curso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!formularioValido(form)) return;
  const ok = await executar(() => Curso.salvar({
    id: $('curso-id').value || null,
    nome: $('curso-nome').value.trim(),
    creditos: Number($('curso-creditos').value),
  }));
  if (ok) {
    form.reset();
    mostrarAlerta('Curso salvo.', 'success');
    await executar(carregarCursos);
  }
});

// =====================================================================
// DISCIPLINAS
// =====================================================================
async function carregarDisciplinas() {
  disciplinas = await Disciplina.listar();
  $('tabela-disciplinas').innerHTML = disciplinas.length
    ? disciplinas.map((d) => `
      <tr>
        <td>${escaparHTML(d.nome)}</td>
        <td>${escaparHTML(d.cursoNome)}</td>
        <td class="text-center">${d.creditos}</td>
        <td>${formatarMoeda(d.valor)}</td>
        <td class="text-end">${botoesAcao('disciplina', d.id)}</td>
      </tr>`).join('')
    : linhaVazia(5, 'Nenhuma disciplina cadastrada.');
}

$('form-disciplina').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!formularioValido(form)) return;
  const ok = await executar(() => Disciplina.salvar({
    id: $('disciplina-id').value || null,
    nome: $('disciplina-nome').value.trim(),
    cursoId: Number($('disciplina-curso').value),
    creditos: Number($('disciplina-creditos').value),
    valor: Number($('disciplina-valor').value),
  }));
  if (ok) {
    form.reset();
    mostrarAlerta('Disciplina salva.', 'success');
    await executar(carregarDisciplinas);
  }
});

// =====================================================================
// USUÁRIOS (alunos e professores)
// =====================================================================
async function carregarUsuarios() {
  usuarios = await secretaria.listarUsuarios();
  const rotulo = { aluno: 'Aluno', professor: 'Professor', secretaria: 'Secretaria' };
  const cor = { aluno: 'primary', professor: 'success', secretaria: 'dark' };

  $('tabela-usuarios').innerHTML = usuarios.length
    ? usuarios.map((u) => `
      <tr>
        <td>${escaparHTML(u.nome)}</td>
        <td><span class="badge text-bg-${cor[u.tipo]}">${rotulo[u.tipo]}</span></td>
        <td>${escaparHTML(u.email)}</td>
        <td>${u.tipo === 'aluno'
          ? `${escaparHTML(u.matricula ?? '-')}<br><small class="text-body-secondary">${escaparHTML(u.cursos?.nome ?? 'Sem curso')}</small>`
          : '-'}</td>
        <td class="text-end">${u.tipo === 'secretaria' || u.id === secretaria.id ? '' : botoesAcao('usuario', u.id)}</td>
      </tr>`).join('')
    : linhaVazia(5, 'Nenhum usuário.');

  document.querySelectorAll('[data-lista-professores]').forEach((select) => {
    select.innerHTML = opcoes(usuarios.filter((u) => u.tipo === 'professor'), { vazio: 'A definir' });
  });
}

/** Mostra/esconde campos conforme o tipo (aluno x professor) e o modo (novo x edição). */
function atualizarCamposUsuario() {
  const ehAluno = $('usuario-tipo').value === 'aluno';
  const editando = Boolean($('usuario-id').value);
  const alternar = (seletor, visivel) => {
    document.querySelectorAll(seletor).forEach((bloco) => {
      bloco.classList.toggle('d-none', !visivel);
      // campos desabilitados não são validados nem enviados
      bloco.querySelectorAll('input, select').forEach((campo) => { campo.disabled = !visivel; });
    });
  };
  alternar('[data-so-aluno]', ehAluno);
  alternar('[data-so-cadastro]', !editando);
  $('usuario-email').disabled = editando; // o e-mail é o login no Supabase Auth
  $('form-usuario').querySelector('[data-titulo-form]').textContent = editando ? 'Editar usuário' : 'Novo usuário';
}

$('usuario-tipo').addEventListener('change', atualizarCamposUsuario);

$('form-usuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!formularioValido(form)) return;

  const id = $('usuario-id').value;
  const dados = {
    nome: $('usuario-nome').value.trim(),
    email: $('usuario-email').value.trim(),
    senha: $('usuario-senha').value,
    tipo: $('usuario-tipo').value,
    matricula: $('usuario-matricula').value.trim(),
    cursoId: Number($('usuario-curso').value) || null,
  };
  const botao = form.querySelector('[type=submit]');
  const ok = await comCarregamento(botao, () => executar(() => (id
    ? secretaria.atualizarUsuario(id, dados)
    : secretaria.cadastrarUsuario(dados))));
  if (ok) {
    form.reset();
    mostrarAlerta(id ? 'Usuário atualizado.' : `Usuário cadastrado! Login: ${dados.email}`, 'success');
    await executar(carregarUsuarios);
  }
});

// =====================================================================
// CURRÍCULOS E PERÍODO DE MATRÍCULAS
// =====================================================================
async function carregarCurriculos() {
  curriculos = await Curriculo.listar();
  $('tabela-curriculos').innerHTML = curriculos.length
    ? curriculos.map((c) => {
      const s = c.situacao();
      return `
        <tr>
          <td><strong>${escaparHTML(c.semestre)}</strong></td>
          <td>${escaparHTML(c.cursoNome)}</td>
          <td><small>${formatarData(c.inicioMatriculas)}<br>até ${formatarData(c.fimMatriculas)}</small></td>
          <td><span class="badge text-bg-${s.cor}">${s.texto}</span></td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-primary" data-gerenciar="${c.id}" title="Disciplinas do currículo"><i class="bi bi-list-check"></i> Disciplinas</button>
            ${c.encerrado ? '' : `<button class="btn btn-sm btn-warning" data-encerrar="${c.id}" title="Encerrar período"><i class="bi bi-lock"></i> Encerrar</button>`}
            <button class="btn btn-sm btn-outline-danger" data-excluir="curriculo" data-id="${c.id}" title="Excluir"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`;
    }).join('')
    : linhaVazia(5, 'Nenhum currículo gerado.');
}

$('form-curriculo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!formularioValido(form)) return;
  const inicio = $('curriculo-inicio').value;
  const fim = $('curriculo-fim').value;
  if (new Date(fim) <= new Date(inicio)) {
    mostrarAlerta('O fim das matrículas deve ser depois do início.');
    return;
  }

  const cursoId = Number($('curriculo-curso').value);
  const ok = await executar(async () => {
    const novo = await secretaria.gerarCurriculo({
      semestre: $('curriculo-semestre').value.trim(),
      cursoId,
      inicioMatriculas: inicio,
      fimMatriculas: fim,
    });
    if ($('curriculo-incluir-todas').checked) {
      for (const d of disciplinas.filter((x) => x.cursoId === cursoId)) {
        await secretaria.adicionarDisciplinaAoCurriculo({ curriculoId: novo.id, disciplinaId: d.id });
      }
    }
  });
  if (ok) {
    form.reset();
    form.classList.remove('was-validated');
    $('curriculo-incluir-todas').checked = true;
    mostrarAlerta('Currículo gerado! Clique em "Disciplinas" para definir os professores.', 'success');
    await executar(carregarCurriculos);
  }
});

async function encerrarPeriodo(curriculo) {
  const msg = `Encerrar o período de matrículas de ${curriculo.cursoNome} (${curriculo.semestre})?\n\n`
    + `Disciplinas com ${MIN_ALUNOS_PARA_ATIVAR} ou mais alunos ficarão ATIVAS e as demais serão CANCELADAS. `
    + 'Essa ação não pode ser desfeita.';
  if (!confirm(msg)) return;
  const ok = await executar(() => secretaria.encerrarPeriodoDeMatriculas(curriculo));
  if (ok) {
    mostrarAlerta('Período encerrado. Veja a situação de cada disciplina em "Disciplinas".', 'success');
    await executar(async () => { await carregarCurriculos(); await carregarCobrancas(); });
  }
}

// ---------- Modal com as disciplinas (ofertas) do currículo ----------
async function abrirOfertas(curriculo) {
  curriculoNoModal = curriculo;
  $('titulo-modal-ofertas').textContent = `${curriculo.cursoNome} · ${curriculo.semestre}`;
  $('alertas-modal').innerHTML = '';
  $('form-oferta').classList.toggle('d-none', curriculo.encerrado);
  await executar(carregarOfertas, 'alertas-modal');
  modalOfertas.show();
}

async function carregarOfertas() {
  const ofertas = await Oferta.listarPorCurriculo(curriculoNoModal.id);
  const professores = usuarios.filter((u) => u.tipo === 'professor');
  const encerrado = curriculoNoModal.encerrado;

  // Só oferece disciplinas do curso que ainda não estão no currículo
  const jaIncluidas = new Set(ofertas.map((o) => o.disciplinaId));
  const disponiveis = disciplinas.filter((d) => d.cursoId === curriculoNoModal.cursoId && !jaIncluidas.has(d.id));
  $('oferta-disciplina').innerHTML = opcoes(disponiveis, { vazio: disponiveis.length ? 'Selecione...' : 'Todas já incluídas' });

  $('tabela-ofertas').innerHTML = ofertas.length
    ? ofertas.map((o) => `
      <tr>
        <td>${escaparHTML(o.disciplinaNome)}</td>
        <td>
          <select class="form-select form-select-sm" data-professor-oferta="${o.id}" ${encerrado ? 'disabled' : ''}>
            ${opcoes(professores, { vazio: 'A definir' })}
          </select>
        </td>
        <td>${o.totalInscritos}/${MAX_ALUNOS_POR_DISCIPLINA}</td>
        <td>${BADGE_STATUS[o.statusExibicao()]}</td>
        <td class="text-end">
          ${encerrado ? '' : `<button class="btn btn-sm btn-outline-danger" data-remover-oferta="${o.id}" title="Remover do currículo"><i class="bi bi-trash"></i></button>`}
        </td>
      </tr>`).join('')
    : linhaVazia(5, 'Nenhuma disciplina neste currículo.');

  // marca o professor atual de cada disciplina
  ofertas.forEach((o) => {
    document.querySelector(`[data-professor-oferta="${o.id}"]`).value = o.professorId ?? '';
  });
}

$('form-oferta').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!$('oferta-disciplina').value) return;
  const ok = await executar(() => secretaria.adicionarDisciplinaAoCurriculo({
    curriculoId: curriculoNoModal.id,
    disciplinaId: Number($('oferta-disciplina').value),
    professorId: $('oferta-professor').value || null,
  }), 'alertas-modal');
  if (ok) await executar(carregarOfertas, 'alertas-modal');
});

// Trocar o professor de uma disciplina direto na tabela
document.addEventListener('change', async (e) => {
  const select = e.target.closest('[data-professor-oferta]');
  if (!select) return;
  const ok = await executar(
    () => Oferta.definirProfessor(Number(select.dataset.professorOferta), select.value || null),
    'alertas-modal',
  );
  if (ok) mostrarAlerta('Professor atualizado.', 'success', 'alertas-modal');
});

// =====================================================================
// COBRANÇAS
// =====================================================================
async function carregarCobrancas() {
  const cobrancas = await Cobranca.listar();
  $('tabela-cobrancas').innerHTML = cobrancas.length
    ? cobrancas.map((c) => `
      <tr>
        <td>${escaparHTML(c.alunoNome)}</td>
        <td>${escaparHTML(c.alunoMatricula || '-')}</td>
        <td>${escaparHTML(c.cursoNome)} · ${escaparHTML(c.semestre)}</td>
        <td class="text-center">${c.qtdDisciplinas}</td>
        <td>${formatarMoeda(c.valorTotal)}</td>
        <td>${formatarData(c.atualizadoEm)}</td>
      </tr>`).join('')
    : linhaVazia(6, 'Nenhum aluno se matriculou ainda.');
}

// Recarrega as cobranças sempre que a aba é aberta
document.querySelector('[data-bs-target="#aba-cobrancas"]')
  .addEventListener('shown.bs.tab', () => executar(carregarCobrancas));

// =====================================================================
// EDITAR / EXCLUIR (delegação de eventos)
// =====================================================================
const formularios = {
  curso: (id) => {
    const c = cursos.find((x) => x.id === id);
    $('curso-id').value = c.id;
    $('curso-nome').value = c.nome;
    $('curso-creditos').value = c.creditos;
    return 'form-curso';
  },
  disciplina: (id) => {
    const d = disciplinas.find((x) => x.id === id);
    $('disciplina-id').value = d.id;
    $('disciplina-nome').value = d.nome;
    $('disciplina-curso').value = d.cursoId;
    $('disciplina-creditos').value = d.creditos;
    $('disciplina-valor').value = d.valor;
    return 'form-disciplina';
  },
  usuario: (id) => {
    const u = usuarios.find((x) => x.id === id);
    $('usuario-id').value = u.id;
    $('usuario-tipo').value = u.tipo;
    $('usuario-nome').value = u.nome;
    $('usuario-email').value = u.email;
    $('usuario-matricula').value = u.matricula ?? '';
    $('usuario-curso').value = u.curso_id ?? '';
    atualizarCamposUsuario();
    return 'form-usuario';
  },
};

const exclusoes = {
  curso: { acao: (id) => Curso.excluir(id), recarregar: () => Promise.all([carregarCursos(), carregarDisciplinas(), carregarCurriculos()]), aviso: 'As disciplinas e currículos do curso também serão excluídos.' },
  disciplina: { acao: (id) => Disciplina.excluir(id), recarregar: carregarDisciplinas, aviso: '' },
  usuario: { acao: (id) => secretaria.removerUsuario(id), recarregar: carregarUsuarios, aviso: 'As matrículas deste usuário também serão removidas.' },
  curriculo: { acao: (id) => Curriculo.excluir(id), recarregar: carregarCurriculos, aviso: 'Todas as matrículas deste currículo serão apagadas.' },
};

document.addEventListener('click', async (e) => {
  const editar = e.target.closest('[data-editar]');
  const excluir = e.target.closest('[data-excluir]');
  const gerenciar = e.target.closest('[data-gerenciar]');
  const encerrar = e.target.closest('[data-encerrar]');
  const removerOferta = e.target.closest('[data-remover-oferta]');

  if (editar) {
    const tipo = editar.dataset.editar;
    const id = tipo === 'usuario' ? editar.dataset.id : Number(editar.dataset.id);
    const formId = formularios[tipo](id);
    const form = $(formId);
    form.classList.remove('was-validated');
    form.querySelector('[data-titulo-form]').textContent = `Editar ${tipo === 'usuario' ? 'usuário' : tipo}`;
    form.scrollIntoView({ behavior: 'smooth' });
  }

  if (excluir) {
    const tipo = excluir.dataset.excluir;
    const id = tipo === 'usuario' ? excluir.dataset.id : Number(excluir.dataset.id);
    const { acao, recarregar, aviso } = exclusoes[tipo];
    if (!confirm(`Confirma a exclusão? ${aviso}`)) return;
    const ok = await executar(() => acao(id));
    if (ok) {
      mostrarAlerta('Registro excluído.', 'success');
      await executar(recarregar);
    }
  }

  if (gerenciar) await abrirOfertas(curriculos.find((c) => c.id === Number(gerenciar.dataset.gerenciar)));
  if (encerrar) await encerrarPeriodo(curriculos.find((c) => c.id === Number(encerrar.dataset.encerrar)));

  if (removerOferta) {
    if (!confirm('Remover esta disciplina do currículo? As matrículas nela serão apagadas.')) return;
    const ok = await executar(() => Oferta.remover(Number(removerOferta.dataset.removerOferta)), 'alertas-modal');
    if (ok) await executar(carregarOfertas, 'alertas-modal');
  }
});

// "Limpar" volta o formulário para o modo "novo"
document.querySelectorAll('form').forEach((form) => {
  form.addEventListener('reset', () => {
    form.classList.remove('was-validated');
    setTimeout(() => {
      form.querySelectorAll('input[type=hidden]').forEach((campo) => { campo.value = ''; });
      const titulo = form.querySelector('[data-titulo-form]');
      if (titulo && form.id === 'form-curso') titulo.textContent = 'Novo curso';
      if (titulo && form.id === 'form-disciplina') titulo.textContent = 'Nova disciplina';
      if (form.id === 'form-usuario') atualizarCamposUsuario();
    });
  });
});

iniciar();
