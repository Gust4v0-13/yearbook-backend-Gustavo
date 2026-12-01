# API da Galeria de Desenhos

Base local: `http://localhost:3000`. Requisições com corpo devem usar `Content-Type: application/json`.

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público | Boas-vindas |
| GET | `/status` | Público | Health check |
| POST | `/auth/register` | Público | Cadastro |
| POST | `/auth/login` | Público | Login e JWT |
| GET | `/artistas` | Público | Lista artistas |
| GET | `/artistas/:id` | Público | Busca artista |
| PUT | `/artistas/:id` | JWT do próprio artista | Atualiza perfil |
| DELETE | `/artistas/:id` | JWT ADMIN | Exclui artista |
| GET | `/desenhos` | Público | Lista desenhos |
| POST | `/desenhos` | JWT | Cria desenho |
| DELETE | `/desenhos/:id` | Dono ou ADMIN | Exclui desenho |

## Cadastro — POST /auth/register

Campos obrigatórios: `nome`, `email` e `senha`. Nome deve ter até 120 caracteres, email deve ter formato válido e senha deve ter de 8 a 72 caracteres. `cidade` e `tecnica` aceitam até 120 caracteres; `bio`, até 1000.

Respostas: `201` criado, `400` dados inválidos, `409` email já cadastrado.

## Login — POST /auth/login

Envie `email` e `senha`. Respostas: `200` com JWT, `400` dados ausentes ou inválidos, `401` credenciais incorretas e `429` excesso de tentativas. O token expira em 7 dias.

Nas rotas protegidas, envie `Authorization: Bearer <token>`.

## Artistas

`GET /artistas` e `GET /artistas/:id` retornam dados públicos, sem hash de senha. IDs precisam ser inteiros positivos.

`PUT /artistas/:id` permite alterar apenas `nome`, `email`, `cidade`, `bio`, `tecnica` e `fotoUrl`. Campos internos como `role`, `senhaHash`, `id` e `criadoEm` são rejeitados. Respostas: `200`, `400` dados inválidos, `403` não é o próprio perfil, `409` email em uso e `404` artista inexistente.

`DELETE /artistas/:id` exige ADMIN e retorna `204` ao excluir. Os desenhos relacionados são removidos em cascata.

## Desenhos

`POST /desenhos` exige JWT. Envie `titulo` (obrigatório, até 160 caracteres) e, opcionalmente, `imagemUrl` (URL HTTP/HTTPS válida). O artista é obtido do token; não envie `artistaId`.

`GET /desenhos` lista os desenhos do mais recente ao mais antigo. `DELETE /desenhos/:id` permite exclusão pelo dono ou ADMIN.

## Configuração

Variáveis obrigatórias: `DATABASE_URL` e `JWT_SECRET` (mínimo 32 caracteres). `CORS_ORIGINS` define as origens permitidas, separadas por vírgula. Em desenvolvimento, o padrão permite `localhost:5173` e `localhost:3000`.

## Erros

Erros são retornados como JSON, no formato `{ "erro": "Descrição" }`. Status comuns: `400` entrada inválida, `401` não autenticado, `403` sem permissão, `404` não encontrado, `409` conflito, `429` excesso de tentativas e `500` erro interno.
