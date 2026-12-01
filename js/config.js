// =============================================================
//  Configuração do Supabase
//  Supabase > Project Settings > API (ou "Connect"):
//    - Project URL      -> SUPABASE_URL
//    - anon public key  -> SUPABASE_ANON_KEY
//  A chave "anon" pode ficar no front-end: quem protege os dados
//  são as políticas de RLS do arquivo database/schema.sql.
//  NUNCA coloque aqui a chave "service_role".
// =============================================================
export const SUPABASE_URL = 'COLE_AQUI_A_URL_DO_PROJETO';
export const SUPABASE_ANON_KEY = 'COLE_AQUI_A_ANON_KEY';
