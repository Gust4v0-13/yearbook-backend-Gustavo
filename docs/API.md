# API do Portfólio de Desenhos

Base local: `http://localhost:3000`. JSON nas rotas de cadastro/edição. Upload de imagem usa o corpo binário da requisição.

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público | Boas-vindas |
| GET | `/status` | Público | Health check |
| POST | `/auth/login` | Público | Login administrativo e JWT |
| GET | `/artistas` | Público | Lista artistas |
| GET | `/artistas/:id` | Público | Busca artista |
| GET | `/desenhos` | Público | Lista desenhos e total de curtidas |
| POST | `/desenhos` | ADMIN | Cria desenho |
| PUT | `/desenhos/:id` | ADMIN | Edita título, descrição ou categoria |
| POST | `/desenhos/:id/imagem` | ADMIN | Envia/substitui imagem |
| DELETE | `/desenhos/:id` | ADMIN | Exclui desenho e tenta remover imagem |
| POST | `/desenhos/:id/curtidas` | Público | Curte um desenho |
| DELETE | `/desenhos/:id/curtidas` | Público | Remove a própria curtida |

## Autenticação administrativa

Envie `Authorization: Bearer <token>` nas rotas ADMIN. O token é obtido em `POST /auth/login`, com `email` e `senha`. O token expira em 7 dias. Não existe cadastro público: a conta ADMIN é criada pelo seed de desenvolvimento ou por provisionamento seguro do banco.

## Desenhos

Para criar, envie `titulo` (obrigatório, até 160 caracteres), `categoria` (obrigatória, até 80) e `descricao` (opcional, até 2000) em JSON. A API retorna o ID criado.

Para enviar a imagem, faça `POST /desenhos/:id/imagem` com o arquivo binário no corpo e `Content-Type` igual a `image/jpeg`, `image/png`, `image/webp` ou `image/gif`. Limite: 4 MB. A imagem é armazenada no Cloudinary; o banco guarda a URL segura e o identificador público.

A edição aceita qualquer combinação de `titulo`, `descricao` e `categoria`. A exclusão remove o registro e tenta excluir a imagem remota. Em caso de falha remota, a API registra o erro no log para permitir limpeza posterior.

## Curtidas anônimas

O navegador deve criar um UUID com `crypto.randomUUID()` e persistir esse identificador em `localStorage`. Envie-o no cabeçalho `X-Visitor-Id` tanto para curtir quanto para descurtir. A API armazena somente o SHA-256 do identificador, nunca o UUID em texto puro. A restrição única impede curtidas duplicadas para o mesmo identificador e desenho.

Sem login, não é possível impedir que uma pessoa gere outro identificador, use outro navegador/dispositivo ou limpe o armazenamento. Portanto, o mecanismo reduz duplicações acidentais, mas não comprova a identidade do visitante.

## Banco de dados e ambiente

Após atualizar o código, aplique a migração com `npx prisma migrate deploy` (produção) ou `npx prisma migrate dev` (desenvolvimento) e gere o cliente com `npx prisma generate`.

Variáveis: `DATABASE_URL`, `JWT_SECRET` (mínimo 32 caracteres), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` e `CORS_ORIGINS`. Não versione segredos.
