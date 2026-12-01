# Versão 1 — Modelo inicial (antes da implementação)

Primeira versão dos diagramas, feita só a partir da descrição do Product Owner.

## Diagrama de Casos de Uso (v1)

```mermaid
flowchart LR
    Aluno(["🧑🎓 Aluno"])
    Professor(["👨🏫 Professor"])
    Secretaria(["🏢 Secretaria"])
    Cobranca(["💳 Sistema de Cobranças"])

    subgraph Sistema de Matrículas
        UC1((Fazer login))
        UC2((Matricular-se))
        UC3((Cancelar matrícula))
        UC4((Consultar alunos da disciplina))
        UC5((Gerar currículo))
        UC6((Manter disciplinas))
        UC7((Manter professores))
        UC8((Manter alunos))
        UC9((Notificar cobrança))
    end

    Aluno --- UC1
    Aluno --- UC2
    Aluno --- UC3
    Professor --- UC1
    Professor --- UC4
    Secretaria --- UC1
    Secretaria --- UC5
    Secretaria --- UC6
    Secretaria --- UC7
    Secretaria --- UC8
    UC2 -. include .-> UC9
    UC9 --- Cobranca
```

## Diagrama de Classes (v1)

```mermaid
classDiagram
    class Usuario {
        -login: string
        -senha: string
        +autenticar() boolean
    }
    class Aluno {
        -nome: string
        -matricula: string
        +matricular(disciplina, tipo)
        +cancelarMatricula(disciplina)
    }
    class Professor {
        -nome: string
        +listarAlunos(disciplina) Aluno[]
    }
    class Secretaria {
        +gerarCurriculo(semestre)
        +manterDisciplina()
        +manterProfessor()
        +manterAluno()
    }
    class Curso {
        -nome: string
        -creditos: int
    }
    class Disciplina {
        -nome: string
        -ativa: boolean
        -alunos: Aluno[]
        +estaCheia() boolean
        +verificarAtivacao()
    }
    class Curriculo {
        -semestre: string
    }
    class PeriodoMatricula {
        -inicio: Date
        -fim: Date
        +estaAberto() boolean
    }
    class SistemaCobranca {
        +notificar(aluno, disciplinas)
    }

    Usuario <|-- Aluno
    Usuario <|-- Professor
    Usuario <|-- Secretaria
    Curso "1" o-- "*" Disciplina
    Curriculo "1" o-- "*" Disciplina
    Curriculo "1" -- "1" PeriodoMatricula
    Professor "1" -- "*" Disciplina
    Aluno "*" -- "0..6" Disciplina : matriculado
    Aluno ..> SistemaCobranca
```
