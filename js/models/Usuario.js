// Classe base de todos os usuários do sistema (todos têm login e senha).
export default class Usuario {
  constructor({ id, nome, email, tipo }) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.tipo = tipo; // 'aluno' | 'professor' | 'secretaria'
  }
}
