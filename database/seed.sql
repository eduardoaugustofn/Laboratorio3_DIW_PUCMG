-- =====================================================================
--  Dados de exemplo (opcional). Rode DEPOIS do schema.sql.
--  Usuários NÃO são criados aqui: eles precisam existir no Supabase Auth
--  (veja o passo a passo no README).
-- =====================================================================

insert into public.cursos (nome, creditos) values
  ('Engenharia de Software', 240),
  ('Ciência da Computação', 260);

insert into public.disciplinas (nome, creditos, valor, curso_id)
select d.nome, d.creditos, d.valor, c.id
  from public.cursos c
  join (values
    ('Engenharia de Software', 'Desenvolvimento de Interfaces Web', 4, 650.00),
    ('Engenharia de Software', 'Algoritmos e Estruturas de Dados II', 4, 650.00),
    ('Engenharia de Software', 'Modelagem de Sistemas', 4, 650.00),
    ('Engenharia de Software', 'Banco de Dados', 4, 650.00),
    ('Engenharia de Software', 'Cálculo II', 4, 600.00),
    ('Engenharia de Software', 'Gestão de Projetos (Optativa)', 2, 320.00),
    ('Engenharia de Software', 'Libras (Optativa)', 2, 320.00),
    ('Ciência da Computação',  'Teoria da Computação', 4, 650.00),
    ('Ciência da Computação',  'Redes de Computadores', 4, 650.00)
  ) as d(curso, nome, creditos, valor) on d.curso = c.nome;

-- Currículo de 2027/1 de Engenharia de Software com o período de
-- matrículas ABERTO a partir de agora por 30 dias.
insert into public.curriculos (semestre, curso_id, inicio_matriculas, fim_matriculas)
select '2027/1', id, now() - interval '1 hour', now() + interval '30 days'
  from public.cursos where nome = 'Engenharia de Software';

-- Coloca todas as disciplinas de Eng. de Software no currículo
-- (o professor é escolhido depois pela tela da secretaria).
insert into public.ofertas (curriculo_id, disciplina_id)
select cu.id, d.id
  from public.curriculos cu
  join public.disciplinas d on d.curso_id = cu.curso_id
 where cu.semestre = '2027/1';
