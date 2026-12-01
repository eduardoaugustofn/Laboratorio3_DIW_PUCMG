import { supabase } from '../supabaseClient.js';

// Registro do sistema de cobranças. É criado/atualizado pelo banco
// (trigger) sempre que o aluno se matricula ou cancela uma matrícula.
export default class Cobranca {
  constructor(d) {
    this.id = d.id;
    this.alunoId = d.aluno_id;
    this.curriculoId = d.curriculo_id;
    this.qtdDisciplinas = d.qtd_disciplinas;
    this.valorTotal = Number(d.valor_total);
    this.atualizadoEm = d.atualizado_em;
    this.alunoNome = d.usuarios?.nome ?? '';
    this.alunoMatricula = d.usuarios?.matricula ?? '';
    this.semestre = d.curriculos?.semestre ?? '';
    this.cursoNome = d.curriculos?.cursos?.nome ?? '';
  }

  static async buscar(alunoId, curriculoId) {
    const { data, error } = await supabase
      .from('cobrancas').select('*')
      .eq('aluno_id', alunoId).eq('curriculo_id', curriculoId)
      .maybeSingle();
    if (error) throw error;
    return data ? new Cobranca(data) : null;
  }

  static async listar() {
    const { data, error } = await supabase
      .from('cobrancas')
      .select('*, usuarios(nome, matricula), curriculos(semestre, cursos(nome))')
      .order('atualizado_em', { ascending: false });
    if (error) throw error;
    return data.map((c) => new Cobranca(c));
  }
}
