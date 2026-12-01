import { Router } from "express";
import { register, login } from "../controllers/authController.js";
import limitarLogin from "../middlewares/rateLimit.js";

const router = Router();

router.post("/register", register);
router.post("/login", limitarLogin, login);

export default router;
