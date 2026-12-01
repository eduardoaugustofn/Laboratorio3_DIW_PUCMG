import Usuario from './Usuario.js';
import { supabase, criarClienteTemporario } from '../supabaseClient.js';
import Curriculo from './Curriculo.js';
import Oferta from './Oferta.js';

// A secretaria gera o currículo de cada semestre e mantém as
// informações de disciplinas, professores e alunos.
export default class Secretaria extends Usuario {
  /**
   * Cria o login (Supabase Auth) e o perfil de um aluno ou professor.
   * O trigger do banco cria o perfil como 'aluno'; em seguida a
   * secretaria grava o tipo correto e os dados de aluno.
   */
  async cadastrarUsuario({ nome, email, senha, tipo, matricula, cursoId }) {
    const temporario = criarClienteTemporario();
    const { data, error } = await temporario.auth.signUp({
      email,
      password: senha,
      options: { data: { nome } },
    });
    if (error) throw error;
    // Com "Confirm email" ligado o Supabase devolve um usuário falso para e-mails repetidos.
    if (!data.user || data.user.identities?.length === 0) {
      throw new Error('Este e-mail já está cadastrado.');
    }
    await this.atualizarUsuario(data.user.id, { nome, tipo, matricula, cursoId });
  }

  async atualizarUsuario(id, { nome, tipo, matricula, cursoId }) {
    const ehAluno = tipo === 'aluno';
    const { data, error } = await supabase
      .from('usuarios')
      .update({
        nome,
        tipo,
        matricula: ehAluno ? matricula || null : null,
        curso_id: ehAluno ? cursoId || null : null,
      })
      .eq('id', id)
      .select();
    if (error) throw error;
    if (!data.length) throw new Error('Usuário não encontrado ou sem permissão para alterar.');
  }

  async listarUsuarios() {
    const { data, error } = await supabase
      .from('usuarios').select('*, cursos(nome)').order('nome');
    if (error) throw error;
    return data;
  }

  async listarProfessores() {
    const { data, error } = await supabase
      .from('usuarios').select('id, nome').eq('tipo', 'professor').order('nome');
    if (error) throw error;
    return data;
  }

  /** Remove o perfil (o login no Auth pode ser apagado no painel do Supabase). */
  async removerUsuario(id) {
    const { error } = await supabase.from('usuarios').delete().eq('id', id);
    if (error) throw error;
  }

  gerarCurriculo(dados) {
    return Curriculo.salvar(dados);
  }

  adicionarDisciplinaAoCurriculo(dados) {
    return Oferta.adicionar(dados);
  }

  encerrarPeriodoDeMatriculas(curriculo) {
    return curriculo.encerrarPeriodo();
  }
}
