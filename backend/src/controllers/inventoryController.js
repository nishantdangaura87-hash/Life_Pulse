import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { BLOOD_GROUPS } from "../utils/compatibility.js";

export async function getInventory(req, res) {
  const { blood_group, component, status, search = "" } = req.query;
  const conditions = [];
  const params = [];

  if (blood_group && blood_group !== "All") {
    params.push(blood_group);
    conditions.push(`b.blood_group = $${params.length}`);
  }
  if (component && component !== "All") {
    params.push(component);
    conditions.push(`c.name = $${params.length}`);
  }
  if (status && status !== "All") {
    params.push(status);
    conditions.push(`b.status = $${params.length}`);
  }
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(b.bag_code ILIKE $${idx} OR b.storage_location ILIKE $${idx} OR b.blood_group ILIKE $${idx})`,
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [unitsRes, componentsRes, statsRes] = await Promise.all([
    pool.query(
      `SELECT b.*, c.name AS component_name, c.shelf_life_days, c.storage_temp,
              h.name AS hospital_name,
              (b.expiry_date - CURRENT_DATE)::INT AS days_to_expiry
       FROM blood_units b
       JOIN blood_components c ON c.type_id = b.type_id
       LEFT JOIN hospitals h ON h.hospital_id = b.hospital_id
       ${where}
       ORDER BY b.expiry_date ASC, b.unit_id DESC`,
      params,
    ),
    pool.query("SELECT * FROM blood_components ORDER BY type_id"),
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE c.name = 'PRBC' AND b.status = 'Stored')::INT AS prbc_count,
        COUNT(*) FILTER (WHERE c.name = 'Whole Blood' AND b.status = 'Stored')::INT AS whole_blood_count,
        COUNT(*) FILTER (WHERE c.name = 'Platelets' AND b.status = 'Stored')::INT AS platelets_count,
        COUNT(*) FILTER (WHERE c.name = 'FFP' AND b.status = 'Stored')::INT AS ffp_count,
        COUNT(*) FILTER (WHERE b.blood_group = 'O-' AND b.status = 'Stored')::INT AS o_neg_count
      FROM blood_units b
      JOIN blood_components c ON c.type_id = b.type_id
    `),
  ]);

  res.json({
    units: unitsRes.rows,
    components: componentsRes.rows,
    stats: statsRes.rows[0],
  });
}

export async function addBloodUnit(req, res) {
  const {
    blood_group,
    type_id,
    storage_location,
    donation_date,
    temperature_c = 3.8,
    donor_id = null,
    hospital_id,
  } = req.body ?? {};

  if (!BLOOD_GROUPS.includes(blood_group)) {
    throw new AppError("Valid blood_group is required", 400);
  }
  if (!type_id) {
    throw new AppError("Component type_id is required", 400);
  }
  if (!storage_location || !storage_location.trim()) {
    throw new AppError("Storage location is required", 400);
  }

  const compRes = await pool.query(
    "SELECT * FROM blood_components WHERE type_id = $1",
    [Number(type_id)],
  );
  const comp = compRes.rows[0];
  if (!comp) {
    throw new AppError("Blood component not found", 404);
  }

  const donDate = donation_date ? new Date(donation_date) : new Date();
  const expDate = new Date(donDate);
  expDate.setDate(expDate.getDate() + comp.shelf_life_days);

  const temp = Number(temperature_c);
  const isColdChainBreach =
    (comp.name === "PRBC" || comp.name === "Whole Blood") &&
    (temp < 2.0 || temp > 6.0);

  const bagCode = `#LP-${Math.floor(1000 + Math.random() * 9000)}`;
  const targetHospital = hospital_id || req.user.hospital_id || 1;

  const insertRes = await pool.query(
    `INSERT INTO blood_units
       (bag_code, donor_id, hospital_id, type_id, blood_group, storage_location, donation_date, expiry_date, temperature_c, cold_chain_breach, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      bagCode,
      donor_id ? Number(donor_id) : null,
      targetHospital,
      comp.type_id,
      blood_group,
      storage_location.trim(),
      donDate.toISOString().slice(0, 10),
      expDate.toISOString().slice(0, 10),
      temp,
      isColdChainBreach,
      isColdChainBreach ? "Quarantined" : "Stored",
    ],
  );

  const unit = insertRes.rows[0];
  await pool.query(
    "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
    [
      unit.unit_id,
      req.userId,
      isColdChainBreach ? "COLD_CHAIN_BREACH_QUARANTINE" : "UNIT_STORED",
      `${bagCode} (${blood_group} ${comp.name}) logged at ${temp}°C in ${storage_location.trim()}`,
    ],
  );

  res.status(201).json({
    message: isColdChainBreach
      ? "Unit logged with cold-chain breach alert and quarantined"
      : "Blood unit added to FEFO vault",
    unit,
  });
}

export async function reserveUnit24h(req, res) {
  const unitId = Number(req.params.id);
  const result = await pool.query(
    `UPDATE blood_units
     SET status = 'Reserved', reserved_until = NOW() + INTERVAL '24 hours'
     WHERE unit_id = $1 AND status = 'Stored'
     RETURNING *`,
    [unitId],
  );
  if (result.rowCount === 0) {
    throw new AppError("Unit not found or not available for reservation", 404);
  }
  await pool.query(
    "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
    [unitId, req.userId, "SURGICAL_HOLD_24H", `24h surgical hold placed on ${result.rows[0].bag_code}`],
  );
  res.json({ message: "24h surgical hold placed", unit: result.rows[0] });
}

export async function discardUnit(req, res) {
  const unitId = Number(req.params.id);
  const reason = req.body?.reason?.trim() || "Expired / Cold-chain breach";
  const manifestCode = `BIO-${Date.now().toString().slice(-6)}`;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const upd = await client.query(
      `UPDATE blood_units SET status = 'Discarded' WHERE unit_id = $1 RETURNING *`,
      [unitId],
    );
    if (upd.rowCount === 0) {
      throw new AppError("Blood unit not found", 404);
    }
    const waste = await client.query(
      `INSERT INTO waste_logs (unit_id, reason, disposal_manifest_code, logged_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [unitId, reason, manifestCode, req.userId],
    );
    await client.query(
      "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
      [unitId, req.userId, "BIOMEDICAL_DISPOSAL", `Manifest ${manifestCode}: ${reason}`],
    );
    await client.query("COMMIT");
    res.json({
      message: `Unit discarded under manifest ${manifestCode}`,
      unit: upd.rows[0],
      waste: waste.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function splitWholeBlood(req, res) {
  const unitId = Number(req.params.id);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const unitRes = await client.query(
      `SELECT b.*, c.name AS component_name
       FROM blood_units b
       JOIN blood_components c ON c.type_id = b.type_id
       WHERE b.unit_id = $1`,
      [unitId],
    );
    const parent = unitRes.rows[0];
    if (!parent) {
      throw new AppError("Blood unit not found", 404);
    }
    if (parent.component_name !== "Whole Blood" || parent.status !== "Stored") {
      throw new AppError("Only Stored Whole Blood units can be split", 400);
    }

    const compsRes = await client.query(
      "SELECT * FROM blood_components WHERE name IN ('PRBC', 'Platelets', 'FFP')",
    );
    const createdChildren = [];

    for (const comp of compsRes.rows) {
      const exp = new Date(parent.donation_date);
      exp.setDate(exp.getDate() + comp.shelf_life_days);
      const childCode = `${parent.bag_code}-${comp.name === "Platelets" ? "PLT" : comp.name}`;
      const childRes = await client.query(
        `INSERT INTO blood_units
           (bag_code, donor_id, hospital_id, type_id, blood_group, storage_location, donation_date, expiry_date, temperature_c, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Stored')
         RETURNING *`,
        [
          childCode,
          parent.donor_id,
          parent.hospital_id,
          comp.type_id,
          parent.blood_group,
          comp.name === "FFP" ? "Cryo Vault -30C" : comp.name === "Platelets" ? "Agitator Rack" : parent.storage_location,
          parent.donation_date,
          exp.toISOString().slice(0, 10),
          comp.name === "Platelets" ? 22.0 : comp.name === "FFP" ? -30.0 : 4.0,
        ],
      );
      createdChildren.push(childRes.rows[0]);
    }

    await client.query(
      "UPDATE blood_units SET status = 'Dispatched' WHERE unit_id = $1",
      [unitId],
    );
    await client.query(
      "INSERT INTO audit_logs (unit_id, user_id, action, notes) VALUES ($1, $2, $3, $4)",
      [unitId, req.userId, "COMPONENT_SPLIT", `${parent.bag_code} split into PRBC, Platelets, and FFP`],
    );
    await client.query("COMMIT");

    res.status(201).json({
      message: `Whole blood ${parent.bag_code} split into PRBC, Platelets, and FFP`,
      children: createdChildren,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteUnit(req, res) {
  const unitId = Number(req.params.id);
  const del = await pool.query(
    "DELETE FROM blood_units WHERE unit_id = $1 RETURNING *",
    [unitId],
  );
  if (del.rowCount === 0) {
    throw new AppError("Blood unit not found", 404);
  }
  res.json({ message: "Blood unit deleted", unit: del.rows[0] });
}
