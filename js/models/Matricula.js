import { supabase } from '../supabaseClient.js';
import Oferta from './Oferta.js';

export default class Matricula {
  constructor(d) {
    this.id = d.id;
    this.alunoId = d.aluno_id;
    this.ofertaId = d.oferta_id;
    this.tipo = d.tipo; // 'obrigatoria' (1ª opção) | 'optativa'
    this.criadoEm = d.criado_em;
    this.oferta = d.ofertas ? new Oferta(d.ofertas) : null;
    this.aluno = d.aluno ?? null; // { nome, email, matricula } (visão do professor)
  }

  /** Matrículas de um aluno em um currículo (semestre). */
  static async listarDoAluno(alunoId, curriculoId) {
    const { data, error } = await supabase
      .from('matriculas')
      .select('*, ofertas!inner(*, disciplinas(nome, creditos, valor), professor:usuarios(nome))')
      .eq('aluno_id', alunoId)
      .eq('ofertas.curriculo_id', curriculoId)
      .order('criado_em');
    if (error) throw error;
    return data.map((m) => new Matricula(m));
  }

  /** Alunos matriculados em uma disciplina (usado pelo professor). */
  static async listarDaOferta(ofertaId) {
    const { data, error } = await supabase
      .from('matriculas')
      .select('*, aluno:usuarios(nome, email, matricula)')
      .eq('oferta_id', ofertaId);
    if (error) throw error;
    return data.map((m) => new Matricula(m))
      .sort((a, b) => (a.aluno?.nome ?? '').localeCompare(b.aluno?.nome ?? ''));
  }

  /** As regras (período, 60 vagas, 4 + 2) são validadas pelo trigger no banco. */
  static async criar(alunoId, ofertaId, tipo) {
    const { error } = await supabase
      .from('matriculas').insert({ aluno_id: alunoId, oferta_id: ofertaId, tipo });
    if (error) {
      if (error.code === '23505') throw new Error('Você já está matriculado nesta disciplina.');
      throw error;
    }
  }

  static async cancelar(id) {
    const { data, error } = await supabase.from('matriculas').delete().eq('id', id).select();
    if (error) throw error;
    if (!data.length) throw new Error('Não foi possível cancelar esta matrícula.');
  }
}
