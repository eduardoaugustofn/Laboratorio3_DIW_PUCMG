import { supabase } from '../supabaseClient.js';

// Currículo de um curso em um semestre + o período de matrículas dele.
export default class Curriculo {
  constructor({ id, semestre, curso_id, cursos, inicio_matriculas, fim_matriculas, encerrado }) {
    this.id = id;
    this.semestre = semestre;
    this.cursoId = curso_id;
    this.cursoNome = cursos?.nome ?? '';
    this.inicioMatriculas = inicio_matriculas;
    this.fimMatriculas = fim_matriculas;
    this.encerrado = encerrado;
  }

  /** O aluno só pode se matricular/cancelar enquanto isso for true. */
  periodoAberto(agora = new Date()) {
    return !this.encerrado
      && agora >= new Date(this.inicioMatriculas)
      && agora <= new Date(this.fimMatriculas);
  }

  situacao(agora = new Date()) {
    if (this.encerrado) return { texto: 'Período encerrado', cor: 'secondary' };
    if (agora < new Date(this.inicioMatriculas)) return { texto: 'Aguardando início', cor: 'info' };
    if (agora > new Date(this.fimMatriculas)) return { texto: 'Prazo terminou (falta encerrar)', cor: 'warning' };
    return { texto: 'Matrículas abertas', cor: 'success' };
  }

  /** Fecha o período: disciplinas com 3+ alunos ficam ativas, as demais são canceladas. */
  async encerrarPeriodo() {
    const { error } = await supabase.rpc('encerrar_periodo', { p_curriculo_id: this.id });
    if (error) throw error;
  }

  static async listar() {
    const { data, error } = await supabase
      .from('curriculos')
      .select('*, cursos(nome)')
      .order('inicio_matriculas', { ascending: false });
    if (error) throw error;
    return data.map((c) => new Curriculo(c));
  }

  /** Currículo mais recente do curso do aluno (ou null). */
  static async buscarAtualDoCurso(cursoId) {
    if (!cursoId) return null;
    const { data, error } = await supabase
      .from('curriculos')
      .select('*, cursos(nome)')
      .eq('curso_id', cursoId)
      .order('inicio_matriculas', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data ? new Curriculo(data) : null;
  }

  static async salvar({ id, semestre, cursoId, inicioMatriculas, fimMatriculas }) {
    const dados = {
      semestre,
      curso_id: cursoId,
      inicio_matriculas: new Date(inicioMatriculas).toISOString(),
      fim_matriculas: new Date(fimMatriculas).toISOString(),
    };
    const { data, error } = id
      ? await supabase.from('curriculos').update(dados).eq('id', id).select().single()
      : await supabase.from('curriculos').insert(dados).select().single();
    if (error) throw error;
    return new Curriculo(data);
  }

  static async excluir(id) {
    const { error } = await supabase.from('curriculos').delete().eq('id', id);
    if (error) throw error;
  }
}
