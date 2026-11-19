import { Router } from "express";
import { checkCompatibility } from "../controllers/compatibilityController.js";

const router = Router();
router.post("/check", checkCompatibility);
export default router;
