import prisma from "../prisma/client.js";
import { validarId, validarEmail, validarTexto, validarUrlHttp } from "../utils/validacao.js";

const selectSemSenha = {
  id: true, nome: true, email: true, cidade: true, bio: true,
  tecnica: true, fotoUrl: true, role: true, criadoEm: true,
};

export async function listarArtistas(req, res, next) {
  try {
    const artistas = await prisma.artista.findMany({ select: selectSemSenha });
    res.json(artistas);
  } catch (erro) {
    next(erro);
  }
}

export async function buscarArtista(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });

  try {
    const artista = await prisma.artista.findUnique({
      where: { id }, select: selectSemSenha,
    });
    if (!artista) return res.status(404).json({ erro: "Artista não encontrado" });
    res.json(artista);
  } catch (erro) {
    next(erro);
  }
}

export async function atualizarArtista(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });

  if (id !== req.artista.id) {
    return res.status(403).json({ erro: "Você só pode editar o próprio perfil" });
  }

  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ erro: "Envie um objeto JSON válido" });
  }

  const camposPermitidos = ["nome", "email", "cidade", "bio", "tecnica", "fotoUrl"];
  const camposProibidos = ["id", "role", "senhaHash", "criadoEm"];
  if (camposProibidos.some((campo) => Object.hasOwn(body, campo))) {
    return res.status(400).json({ erro: "Não é permitido alterar campos internos da conta" });
  }

  const dados = {};
  for (const campo of camposPermitidos) {
    if (Object.hasOwn(body, campo)) dados[campo] = body[campo];
  }
  if (Object.keys(dados).length === 0) {
    return res.status(400).json({ erro: "Informe ao menos um campo permitido para atualização" });
  }

  for (const campo of ["nome", "cidade", "bio", "tecnica", "fotoUrl"]) {
    if (dados[campo] !== undefined && dados[campo] !== null) {
      const limite = campo === "bio" ? 1000 : campo === "fotoUrl" ? 2000 : 120;
      if (!validarTexto(dados[campo], limite, campo === "nome")) {
        return res.status(400).json({ erro: `O campo ${campo} deve ser um texto válido (máximo ${limite} caracteres)` });
      }
      if (typeof dados[campo] === "string") dados[campo] = dados[campo].trim();
    }
  }
  if (dados.email !== undefined) {
    if (!validarEmail(dados.email)) return res.status(400).json({ erro: "Email inválido" });
    dados.email = dados.email.trim().toLowerCase();
  }
  if (dados.fotoUrl !== undefined && dados.fotoUrl !== null && !validarUrlHttp(dados.fotoUrl)) {
    return res.status(400).json({ erro: "fotoUrl deve ser uma URL HTTP ou HTTPS válida" });
  }

  try {
    const artistaAtualizado = await prisma.artista.update({
      where: { id }, data: dados, select: selectSemSenha,
    });
    res.json(artistaAtualizado);
  } catch (erro) {
    if (erro.code === "P2002") return res.status(409).json({ erro: "Email já cadastrado" });
    if (erro.code === "P2025") return res.status(404).json({ erro: "Artista não encontrado" });
    next(erro);
  }
}

export async function deletarArtista(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });

  try {
    await prisma.artista.delete({ where: { id } });
    res.status(204).end();
  } catch (erro) {
    if (erro.code === "P2025") return res.status(404).json({ erro: "Artista não encontrado" });
    next(erro);
  }
}
