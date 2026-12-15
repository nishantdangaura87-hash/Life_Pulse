import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { validateLogin, validateRegister } from "../utils/validator.js";
import {
  clearCookieOptions,
  COOKIE_NAME,
  cookieOptions,
  signToken,
} from "../utils/token.js";

export async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const role = req.body.role || "lab_tech";
  const bloodGroup = req.body.blood_group || null;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email,
  ]);
  if (existing.rowCount > 0) {
    throw new AppError("Email already registered", 409);
  }

  const hospitalRes = await pool.query(
    "SELECT hospital_id FROM hospitals ORDER BY hospital_id LIMIT 1",
  );
  const hospitalId = req.body.hospital_id || hospitalRes.rows[0]?.hospital_id || null;

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const result = await pool.query(
    `INSERT INTO users (hospital_id, name, email, password_hash, role, blood_group)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, hospital_id, name, email, role, blood_group, created_at`,
    [hospitalId, name, email, passwordHash, role, bloodGroup],
  );

  res.status(201).json({
    message: "Registered successfully",
    user: result.rows[0],
  });
}

export async function login(req, res) {
  const error = validateLogin(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const email = req.body.email.trim().toLowerCase();
  const result = await pool.query(
    `SELECT u.*, h.name AS hospital_name
     FROM users u
     LEFT JOIN hospitals h ON h.hospital_id = u.hospital_id
     WHERE u.email = $1`,
    [email],
  );
  const user = result.rows[0];
  const matches = user
    ? await bcrypt.compare(req.body.password, user.password_hash)
    : false;

  if (!user || !matches) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signToken(user.id, user.role);
  res.cookie(COOKIE_NAME, token, cookieOptions);
  res.json({
    message: "Logged in successfully",
    user: {
      id: user.id,
      hospital_id: user.hospital_id,
      hospital_name: user.hospital_name,
      name: user.name,
      email: user.email,
      role: user.role,
      blood_group: user.blood_group,
      created_at: user.created_at,
    },
  });
}

export function me(req, res) {
  res.json({ user: req.user });
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, clearCookieOptions);
  res.json({ message: "Logged out successfully" });
}

export async function getHospitals(req, res) {
  const result = await pool.query(
    "SELECT hospital_id, name, city, phone FROM hospitals ORDER BY hospital_id",
  );
  res.json({ hospitals: result.rows });
}

export async function getAllUsers(req, res) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.blood_group, u.created_at, h.name AS hospital_name
     FROM users u
     LEFT JOIN hospitals h ON h.hospital_id = u.hospital_id
     ORDER BY u.id`,
  );
  res.json({ users: result.rows });
}
