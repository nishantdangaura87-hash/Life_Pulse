import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { getCompatibleDonorGroups } from "../utils/compatibility.js";

export async function checkCompatibility(req, res) {
  const { recipient_blood_group, component_type = "PRBC" } = req.body ?? {};
  const result = getCompatibleDonorGroups(recipient_blood_group, component_type);
  if (!result) {
    throw new AppError("Valid recipient_blood_group is required", 400);
  }

  const stockRes = await pool.query(
    `SELECT b.blood_group, COUNT(*)::INT AS units
     FROM blood_units b
     JOIN blood_components c ON c.type_id = b.type_id
     WHERE b.status = 'Stored'
       AND b.blood_group = ANY($1::text[])
       AND (c.name = $2 OR $2 = 'ALL')
     GROUP BY b.blood_group`,
    [result.permittedDonors, component_type],
  );

  const stockMap = new Map(stockRes.rows.map((r) => [r.blood_group, r.units]));
  const stockByPermittedGroup = result.permittedDonors.map((bg) => ({
    blood_group: bg,
    units: stockMap.get(bg) ?? 0,
  }));

  res.json({
    ...result,
    componentType: component_type,
    stockByPermittedGroup,
    totalAvailableUnits: stockByPermittedGroup.reduce((s, r) => s + r.units, 0),
  });
}
