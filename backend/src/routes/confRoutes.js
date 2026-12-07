import express from "express";
import { getEtats } from "../controllers/confController.js";

const router = express.Router();

router.get("/etats", getEtats);

export default router;