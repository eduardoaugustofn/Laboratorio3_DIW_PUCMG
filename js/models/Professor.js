import Usuario from './Usuario.js';
import Oferta from './Oferta.js';
import Matricula from './Matricula.js';

export default class Professor extends Usuario {
  /** Disciplinas que o professor leciona (em todos os semestres). */
  listarDisciplinas() {
    return Oferta.listarDoProfessor(this.id);
  }

  /** Alunos matriculados em uma das disciplinas do professor. */
  listarAlunos(ofertaId) {
    return Matricula.listarDaOferta(ofertaId);
  }
}
