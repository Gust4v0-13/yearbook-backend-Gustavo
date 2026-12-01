import "dotenv/config";
import prisma from "../prisma/client.js";
import { hashSenha } from "../utils/senha.js";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Defina ADMIN_EMAIL com um endereço válido.");
  }
  if (typeof senha !== "string" || senha.length < 12 || senha.length > 72) {
    throw new Error("Defina ADMIN_PASSWORD com 12 a 72 caracteres.");
  }
  if (process.env.CONFIRM_ADMIN_RESET !== "true") {
    throw new Error("Para confirmar, defina CONFIRM_ADMIN_RESET=true.");
  }

  const admins = await prisma.artista.findMany({
    where: { role: "ADMIN" },
    select: { id: true },
  });
  if (admins.length !== 1) {
    throw new Error(`Esperado exatamente 1 ADMIN; encontrados: ${admins.length}. Nenhuma alteração foi feita.`);
  }

  const existing = await prisma.artista.findUnique({ where: { email }, select: { id: true } });
  if (existing && existing.id !== admins[0].id) {
    throw new Error("Esse e-mail já pertence a outra conta. Nenhuma alteração foi feita.");
  }

  const senhaHash = await hashSenha(senha);
  await prisma.artista.update({
    where: { id: admins[0].id },
    data: { email, senhaHash },
  });

  console.log("Acesso ADMIN atualizado com sucesso para:", email);
}

main()
  .catch((error) => {
    console.error("Não foi possível atualizar o ADMIN:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
