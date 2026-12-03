<div align="center">

<img src="public/favicon.svg" width="64" alt="Logo do LearnHub" />

# LearnHub

**Estudos, grana, hábitos e carreira. Num painel só.**

Organização para estudantes: as tarefas do dia, o livro que você está lendo, o saldo do mês, o que você está aprendendo e as vagas em que se inscreveu, sincronizados no computador e no celular.

<br />

![React](https://img.shields.io/badge/React-19-0A0A0B?style=flat-square&logo=react&logoColor=C6F432&labelColor=0A0A0B)
![Supabase](https://img.shields.io/badge/Supabase-2-0A0A0B?style=flat-square&logo=supabase&logoColor=C6F432&labelColor=0A0A0B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-0A0A0B?style=flat-square&logo=tailwindcss&logoColor=C6F432&labelColor=0A0A0B)
![Three.js](https://img.shields.io/badge/Three.js-r184-0A0A0B?style=flat-square&logo=threedotjs&logoColor=C6F432&labelColor=0A0A0B)
![GSAP](https://img.shields.io/badge/GSAP-3.15-0A0A0B?style=flat-square&logo=greensock&logoColor=C6F432&labelColor=0A0A0B)
![Motion](https://img.shields.io/badge/Motion-14-0A0A0B?style=flat-square&logo=framer&logoColor=C6F432&labelColor=0A0A0B)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-0A0A0B?style=flat-square&logo=javascript&logoColor=C6F432&labelColor=0A0A0B)

<br />

<a href="#como-funciona">Como funciona</a> ·
<a href="#tecnologias">Tecnologias</a> ·
<a href="#arquitetura">Arquitetura</a> ·
<a href="#system-design">System design</a>

<br /><br />

<img src="docs/images/home.jpg" alt="Página inicial do LearnHub" width="100%" />

</div>

<br />

## Sobre

O LearnHub reúne seis áreas da vida de estudante em um único painel:

| Módulo | O que você faz |
|---|---|
| **Tarefas** | Anota o que precisa fazer escrevendo como fala ("amanhã estudar java às 19h") e acompanha hoje, amanhã e a semana. Tem listas de compras (mercado, farmácia) separadas por seção. |
| **Biblioteca** | Cadastra livros (capa e páginas automáticas pelo título, ISBN ou link da Amazon), marca a página atual, avalia, escreve anotações e abre o livro nas lojas. |
| **Finanças** | Registra entradas e saídas, acompanha saldo, gastos e reserva, e vê um gráfico dos últimos 6 meses. |
| **Habilidades** | Mapeia o que está aprendendo, acompanha o nível de domínio e recebe sugestões de próximo passo. |
| **Carreira** | Acompanha cada candidatura da inscrição à aprovação e define metas (cursos, certificações, idiomas). |
| **Projetos** | Organiza projetos de qualquer área (app, TCC, reforma, viagem, negócio) em um quadro por status, com etapas, prazo, diário de horas, links e orçamento. |

Tudo fica salvo na nuvem e aparece na hora em qualquer aparelho.

<br />

## Como funciona

### 1. Entrar

Login com e-mail e senha, cadastro em três etapas e recuperação de senha por e-mail.

<img src="docs/images/login.jpg" alt="Tela de login" width="100%" />

### 2. O painel

Depois de entrar, o painel resume os seis módulos com dados reais: o livro em andamento, o saldo (que pode ser ocultado), o domínio médio das habilidades, a última candidatura, as tarefas de hoje e amanhã e os projetos em andamento.

<img src="docs/images/painel.jpg" alt="Painel com os seis módulos" width="100%" />

### 3. Do card ao módulo

Ao clicar em um card, os outros recuam e a tela do módulo nasce do tamanho e da posição daquele card, expandindo até ocupar a tela. Cada módulo tem uma tela de entrada com a foto, uma frase e os números principais.

<img src="docs/images/transicao.jpg" alt="Sequência da transição do card para a tela do módulo" width="100%" />

Ao entrar, a foto encolhe e vira o banner do topo do módulo. A animação é a mesma imagem se transformando, não uma troca de tela.

### 4. Os módulos

<img src="docs/images/modulo-tarefas.jpg" alt="Módulo Tarefas" width="100%" />

<b>Tarefas</b>: entrada rápida com prévia do que foi entendido, faixa da semana, grupos (atrasadas, hoje, amanhã, próximos dias, sem data), destaque de importantes e exclusão com "Desfazer". Aba <b>Listas de compras</b>: vários itens de uma vez, seções na ordem do corredor, "no carrinho", sugestões do que você costuma comprar e envio pelo WhatsApp. A tarefa "hoje supermercado" abre a lista do mercado.

<table>
  <tr>
    <td width="50%"><img src="docs/images/modulo-leitura.jpg" alt="Módulo Biblioteca" /><br /><b>Biblioteca</b>: estante em grade ou lista, favoritos, progresso por página, avaliação e anotações.</td>
    <td width="50%"><img src="docs/images/modulo-financas.jpg" alt="Módulo Finanças" /><br /><b>Finanças</b>: saldo, gastos e reserva, gráfico mensal, cartão e lançamento rápido por texto.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/modulo-habilidades.jpg" alt="Módulo Habilidades" /><br /><b>Habilidades</b>: radar por categoria, mapa das habilidades e dicas de próximo passo.</td>
    <td width="50%"><img src="docs/images/modulo-carreira.jpg" alt="Módulo Carreira" /><br /><b>Carreira</b>: funil de candidaturas, etapas de cada processo, anotações e metas.</td>
  </tr>
</table>

<img src="docs/images/modulo-projetos.jpg" alt="Módulo Projetos" width="100%" />

<b>Projetos</b>: quadro por status (ideia, planejando, em andamento, pausado, concluído) com arrastar e soltar, ou lista. Cada projeto tem área, prioridade, prazo e etiquetas, e as abas Etapas (checklist com prazo; cada etapa pode virar uma tarefa), Diário (o que foi feito e quantas horas), Links e Orçamento (previsto e gastos). Todo projeto começa sem etapas: quem cria cada uma é o próprio usuário.

<b>Acadêmico</b> (antes "Faculdade"; serve para faculdade, curso técnico, cursinho ou escola): matérias do semestre com cor, professor, sala, créditos e horários; grade de segunda a sábado (quadro no computador, lista por dia no celular) com destaque da aula que está acontecendo; e avaliações (prova, trabalho, seminário, lista) com contagem regressiva, filtro por matéria e situação e marcação rápida de entregue; e o <b>caderno</b> de cada matéria, com anotações de aula por data e resumos fixados no topo, editor com títulos, listas, negrito e destaque que salva sozinho, fotos do quadro e PDFs anexados (guardados num bucket privado do Supabase Storage) e busca pelo Ctrl/⌘ K; <b>notas e faltas</b>: média atual pelos pesos ou por uma fórmula própria (ex.: <code>(P1 + P2 * 2) / 3</code>), situação (acima da média, em risco, abaixo, aprovado), quanto precisa tirar nas avaliações que faltam, faltas registradas contra o limite com aviso a partir de 75%, e o boletim do semestre com o CR ponderado pelos créditos; <b>lembretes</b> criados pelo estudante, com os dias de antecedência que ele escolher, atalho opcional ao cadastrar uma avaliação, bloco "Próximos prazos" no Painel e avisos do navegador (a permissão só é pedida quando o estudante ativa); e <b>estudo</b>: flashcards por matéria com revisão espaçada (errei, difícil, bom, fácil), Pomodoro com tempos configuráveis que registra as sessões, e horas estudadas por matéria e por semana. <b>Estudos por conta própria</b>: cada item escolhe o tipo, "Faculdade" ou "Por conta própria" (curso online, com IA, livro, vídeos, projeto), e a mesma pessoa pode ter os dois. No estudo por conta própria somem professor, sala, créditos, faltas e média; aparecem link, etapas com progresso (dá para colar um plano inteiro, como um feito com IA, e cada linha vira uma etapa), meta de horas por semana e data para terminar. <b>Estudar com IA</b> (sem API e sem custo: o app monta o pedido, o estudante cola na IA que já usa, como ChatGPT, Claude ou Gemini, e traz a resposta de volta): plano de estudo que vira etapas, flashcards gerados a partir de uma anotação (formato "pergunta | resposta", também aceita tabela e pares P:/R:), diário de cada etapa com o link da conversa e o resumo do que aprendeu, quiz sobre as etapas concluídas e "pedir explicação à IA" ao errar um cartão na revisão. A aba Estudo mostra a sequência de dias estudando e as metas da semana, e o boletim conta só as matérias da faculdade. Tarefas podem ser etiquetadas com uma matéria e livros da Biblioteca podem ser ligados a uma. Nada vem pré-cadastrado: matérias, horários, média de aprovação e limite de faltas são sempre preenchidos pelo estudante, e o app só organiza e calcula em cima disso.

### 5. Escrever do jeito que se fala

Em Tarefas e em Finanças, dá para registrar escrevendo uma frase comum. O texto é interpretado por regras (não é IA), e em Tarefas uma prévia mostra o que vai ser criado antes de salvar:

| Você escreve | O LearnHub registra |
|---|---|
| `amanhã estudar java às 19h` | Tarefa "Estudar java", amanhã, 19:00, categoria Estudo |
| `sexta entrevista 14h` | Tarefa "Entrevista", na sexta, 14:00, categoria Carreira |
| `hoje supermercado` | Tarefa "Supermercado", hoje, categoria Compras |
| `gastei 32 no almoço` | Saída de R$ 32,00 em "Refeição" |
| `recebi 800 de bolsa` | Entrada de R$ 800,00 em "Bolsa de estudos" |
| `guardei 100` | R$ 100,00 do saldo vão para a reserva |
| `2 leite, pão, 1kg de arroz, detergente` (lista do mercado) | Leite (2) em Frios e laticínios, Pão em Padaria, Arroz (1kg) em Mercearia, Detergente em Limpeza |
| `dipirona, protetor solar, 2 sabonetes` (lista da farmácia) | Dipirona em Remédios, Protetor solar e Sabonetes (2) em Higiene e cuidados |

### 6. Busca rápida

<kbd>Ctrl</kbd> + <kbd>K</kbd> (ou <kbd>Cmd</kbd> + <kbd>K</kbd> no Mac) abre a busca para ir a qualquer módulo ou ação sem usar o mouse.

<img src="docs/images/busca.jpg" alt="Busca rápida com Ctrl+K" width="100%" />

### 7. No celular

A navegação vira um dock embaixo da tela, os campos usam 16 px (o iPhone não dá zoom ao tocar), os alvos de toque têm pelo menos 44 px e as janelas sobem de baixo como uma folha.

<img src="docs/images/mobile.jpg" alt="LearnHub no celular" width="100%" />

> As imagens usam dados de exemplo.

<br />

## Tecnologias

| Camada | Tecnologia | Para quê |
|---|---|---|
| Interface | **React 19** | Componentes e estado da aplicação |
| Rotas | **React Router 7** | Navegação, rotas privadas e carregamento sob demanda |
| Estilo | **Tailwind CSS 3.4** | Design system com tokens próprios (`ink` e `lime`) |
| Animação | **Motion 14** | Transições de layout, abas, diálogos e microinterações |
| Animação | **GSAP 3.15** + ScrollTrigger + SplitText | Títulos letra a letra, scroll horizontal fixado e a expansão do card |
| 3D | **Three.js** + **React Three Fiber** | Campo de partículas com shader próprio no hero e no login |
| Dados | **Supabase** (Auth + Postgres + Realtime) | Login e banco de dados em tempo real |
| Ícones | **Lucide** | Ícones consistentes (o app não usa emojis) |
| Fontes | **Geist** e **Geist Mono** | Texto e números, servidas junto com o app |
| Build | **Create React App 5** + **CRACO 7** | Build e alias `@/` para `src/` |
| APIs externas | **Google Books**, **Open Library** e imagens da **Amazon** | Busca de livros, capa automática e número de páginas ([como](#capa-automática-dos-livros)) |

<br />

## Arquitetura

O código é organizado **por funcionalidade**: cada módulo tem a própria pasta com página, componentes e lógica. Tudo que é compartilhado fica em `components/`, `context/` e `lib/`. Os imports internos usam o alias `@/`.

```
src/
├── app/                      # Ponto de montagem da aplicação
│   ├── App.jsx               #   provedores, rotas e carregamento sob demanda
│   └── PrivateRoute.jsx      #   bloqueia rotas sem login
│
├── components/               # Compartilhado entre módulos
│   ├── ui/                   #   design system: botão, campos, diálogo, toasts, abas...
│   ├── layout/               #   AppShell (sidebar + dock), ModuleFrame (intro + banner),
│   │                         #   CommandPalette (Ctrl+K), AuthLayout, transição do card
│   └── brand/                #   logo
│
├── context/
│   ├── AuthContext.jsx       # sessão do Supabase + tipo de conta (aluno/admin)
│   └── StudentContext.jsx    # perfil do aluno em tempo real
│
├── features/                 # Um diretório por funcionalidade
│   ├── landing/              #   página inicial (hero 3D, scroll horizontal, recursos)
│   ├── auth/                 #   login, cadastro, recuperação de senha, boas-vindas
│   ├── painel/               #   painel com os cards dos módulos
│   ├── leitura/              #   Biblioteca
│   │   ├── LeituraPage.jsx
│   │   ├── components/       #     BookDetail, BookCover, Stars
│   │   ├── lib/              #     busca e capa automática (Google Books, Open Library, Amazon)
│   │   └── data/             #     base local de livros para busca instantânea
│   ├── financas/             #   Finanças (gráfico, lançamento rápido, cartão)
│   ├── habilidades/          #   Habilidades (radar, mapa, dicas)
│   ├── carreira/             #   Carreira (etapas, candidaturas, metas)
│   ├── tarefas/              #   Tarefas (entrada por frase, semana, grupos por dia, listas de compras)
│   ├── projetos/             #   Projetos (quadro, etapas, diário, links, orçamento)
│   ├── faculdade/            #   Acadêmico, rota /academico (matérias, grade, avaliações, caderno, notas, faltas, lembretes, flashcards, Pomodoro, estudos por conta própria com etapas e metas, estudar com IA)
│   └── conta/                #   perfil e relatório de problemas
│
├── lib/
│   ├── supabase.js           # cliente do Supabase
│   ├── db.js                 # camada de dados (API no estilo Firestore sobre o Supabase)
│   ├── auth.js               # login, cadastro e recuperação de senha
│   ├── collections.js        # nomes das tabelas em um só lugar
│   └── utils.js              # cn() para juntar classes do Tailwind
│
├── assets/modules/           # fotos dos módulos (preto e branco, comprimidas)
└── styles/global.css         # base do Tailwind e ajustes globais
```

## System design

### Visão geral

O LearnHub é uma SPA estática (hospedada na Vercel) que fala direto com o Supabase. Não existe servidor próprio: a autenticação é do Supabase Auth, e o acesso aos dados é controlado pelas políticas RLS do Postgres.

```mermaid
flowchart LR
    U["Estudante<br/>(navegador ou celular)"] --> SPA

    subgraph SPA["SPA React (Vercel)"]
        direction TB
        R["React Router<br/>rotas sob demanda"] --> P["Páginas dos módulos"]
        P --> CTX["AuthContext<br/>StudentContext"]
        P --> DS["Design system<br/>components/ui"]
    end

    CTX -- "login / sessão" --> AUTH[("Supabase Auth")]
    P -- "onSnapshot (tempo real)<br/>escritas" --> FS[("Supabase Postgres")]
    FS --- RULES["RLS (supabase/schema.sql)<br/>cada um só acessa o que é seu"]
    P -- "busca de livros e capas" --> GB["Google Books API"]
    GB -. "se falhar" .-> OL["Open Library API"]
    OL -. "ISBN" .-> AMZ["Capas Amazon"]
```

### Fluxo de autenticação

O app espera o perfil ser confirmado no banco antes de abrir qualquer rota privada, para nunca redirecionar alguém logado de volta para o login.

```mermaid
sequenceDiagram
    actor E as Estudante
    participant L as LoginPage
    participant FA as Supabase Auth
    participant AC as AuthContext
    participant FS as Supabase
    participant PR as PrivateRoute

    E->>L: e-mail e senha
    L->>FA: signInWithEmailAndPassword
    FA-->>AC: onAuthStateChanged(user)
    AC->>FS: lê alunos/{uid}
    alt perfil de aluno existe
        FS-->>AC: aluno
    else não existe
        AC->>FS: lê usuarios/{uid}
        FS-->>AC: admin ou nada
    end
    L->>AC: refreshUser() e espera o tipo da conta
    L->>PR: navega para /dashboard
    PR->>AC: perfil confirmado?
    AC-->>PR: sim
    PR-->>E: painel
```

### Modelo de dados

Cada registro pertence a um estudante: ou o id do documento é o próprio `uid`, ou o documento tem o campo `userId`.

```mermaid
erDiagram
    ALUNOS ||--o| FINANCAS_RESUMO : "id = uid"
    ALUNOS ||--o{ LEITURA : userId
    ALUNOS ||--o{ FINANCAS_TRANSACOES : userId
    ALUNOS ||--o{ HABILIDADES : userId
    ALUNOS ||--o{ CANDIDATURAS : userId
    ALUNOS ||--o{ CARREIRA_METAS : userId
    ALUNOS ||--o{ TAREFAS : userId
    ALUNOS ||--o{ PROJETOS : userId
    ALUNOS ||--o{ LISTAS : userId
    ALUNOS ||--o{ MATERIAS : userId
    MATERIAS ||--o{ AVALIACOES : materiaId
    MATERIAS ||--o{ ANOTACOES : materiaId
    MATERIAS ||--o{ FALTAS : materiaId
    MATERIAS ||--o{ LEMBRETES : materiaId
    MATERIAS ||--o{ FLASHCARDS : materiaId
    MATERIAS ||--o{ SESSOES_ESTUDO : materiaId
    MATERIAS ||--o{ TAREFAS : materiaId
    MATERIAS ||--o{ LEITURA : materiaId

    ALUNOS {
        string uid PK
        string nomeCompleto
        string email
        string curso
        string nomeInstituicao
        string matricula
    }
    FINANCAS_RESUMO {
        string uid PK
        number totalBalance
        number totalSpending
        number totalSaved
        number cardBalance
    }
    LEITURA {
        string userId FK
        string titulo
        string status
        number paginasLidas
        number paginasTotal
        number avaliacao
        array anotacoes
    }
    FINANCAS_TRANSACOES {
        string userId FK
        string nome
        number valor
        string categoria
        number createdAt
    }
    HABILIDADES {
        string userId FK
        string nome
        string categoria
        number progresso
        boolean ativo
    }
    CANDIDATURAS {
        string userId FK
        string empresa
        string vaga
        string fase
        string dataEnvio
    }
    TAREFAS {
        string userId FK
        string titulo
        string data
        string hora
        string categoria
        boolean importante
        boolean concluida
    }
    PROJETOS {
        string userId FK
        string nome
        string area
        string status
        string prazo
        array etapas
        array diario
        array links
        array gastos
    }
    LISTAS {
        string userId FK
        string nome
        string tipo
        array itens
        map frequentes
    }
    CARREIRA_METAS {
        string userId FK
        string tipo
        string valorObjetivo
        boolean concluida
    }
    MATERIAS {
        string userId FK
        string nome
        string professor
        string sala
        string cor
        number creditos
        string semestre
        array horarios
        number mediaAprovacao
        number limiteFaltas
        string formulaMedia
        boolean arquivada
    }
    AVALIACOES {
        string userId FK
        string materiaId FK
        string tipo
        string titulo
        string data
        string hora
        number peso
        string status
        number nota
        number notaMaxima
    }
    ANOTACOES {
        string userId FK
        string materiaId FK
        string tipo
        string titulo
        string data
        string conteudo
        array anexos
        number atualizadoEm
    }
    FALTAS {
        string userId FK
        string materiaId FK
        string data
        number quantidade
        string observacao
    }
    LEMBRETES {
        string userId FK
        string materiaId FK
        string avaliacaoId FK
        string titulo
        string dataHora
        array antecedencias
        boolean concluido
    }
    FLASHCARDS {
        string userId FK
        string materiaId FK
        string frente
        string verso
        number intervalo
        number facilidade
        string proximaRevisao
    }
    SESSOES_ESTUDO {
        string userId FK
        string materiaId FK
        string inicio
        number minutos
    }
```

Os anexos das anotações ficam no Storage, bucket privado `anexos`, em `<uid>/<id da anotação>/<arquivo>`; a anotação guarda só nome, caminho, tipo e tamanho, e o app gera links temporários para abrir.

### Capa automática dos livros

Nenhum livro precisa de imagem enviada. [`encontrarCapa`](src/features/leitura/lib/busca.js) tenta as fontes em ordem e para na primeira imagem válida.

```mermaid
flowchart TD
    IN["título · autor · ISBN · link de compra"] --> ISBN{"tem ISBN?<br/>(campo ou link)"}
    ISBN -- sim --> AMZ["Amazon<br/>images/P/{ISBN-10}"]
    AMZ -- falhou --> OLI["Open Library<br/>covers/b/isbn/{ISBN}"]
    ISBN -- não --> GB["Google Books API<br/>intitle + inauthor"]
    OLI -- falhou --> GB
    GB -- "429 / sem capa" --> OLS["Open Library API<br/>search.json"]
    OLS -- "ISBNs (85/65 primeiro)" --> AMZ2["Amazon pelo ISBN"]
    AMZ2 -- falhou --> OLC["Open Library<br/>covers/b/id"]
    AMZ & OLI & GB & AMZ2 & OLC -- ok --> CAPA(["capa salva no livro"])
```

| Entrada | Exemplo | Resultado |
|---|---|---|
| Título | `Torto Arado` | Open Library acha o ISBN `6580309318`; capa da edição brasileira vem da Amazon |
| Link da Amazon | `amazon.com.br/Habitos-Atomicos/dp/8550807567` | ISBN tirado do `/dp/`, título tirado do link, capa direto |
| Link de outra loja | `...?isbn=9788543102146` | ISBN-13 convertido para ISBN-10, capa direto |
| ISBN | `978-85-508-0756-0` | Dígito verificador validado, capa direto |

| Detalhe | Como |
|---|---|
| Imagem válida | Carregada no navegador (sem CORS); GIF 1×1 da Amazon e PNG 128×170 "image not available" do Google contam como sem capa |
| Capa quebrada em livro salvo | `BookCover` refaz a busca e grava a capa nova no banco |
| Cota do Google Books | Sem chave a cota é compartilhada e esgota (429); chave opcional em `REACT_APP_GOOGLE_BOOKS_KEY` |
| Onde comprar | Amazon (`/dp/{ISBN-10}` ou busca), Estante Virtual, Mercado Livre e Google Livros, montados a partir do livro |

### Segurança

As políticas RLS em [`supabase/schema.sql`](supabase/schema.sql) garantem que:

- cada pessoa só lê e escreve os próprios documentos;
- ninguém consegue criar um registro em nome de outra pessoa nem trocar o dono de um registro existente;
- relatórios de problema podem ser enviados por quem está logado, mas não lidos pelo app.

A senha nunca é gravada nas tabelas do app: ela fica só no Supabase Auth. A matrícula é gerada no navegador, sem consultar outros alunos, o que permite manter a coleção `alunos` fechada.

### Configurar o Supabase

1. No SQL Editor do projeto, rode [`supabase/schema.sql`](supabase/schema.sql).
2. Em Authentication > Sign In / Providers > Email, desligue **Confirm email** (o cadastro grava o perfil logo depois de criar a conta).
3. Em Authentication > URL Configuration, coloque a URL do site em **Site URL** e adicione `https://SEU-DOMINIO/redefinir-senha` e `http://localhost:3000/redefinir-senha` em **Redirect URLs**.
4. Copie `.env.example` para `.env.local` e preencha a chave anon (Project Settings > API). Na Vercel, crie as mesmas variáveis.

## Autor

Foto do módulo Tarefas: relógio do Museu d'Orsay, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Horloge_mus%C3%A9e_d%27Orsay.jpg) (domínio público, CC0).

Foto do módulo Projetos: sala de desenho técnico, Fortepan 3557, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Technical_drawing,_drawing_board,_workplace,_planning,_men,_work_Fortepan_3557.jpg) (domínio público).

Foto do módulo Acadêmico: anfiteatro do Instituto de Anatomia da SOTE (hoje Universidade Semmelweis), Fortepan 74189, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:SOTE_(ma_Semmelweis_Egyetem)_Anat%C3%B3miai_Int%C3%A9zet,_el%C5%91ad%C3%B3terem._Fortepan_74189.jpg) (CC BY-SA 3.0).

Feito por **Daniel Wallans** · [github.com/DanielWallans](https://github.com/DanielWallans)
