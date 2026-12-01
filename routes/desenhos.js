import { Router } from "express";
import express from "express";
import {
  listarDesenhos, criarDesenho, atualizarDesenho, enviarImagemDesenho,
  deletarDesenho, curtirDesenho, descurtirDesenho,
} from "../controllers/desenhosController.js";
import autenticar from "../middlewares/autenticar.js";
import autorizar from "../middlewares/autorizar.js";

const router = Router();
const apenasAdmin = [autenticar, autorizar("ADMIN")];
const receberImagem = express.raw({
  type: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  limit: "4mb",
});

router.get("/", listarDesenhos);
router.post("/", ...apenasAdmin, criarDesenho);
router.put("/:id", ...apenasAdmin, atualizarDesenho);
router.post("/:id/imagem", ...apenasAdmin, receberImagem, enviarImagemDesenho);
router.delete("/:id", ...apenasAdmin, deletarDesenho);
router.post("/:id/curtidas", curtirDesenho);
router.delete("/:id/curtidas", descurtirDesenho);

export default router;
