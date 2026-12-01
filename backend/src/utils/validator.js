import { BLOOD_GROUPS } from "./compatibility.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = ["admin", "lab_tech", "doctor", "donor"];

export function validateRegister(body) {
  const { name, email, password, role } = body ?? {};
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return "Name, email, and password are required";
  }
  if (name.trim().length < 2) {
    return "Name must be at least 2 characters";
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }
  if (password.length < 8 || password.length > 72) {
    return "Password must be between 8 and 72 characters";
  }
  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    return `Role must be one of: ${ALLOWED_ROLES.join(", ")}`;
  }
  return null;
}

export function validateLogin(body) {
  const { email, password } = body ?? {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return "Email and password are required";
  }
  return null;
}

export function evaluateDonorEligibility(donor) {
  const reasons = [];
  const {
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
  } = donor;

  if (permanent_deferral) {
    reasons.push(deferral_reason || "Permanent infectious marker deferral");
  }

  if (blood_group && !BLOOD_GROUPS.includes(blood_group)) {
    reasons.push("Invalid blood group");
  }

  if (dob) {
    const birth = new Date(dob);
    const age = Math.floor(
      (Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000),
    );
    if (age < 18 || age > 65) {
      reasons.push(`Donor age (${age}) must be between 18 and 65 years`);
    }
  }

  if (weight_kg !== undefined && Number(weight_kg) < 50) {
    reasons.push("Minimum weight is 50 kg (WHO guideline)");
  }

  const minHb = biological_sex === "Male" ? 13.0 : 12.5;
  if (hemoglobin !== undefined && Number(hemoglobin) < minHb) {
    reasons.push(`Minimum hemoglobin is ${minHb} g/dL`);
  }

  if (
    systolic_bp !== undefined &&
    (Number(systolic_bp) < 100 || Number(systolic_bp) > 140)
  ) {
    reasons.push("Systolic BP must be between 100 and 140 mmHg");
  }

  if (
    diastolic_bp !== undefined &&
    (Number(diastolic_bp) < 60 || Number(diastolic_bp) > 90)
  ) {
    reasons.push("Diastolic BP must be between 60 and 90 mmHg");
  }

  let cooldownDaysRemaining = 0;
  if (last_donation_date) {
    const last = new Date(last_donation_date);
    const daysSince = Math.floor(
      (Date.now() - last.getTime()) / (24 * 60 * 60 * 1000),
    );
    if (daysSince < 90) {
      cooldownDaysRemaining = 90 - daysSince;
      reasons.push(
        `Mandatory 90-day cooldown active (${cooldownDaysRemaining} days remaining)`,
      );
    }
  }

  const status = permanent_deferral
    ? "Deferred"
    : cooldownDaysRemaining > 0
      ? "Cooldown"
      : reasons.length > 0
        ? "Deferred"
        : "Eligible";

  return {
    eligible: reasons.length === 0,
    status,
    cooldownDaysRemaining,
    reasons,
  };
}
