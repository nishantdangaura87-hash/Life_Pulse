import { Router } from "express";
import {
  getAllUsers,
  getHospitals,
  login,
  logout,
  me,
  register,
} from "../controllers/authController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, me);
router.get("/hospitals", protect, getHospitals);
router.get("/users", protect, authorize("admin"), getAllUsers);

export default router;
