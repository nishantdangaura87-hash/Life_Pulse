import { Router } from "express";
import {
  deleteDonor,
  getDonors,
  logAdverseReaction,
  registerDonor,
  updateDonor,
} from "../controllers/donorController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getDonors);
router.post("/", authorize("admin", "lab_tech", "doctor"), registerDonor);
router.put("/:id", authorize("admin", "lab_tech"), updateDonor);
router.post("/:id/adverse-reaction", authorize("admin", "lab_tech", "doctor"), logAdverseReaction);
router.delete("/:id", authorize("admin"), deleteDonor);

export default router;
