// Cria o cliente do Supabase (biblioteca supabase-js, via CDN).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabaseConfigurado =
  SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.startsWith('COLE_AQUI');

export const supabase = supabaseConfigurado
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

/**
 * Cliente "descartável", sem salvar sessão. A secretaria usa para cadastrar
 * alunos/professores com auth.signUp sem ser deslogada da própria conta.
 */
export function criarClienteTemporario() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'sb-cadastro-temporario',
    },
  });
}
