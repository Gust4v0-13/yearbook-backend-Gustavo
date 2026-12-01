import jwt from "jsonwebtoken";

const EXPIRACAO = "7d";

function obterSegredo() {
  const segredo = process.env.JWT_SECRET;
  if (!segredo || segredo.length < 32) {
    throw new Error("JWT_SECRET precisa estar configurado e conter pelo menos 32 caracteres");
  }
  return segredo;
}

export function gerarToken(artista) {
  return jwt.sign({ id: artista.id, role: artista.role }, obterSegredo(), {
    expiresIn: EXPIRACAO,
    algorithm: "HS256",
  });
}

export function verificarToken(token) {
  return jwt.verify(token, obterSegredo(), { algorithms: ["HS256"] });
}
