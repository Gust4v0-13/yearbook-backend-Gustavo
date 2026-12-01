# Galeria de Desenhos — Backend

API REST da **Galeria de Desenhos**, desenvolvida com Node.js, Express 5, Prisma 6 e PostgreSQL.

## Requisitos

- Node.js 24 ou superior;
- npm;
- PostgreSQL (Neon ou instalação local).

## Instalação

```bash
npm ci
cp .env.example .env
```

Preencha `.env` com `DATABASE_URL`, um `JWT_SECRET` aleatório com pelo menos 32 caracteres e as origens do front-end em `CORS_ORIGINS` (separadas por vírgula).

Gere o Prisma Client e aplique as migrações:

```bash
npx prisma generate
npx prisma migrate deploy
```

Para iniciar localmente:

```bash
npm run dev
```

## Seed de desenvolvimento

O seed é exclusivo para desenvolvimento. Configure no `.env`:

- `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` (senha com pelo menos 12 caracteres);
- `SEED_USER_EMAIL` e `SEED_USER_PASSWORD` (senha com pelo menos 8 caracteres).

Execute `node prisma/seed.js`. O comando recusa execução quando `NODE_ENV=production` ou `VERCEL=1`. Não use as contas de desenvolvimento em ambientes públicos.

## Testes

```bash
npm test
```

O GitHub Actions executa os testes unitários e a verificação de sintaxe em pushes e pull requests.

## Segurança e configuração

- A edição de perfil aceita somente campos públicos permitidos; não permite alterar `role`, `senhaHash`, `id` ou `criadoEm`.
- Cadastro, login, IDs, texto e URLs são validados.
- Senhas novas exigem no mínimo 8 caracteres.
- O JWT usa HS256, expira em 7 dias e exige `JWT_SECRET` com pelo menos 32 caracteres.
- CORS é limitado às origens listadas em `CORS_ORIGINS`.
- O endpoint de login aplica um limitador de tentativas em memória por processo. Em produção serverless, configure um armazenamento compartilhado (por exemplo, Redis) para que o limite seja consistente entre instâncias.
- O seed contém apenas dados locais configuráveis por variáveis de ambiente e não pode ser executado em produção.

## Rotas

Consulte [docs/API.md](./docs/API.md) para o contrato completo da API.
