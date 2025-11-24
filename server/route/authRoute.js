import express from "express";
import { authController, refreshToken } from "../controller/authcontroller.js";

const router = express.Router();

router.post("/login", authController);
router.post("/refresh-token", refreshToken);

export default router;