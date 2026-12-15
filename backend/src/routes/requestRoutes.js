import { Router } from "express";
import {
  createRequest,
  deleteRequest,
  getRequests,
  updateRequestStatus,
} from "../controllers/requestController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getRequests);
router.post("/", authorize("admin", "lab_tech", "doctor"), createRequest);
router.patch("/:id/status", authorize("admin", "lab_tech"), updateRequestStatus);
router.delete("/:id", authorize("admin", "doctor"), deleteRequest);

export default router;
