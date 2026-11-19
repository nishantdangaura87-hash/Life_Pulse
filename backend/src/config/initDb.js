import pool, { ensureDatabase, testConnection } from "./db.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS hospitals (
      hospital_id SERIAL PRIMARY KEY,
      name VARCHAR(150) UNIQUE NOT NULL,
      city VARCHAR(100) NOT NULL DEFAULT 'Kathmandu',
      phone VARCHAR(30) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      hospital_id INT REFERENCES hospitals(hospital_id) ON DELETE SET NULL,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'lab_tech'
        CHECK (role IN ('admin', 'lab_tech', 'doctor', 'donor')),
      blood_group VARCHAR(5),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS blood_components (
      type_id SERIAL PRIMARY KEY,
      name VARCHAR(50) UNIQUE NOT NULL,
      shelf_life_days INT NOT NULL,
      storage_temp VARCHAR(30) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS donors (
      donor_id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(255),
      phone VARCHAR(30) NOT NULL,
      dob DATE,
      biological_sex VARCHAR(15) DEFAULT 'Female',
      blood_group VARCHAR(5) NOT NULL,
      address TEXT DEFAULT '',
      weight_kg NUMERIC(5,2) DEFAULT 60,
      hemoglobin NUMERIC(4,2) DEFAULT 13.5,
      blood_pressure VARCHAR(20) DEFAULT '120/80',
      last_donation_date DATE,
      permanent_deferral BOOLEAN NOT NULL DEFAULT FALSE,
      deferral_reason TEXT DEFAULT '',
      status VARCHAR(20) NOT NULL DEFAULT 'Eligible'
        CHECK (status IN ('Eligible', 'Cooldown', 'Deferred')),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS blood_units (
      unit_id SERIAL PRIMARY KEY,
      bag_code VARCHAR(30) UNIQUE NOT NULL,
      donor_id INT REFERENCES donors(donor_id) ON DELETE SET NULL,
      hospital_id INT REFERENCES hospitals(hospital_id) ON DELETE SET NULL,
      type_id INT NOT NULL REFERENCES blood_components(type_id),
      blood_group VARCHAR(5) NOT NULL,
      storage_location VARCHAR(80) NOT NULL,
      donation_date DATE NOT NULL DEFAULT CURRENT_DATE,
      expiry_date DATE NOT NULL,
      temperature_c NUMERIC(4,1) NOT NULL DEFAULT 3.8,
      cold_chain_breach BOOLEAN NOT NULL DEFAULT FALSE,
      status VARCHAR(20) NOT NULL DEFAULT 'Stored'
        CHECK (status IN ('Stored', 'Reserved', 'Quarantined', 'Dispatched', 'Discarded')),
      reserved_until TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS blood_requests (
      req_id SERIAL PRIMARY KEY,
      req_code VARCHAR(30) UNIQUE NOT NULL,
      hospital_id INT REFERENCES hospitals(hospital_id) ON DELETE SET NULL,
      requested_by INT REFERENCES users(id) ON DELETE SET NULL,
      patient_name VARCHAR(120) NOT NULL,
      blood_group VARCHAR(5) NOT NULL,
      component_type_id INT NOT NULL REFERENCES blood_components(type_id),
      units_requested INT NOT NULL DEFAULT 1,
      urgency VARCHAR(20) NOT NULL DEFAULT 'ROUTINE'
        CHECK (urgency IN ('STAT', 'URGENT', 'ROUTINE')),
      department VARCHAR(120) NOT NULL,
      code_black BOOLEAN NOT NULL DEFAULT FALSE,
      surgeon_override_id VARCHAR(60) DEFAULT '',
      status VARCHAR(25) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Approved', 'In Cross-Match', 'Fulfilled', 'Cancelled')),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS stock_transfers (
      transfer_id SERIAL PRIMARY KEY,
      transfer_code VARCHAR(30) UNIQUE NOT NULL,
      from_hospital_id INT NOT NULL REFERENCES hospitals(hospital_id),
      to_hospital_id INT NOT NULL REFERENCES hospitals(hospital_id),
      unit_id INT NOT NULL REFERENCES blood_units(unit_id),
      handover_pin_hash TEXT NOT NULL,
      handover_pin_plain VARCHAR(10) NOT NULL,
      transit_started_at TIMESTAMP NOT NULL DEFAULT NOW(),
      delivered_at TIMESTAMP,
      transit_temp_c NUMERIC(4,1) NOT NULL DEFAULT 4.0,
      status VARCHAR(20) NOT NULL DEFAULT 'In Transit'
        CHECK (status IN ('In Transit', 'Delivered', 'Cancelled')),
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS waste_logs (
      waste_id SERIAL PRIMARY KEY,
      unit_id INT NOT NULL REFERENCES blood_units(unit_id) ON DELETE CASCADE,
      reason VARCHAR(120) NOT NULL,
      disposal_manifest_code VARCHAR(40) NOT NULL,
      logged_by INT REFERENCES users(id) ON DELETE SET NULL,
      logged_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS adverse_reactions (
      reaction_id SERIAL PRIMARY KEY,
      donor_id INT REFERENCES donors(donor_id) ON DELETE SET NULL,
      unit_id INT REFERENCES blood_units(unit_id) ON DELETE SET NULL,
      severity VARCHAR(30) NOT NULL,
      notes TEXT NOT NULL,
      logged_by INT REFERENCES users(id) ON DELETE SET NULL,
      logged_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      log_id SERIAL PRIMARY KEY,
      unit_id INT REFERENCES blood_units(unit_id) ON DELETE SET NULL,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      action VARCHAR(80) NOT NULL,
      notes TEXT DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  // Ensure default hospitals and blood components exist
  await pool.query(`
    INSERT INTO hospitals (name, city, phone)
    VALUES
      ('Bir Hospital Central Blood Bank', 'Kathmandu', '01-4221119'),
      ('TUTH Blood Bank (Maharajgunj)', 'Kathmandu', '01-4412303'),
      ('Patan Hospital Blood Bank', 'Lalitpur', '01-5522295')
    ON CONFLICT (name) DO NOTHING;

    INSERT INTO blood_components (name, shelf_life_days, storage_temp)
    VALUES
      ('Whole Blood', 35, '2°C - 6°C'),
      ('PRBC', 42, '2°C - 6°C'),
      ('Platelets', 5, '20°C - 24°C'),
      ('FFP', 365, 'Below -25°C')
    ON CONFLICT (name) DO NOTHING;
  `);
}
