import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { evaluateDonorEligibility } from "../utils/validator.js";

export async function getDonors(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(full_name ILIKE $${idx} OR phone ILIKE $${idx} OR blood_group ILIKE $${idx})`,
    );
  }
  if (status && status !== "All") {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(
    `SELECT *,
       CASE WHEN last_donation_date IS NOT NULL
         THEN GREATEST(0, 90 - (CURRENT_DATE - last_donation_date))
         ELSE 0
       END AS cooldown_days_remaining
     FROM donors
     ${where}
     ORDER BY donor_id DESC`,
    params,
  );
  res.json({ donors: result.rows });
}

export async function registerDonor(req, res) {
  const {
    full_name,
    email = "",
    phone,
    dob,
    biological_sex = "Female",
    blood_group,
    address = "",
    weight_kg = 60,
    hemoglobin = 13.5,
    systolic_bp = 120,
    diastolic_bp = 80,
    last_donation_date = null,
    permanent_deferral = false,
    deferral_reason = "",
  } = req.body ?? {};

  if (!full_name || full_name.trim().length < 2) {
    throw new AppError("Full name must be at least 2 characters", 400);
  }
  if (!phone || !phone.trim()) {
    throw new AppError("Phone number is required", 400);
  }
  if (!blood_group) {
    throw new AppError("Blood group is required", 400);
  }

  const screening = evaluateDonorEligibility({
    dob,
    biological_sex,
    blood_group,
    weight_kg,
    hemoglobin,
    systolic_bp,
    diastolic_bp,
    last_donation_date,
    permanent_deferral,
    deferral_reason,
  });

  const bpString = `${systolic_bp}/${diastolic_bp}`;
  const result = await pool.query(
    `INSERT INTO donors
       (full_name, email, phone, dob, biological_sex, blood_group, address, weight_kg, hemoglobin, blood_pressure, last_donation_date, permanent_deferral, deferral_reason, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING *`,
    [
      full_name.trim(),
      email.trim(),
      phone.trim(),
      dob || null,
      biological_sex,
      blood_group,
      address.trim(),
      Number(weight_kg),
      Number(hemoglobin),
      bpString,
      last_donation_date || null,
      Boolean(permanent_deferral),
      deferral_reason.trim(),
      screening.status,
    ],
  );

  res.status(201).json({
    message: screening.eligible
      ? "Donor registered and cleared for donation"
      : `Donor registered with status: ${screening.status}`,
    donor: result.rows[0],
    screening,
  });
}

export async function updateDonor(req, res) {
  const donorId = Number(req.params.id);
  const {
    full_name,
    phone,
    address,
    permanent_deferral,
    deferral_reason,
    status,
  } = req.body ?? {};

  const existingRes = await pool.query(
    "SELECT * FROM donors WHERE donor_id = $1",
    [donorId],
  );
  const existing = existingRes.rows[0];
  if (!existing) {
    throw new AppError("Donor not found", 404);
  }

  const nextDeferral =
    permanent_deferral !== undefined
      ? Boolean(permanent_deferral)
      : existing.permanent_deferral;
  const nextStatus = nextDeferral
    ? "Deferred"
    : status || existing.status;

  const upd = await pool.query(
    `UPDATE donors
     SET full_name = COALESCE($1, full_name),
         phone = COALESCE($2, phone),
         address = COALESCE($3, address),
         permanent_deferral = $4,
         deferral_reason = COALESCE($5, deferral_reason),
         status = $6
     WHERE donor_id = $7
     RETURNING *`,
    [
      full_name?.trim() || null,
      phone?.trim() || null,
      address?.trim() ?? null,
      nextDeferral,
      deferral_reason?.trim() ?? null,
      nextStatus,
      donorId,
    ],
  );

  res.json({ message: "Donor updated", donor: upd.rows[0] });
}

export async function logAdverseReaction(req, res) {
  const donorId = Number(req.params.id);
  const { severity = "Moderate", notes = "Vasovagal reaction during donation", unit_id = null } =
    req.body ?? {};

  const reactionRes = await pool.query(
    `INSERT INTO adverse_reactions (donor_id, unit_id, severity, notes, logged_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [donorId, unit_id ? Number(unit_id) : null, severity, notes, req.userId],
  );

  res.status(201).json({
    message: "Adverse reaction logged",
    reaction: reactionRes.rows[0],
  });
}

export async function deleteDonor(req, res) {
  const donorId = Number(req.params.id);
  const del = await pool.query(
    "DELETE FROM donors WHERE donor_id = $1 RETURNING *",
    [donorId],
  );
  if (del.rowCount === 0) {
    throw new AppError("Donor not found", 404);
  }
  res.json({ message: "Donor removed", donor: del.rows[0] });
}
