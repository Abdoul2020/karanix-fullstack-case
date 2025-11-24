import express from "express";
import { listPaxByOperation, checkInPax, createPax } from "../controller/paxController.js";
import { authenticateToken, authorizeRoles } from "../middleware/authentication.js";

const router = express.Router();

router.post("/pax", authenticateToken, authorizeRoles('admin','manager','driver'), createPax);
router.get("/operation/:operationId/pax", authenticateToken, authorizeRoles('admin','manager','driver'), listPaxByOperation);
router.post("/pax/:paxId/check-in", authenticateToken, authorizeRoles('admin','manager','driver'), checkInPax);

export default router;