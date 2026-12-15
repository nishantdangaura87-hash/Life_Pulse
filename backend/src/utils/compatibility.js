export const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

// Red Blood Cell (PRBC / Whole Blood) Compatibility: recipient -> allowed donor groups
const RBC_COMPATIBILITY = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

// Reverse Plasma Compatibility (FFP / Platelets): recipient -> allowed donor groups
const PLASMA_COMPATIBILITY = {
  "AB+": ["AB+", "AB-"],
  "AB-": ["AB+", "AB-"],
  "A+": ["A+", "A-", "AB+", "AB-"],
  "A-": ["A+", "A-", "AB+", "AB-"],
  "B+": ["B+", "B-", "AB+", "AB-"],
  "B-": ["B+", "B-", "AB+", "AB-"],
  "O+": ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"],
  "O-": ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"],
};

export function getCompatibleDonorGroups(recipientGroup, componentType = "PRBC") {
  const normalized = String(recipientGroup || "").trim().toUpperCase();
  if (!BLOOD_GROUPS.includes(normalized)) {
    return null;
  }
  const isPlasma =
    String(componentType).toUpperCase() === "FFP" ||
    String(componentType).toUpperCase().includes("PLASMA");

  const matrix = isPlasma ? PLASMA_COMPATIBILITY : RBC_COMPATIBILITY;
  const permitted = matrix[normalized];
  const contraindicated = BLOOD_GROUPS.filter((g) => !permitted.includes(g));

  return {
    recipientGroup: normalized,
    protocol: isPlasma ? "Reverse Plasma Compatibility" : "Red Cell ABO/Rh Matrix",
    permittedDonors: permitted,
    contraindicatedDonors: contraindicated,
  };
}
