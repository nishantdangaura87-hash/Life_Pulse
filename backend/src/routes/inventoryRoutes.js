import { Router } from "express";
import {
  addBloodUnit,
  deleteUnit,
  discardUnit,
  getInventory,
  reserveUnit24h,
  splitWholeBlood,
} from "../controllers/inventoryController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getInventory);
router.post("/", authorize("admin", "lab_tech"), addBloodUnit);
router.post("/:id/reserve", authorize("admin", "lab_tech", "doctor"), reserveUnit24h);
router.post("/:id/discard", authorize("admin", "lab_tech"), discardUnit);
router.post("/:id/split", authorize("admin", "lab_tech"), splitWholeBlood);
router.delete("/:id", authorize("admin", "lab_tech"), deleteUnit);

export default router;
