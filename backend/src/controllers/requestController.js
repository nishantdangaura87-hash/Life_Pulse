import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { BLOOD_GROUPS } from "../utils/compatibility.js";

export async function getRequests(req, res) {
  const { status, urgency, search = "" } = req.query;
  const conditions = [];
  const params = [];

  if (status && status !== "All") {
    params.push(status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (urgency && urgency !== "All") {
    params.push(urgency);
    conditions.push(`r.urgency = $${params.length}`);
  }
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(r.req_code ILIKE $${idx} OR r.patient_name ILIKE $${idx} OR r.department ILIKE $${idx})`,
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(
    `SELECT r.*, c.name AS component_name, h.name AS hospital_name, u.name AS requested_by_name
     FROM blood_requests r
     JOIN blood_components c ON c.type_id = r.component_type_id
     LEFT JOIN hospitals h ON h.hospital_id = r.hospital_id
     LEFT JOIN users u ON u.id = r.requested_by
     ${where}
     ORDER BY
       r.code_black DESC,
       CASE r.urgency WHEN 'STAT' THEN 1 WHEN 'URGENT' THEN 2 ELSE 3 END,
       r.created_at DESC`,
    params,
  );
  res.json({ requests: result.rows });
}

export async function createRequest(req, res) {
  const {
    patient_name,
    blood_group,
    component_type_id,
    units_requested = 1,
    urgency = "ROUTINE",
    department,
    code_black = false,
    surgeon_override_id = "",
  } = req.body ?? {};

  if (!patient_name || patient_name.trim().length < 2) {
    throw new AppError("Patient name is required", 400);
  }
  if (!BLOOD_GROUPS.includes(blood_group)) {
    throw new AppError("Valid blood_group is required", 400);
  }
  if (!department || !department.trim()) {
    throw new AppError("Requesting department is required", 400);
  }

  const reqCode = `#REQ-${Math.floor(1000 + Math.random() * 9000)}`;
  const hospitalId = req.user.hospital_id || 1;
  const effectiveUrgency = code_black ? "STAT" : urgency;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let allocatedUnits = [];
    let initialStatus = "Pending";

    // Code Black Emergency Protocol: auto-allocate FEFO O-negative PRBC units
    if (code_black) {
      const oNegRes = await client.query(
        `SELECT b.unit_id, b.bag_code
         FROM blood_units b
         JOIN blood_components c ON c.type_id = b.type_id
         WHERE b.blood_group = 'O-'
           AND b.status = 'Stored'
           AND c.name IN ('PRBC', 'Whole Blood')
         ORDER BY b.expiry_date ASC
         LIMIT $1`,
        [Number(units_requested)],
      );
      if (oNegRes.rowCount > 0) {
        const ids = oNegRes.rows.map((r) => r.unit_id);
        await client.query(
          "UPDATE blood_units SET status = 'Dispatched' WHERE unit_id = ANY($1::int[])",
          [ids],
        );
        allocatedUnits = oNegRes.rows.map((r) => r.bag_code);
        initialStatus = "Fulfilled";
        for (const row of oNegRes.rows) {
          await client.query(
            "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
            [
              row.unit_id,
              req.userId,
              "CODE_BLACK_RELEASE",
              `Emergency O-neg release for ${reqCode} (Surgeon Override: ${surgeon_override_id || "EMERGENCY-OT"})`,
            ],
          );
        }
      }
    }

    const insertRes = await client.query(
      `INSERT INTO blood_requests
         (req_code, hospital_id, requested_by, patient_name, blood_group, component_type_id, units_requested, urgency, department, code_black, surgeon_override_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        reqCode,
        hospitalId,
        req.userId,
        patient_name.trim(),
        blood_group,
        Number(component_type_id),
        Number(units_requested),
        effectiveUrgency,
        department.trim(),
        Boolean(code_black),
        surgeon_override_id.trim(),
        initialStatus,
      ],
    );

    await client.query("COMMIT");
    res.status(201).json({
      message: code_black
        ? `CODE BLACK activated: ${allocatedUnits.length} O-negative unit(s) dispatched`
        : "Blood requisition created",
      request: insertRes.rows[0],
      allocatedUnits,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateRequestStatus(req, res) {
  const reqId = Number(req.params.id);
  const { status } = req.body ?? {};
  const allowed = ["Pending", "Approved", "In Cross-Match", "Fulfilled", "Cancelled"];
  if (!allowed.includes(status)) {
    throw new AppError("Invalid request status", 400);
  }
  const upd = await pool.query(
    "UPDATE blood_requests SET status = $1 WHERE req_id = $2 RETURNING *",
    [status, reqId],
  );
  if (upd.rowCount === 0) {
    throw new AppError("Blood request not found", 404);
  }
  res.json({ message: `Request updated to ${status}`, request: upd.rows[0] });
}

export async function deleteRequest(req, res) {
  const reqId = Number(req.params.id);
  const del = await pool.query(
    "DELETE FROM blood_requests WHERE req_id = $1 RETURNING *",
    [reqId],
  );
  if (del.rowCount === 0) {
    throw new AppError("Blood request not found", 404);
  }
  res.json({ message: "Blood request deleted", request: del.rows[0] });
}
