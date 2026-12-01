import prisma from "../prisma/client.js";
import { hashSenha, verificarSenha } from "../utils/senha.js";
import { gerarToken } from "../utils/jwt.js";
import { validarEmail, validarTexto } from "../utils/validacao.js";

const selectSemSenha = {
  id: true, nome: true, email: true, cidade: true, bio: true,
  tecnica: true, fotoUrl: true, role: true, criadoEm: true,
};

export async function register(req, res, next) {
  try {
    const body = req.body || {};
    const { nome, email, senha, cidade, bio, tecnica } = body;

    if (!validarTexto(nome, 120, true) || !validarEmail(email) ||
        typeof senha !== "string" || senha.length < 8 || senha.length > 72) {
      return res.status(400).json({
        erro: "Informe nome, email válido e senha com pelo menos 8 caracteres (máximo 72)",
      });
    }
    for (const [campo, valor, limite] of [
      ["cidade", cidade, 120], ["bio", bio, 1000], ["tecnica", tecnica, 120],
    ]) {
      if (valor !== undefined && valor !== null && !validarTexto(valor, limite)) {
        return res.status(400).json({ erro: `O campo ${campo} deve ser um texto de até ${limite} caracteres` });
      }
    }

    const senhaHash = await hashSenha(senha);
    const artista = await prisma.artista.create({
      data: {
        nome: nome.trim(), email: email.trim().toLowerCase(), senhaHash,
        cidade: cidade?.trim(), bio: bio?.trim(), tecnica: tecnica?.trim(),
      },
      select: selectSemSenha,
    });
    res.status(201).json(artista);
  } catch (erro) {
    if (erro.code === "P2002") return res.status(409).json({ erro: "Email já cadastrado" });
    next(erro);
  }
}

export async function login(req, res, next) {
  try {
    const { email, senha } = req.body || {};
    if (!validarEmail(email) || typeof senha !== "string" || senha.length === 0 || senha.length > 72) {
      return res.status(400).json({ erro: "Informe um email válido e uma senha" });
    }

    const artista = await prisma.artista.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!artista) return res.status(401).json({ erro: "Credenciais inválidas" });

    const senhaConfere = await verificarSenha(senha, artista.senhaHash);
    if (!senhaConfere) return res.status(401).json({ erro: "Credenciais inválidas" });

    res.json({ token: gerarToken(artista) });
  } catch (erro) {
    next(erro);
  }
}
