# Galeria de Desenhos — Backend

Back-end da aplicação **Galeria de Desenhos**, adaptado a partir da API de referência do professor (Yearbook Digital), desenvolvido para registrar perfis de artistas e os desenhos que eles publicam. Este repositório contém somente a API; o front-end pode consumi-la por HTTP.

## Mapeamento do domínio

Esta API é uma adaptação da API de referência (Aluno/Mensagem) para o tema de uma galeria de desenhos, mantendo a mesma arquitetura (usuário com senha em hash, `role`, relacionamento 1:N com chave estrangeira).

| Original | Adaptado |
| --- | --- |
| `Aluno` (com `senhaHash`, `role`) | `Artista` |
| `Mensagem` (pertence a um aluno) | `Desenho` (pertence a um artista) |
| rotas `/alunos`, `/mensagens` | `/artistas`, `/desenhos` |

## Stack

- Node.js **24 ou superior** e npm;
- Express 5;
- Prisma 6 + PostgreSQL (Neon);
- `bcryptjs`, `jsonwebtoken`, `dotenv` e `cors`;
- Upstash Redis REST para rate limiting compartilhado em produção;
- Bruno para testes manuais/automatizados da API;
- Vercel para execução serverless;
- GitHub Actions para verificação de sintaxe e testes unitários.

## Estrutura do projeto

```text
.
├── controllers/          Regras de negócio de autenticação, artistas e desenhos
├── routes/               Rotas Express
├── middlewares/          Autenticação, autorização, logs e erros
├── utils/                Hash de senha e JWT
├── prisma/
│   ├── schema.prisma     Modelo dos dados
│   ├── migrations/       Histórico das alterações
│   ├── seed.js           Dados iniciais para desenvolvimento
│   └── client.js         Instância do Prisma Client
├── docs/API.md           Detalhamento do contrato da API
├── bruno/                Coleção e ambiente local/produção do Bruno
├── .github/workflows/    Verificações automatizadas
├── index.js              Entrada da aplicação
├── vercel.json           Configuração de deploy na Vercel
└── .env.example          Modelo das variáveis de ambiente
```

## Endpoints

Consulte [docs/API.md](./docs/API.md) para os campos dos modelos e as regras de autenticação.

## Como replicar o projeto

### 1. Pré-requisitos

Instale:

- Node.js **24 ou superior**;
- npm;
- uma instância PostgreSQL. Para acompanhar a configuração usada no projeto, crie um banco gratuito no [Neon](https://neon.tech/). Também é possível usar PostgreSQL local.

### 2. Baixar e instalar

```bash
git clone https://github.com/Gust4v0-13/yearbook-backend-Gustavo.git
cd yearbook-backend-Gustavo
npm ci
```

### 3. Configurar as variáveis de ambiente

Crie o arquivo `.env` a partir do exemplo e preencha os valores reais:

```bash
cp .env.example .env
```

- `DATABASE_URL`: conexão com o PostgreSQL.
- `JWT_SECRET`: segredo aleatório com pelo menos 32 caracteres.
- `CORS_ORIGINS`: origens completas do frontend, separadas por vírgula.
- `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`: credenciais REST de um banco Upstash Redis. São obrigatórias na Vercel para que o limitador de login funcione entre instâncias.
- `SEED_*`: credenciais locais para o seed; não use nem configure essas credenciais na produção.

Não compartilhe nem versione o arquivo `.env`.

### 4. Criar as tabelas e os dados de exemplo

```bash
npx prisma generate
npx prisma migrate deploy
node prisma/seed.js
```

O seed é idempotente, cria o artista e o administrador com credenciais definidas pelas variáveis `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`, `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`, e recusa execução em produção.

### 5. Executar a API

```bash
npm run dev
```

Para iniciar sem o Nodemon, use `npm start`. Teste com `curl http://localhost:3000/status`.

### 6. Testar com Bruno

1. Instale o [Bruno](https://www.usebruno.com/).
2. Abra a pasta `bruno/` como coleção.
3. Selecione o ambiente local.
4. Execute `Register` ou use os usuários criados pelo seed.
5. Execute `Login` ou `Login Admin`; os scripts salvam o JWT nas variáveis `tokenDono`/`tokenAdmin`.
6. Execute as requisições de artistas e desenhos.

## Deploy na Vercel

Configure no projeto Vercel, nos ambientes Production e Preview conforme necessário:

- `DATABASE_URL`
- `JWT_SECRET` (segredo aleatório forte, mínimo 32 caracteres)
- `CORS_ORIGINS` (domínio exato do frontend, por exemplo `https://seu-frontend.vercel.app`)
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Não configure as variáveis `SEED_*` na produção. Não publique valores secretos em commits, issues ou mensagens.

O login usa uma janela fixa de 15 minutos e permite até 10 tentativas por IP. Em produção, o contador é atualizado atomicamente no Redis compartilhado; se o Redis não estiver configurado ou ficar indisponível, a rota de login responde com HTTP 503 em vez de desativar a proteção. Localmente, sem as variáveis Upstash, é usado um limitador em memória apenas para desenvolvimento.

Para aplicar migrações no banco de produção, execute `npx prisma migrate deploy` em um ambiente controlado.

## Testes

```bash
npm ci
npm test
find . -name '*.js' -not -path './node_modules/*' -exec node --check {} +
```
