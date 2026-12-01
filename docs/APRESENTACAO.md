# Roteiro da apresentação final (~10 min)

## 1. O problema (1 min)
- Universidade quer informatizar as matrículas.
- Regras-chave: 4 obrigatórias + 2 optativas, máx. 60 alunos, mín. 3 para a disciplina acontecer, período de matrículas, cobrança notificada.

## 2. Modelos (2 min)
- Mostrar o **diagrama de casos de uso** e as **histórias de usuário** (README).
- Mostrar o **diagrama de classes v2** e a tabela de mudanças da v1 → v2 em [`docs/diagramas`](diagramas/README.md).
  - Destaque: criação da classe `Oferta` e o período dentro do `Curriculo`.

## 3. Demonstração (5 min)
1. **Secretaria** entra → aba *Currículos* → abre "Disciplinas" do 2027/1 e escolhe professores.
2. **Secretaria** → aba *Alunos e professores* → cadastra um aluno ao vivo.
3. **Aluno** entra → matricula 4 como 1ª opção e 2 optativas → tenta a 5ª obrigatória (**erro esperado**) → mostra a cobrança mudando.
4. **Aluno** cancela uma matrícula → cobrança atualiza.
5. **Professor** entra → abre a disciplina → vê os alunos.
6. **Secretaria** → *Encerrar* o período → disciplinas com ≥ 3 alunos ficam **Ativas**, as outras **Canceladas**.
7. Aba *Cobranças* → valores atualizados (canceladas não são cobradas).

## 4. Modelo × código (1 min)
- Cada classe do diagrama = um arquivo em `js/models/` (abrir `Aluno.js` e mostrar os métodos do diagrama).
- Arquitetura: páginas HTML → `js/pages` (tela) → `js/models` (domínio) → Supabase.

## 5. Segurança e regras no banco (1 min)
- Regras em **triggers** no PostgreSQL (`database/schema.sql`): mesmo chamando a API direto, ninguém burla o limite de 60 ou o 4 + 2.
- **RLS**: aluno só vê as próprias matrículas; professor só vê os alunos das suas disciplinas.

## Contas para a demo (criar antes)
| Perfil | E-mail | Observação |
| :--- | :--- | :--- |
| Secretaria | criada no painel do Supabase | promovida com o `update` do README |
| Professor | cadastrado pela secretaria | |
| 3 alunos de Eng. de Software | cadastrados pela secretaria | 3 para mostrar a disciplina ficando ativa |
