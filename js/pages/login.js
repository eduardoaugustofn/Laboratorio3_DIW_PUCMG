import { supabaseConfigurado } from '../supabaseClient.js';
import { login, usuarioAtual, paginaInicial } from '../auth.js';
import { mostrarAlerta, comCarregamento } from '../ui.js';

const form = document.getElementById('form-login');
const botao = document.getElementById('btn-entrar');

async function iniciar() {
  if (!supabaseConfigurado) {
    mostrarAlerta('Supabase não configurado: preencha SUPABASE_URL e SUPABASE_ANON_KEY em js/config.js.', 'warning');
    botao.disabled = true;
    return;
  }
  // Já está logado? Vai direto para a página do seu perfil.
  const usuario = await usuarioAtual();
  if (usuario) window.location.href = paginaInicial(usuario);
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;

  const email = document.getElementById('email').value.trim();
  const senha = document.getElementById('senha').value;

  await comCarregamento(botao, async () => {
    try {
      const usuario = await login(email, senha);
      window.location.href = paginaInicial(usuario);
    } catch (erro) {
      mostrarAlerta(erro.message);
    }
  });
});

iniciar();
