import "dotenv/config";
import express from "express";
import cors from "cors";
import logger from "./middlewares/logger.js";
import tratarErro from "./middlewares/erro.js";
import artistasRouter from "./routes/artistas.js";
import desenhosRouter from "./routes/desenhos.js";
import authRouter from "./routes/auth.js";

const app = express();
const PORT = process.env.PORT || 3000;
const origensPermitidas = (process.env.CORS_ORIGINS ||
  "http://localhost:5173,http://localhost:3000")
  .split(",").map((origem) => origem.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use(cors({
  origin(origem, callback) {
    if (!origem || origensPermitidas.includes(origem)) return callback(null, true);
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Visitor-Id"],
}));
app.use(express.json({ limit: "10kb" }));
app.use(logger);

app.get("/", (req, res) => res.json({ mensagem: "Galeria API está no ar! 🎨" }));
app.get("/status", (req, res) => res.json({ status: "ok", timestamp: new Date() }));

app.use("/auth", authRouter);
app.use("/artistas", artistasRouter);
app.use("/desenhos", desenhosRouter);

app.use((req, res) => res.status(404).json({ erro: "Rota não encontrada" }));
app.use(tratarErro);

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
}

export default app;
