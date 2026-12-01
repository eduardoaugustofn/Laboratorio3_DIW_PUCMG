import { supabase } from '../supabaseClient.js';
import { MAX_ALUNOS_POR_DISCIPLINA } from '../regras.js';
import Curriculo from './Curriculo.js';

const CAMPOS = '*, disciplinas(nome, creditos, valor), professor:usuarios(nome)';

// Disciplina oferecida em um currículo (semestre), com seu professor.
export default class Oferta {
  constructor(d) {
    this.id = d.id;
    this.curriculoId = d.curriculo_id;
    this.disciplinaId = d.disciplina_id;
    this.professorId = d.professor_id;
    this.status = d.status; // 'aberta' | 'ativa' | 'cancelada'
    this.totalInscritos = d.total_inscritos;
    this.disciplinaNome = d.disciplinas?.nome ?? '';
    this.creditos = d.disciplinas?.creditos ?? 0;
    this.valor = Number(d.disciplinas?.valor ?? 0);
    this.professorNome = d.professor?.nome ?? null;
    this.curriculo = d.curriculos ? new Curriculo(d.curriculos) : null;
  }

  vagasRestantes() {
    return Math.max(0, MAX_ALUNOS_POR_DISCIPLINA - this.totalInscritos);
  }

  /** 60 alunos: inscrições encerradas para esta disciplina. */
  estaLotada() {
    return this.totalInscritos >= MAX_ALUNOS_POR_DISCIPLINA;
  }

  aceitaMatriculas() {
    return this.status === 'aberta' && !this.estaLotada();
  }

  /** Chave para BADGE_STATUS da ui.js */
  statusExibicao() {
    return this.status === 'aberta' && this.estaLotada() ? 'lotada' : this.status;
  }

  static async listarPorCurriculo(curriculoId) {
    const { data, error } = await supabase
      .from('ofertas').select(CAMPOS).eq('curriculo_id', curriculoId);
    if (error) throw error;
    return data.map((o) => new Oferta(o))
      .sort((a, b) => a.disciplinaNome.localeCompare(b.disciplinaNome));
  }

  static async listarDoProfessor(professorId) {
    const { data, error } = await supabase
      .from('ofertas')
      .select(`${CAMPOS}, curriculos(*, cursos(nome))`)
      .eq('professor_id', professorId);
    if (error) throw error;
    return data.map((o) => new Oferta(o));
  }

  static async adicionar({ curriculoId, disciplinaId, professorId }) {
    const { error } = await supabase.from('ofertas').insert({
      curriculo_id: curriculoId,
      disciplina_id: disciplinaId,
      professor_id: professorId || null,
    });
    if (error) throw error;
  }

  static async definirProfessor(id, professorId) {
    const { error } = await supabase
      .from('ofertas').update({ professor_id: professorId || null }).eq('id', id);
    if (error) throw error;
  }

  static async remover(id) {
    const { error } = await supabase.from('ofertas').delete().eq('id', id);
    if (error) throw error;
  }
}
