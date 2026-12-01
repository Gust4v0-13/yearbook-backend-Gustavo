import "dotenv/config";
import prisma from "./client.js";
import { hashSenha } from "../utils/senha.js";

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    throw new Error("O seed de desenvolvimento não pode ser executado em produção.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@email.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userEmail = process.env.SEED_USER_EMAIL || "clara@email.com";
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminPassword || adminPassword.length < 12 || !userPassword || userPassword.length < 8) {
    throw new Error("Defina SEED_ADMIN_PASSWORD (mínimo 12 caracteres) e SEED_USER_PASSWORD (mínimo 8 caracteres) no .env.");
  }

  const admin = await prisma.artista.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      nome: "Administrador", email: adminEmail,
      senhaHash: await hashSenha(adminPassword), cidade: "Salinas", role: "ADMIN",
    },
  });

  const clara = await prisma.artista.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      nome: "Clara", email: userEmail,
      senhaHash: await hashSenha(userPassword), cidade: "Salinas",
    },
  });

  console.log("Dados de desenvolvimento preparados:", admin.nome, clara.nome);

  const desenhos = [
    { titulo: "Autorretrato em nanquim", artistaId: clara.id },
    { titulo: "Paisagem do interior", artistaId: clara.id },
  ];
  for (const dados of desenhos) {
    const existente = await prisma.desenho.findFirst({ where: dados });
    if (!existente) await prisma.desenho.create({ data: dados });
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (erro) => {
    console.error(erro);
    await prisma.$disconnect();
    process.exit(1);
  });
