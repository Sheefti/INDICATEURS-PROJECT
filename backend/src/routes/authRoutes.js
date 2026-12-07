import express from "express";
import { login, verify } from "../controllers/authController.js";
import { loginLimiter } from "../middlewares/loginLimiter.js";
import { verifyAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/login", loginLimiter, login);
router.get("/verify", verifyAdmin, verify);

export default router;