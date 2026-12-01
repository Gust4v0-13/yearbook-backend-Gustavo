import prisma from "../prisma/client.js";
import { validarId, validarTexto, validarUrlHttp } from "../utils/validacao.js";

export async function listarDesenhos(req, res, next) {
  try {
    const desenhos = await prisma.desenho.findMany({
      orderBy: { criadoEm: "desc" },
      include: { artista: { select: { nome: true, fotoUrl: true } } },
    });
    res.json(desenhos);
  } catch (erro) {
    next(erro);
  }
}

export async function criarDesenho(req, res, next) {
  try {
    const { titulo, imagemUrl } = req.body || {};
    if (!validarTexto(titulo, 160, true)) {
      return res.status(400).json({ erro: "O título é obrigatório e deve ter até 160 caracteres" });
    }
    if (imagemUrl !== undefined && imagemUrl !== null && !validarUrlHttp(imagemUrl)) {
      return res.status(400).json({ erro: "imagemUrl deve ser uma URL HTTP ou HTTPS válida" });
    }

    const novoDesenho = await prisma.desenho.create({
      data: { titulo: titulo.trim(), imagemUrl: imagemUrl?.trim(), artistaId: req.artista.id },
    });
    res.status(201).json(novoDesenho);
  } catch (erro) {
    next(erro);
  }
}

export async function deletarDesenho(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });

  try {
    const desenho = await prisma.desenho.findUnique({ where: { id } });
    if (!desenho) return res.status(404).json({ erro: "Desenho não encontrado" });

    const ehDono = desenho.artistaId === req.artista.id;
    const ehAdmin = req.artista.role === "ADMIN";
    if (!ehDono && !ehAdmin) {
      return res.status(403).json({ erro: "Você não tem permissão para excluir este desenho" });
    }

    await prisma.desenho.delete({ where: { id } });
    res.status(204).end();
  } catch (erro) {
    next(erro);
  }
}
