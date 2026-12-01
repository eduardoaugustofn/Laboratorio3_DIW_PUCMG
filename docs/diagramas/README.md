# Versões dos modelos UML

| Versão | Arquivo | Quando |
| :--- | :--- | :--- |
| v1 | [v1-modelo-inicial.md](v1-modelo-inicial.md) | Modelo de análise, feito só a partir do enunciado |
| v2 (final) | [README principal](../../README.md#-modelo-de-análise) | Depois da implementação, alinhado com o código |

## O que mudou da v1 para a v2 (e por quê)

| # | Mudança | Motivo |
| :--- | :--- | :--- |
| 1 | Nova classe **`Oferta`** (disciplina dentro de um currículo, com professor e situação) | A mesma disciplina pode ser oferecida em vários semestres com professores e inscritos diferentes. Na v1 o status "ativa" ficava na `Disciplina`, o que valeria para todos os semestres. |
| 2 | **`PeriodoMatricula` foi incorporado ao `Curriculo`** (`inicioMatriculas`, `fimMatriculas`, `encerrado`) | Cada currículo de semestre tem exatamente um período: a relação 1–1 virou atributos. |
| 3 | **`Matricula`** virou classe própria (com `tipo`: obrigatória/optativa) | Na v1 era só uma associação Aluno–Disciplina, mas ela precisa guardar se é 1ª opção ou optativa e a data. |
| 4 | **`SistemaCobranca` virou a classe `Cobranca`** (persistida) | O sistema externo é representado por uma tabela atualizada automaticamente (notificação) a cada matrícula/cancelamento. |
| 5 | Atributos `nome`/`email`/`tipo` subiram para **`Usuario`**; `senha` saiu do modelo | Login e senha ficam no Supabase Auth (senha nunca fica na nossa tabela). |
| 6 | `Disciplina` ganhou `creditos`, `valor` e `cursoId`; `Aluno` ganhou `cursoId` | `valor` é necessário para a cobrança; o aluno só se matricula no currículo do seu curso. |
| 7 | `estaCheia()` / `verificarAtivacao()` viraram `Oferta.estaLotada()` e `Curriculo.encerrarPeriodo()` | A ativação (≥ 3 alunos) acontece para todas as disciplinas de uma vez, no fim do período. |
| 8 | Novos casos de uso: **Manter cursos**, **Consultar cobrança** e **Encerrar período** | Necessários para o fluxo completo funcionar no protótipo. |
| 9 | Métodos de persistência estáticos (`listar`, `salvar`, `excluir`) nas classes | Cada classe do modelo é um módulo JS que conversa com o Supabase. |
