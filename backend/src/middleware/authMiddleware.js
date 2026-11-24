import { COOKIE_NAME, verifyToken } from "../utils/token.js";
import { AppError } from "../utils/AppError.js";
import pool from "../config/db.js";

export async function protect(req, res, next) {
  const bearerHeader = req.headers.authorization;
  const bearerToken =
    typeof bearerHeader === "string" && bearerHeader.startsWith("Bearer ")
      ? bearerHeader.slice(7).trim()
      : null;

  const token = req.cookies?.[COOKIE_NAME] || bearerToken;

  if (!token) {
    return next(new AppError("Not logged in", 401));
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }

  const result = await pool.query(
    `SELECT u.id, u.hospital_id, u.name, u.email, u.role, u.blood_group, u.created_at,
            h.name AS hospital_name
     FROM users u
     LEFT JOIN hospitals h ON h.hospital_id = u.hospital_id
     WHERE u.id = $1`,
    [decoded.id],
  );
  const user = result.rows[0];
  if (!user) {
    return next(new AppError("User no longer exists", 401));
  }

  req.userId = user.id;
  req.userRole = user.role;
  req.user = user;
  next();
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.userRole)) {
      return next(
        new AppError(
          `Access denied: requires ${allowedRoles.join(" or ")} role`,
          403,
        ),
      );
    }
    next();
  };
}
