import "dotenv/config";
import prisma from "./client.js";
import { hashSenha } from "../utils/senha.js";

async function main() {
  if ((process.env.NODE_ENV === "production" || process.env.VERCEL === "1") &&
      process.env.ALLOW_ADMIN_SEED !== "true") {
    throw new Error("Para provisionar o ADMIN no banco de produção, execute manualmente com ALLOW_ADMIN_SEED=true. Nunca configure essa variável na Vercel.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    throw new Error("Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (mínimo 12 caracteres).");
  }

  const admin = await prisma.artista.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: { role: "ADMIN" },
    create: {
      nome: "Administrador", email: adminEmail.toLowerCase(),
      senhaHash: await hashSenha(adminPassword), role: "ADMIN",
    },
  });

  console.log("Conta ADMIN preparada:", admin.email);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (erro) => {
    console.error(erro);
    await prisma.$disconnect();
    process.exit(1);
  });
