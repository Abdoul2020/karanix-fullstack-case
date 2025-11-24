import express from "express";
import { postHeartbeat } from "../controller/heartbeatController.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authentication.js";

const router = express.Router();

router.post("/", authenticateToken, authorizeRoles("driver"), postHeartbeat);

export default router;
