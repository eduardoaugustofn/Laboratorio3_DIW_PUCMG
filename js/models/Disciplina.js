import { supabase } from '../supabaseClient.js';

export default class Disciplina {
  constructor({ id, nome, creditos, valor, curso_id, cursos }) {
    this.id = id;
    this.nome = nome;
    this.creditos = creditos;
    this.valor = Number(valor);
    this.cursoId = curso_id;
    this.cursoNome = cursos?.nome ?? '';
  }

  static async listar(cursoId = null) {
    let consulta = supabase.from('disciplinas').select('*, cursos(nome)').order('nome');
    if (cursoId) consulta = consulta.eq('curso_id', cursoId);
    const { data, error } = await consulta;
    if (error) throw error;
    return data.map((d) => new Disciplina(d));
  }

  static async salvar({ id, nome, creditos, valor, cursoId }) {
    const dados = { nome, creditos, valor, curso_id: cursoId };
    const { error } = id
      ? await supabase.from('disciplinas').update(dados).eq('id', id)
      : await supabase.from('disciplinas').insert(dados);
    if (error) throw error;
  }

  static async excluir(id) {
    const { error } = await supabase.from('disciplinas').delete().eq('id', id);
    if (error) throw error;
  }
}
