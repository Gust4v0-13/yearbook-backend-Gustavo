import { Router } from "express";
import {
  listarArtistas,
  buscarArtista,
  atualizarArtista,
  deletarArtista,
} from "../controllers/artistasController.js";
import autenticar from "../middlewares/autenticar.js";
import autorizar from "../middlewares/autorizar.js";

const router = Router();
const apenasAdmin = [autenticar, autorizar("ADMIN")];

router.get("/", listarArtistas);
router.get("/:id", buscarArtista);
router.put("/:id", ...apenasAdmin, atualizarArtista);
router.delete("/:id", ...apenasAdmin, deletarArtista);

export default router;
