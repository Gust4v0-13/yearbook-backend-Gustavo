import { createHash, randomUUID } from "node:crypto";
import prisma from "../prisma/client.js";
import { validarId, validarTexto } from "../utils/validacao.js";
import { enviarImagemCloudinary, excluirImagemCloudinary } from "../utils/cloudinary.js";

const TIPOS_IMAGEM = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listarDesenhos(req, res, next) {
  try {
    const desenhos = await prisma.desenho.findMany({
      orderBy: { criadoEm: "desc" },
      include: {
        artista: { select: { nome: true, fotoUrl: true } },
        _count: { select: { curtidas: true } },
      },
    });
    res.json(desenhos.map(({ _count, ...desenho }) => ({
      ...desenho, totalCurtidas: _count.curtidas,
    })));
  } catch (erro) { next(erro); }
}

export async function criarDesenho(req, res, next) {
  try {
    const { titulo, descricao, categoria } = req.body || {};
    if (!validarTexto(titulo, 160, true)) {
      return res.status(400).json({ erro: "O título é obrigatório e deve ter até 160 caracteres" });
    }
    if (!validarTexto(categoria, 80, true)) {
      return res.status(400).json({ erro: "A categoria é obrigatória e deve ter até 80 caracteres" });
    }
    if (descricao !== undefined && descricao !== null && !validarTexto(descricao, 2000)) {
      return res.status(400).json({ erro: "A descrição deve ter até 2000 caracteres" });
    }
    const desenho = await prisma.desenho.create({
      data: {
        titulo: titulo.trim(),
        categoria: categoria.trim(),
        descricao: descricao?.trim() || null,
        artistaId: req.artista.id,
      },
    });
    res.status(201).json(desenho);
  } catch (erro) { next(erro); }
}

export async function atualizarDesenho(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });
  const { titulo, descricao, categoria } = req.body || {};
  const data = {};
  if (titulo !== undefined) {
    if (!validarTexto(titulo, 160, true)) return res.status(400).json({ erro: "Título inválido" });
    data.titulo = titulo.trim();
  }
  if (categoria !== undefined) {
    if (!validarTexto(categoria, 80, true)) return res.status(400).json({ erro: "Categoria inválida" });
    data.categoria = categoria.trim();
  }
  if (descricao !== undefined) {
    if (descricao !== null && !validarTexto(descricao, 2000)) return res.status(400).json({ erro: "Descrição inválida" });
    data.descricao = descricao?.trim() || null;
  }
  if (!Object.keys(data).length) return res.status(400).json({ erro: "Informe ao menos um campo para atualizar" });
  try {
    const existente = await prisma.desenho.findUnique({ where: { id } });
    if (!existente) return res.status(404).json({ erro: "Desenho não encontrado" });
    const atualizado = await prisma.desenho.update({ where: { id }, data });
    res.json(atualizado);
  } catch (erro) { next(erro); }
}

export async function enviarImagemDesenho(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).json({ erro: "Envie o arquivo no corpo da requisição" });
  }
  const mimetype = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (!TIPOS_IMAGEM.has(mimetype)) return res.status(415).json({ erro: "Formato não permitido. Use JPEG, PNG, WebP ou GIF." });
  if (req.body.length > 4 * 1024 * 1024) return res.status(413).json({ erro: "A imagem deve ter no máximo 4 MB" });

  try {
    const desenho = await prisma.desenho.findUnique({ where: { id } });
    if (!desenho) return res.status(404).json({ erro: "Desenho não encontrado" });
    const imagem = await enviarImagemCloudinary(req.body, mimetype, id);
    const atualizado = await prisma.desenho.update({ where: { id }, data: imagem });
    if (desenho.imagemPublicId) {
      excluirImagemCloudinary(desenho.imagemPublicId).catch((erro) =>
        console.error("[CLOUDINARY] Não foi possível remover a imagem antiga:", erro.message));
    }
    res.json(atualizado);
  } catch (erro) { next(erro); }
}

export async function deletarDesenho(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ erro: "ID inválido" });
  try {
    const desenho = await prisma.desenho.findUnique({ where: { id } });
    if (!desenho) return res.status(404).json({ erro: "Desenho não encontrado" });
    await prisma.desenho.delete({ where: { id } });
    if (desenho.imagemPublicId) {
      excluirImagemCloudinary(desenho.imagemPublicId).catch((erro) =>
        console.error("[CLOUDINARY] Não foi possível remover a imagem:", erro.message));
    }
    res.status(204).end();
  } catch (erro) { next(erro); }
}

function hashVisitante(valor) {
  if (typeof valor !== "string" || !UUID.test(valor)) return null;
  return createHash("sha256").update(valor.toLowerCase()).digest("hex");
}

export async function curtirDesenho(req, res, next) {
  const id = validarId(req.params.id);
  const visitanteHash = hashVisitante(req.get("X-Visitor-Id"));
  if (!id) return res.status(400).json({ erro: "ID inválido" });
  if (!visitanteHash) return res.status(400).json({ erro: "Envie um UUID válido no cabeçalho X-Visitor-Id" });
  try {
    await prisma.curtida.create({ data: { desenhoId: id, visitanteHash } });
    const totalCurtidas = await prisma.curtida.count({ where: { desenhoId: id } });
    res.status(201).json({ curtido: true, totalCurtidas });
  } catch (erro) {
    if (erro.code === "P2002") return res.status(409).json({ erro: "Este navegador já curtiu este desenho" });
    if (erro.code === "P2003" || erro.code === "P2025") return res.status(404).json({ erro: "Desenho não encontrado" });
    next(erro);
  }
}

export async function descurtirDesenho(req, res, next) {
  const id = validarId(req.params.id);
  const visitanteHash = hashVisitante(req.get("X-Visitor-Id"));
  if (!id) return res.status(400).json({ erro: "ID inválido" });
  if (!visitanteHash) return res.status(400).json({ erro: "Envie um UUID válido no cabeçalho X-Visitor-Id" });
  try {
    await prisma.curtida.delete({ where: { desenhoId_visitanteHash: { desenhoId: id, visitanteHash } } });
    const totalCurtidas = await prisma.curtida.count({ where: { desenhoId: id } });
    res.json({ curtido: false, totalCurtidas });
  } catch (erro) {
    if (erro.code === "P2025") return res.status(404).json({ erro: "Curtida ou desenho não encontrado" });
    next(erro);
  }
}
