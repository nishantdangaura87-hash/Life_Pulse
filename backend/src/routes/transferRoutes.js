import { Router } from "express";
import {
  createTransfer,
  getTransfers,
  verifyHandover,
} from "../controllers/transferController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getTransfers);
router.post("/", authorize("admin", "lab_tech"), createTransfer);
router.patch("/:id/verify-handover", authorize("admin", "lab_tech"), verifyHandover);

export default router;
