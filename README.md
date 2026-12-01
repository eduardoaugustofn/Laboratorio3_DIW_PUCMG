# 🏷 Sistema de Matrículas 👨💻

> [!NOTE]
> Sistema web para a universidade informatizar as matrículas: a secretaria gera o currículo do semestre, os alunos escolhem 4 disciplinas obrigatórias + 2 optativas e os professores consultam quem está matriculado.

<table>
  <tr>
    <td style="text-align: justify;">
      Protótipo desenvolvido no <strong>Laboratório 03 de Desenvolvimento de Interfaces Web (DIW)</strong> da PUC Minas. A interface usa <strong>HTML5, CSS3, JavaScript e Bootstrap 5</strong>; os dados e o login ficam no <strong>Supabase</strong> (PostgreSQL + Supabase Auth), acessado pela biblioteca <strong>supabase-js</strong>. As regras de negócio (limite de 60 alunos, 4 + 2 disciplinas, período de matrículas, ativação com 3 alunos) são garantidas no próprio banco.
    </td>
    <td>
      <img src="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/icons/mortarboard-fill.svg" alt="Logo do Projeto" width="120">
    </td>
  </tr>
</table>

---

## 🚧 Status do Projeto

![Versão](https://img.shields.io/badge/versão-1.0.0-blue)
![Status](https://img.shields.io/badge/status-protótipo%20concluído-green)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap%205-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

---

## 📚 Índice
- [Links Úteis](#-links-úteis)
- [Sobre o Projeto](#-sobre-o-projeto)
- [Funcionalidades Principais](#-funcionalidades-principais)
- [Modelo de Análise](#-modelo-de-análise)
  - [Diagrama de Casos de Uso](#diagrama-de-casos-de-uso)
  - [Histórias de Usuário](#histórias-de-usuário)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
  - [Diagrama de Classes](#diagrama-de-classes)
  - [Modelo do Banco de Dados](#modelo-do-banco-de-dados)
- [Instalação e Execução](#-instalação-e-execução)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Demonstração](#-demonstração)
- [Testes](#-testes)
- [Documentações utilizadas](#-documentações-utilizadas)
- [Autores](#-autores)
- [Contribuição](#-contribuição)
- [Agradecimentos](#-agradecimentos)
- [Licença](#-licença)

---

## 🔗 Links Úteis
* 🌐 **Demo Online:** https://eduardoaugustofn.github.io/Laboratorio3_DIW_PUCMG/
* 🐙 **Repositório:** https://github.com/eduardoaugustofn/Laboratorio3_DIW_PUCMG
  > O site é estático; basta publicar a pasta do projeto com o `js/config.js` preenchido.
* 📖 **Documentação:** este README + [`database/schema.sql`](database/schema.sql) (comentado)
* 🗂 **Versões dos diagramas UML:** [`docs/diagramas`](docs/diagramas/README.md) (v1 inicial → v2 final, com as mudanças)
* 🎤 **Roteiro da apresentação:** [`docs/APRESENTACAO.md`](docs/APRESENTACAO.md)

---

## 📝 Sobre o Projeto

Uma universidade pretende informatizar seu sistema de matrículas. A **secretaria** gera o currículo de cada semestre e mantém as informações sobre cursos, disciplinas, professores e alunos. Cada **curso** tem um nome, um número de créditos e é formado por várias disciplinas.

Durante o **período de matrículas** o **aluno** acessa o sistema para se matricular em até **4 disciplinas obrigatórias (1ª opção)** e **2 optativas**, ou para cancelar matrículas. Cada disciplina aceita no máximo **60 alunos**; ao atingir esse número, as inscrições são encerradas. No fim do período, a disciplina com **pelo menos 3 alunos** fica **ativa** (vai ocorrer); as demais são **canceladas**.

Depois que o aluno se inscreve, o **sistema de cobranças é notificado** para que ele seja cobrado pelas disciplinas do semestre. Os **professores** consultam os alunos matriculados em cada disciplina. Todos os usuários entram com **e-mail e senha** (Supabase Auth).

> [!NOTE]
> Contexto acadêmico: Laboratório 03 de DIW (Engenharia de Software, PUC Minas), valendo 15 pontos.

---

## ✨ Funcionalidades Principais

- 🔐 **Login com senha:** Supabase Auth; cada perfil (aluno, professor, secretaria) vai para sua própria página.
- 🏫 **Cursos e disciplinas:** a secretaria cadastra, edita e exclui cursos (nome e créditos) e disciplinas (créditos e valor).
- 👥 **Alunos e professores:** a secretaria cria o login e o perfil de cada um.
- 🗓 **Currículo do semestre:** a secretaria gera o currículo, define o período de matrículas e escolhe o professor de cada disciplina.
- ✅ **Matrícula:** o aluno escolhe até 4 disciplinas como 1ª opção e 2 optativas, vendo as vagas restantes.
- ❌ **Cancelamento:** o aluno cancela matrículas enquanto o período estiver aberto.
- 🚫 **Limite de 60 alunos:** ao lotar, as inscrições da disciplina são encerradas.
- 🔒 **Encerramento do período:** disciplinas com 3 ou mais alunos ficam ativas; as outras são canceladas.
- 💳 **Notificação de cobrança:** cada matrícula/cancelamento atualiza o valor do aluno no sistema de cobranças.
- 👨🏫 **Visão do professor:** lista os alunos matriculados em cada disciplina.

---

## 🔎 Modelo de Análise

### Diagrama de Casos de Uso

```mermaid
flowchart LR
    Aluno(["🧑🎓 Aluno"])
    Professor(["👨🏫 Professor"])
    Secretaria(["🏢 Secretaria"])
    Cobranca(["💳 Sistema de Cobranças"])

    subgraph Sistema de Matrículas
        UC1((Fazer login))
        UC2((Matricular-se em disciplina))
        UC3((Cancelar matrícula))
        UC4((Consultar cobrança))
        UC5((Consultar alunos da disciplina))
        UC6((Manter cursos))
        UC7((Manter disciplinas))
        UC8((Manter alunos e professores))
        UC9((Gerar currículo do semestre))
        UC10((Encerrar período de matrículas))
        UC11((Notificar cobrança))
    end

    Aluno --- UC1
    Aluno --- UC2
    Aluno --- UC3
    Aluno --- UC4
    Professor --- UC1
    Professor --- UC5
    Secretaria --- UC1
    Secretaria --- UC6
    Secretaria --- UC7
    Secretaria --- UC8
    Secretaria --- UC9
    Secretaria --- UC10
    UC2 -. include .-> UC11
    UC3 -. include .-> UC11
    UC11 --- Cobranca
```

### Histórias de Usuário

| # | Como... | Eu quero... | Para... |
|---|---------|-------------|---------|
| HU01 | usuário do sistema | entrar com meu e-mail e senha | acessar apenas as funções do meu perfil |
| HU02 | secretaria | cadastrar cursos com nome e número de créditos | organizar a oferta da universidade |
| HU03 | secretaria | cadastrar as disciplinas de cada curso | montar os currículos |
| HU04 | secretaria | cadastrar alunos e professores com login e senha | que eles possam usar o sistema |
| HU05 | secretaria | gerar o currículo do semestre e definir o período de matrículas | que os alunos saibam o que e quando podem cursar |
| HU06 | secretaria | escolher o professor de cada disciplina do currículo | que ele veja seus alunos |
| HU07 | aluno | me matricular em até 4 disciplinas obrigatórias (1ª opção) | cursar o semestre |
| HU08 | aluno | me matricular em até 2 disciplinas optativas | ter alternativas |
| HU09 | aluno | cancelar uma matrícula durante o período | mudar minhas escolhas |
| HU10 | aluno | ver as vagas de cada disciplina (máx. 60) | saber se ainda consigo me inscrever |
| HU11 | aluno | ver quanto vou pagar no semestre | me planejar financeiramente |
| HU12 | sistema de cobranças | ser notificado após cada inscrição | cobrar o aluno pelas disciplinas do semestre |
| HU13 | secretaria | encerrar o período de matrículas | ativar as disciplinas com 3+ alunos e cancelar as demais |
| HU14 | professor | ver os alunos matriculados em cada disciplina | acompanhar minhas turmas |

**Critérios de aceitação principais**
- HU07/HU08: o sistema recusa a 5ª obrigatória, a 3ª optativa, matrícula repetida, matrícula fora do período e matrícula em disciplina com 60 alunos.
- HU09: fora do período o botão de cancelar não aparece e o banco recusa o cancelamento.
- HU13: disciplinas com `total_inscritos >= 3` → `ativa`; menos de 3 → `cancelada` (e deixam de ser cobradas).

---

## 🛠 Tecnologias Utilizadas

### 💻 Front-end
* **Estrutura:** HTML5 (páginas estáticas)
* **Estilização:** CSS3 + Bootstrap 5.3 + Bootstrap Icons
* **Lógica:** JavaScript (ES Modules, classes)

### 🖥 Back-end (BaaS)
* **Banco de Dados:** Supabase (PostgreSQL), com triggers e funções em PL/pgSQL
* **Autenticação:** Supabase Auth (e-mail e senha)
* **Acesso aos dados:** biblioteca `supabase-js` v2 (via CDN)
* **Segurança:** Row Level Security (RLS)

---

## 🏗 Arquitetura

O projeto é dividido em três camadas no front-end, conversando direto com o Supabase:

```mermaid
flowchart LR
    subgraph Navegador
        P["Páginas HTML + Bootstrap<br/>index · aluno · professor · secretaria"]
        C["js/pages/*.js<br/>(controle da tela)"]
        M["js/models/*.js<br/>(classes do domínio)"]
    end
    S[("Supabase<br/>Auth + PostgreSQL<br/>RLS · triggers · RPC")]
    P --> C --> M -->|supabase-js| S
```

- **Páginas (`*.html`)**: estrutura e layout com Bootstrap.
- **Controle (`js/pages`)**: lê formulários, chama os modelos e desenha tabelas/alertas.
- **Modelo (`js/models`)**: uma classe por classe do diagrama, com atributos e métodos; é a única camada que chama o Supabase.
- **Banco (`database/schema.sql`)**: as regras críticas ficam em *triggers*, para que nem um usuário mal-intencionado (que chame a API direto) consiga burlá-las. As telas repetem as regras só para dar retorno rápido.

**Decisões importantes**
- `total_inscritos` é mantido por trigger: assim o aluno vê as vagas sem precisar ler as matrículas dos colegas (bloqueadas pelo RLS).
- `SELECT ... FOR UPDATE` no trigger evita que dois alunos peguem a 60ª vaga ao mesmo tempo.
- A secretaria cadastra usuários com um **cliente supabase-js temporário** (sem sessão), para não ser deslogada.
- O "sistema de cobranças" é representado pela tabela `cobrancas`, atualizada automaticamente (notificação) a cada matrícula/cancelamento.

### Diagrama de Classes

> Versão final (v2). A versão inicial e a lista do que mudou estão em [`docs/diagramas`](docs/diagramas/README.md).

```mermaid
classDiagram
    direction LR
    class Usuario {
        +id: string
        +nome: string
        +email: string
        +tipo: string
    }
    class Aluno {
        +matricula: string
        +cursoId: number
        +buscarCurriculoAtual() Curriculo
        +listarDisciplinasOferecidas(curriculoId) Oferta[]
        +listarMinhasMatriculas(curriculoId) Matricula[]
        +matricular(ofertaId, tipo)
        +cancelarMatricula(matriculaId)
        +consultarCobranca(curriculoId) Cobranca
    }
    class Professor {
        +listarDisciplinas() Oferta[]
        +listarAlunos(ofertaId) Matricula[]
    }
    class Secretaria {
        +cadastrarUsuario(dados)
        +atualizarUsuario(id, dados)
        +removerUsuario(id)
        +listarUsuarios()
        +gerarCurriculo(dados) Curriculo
        +adicionarDisciplinaAoCurriculo(dados)
        +encerrarPeriodoDeMatriculas(curriculo)
    }
    class Curso {
        +id: number
        +nome: string
        +creditos: number
        +listar()$ Curso[]
        +salvar(dados)$
        +excluir(id)$
    }
    class Disciplina {
        +id: number
        +nome: string
        +creditos: number
        +valor: number
        +cursoId: number
        +listar(cursoId)$ Disciplina[]
        +salvar(dados)$
        +excluir(id)$
    }
    class Curriculo {
        +id: number
        +semestre: string
        +cursoId: number
        +inicioMatriculas: Date
        +fimMatriculas: Date
        +encerrado: boolean
        +periodoAberto() boolean
        +situacao() object
        +encerrarPeriodo()
        +listar()$ Curriculo[]
        +buscarAtualDoCurso(cursoId)$ Curriculo
        +salvar(dados)$ Curriculo
        +excluir(id)$
    }
    class Oferta {
        +id: number
        +curriculoId: number
        +disciplinaId: number
        +professorId: string
        +status: string
        +totalInscritos: number
        +vagasRestantes() number
        +estaLotada() boolean
        +aceitaMatriculas() boolean
        +listarPorCurriculo(id)$ Oferta[]
        +listarDoProfessor(id)$ Oferta[]
        +adicionar(dados)$
        +definirProfessor(id, professorId)$
        +remover(id)$
    }
    class Matricula {
        +id: number
        +alunoId: string
        +ofertaId: number
        +tipo: string
        +criadoEm: Date
        +listarDoAluno(alunoId, curriculoId)$ Matricula[]
        +listarDaOferta(ofertaId)$ Matricula[]
        +criar(alunoId, ofertaId, tipo)$
        +cancelar(id)$
    }
    class Cobranca {
        +id: number
        +alunoId: string
        +curriculoId: number
        +qtdDisciplinas: number
        +valorTotal: number
        +buscar(alunoId, curriculoId)$ Cobranca
        +listar()$ Cobranca[]
    }

    Usuario <|-- Aluno
    Usuario <|-- Professor
    Usuario <|-- Secretaria
    Curso "1" *-- "0..*" Disciplina : possui
    Curso "1" -- "0..*" Curriculo : semestres
    Curriculo "1" *-- "0..*" Oferta : oferece
    Disciplina "1" -- "0..*" Oferta
    Professor "0..1" -- "0..*" Oferta : leciona
    Aluno "1" -- "0..6" Matricula : faz
    Oferta "1" -- "0..60" Matricula : recebe
    Aluno "1" -- "0..*" Cobranca
    Curriculo "1" -- "0..*" Cobranca
    Aluno "0..*" --> "0..1" Curso : cursa
```

> `Oferta` é a disciplina **dentro de um currículo** (semestre), com seu professor e situação (`aberta`, `ativa`, `cancelada`). Métodos com `$` são estáticos.

### Modelo do Banco de Dados

```mermaid
erDiagram
    cursos ||--o{ disciplinas : possui
    cursos ||--o{ curriculos : "tem por semestre"
    cursos |o--o{ usuarios : "aluno cursa"
    curriculos ||--o{ ofertas : oferece
    disciplinas ||--o{ ofertas : "é oferecida"
    usuarios |o--o{ ofertas : "professor leciona"
    usuarios ||--o{ matriculas : "aluno faz"
    ofertas ||--o{ matriculas : recebe
    usuarios ||--o{ cobrancas : "aluno deve"
    curriculos ||--o{ cobrancas : referente

    usuarios {
        uuid id PK "= auth.users.id"
        text nome
        text email
        text tipo
        text matricula
        bigint curso_id FK
    }
    cursos {
        bigint id PK
        text nome
        int creditos
    }
    disciplinas {
        bigint id PK
        text nome
        int creditos
        numeric valor
        bigint curso_id FK
    }
    curriculos {
        bigint id PK
        text semestre
        bigint curso_id FK
        timestamptz inicio_matriculas
        timestamptz fim_matriculas
        bool encerrado
    }
    ofertas {
        bigint id PK
        bigint curriculo_id FK
        bigint disciplina_id FK
        uuid professor_id FK
        text status
        int total_inscritos
    }
    matriculas {
        bigint id PK
        uuid aluno_id FK
        bigint oferta_id FK
        text tipo
        timestamptz criado_em
    }
    cobrancas {
        bigint id PK
        uuid aluno_id FK
        bigint curriculo_id FK
        int qtd_disciplinas
        numeric valor_total
    }
```

---

## 🔧 Instalação e Execução

### Pré-requisitos
- Conta gratuita no [Supabase](https://supabase.com)
- VS Code com a extensão **Live Server** (ou qualquer servidor HTTP estático)

> [!IMPORTANT]
> O projeto usa **ES Modules** (`<script type="module">`), que **não funcionam abrindo o HTML com dois cliques** (`file://`). Use o Live Server.

### 🔑 Variáveis de Ambiente

Não há `.env`: o site é estático. Preencha [`js/config.js`](js/config.js):

| Variável | Descrição | Onde encontrar |
| :--- | :--- | :--- |
| `SUPABASE_URL` | URL do projeto | Supabase > Project Overview > Project URL |
| `SUPABASE_ANON_KEY` | Chave pública (publishable ou anon) | Supabase > Project Settings > API Keys > Publishable key |

> A chave `anon` pode ficar no front-end porque o acesso é protegido pelo RLS. **Nunca** use a `service_role` no site.

### 💾 Inicialização do Banco de Dados (Supabase)

1. Crie um projeto no Supabase.
2. Em **Authentication > Sign In / Providers > Email**, **desligue "Confirm email"** (a secretaria cria os logins e eles já devem funcionar).
3. Em **SQL Editor**, rode [`database/schema.sql`](database/schema.sql) e depois (opcional) [`database/seed.sql`](database/seed.sql).
4. Crie a conta da secretaria em **Authentication > Users > Add user > Create new user** (marque *Auto Confirm User*).
5. Promova essa conta a secretaria no **SQL Editor**:
   ```sql
   update public.usuarios
      set tipo = 'secretaria', nome = 'Secretaria Acadêmica'
    where email = 'secretaria@exemplo.com';
   ```
6. Entre no sistema como secretaria e cadastre professores e alunos na aba **Alunos e professores**.

### ⚡ Como Executar a Aplicação

```bash
git clone <URL_DO_SEU_REPOSITÓRIO>
cd <pasta-do-projeto>
code .
```
No VS Code, clique com o botão direito em `index.html` > **Open with Live Server** (abre em `http://127.0.0.1:5500`).

**Roteiro para testar tudo**
1. Secretaria: confira o currículo 2027/1 (do `seed.sql`) > **Disciplinas** > escolha os professores.
2. Secretaria: cadastre 3 alunos de *Engenharia de Software* e 1 professor.
3. Aluno: escolha 4 disciplinas como **1ª opção** e 2 como **Optativa**; tente uma 5ª (o sistema recusa). Veja a cobrança.
4. Professor: abra uma disciplina e veja os alunos.
5. Secretaria: **Encerrar** o período e veja quais disciplinas ficaram ativas (3+ alunos) ou canceladas.

---

## 📂 Estrutura de Pastas

```
.
├── index.html                # Tela de login
├── aluno.html                # Matrícula/cancelamento, vagas e cobrança do aluno
├── professor.html            # Disciplinas do professor e alunos matriculados
├── secretaria.html           # Currículos, cursos, disciplinas, usuários e cobranças
├── css/
│   └── style.css             # Ajustes visuais sobre o Bootstrap
├── js/
│   ├── config.js             # URL e chave anon do Supabase
│   ├── supabaseClient.js     # Cria o cliente supabase-js
│   ├── auth.js               # Login, logout e proteção das páginas
│   ├── regras.js             # Constantes de negócio (4, 2, 60, 3)
│   ├── ui.js                 # Alertas, formatação e utilidades de tela
│   ├── models/               # Uma classe por classe do diagrama
│   │   ├── Usuario.js  Aluno.js  Professor.js  Secretaria.js
│   │   ├── Curso.js  Disciplina.js  Curriculo.js  Oferta.js
│   │   └── Matricula.js  Cobranca.js
│   └── pages/                # Controle de cada página
│       ├── login.js  aluno.js  professor.js  secretaria.js
├── docs/
│   ├── diagramas/            # Versões dos diagramas UML (v1 → v2) e mudanças
│   └── APRESENTACAO.md       # Roteiro da apresentação final
├── database/
│   ├── schema.sql            # Tabelas, triggers, RPC e políticas RLS
│   └── seed.sql              # Dados de exemplo
└── README.md
```

---

## 🎥 Demonstração

> [!WARNING]
> Adicione aqui os prints das telas (login, aluno, professor e secretaria) depois de rodar com o seu Supabase.

| Login | Aluno |
| :---: | :---: |
| _print aqui_ | _print aqui_ |
| **Professor** | **Secretaria** |
| _print aqui_ | _print aqui_ |

---

## 🧪 Testes

Testes manuais pelo roteiro de [Como Executar](#-como-executar-a-aplicação). Casos que devem ser **recusados**:

| Caso | Mensagem esperada |
| :--- | :--- |
| 5ª disciplina obrigatória | "Você já escolheu 4 disciplinas obrigatórias (1ª opção)." |
| 3ª optativa | "Você já escolheu 2 disciplinas optativas." |
| Disciplina com 60 alunos | "Inscrições encerradas: a disciplina já atingiu o máximo de 60 alunos." |
| Matrícula/cancelamento fora do período | "Fora do período de matrículas." |
| Aluno tentando abrir `secretaria.html` | Redirecionado para `aluno.html` |

---

## 🔗 Documentações utilizadas
* 📖 [Bootstrap 5](https://getbootstrap.com/docs/5.3/getting-started/introduction/)
* 📖 [Supabase](https://supabase.com/docs)
* 📖 [supabase-js](https://supabase.com/docs/reference/javascript/introduction)
* 📖 [Supabase Auth](https://supabase.com/docs/guides/auth)
* 📖 [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
* 📖 [Mermaid (diagramas no GitHub)](https://mermaid.js.org/)

---

## 👥 Autores

| 👤 Nome | Curso |
| :--- | :--- |
| Eduardo Augusto Freitas Nogueira | Engenharia de Software – PUC Minas |

---

## 🤝 Contribuição

1. Faça um fork do projeto.
2. Crie uma branch: `git checkout -b feature/minha-feature`
3. Faça commit seguindo o Conventional Commits: `git commit -m "feat: minha feature"`
4. Envie: `git push origin feature/minha-feature`
5. Abra um Pull Request.

---

## 🙏 Agradecimentos
* **PUC Minas** e o professor **João Paulo Carneiro Aramuni**, pela proposta do laboratório.

---

## 📄 Licença

Este projeto está sob a licença MIT.
