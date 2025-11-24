import express from "express";
import { createVehicle, getVehiclesList, getSingleVehicleInfo, updateVehicleInfo, deleteVehicle } from "../controller/vehicleController.js";
import { authenticateToken, authorizeRoles } from "../middleware/authentication.js";

const router = express.Router();

router.post("/", authenticateToken, authorizeRoles("admin", "manager"), createVehicle);
router.get("/", authenticateToken, authorizeRoles("admin", "manager"), getVehiclesList);
router.get("/:id", authenticateToken, authorizeRoles("admin", "manager"), getSingleVehicleInfo);
router.put("/:id", authenticateToken, authorizeRoles("admin", "manager"), updateVehicleInfo);
router.delete("/:id", authenticateToken, authorizeRoles("admin", "manager"), deleteVehicle);

export default router;