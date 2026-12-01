import "dotenv/config";
import prisma from "./client.js";
import { hashSenha } from "../utils/senha.js";

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    throw new Error("O seed de desenvolvimento não pode ser executado em produção.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@email.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error("Defina SEED_ADMIN_PASSWORD com pelo menos 12 caracteres no .env.");
  }

  const admin = await prisma.artista.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      nome: "Administrador", email: adminEmail,
      senhaHash: await hashSenha(adminPassword), role: "ADMIN",
    },
  });

  console.log("Administrador de desenvolvimento preparado:", admin.email);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (erro) => {
    console.error(erro);
    await prisma.$disconnect();
    process.exit(1);
  });
