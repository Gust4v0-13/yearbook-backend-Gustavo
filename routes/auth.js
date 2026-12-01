import { Router } from "express";
import { login } from "../controllers/authController.js";
import limitarLogin from "../middlewares/rateLimit.js";

const router = Router();

// O portfólio tem um único administrador. Contas são criadas pelo seed, não publicamente.
router.post("/login", limitarLogin, login);

export default router;
