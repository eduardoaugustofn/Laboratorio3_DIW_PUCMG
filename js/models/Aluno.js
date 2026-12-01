import Usuario from './Usuario.js';
import Curriculo from './Curriculo.js';
import Oferta from './Oferta.js';
import Matricula from './Matricula.js';
import Cobranca from './Cobranca.js';

export default class Aluno extends Usuario {
  constructor(dados) {
    super(dados);
    this.matricula = dados.matricula; // número de matrícula do aluno
    this.cursoId = dados.curso_id;
  }

  buscarCurriculoAtual() {
    return Curriculo.buscarAtualDoCurso(this.cursoId);
  }

  listarDisciplinasOferecidas(curriculoId) {
    return Oferta.listarPorCurriculo(curriculoId);
  }

  listarMinhasMatriculas(curriculoId) {
    return Matricula.listarDoAluno(this.id, curriculoId);
  }

  /** tipo: 'obrigatoria' (1ª opção, até 4) ou 'optativa' (até 2) */
  matricular(ofertaId, tipo) {
    return Matricula.criar(this.id, ofertaId, tipo);
  }

  cancelarMatricula(matriculaId) {
    return Matricula.cancelar(matriculaId);
  }

  consultarCobranca(curriculoId) {
    return Cobranca.buscar(this.id, curriculoId);
  }
}
