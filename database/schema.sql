-- =====================================================================
--  Sistema de Matrículas - Esquema do banco (Supabase / PostgreSQL)
--  Como usar: Supabase > SQL Editor > New query > cole tudo > Run
-- =====================================================================
--  Regras de negócio garantidas AQUI no banco (não só na tela):
--   * Aluno: no máximo 4 disciplinas obrigatórias (1ª opção) + 2 optativas
--   * Matrícula/cancelamento só durante o período de matrículas
--   * Máximo de 60 alunos por disciplina (depois disso, inscrições encerradas)
--   * Ao encerrar o período: disciplina com >= 3 alunos fica ATIVA,
--     com menos de 3 é CANCELADA
--   * A cada matrícula/cancelamento o sistema de cobranças é notificado
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

create table public.cursos (
  id        bigint generated always as identity primary key,
  nome      text not null unique,
  creditos  int  not null check (creditos > 0)
);

-- Perfil de cada usuário. O "id" é o mesmo do usuário no Supabase Auth.
create table public.usuarios (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null,
  email      text not null,
  tipo       text not null default 'aluno'
             check (tipo in ('aluno', 'professor', 'secretaria')),
  matricula  text unique,                                   -- só para alunos
  curso_id   bigint references public.cursos (id) on delete set null, -- só para alunos
  criado_em  timestamptz not null default now()
);

create table public.disciplinas (
  id        bigint generated always as identity primary key,
  nome      text not null,
  creditos  int  not null check (creditos > 0),
  valor     numeric(10, 2) not null default 0 check (valor >= 0), -- valor cobrado
  curso_id  bigint not null references public.cursos (id) on delete cascade,
  unique (curso_id, nome)
);

-- Currículo do semestre (gerado pela secretaria) + período de matrículas.
create table public.curriculos (
  id                 bigint generated always as identity primary key,
  semestre           text not null,                 -- ex.: 2027/1
  curso_id           bigint not null references public.cursos (id) on delete cascade,
  inicio_matriculas  timestamptz not null,
  fim_matriculas     timestamptz not null,
  encerrado          boolean not null default false,
  unique (semestre, curso_id),
  check (fim_matriculas > inicio_matriculas)
);

-- Disciplina oferecida em um currículo, com o professor responsável.
create table public.ofertas (
  id               bigint generated always as identity primary key,
  curriculo_id     bigint not null references public.curriculos (id) on delete cascade,
  disciplina_id    bigint not null references public.disciplinas (id) on delete cascade,
  professor_id     uuid references public.usuarios (id) on delete set null,
  status           text not null default 'aberta'
                   check (status in ('aberta', 'ativa', 'cancelada')),
  total_inscritos  int not null default 0,          -- mantido por trigger
  unique (curriculo_id, disciplina_id)
);

create table public.matriculas (
  id         bigint generated always as identity primary key,
  aluno_id   uuid not null default auth.uid() references public.usuarios (id) on delete cascade,
  oferta_id  bigint not null references public.ofertas (id) on delete cascade,
  tipo       text not null check (tipo in ('obrigatoria', 'optativa')),
  criado_em  timestamptz not null default now(),
  unique (aluno_id, oferta_id)
);

-- "Sistema de cobranças": um registro por aluno/semestre, atualizado
-- automaticamente sempre que o aluno se matricula ou cancela.
create table public.cobrancas (
  id               bigint generated always as identity primary key,
  aluno_id         uuid not null references public.usuarios (id) on delete cascade,
  curriculo_id     bigint not null references public.curriculos (id) on delete cascade,
  qtd_disciplinas  int not null default 0,
  valor_total      numeric(10, 2) not null default 0,
  atualizado_em    timestamptz not null default now(),
  unique (aluno_id, curriculo_id)
);

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES AUXILIARES
-- ---------------------------------------------------------------------

-- Tipo do usuário logado ('aluno' | 'professor' | 'secretaria').
-- security definer evita recursão infinita nas políticas de RLS.
create or replace function public.tipo_usuario()
returns text
language sql stable security definer set search_path = public
as $$
  select tipo from public.usuarios where id = auth.uid();
$$;

-- Cria o perfil automaticamente quando alguém é criado no Supabase Auth.
-- Sempre nasce como 'aluno'; a secretaria ajusta o tipo depois.
create or replace function public.criar_perfil()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.usuarios (id, nome, email, tipo)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), new.email),
          new.email,
          'aluno');
  return new;
end;
$$;

create trigger ao_criar_usuario_auth
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- Notifica o sistema de cobranças: recalcula quanto o aluno deve no semestre.
create or replace function public.notificar_cobranca(p_aluno uuid, p_curriculo bigint)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_curriculo is null
     or not exists (select 1 from public.usuarios where id = p_aluno)
     or not exists (select 1 from public.curriculos where id = p_curriculo) then
    return;
  end if;

  insert into public.cobrancas (aluno_id, curriculo_id, qtd_disciplinas, valor_total, atualizado_em)
  select p_aluno, p_curriculo, count(m.id), coalesce(sum(d.valor), 0), now()
    from public.matriculas m
    join public.ofertas o     on o.id = m.oferta_id
    join public.disciplinas d on d.id = o.disciplina_id
   where m.aluno_id = p_aluno
     and o.curriculo_id = p_curriculo
     and o.status <> 'cancelada'
  on conflict (aluno_id, curriculo_id) do update
     set qtd_disciplinas = excluded.qtd_disciplinas,
         valor_total     = excluded.valor_total,
         atualizado_em   = now();
end;
$$;

-- ---------------------------------------------------------------------
-- 3. TRIGGERS DAS REGRAS DE MATRÍCULA
-- ---------------------------------------------------------------------

-- Antes de matricular: valida período, vagas e limites 4 + 2.
create or replace function public.validar_matricula()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_oferta  public.ofertas%rowtype;
  v_curr    public.curriculos%rowtype;
  v_aluno   public.usuarios%rowtype;
  v_qtd     int;
begin
  -- "for update" trava as linhas: evita que dois alunos peguem a 60ª vaga
  -- ao mesmo tempo, ou que o mesmo aluno passe do limite com dois cliques.
  select * into v_aluno from public.usuarios where id = new.aluno_id for update;
  if v_aluno.tipo is distinct from 'aluno' then
    raise exception 'Apenas alunos podem se matricular.';
  end if;

  select * into v_oferta from public.ofertas where id = new.oferta_id for update;
  if not found then
    raise exception 'Disciplina não encontrada.';
  end if;

  select * into v_curr from public.curriculos where id = v_oferta.curriculo_id;

  if v_aluno.curso_id is distinct from v_curr.curso_id then
    raise exception 'Esta disciplina não pertence ao currículo do seu curso.';
  end if;

  if v_curr.encerrado or now() < v_curr.inicio_matriculas or now() > v_curr.fim_matriculas then
    raise exception 'Fora do período de matrículas.';
  end if;

  if exists (select 1 from public.matriculas
              where aluno_id = new.aluno_id and oferta_id = new.oferta_id) then
    raise exception 'Você já está matriculado nesta disciplina.';
  end if;

  if v_oferta.status <> 'aberta' then
    raise exception 'Esta disciplina não está aberta para matrículas.';
  end if;

  if v_oferta.total_inscritos >= 60 then
    raise exception 'Inscrições encerradas: a disciplina já atingiu o máximo de 60 alunos.';
  end if;

  select count(*) into v_qtd
    from public.matriculas m
    join public.ofertas o on o.id = m.oferta_id
   where m.aluno_id = new.aluno_id
     and o.curriculo_id = v_oferta.curriculo_id
     and m.tipo = new.tipo;

  if new.tipo = 'obrigatoria' and v_qtd >= 4 then
    raise exception 'Você já escolheu 4 disciplinas obrigatórias (1ª opção).';
  end if;
  if new.tipo = 'optativa' and v_qtd >= 2 then
    raise exception 'Você já escolheu 2 disciplinas optativas.';
  end if;

  return new;
end;
$$;

create trigger antes_de_matricular
  before insert on public.matriculas
  for each row execute function public.validar_matricula();

-- Antes de cancelar: o aluno só cancela dentro do período de matrículas.
-- (Exclusões feitas pela secretaria / em cascata não passam por essa regra.)
create or replace function public.validar_cancelamento()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_curr public.curriculos%rowtype;
begin
  if auth.uid() = old.aluno_id then
    select c.* into v_curr
      from public.curriculos c
      join public.ofertas o on o.curriculo_id = c.id
     where o.id = old.oferta_id;

    if v_curr.encerrado or now() < v_curr.inicio_matriculas or now() > v_curr.fim_matriculas then
      raise exception 'Fora do período de matrículas: não é possível cancelar.';
    end if;
  end if;
  return old;
end;
$$;

create trigger antes_de_cancelar
  before delete on public.matriculas
  for each row execute function public.validar_cancelamento();

-- Depois de matricular/cancelar: atualiza o contador de inscritos e
-- notifica o sistema de cobranças.
create or replace function public.apos_matricula()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_oferta_id bigint;
  v_aluno     uuid;
  v_curr      bigint;
begin
  if tg_op = 'INSERT' then
    v_oferta_id := new.oferta_id;  v_aluno := new.aluno_id;
  else
    v_oferta_id := old.oferta_id;  v_aluno := old.aluno_id;
  end if;

  update public.ofertas
     set total_inscritos = (select count(*) from public.matriculas where oferta_id = v_oferta_id)
   where id = v_oferta_id
  returning curriculo_id into v_curr;

  perform public.notificar_cobranca(v_aluno, v_curr);
  return null;
end;
$$;

create trigger apos_matricular_ou_cancelar
  after insert or delete on public.matriculas
  for each row execute function public.apos_matricula();

-- ---------------------------------------------------------------------
-- 4. ENCERRAR PERÍODO (chamado pela secretaria via supabase.rpc)
-- ---------------------------------------------------------------------
create or replace function public.encerrar_periodo(p_curriculo_id bigint)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  r record;
begin
  if coalesce(public.tipo_usuario(), '') <> 'secretaria' then
    raise exception 'Apenas a secretaria pode encerrar o período de matrículas.';
  end if;

  -- >= 3 inscritos: a disciplina vai ocorrer. Menos que isso: cancelada.
  update public.ofertas
     set status = case when total_inscritos >= 3 then 'ativa' else 'cancelada' end
   where curriculo_id = p_curriculo_id;

  update public.curriculos set encerrado = true where id = p_curriculo_id;

  -- Disciplinas canceladas não são cobradas: avisa a cobrança de novo.
  for r in
    select distinct m.aluno_id
      from public.matriculas m
      join public.ofertas o on o.id = m.oferta_id
     where o.curriculo_id = p_curriculo_id
  loop
    perform public.notificar_cobranca(r.aluno_id, p_curriculo_id);
  end loop;
end;
$$;

-- Permissões das tabelas para usuários logados (o RLS abaixo filtra as linhas).
-- Necessário quando o projeto foi criado sem "Grant API access to new tables".
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Funções internas não podem ser chamadas direto pelo site.
revoke execute on function public.notificar_cobranca(uuid, bigint) from public, anon, authenticated;
revoke execute on function public.encerrar_periodo(bigint) from public, anon;
grant  execute on function public.encerrar_periodo(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 5. SEGURANÇA (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.cursos      enable row level security;
alter table public.usuarios    enable row level security;
alter table public.disciplinas enable row level security;
alter table public.curriculos  enable row level security;
alter table public.ofertas     enable row level security;
alter table public.matriculas  enable row level security;
alter table public.cobrancas   enable row level security;

-- Cursos, disciplinas, currículos e ofertas: todos logados leem,
-- só a secretaria escreve.
create policy "logados leem cursos"      on public.cursos      for select to authenticated using (true);
create policy "secretaria mantém cursos" on public.cursos      for all    to authenticated
  using (public.tipo_usuario() = 'secretaria') with check (public.tipo_usuario() = 'secretaria');

create policy "logados leem disciplinas"      on public.disciplinas for select to authenticated using (true);
create policy "secretaria mantém disciplinas" on public.disciplinas for all    to authenticated
  using (public.tipo_usuario() = 'secretaria') with check (public.tipo_usuario() = 'secretaria');

create policy "logados leem curriculos"      on public.curriculos for select to authenticated using (true);
create policy "secretaria mantém curriculos" on public.curriculos for all    to authenticated
  using (public.tipo_usuario() = 'secretaria') with check (public.tipo_usuario() = 'secretaria');

create policy "logados leem ofertas"      on public.ofertas for select to authenticated using (true);
create policy "secretaria mantém ofertas" on public.ofertas for all    to authenticated
  using (public.tipo_usuario() = 'secretaria') with check (public.tipo_usuario() = 'secretaria');

-- Usuários: cada um vê o próprio perfil; todos veem os professores;
-- professor vê os alunos matriculados nas suas disciplinas; secretaria vê tudo.
create policy "ver usuarios" on public.usuarios for select to authenticated using (
  id = auth.uid()
  or tipo = 'professor'
  or public.tipo_usuario() = 'secretaria'
  or exists (
    select 1
      from public.matriculas m
      join public.ofertas o on o.id = m.oferta_id
     where m.aluno_id = usuarios.id
       and o.professor_id = auth.uid()
  )
);
create policy "secretaria altera usuarios" on public.usuarios for update to authenticated
  using (public.tipo_usuario() = 'secretaria') with check (public.tipo_usuario() = 'secretaria');
create policy "secretaria remove usuarios" on public.usuarios for delete to authenticated
  using (public.tipo_usuario() = 'secretaria');

-- Matrículas
create policy "ver matriculas" on public.matriculas for select to authenticated using (
  aluno_id = auth.uid()
  or public.tipo_usuario() = 'secretaria'
  or exists (select 1 from public.ofertas o
              where o.id = matriculas.oferta_id and o.professor_id = auth.uid())
);
create policy "aluno se matricula" on public.matriculas for insert to authenticated
  with check (aluno_id = auth.uid() and public.tipo_usuario() = 'aluno');
create policy "aluno cancela a propria matricula" on public.matriculas for delete to authenticated
  using (aluno_id = auth.uid() or public.tipo_usuario() = 'secretaria');

-- Cobranças: só leitura (quem escreve é o trigger).
create policy "ver cobrancas" on public.cobrancas for select to authenticated
  using (aluno_id = auth.uid() or public.tipo_usuario() = 'secretaria');
