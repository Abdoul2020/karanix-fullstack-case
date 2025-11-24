import express from "express";
import {
  createOperation,
  getOperationsByDate,
  getOperationById,
  startOperation,
} from "../controller/operationController.js";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authentication.js";

const router = express.Router();

router.post(
  "/",
  authenticateToken,
  authorizeRoles("admin", "manager"),
  createOperation
);
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin", "manager"),
  getOperationsByDate
);
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("admin", "manager"),
  getOperationById
);
router.patch(
  "/:id/start",
  authenticateToken,
  authorizeRoles("admin", "manager"),
  startOperation
);

export default router;
