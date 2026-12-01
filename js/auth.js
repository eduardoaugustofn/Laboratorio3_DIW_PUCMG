// Login, logout e proteção das páginas com o Supabase Auth.
import { supabase, supabaseConfigurado } from './supabaseClient.js';
import Aluno from './models/Aluno.js';
import Professor from './models/Professor.js';
import Secretaria from './models/Secretaria.js';

const PAGINA_INICIAL = {
  aluno: 'aluno.html',
  professor: 'professor.html',
  secretaria: 'secretaria.html',
};

const CLASSES = { aluno: Aluno, professor: Professor, secretaria: Secretaria };

export async function login(email, senha) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) {
    throw new Error(error.message === 'Invalid login credentials'
      ? 'E-mail ou senha inválidos.'
      : error.message);
  }
  const usuario = await usuarioAtual();
  if (!usuario) {
    await supabase.auth.signOut();
    throw new Error('Seu login não tem perfil cadastrado. Procure a secretaria.');
  }
  return usuario;
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

/** Devolve um objeto Aluno, Professor ou Secretaria (ou null se não logado). */
export async function usuarioAtual() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase
    .from('usuarios').select('*').eq('id', session.user.id).maybeSingle();
  if (error || !data) return null;
  return new CLASSES[data.tipo](data);
}

export function paginaInicial(usuario) {
  return PAGINA_INICIAL[usuario.tipo];
}

/**
 * Chamada no início de cada página interna. Se não estiver logado (ou for
 * outro tipo de usuário) redireciona; senão preenche a navbar e devolve o usuário.
 */
export async function protegerPagina(tipoEsperado) {
  if (!supabaseConfigurado) {
    window.location.href = 'index.html';
    return null;
  }
  const usuario = await usuarioAtual();
  if (!usuario) {
    window.location.href = 'index.html';
    return null;
  }
  if (usuario.tipo !== tipoEsperado) {
    window.location.href = paginaInicial(usuario);
    return null;
  }
  document.querySelectorAll('[data-nome-usuario]').forEach((el) => { el.textContent = usuario.nome; });
  document.querySelectorAll('[data-acao="sair"]').forEach((b) => b.addEventListener('click', logout));
  document.body.classList.remove('carregando');
  return usuario;
}
