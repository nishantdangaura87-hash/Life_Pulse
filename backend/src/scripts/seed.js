import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { initDb } from "../config/initDb.js";

await initDb();

const passwordHash = await bcrypt.hash("password123", 10);

await pool.query(
  `INSERT INTO users (hospital_id, name, email, password_hash, role, blood_group)
   VALUES
     (1, 'Dr. Sarah Lin (Admin)', 'admin@lifepulse.org', $1, 'admin', 'O+'),
     (1, 'Sunita Maharjan (Lab Tech)', 'lab@lifepulse.org', $1, 'lab_tech', 'A+'),
     (1, 'Dr. Aarav Shrestha (Surgeon)', 'doctor@lifepulse.org', $1, 'doctor', 'B+'),
     (1, 'Bipin Rai (Donor)', 'donor@lifepulse.org', $1, 'donor', 'O-')
   ON CONFLICT (email) DO NOTHING`,
  [passwordHash],
);

const existingUnits = await pool.query("SELECT COUNT(*)::INT AS cnt FROM blood_units");
if (existingUnits.rows[0].cnt === 0) {
  const donorRes = await pool.query(`
    INSERT INTO donors (full_name, email, phone, dob, biological_sex, blood_group, address, weight_kg, hemoglobin, blood_pressure, last_donation_date, status)
    VALUES
      ('Bipin Rai', 'bipin@pulchowk.edu.np', '9841001122', '2002-04-12', 'Male', 'O-', 'Pulchowk, Lalitpur', 64, 14.2, '120/78', CURRENT_DATE - INTERVAL '110 days', 'Eligible'),
      ('Maya Ghale', 'maya@chhauni.np', '9851002233', '1997-08-19', 'Female', 'A+', 'Chhauni, Kathmandu', 56, 13.1, '118/76', CURRENT_DATE - INTERVAL '30 days', 'Cooldown'),
      ('Ramesh Adhikari', 'ramesh@patan.org', '9801122334', '1988-02-05', 'Male', 'B+', 'Patan, Lalitpur', 72, 14.8, '124/80', NULL, 'Eligible'),
      ('Anita Gurung', 'anita@pokhara.np', '9812345678', '1995-11-23', 'Female', 'AB+', 'Lazimpat, Kathmandu', 54, 12.8, '116/74', CURRENT_DATE - INTERVAL '95 days', 'Eligible')
    RETURNING donor_id, blood_group
  `);

  const compRes = await pool.query("SELECT type_id, name, shelf_life_days FROM blood_components");
  const compMap = new Map(compRes.rows.map((c) => [c.name, c]));

  const prbc = compMap.get("PRBC");
  const wb = compMap.get("Whole Blood");
  const plt = compMap.get("Platelets");
  const ffp = compMap.get("FFP");

  const sampleUnits = [
    { code: "#LP-9082", bg: "O-", comp: prbc, loc: "Vault A-04 Tray 12", donOffset: 39, temp: 3.8, status: "Stored" },
    { code: "#LP-9081", bg: "O+", comp: wb, loc: "Vault B-12 Tray 04", donOffset: 7, temp: 4.1, status: "Stored" },
    { code: "#LP-9080", bg: "A+", comp: plt, loc: "Agitator D2 Bay 4", donOffset: 1, temp: 22.0, status: "Reserved" },
    { code: "#LP-9079", bg: "B-", comp: ffp, loc: "Cryo Freezer -30C", donOffset: 30, temp: -30.0, status: "Stored" },
    { code: "#LP-9078", bg: "AB+", comp: prbc, loc: "Vault C-01 Tray 09", donOffset: 14, temp: 3.6, status: "Stored" },
    { code: "#LP-9077", bg: "O-", comp: wb, loc: "Vault A-02 Tray 01", donOffset: 10, temp: 3.9, status: "Stored" },
    { code: "#LP-9076", bg: "A-", comp: plt, loc: "Agitator D1 Bay 2", donOffset: 2, temp: 22.2, status: "Stored" },
    { code: "#LP-9075", bg: "B+", comp: prbc, loc: "Vault B-03 Tray 05", donOffset: 12, temp: 4.0, status: "Stored" },
  ];

  const insertedUnitIds = [];
  for (let i = 0; i < sampleUnits.length; i++) {
    const u = sampleUnits[i];
    const donDate = new Date();
    donDate.setDate(donDate.getDate() - u.donOffset);
    const expDate = new Date(donDate);
    expDate.setDate(expDate.getDate() + u.comp.shelf_life_days);

    const res = await pool.query(
      `INSERT INTO blood_units (bag_code, donor_id, hospital_id, type_id, blood_group, storage_location, donation_date, expiry_date, temperature_c, status)
       VALUES ($1, $2, 1, $3, $4, $5, $6, $7, $8, $9)
       RETURNING unit_id`,
      [
        u.code,
        donorRes.rows[i % donorRes.rows.length].donor_id,
        u.comp.type_id,
        u.bg,
        u.loc,
        donDate.toISOString().slice(0, 10),
        expDate.toISOString().slice(0, 10),
        u.temp,
        u.status,
      ],
    );
    insertedUnitIds.push(res.rows[0].unit_id);
  }

  await pool.query(
    `INSERT INTO blood_requests (req_code, hospital_id, requested_by, patient_name, blood_group, component_type_id, units_requested, urgency, department, code_black, status)
     VALUES
       ('#REQ-1048', 1, 3, 'Emergency Trauma #14', 'O-', $1, 4, 'STAT', 'Bir Trauma Center Bay 1', TRUE, 'Pending'),
       ('#REQ-1047', 1, 3, 'Suman Karki', 'A+', $2, 2, 'URGENT', 'Cardiovascular Surgery OT 4', FALSE, 'Approved'),
       ('#REQ-1046', 1, 3, 'Mina Lama', 'B+', $3, 1, 'ROUTINE', 'Oncology Ward Bed 302', FALSE, 'In Cross-Match')`,
    [prbc.type_id, plt.type_id, wb.type_id],
  );

  const pinHash = await bcrypt.hash("4829", 8);
  await pool.query(
    `INSERT INTO stock_transfers (transfer_code, from_hospital_id, to_hospital_id, unit_id, handover_pin_hash, handover_pin_plain, transit_temp_c, status, created_by)
     VALUES ('#TR-3091', 1, 3, $1, $2, '4829', 3.9, 'In Transit', 2)`,
    [insertedUnitIds[1], pinHash],
  );

  await pool.query(
    `INSERT INTO audit_logs (unit_id, user_id, action, notes)
     VALUES
       ($1, 2, 'UNIT_STORED', '#LP-9082 (O- PRBC) logged in Vault A-04 Tray 12'),
       ($2, 2, 'TRANSFER_INITIATED', '#TR-3091 dispatched to Patan Hospital at 3.9°C')`,
    [insertedUnitIds[0], insertedUnitIds[1]],
  );
}

console.log("LifePulse sample data seeded successfully.");
await pool.end();
