# Portfólio de Desenhos — Backend

API REST do portfólio pessoal de desenhos. O repositório contém o backend; o frontend será desenvolvido separadamente.

## Stack

- Node.js 24 ou superior e Express 5;
- Prisma 6 + PostgreSQL;
- Cloudinary para armazenamento de imagens;
- JWT e bcryptjs para autenticação administrativa;
- Upstash Redis REST para limitar tentativas de login em produção;
- Vercel para execução serverless.

## Instalação local

```bash
npm ci
cp .env.example .env
```

Preencha no `.env` as credenciais do PostgreSQL, JWT, Upstash Redis e Cloudinary. Não compartilhe nem versione esse arquivo.

A conta administrativa de desenvolvimento é criada pelo seed. Defina `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` (mínimo de 12 caracteres) e execute:

```bash
npx prisma generate
npx prisma migrate deploy
node prisma/seed.js
npm run dev
```

O seed não pode ser executado em produção. Não há cadastro público: o portfólio é operado por uma única conta ADMIN.

## Funcionalidades da API

- Listagem pública de desenhos e contagem de curtidas;
- Criação, edição e exclusão de desenhos restritas a ADMIN;
- Campos do desenho: título, descrição, categoria e imagem;
- Upload binário de imagens para Cloudinary (JPEG, PNG, WebP ou GIF, até 4 MB);
- Curtidas sem login, com UUID persistido no navegador e hash SHA-256 no banco;
- Exclusividade de uma curtida por identificador de navegador e desenho.

Consulte [docs/API.md](./docs/API.md) para o contrato completo e exemplos de cabeçalhos.

## Deploy na Vercel

Configure nos ambientes necessários:

- `DATABASE_URL`
- `JWT_SECRET` (mínimo de 32 caracteres)
- `CORS_ORIGINS` (origem exata do frontend)
- `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET`

As credenciais do Cloudinary e do Redis são segredos. Nunca as coloque no código, no frontend ou em commits. Após configurar variáveis na Vercel, faça um novo deploy.

Antes de publicar a nova versão, aplique a migração Prisma no PostgreSQL de produção com `npx prisma migrate deploy`, em um ambiente controlado com acesso ao banco.

## Testes

```bash
npm ci
npm test
find . -name '*.js' -not -path './node_modules/*' -exec node --check {} +
```

O login exige Upstash Redis em produção; sem as credenciais ou se o serviço estiver indisponível, retorna HTTP 503 em vez de desativar a proteção.
