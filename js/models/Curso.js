import { supabase } from '../supabaseClient.js';

export default class Curso {
  constructor({ id, nome, creditos }) {
    this.id = id;
    this.nome = nome;
    this.creditos = creditos;
  }

  static async listar() {
    const { data, error } = await supabase.from('cursos').select('*').order('nome');
    if (error) throw error;
    return data.map((c) => new Curso(c));
  }

  /** Cria (sem id) ou atualiza (com id). */
  static async salvar({ id, nome, creditos }) {
    const dados = { nome, creditos };
    const { error } = id
      ? await supabase.from('cursos').update(dados).eq('id', id)
      : await supabase.from('cursos').insert(dados);
    if (error) throw error;
  }

  static async excluir(id) {
    const { error } = await supabase.from('cursos').delete().eq('id', id);
    if (error) throw error;
  }
}
