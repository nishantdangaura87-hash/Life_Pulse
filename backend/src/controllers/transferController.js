import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";

export async function getTransfers(req, res) {
  const result = await pool.query(`
    SELECT t.*,
           fh.name AS from_hospital_name,
           th.name AS to_hospital_name,
           b.bag_code, b.blood_group, c.name AS component_name,
           EXTRACT(EPOCH FROM (COALESCE(t.delivered_at, NOW()) - t.transit_started_at))::INT / 60 AS transit_minutes
    FROM stock_transfers t
    JOIN hospitals fh ON fh.hospital_id = t.from_hospital_id
    JOIN hospitals th ON th.hospital_id = t.to_hospital_id
    JOIN blood_units b ON b.unit_id = t.unit_id
    JOIN blood_components c ON c.type_id = b.type_id
    ORDER BY t.transfer_id DESC
  `);
  res.json({ transfers: result.rows });
}

export async function createTransfer(req, res) {
  const {
    from_hospital_id,
    to_hospital_id,
    unit_id,
    transit_temp_c = 4.0,
  } = req.body ?? {};

  if (!from_hospital_id || !to_hospital_id || !unit_id) {
    throw new AppError("from_hospital_id, to_hospital_id, and unit_id are required", 400);
  }
  if (Number(from_hospital_id) === Number(to_hospital_id)) {
    throw new AppError("Source and destination hospitals must be different", 400);
  }

  const unitRes = await pool.query(
    "SELECT * FROM blood_units WHERE unit_id = $1 AND status = 'Stored'",
    [Number(unit_id)],
  );
  if (unitRes.rowCount === 0) {
    throw new AppError("Unit not found or not available for transfer", 404);
  }

  const pin = String(Math.floor(1000 + Math.random() * 9000));
  const pinHash = await bcrypt.hash(pin, 8);
  const transferCode = `#TR-${Math.floor(1000 + Math.random() * 9000)}`;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "UPDATE blood_units SET status = 'Reserved' WHERE unit_id = $1",
      [Number(unit_id)],
    );
    const ins = await client.query(
      `INSERT INTO stock_transfers
         (transfer_code, from_hospital_id, to_hospital_id, unit_id, handover_pin_hash, handover_pin_plain, transit_temp_c, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        transferCode,
        Number(from_hospital_id),
        Number(to_hospital_id),
        Number(unit_id),
        pinHash,
        pin,
        Number(transit_temp_c),
        req.userId,
      ],
    );
    await client.query(
      "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
      [
        Number(unit_id),
        req.userId,
        "TRANSFER_INITIATED",
        `${transferCode} dispatched at ${transit_temp_c}°C (4-digit PIN generated)`,
      ],
    );
    await client.query("COMMIT");
    res.status(201).json({
      message: `Transfer ${transferCode} initiated. Handover PIN: ${pin}`,
      transfer: ins.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function verifyHandover(req, res) {
  const transferId = Number(req.params.id);
  const { pin } = req.body ?? {};
  if (!pin || String(pin).trim().length !== 4) {
    throw new AppError("A 4-digit handover PIN is required", 400);
  }

  const trRes = await pool.query(
    "SELECT * FROM stock_transfers WHERE transfer_id = $1",
    [transferId],
  );
  const transfer = trRes.rows[0];
  if (!transfer) {
    throw new AppError("Transfer not found", 404);
  }
  if (transfer.status !== "In Transit") {
    throw new AppError("Transfer is already completed or cancelled", 400);
  }

  const matches = await bcrypt.compare(String(pin).trim(), transfer.handover_pin_hash);
  if (!matches) {
    throw new AppError("Invalid 4-digit handover PIN", 401);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updTr = await client.query(
      `UPDATE stock_transfers
       SET status = 'Delivered', delivered_at = NOW()
       WHERE transfer_id = $1 RETURNING *`,
      [transferId],
    );
    await client.query(
      `UPDATE blood_units
       SET hospital_id = $1, status = 'Stored'
       WHERE unit_id = $2`,
      [transfer.to_hospital_id, transfer.unit_id],
    );
    await client.query(
      "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
      [
        transfer.unit_id,
        req.userId,
        "TRANSFER_HANDOVER_VERIFIED",
        `${transfer.transfer_code} handover PIN verified and unit stored at destination`,
      ],
    );
    await client.query("COMMIT");
    res.json({
      message: "4-digit handover PIN verified. Unit received into destination vault.",
      transfer: updTr.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
