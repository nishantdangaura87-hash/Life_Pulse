import pool from "../config/db.js";
import { BLOOD_GROUPS } from "../utils/compatibility.js";

export async function getDashboard(req, res) {
  const [countsRes, byGroupRes, movementsRes, transfersRes, requestsRes] =
    await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'Stored')::INT AS total_stored,
          COUNT(*) FILTER (WHERE status = 'Reserved')::INT AS reserved_units,
          COUNT(*) FILTER (WHERE status = 'Stored' AND blood_group = 'O-')::INT AS o_neg_units,
          COUNT(*) FILTER (WHERE status = 'Stored' AND expiry_date <= CURRENT_DATE + INTERVAL '5 days')::INT AS expiring_soon,
          COUNT(*) FILTER (WHERE cold_chain_breach = TRUE AND status IN ('Stored', 'Reserved'))::INT AS cold_chain_alerts
        FROM blood_units
      `),
      pool.query(`
        SELECT blood_group, COUNT(*)::INT AS units
        FROM blood_units
        WHERE status = 'Stored'
        GROUP BY blood_group
      `),
      pool.query(`
        SELECT a.log_id, a.action, a.notes, a.created_at, u.name AS actor_name, b.bag_code
        FROM audit_logs a
        LEFT JOIN users u ON u.id = a.user_id
        LEFT JOIN blood_units b ON b.unit_id = a.unit_id
        ORDER BY a.created_at DESC
        LIMIT 6
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status = 'In Transit')::INT AS active_transits
        FROM stock_transfers
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status IN ('Pending', 'Approved', 'In Cross-Match'))::INT AS pending_requests
        FROM blood_requests
      `),
    ]);

  const groupMap = new Map(byGroupRes.rows.map((r) => [r.blood_group, r.units]));
  const inventoryByGroup = BLOOD_GROUPS.map((bg) => {
    const units = groupMap.get(bg) ?? 0;
    const status =
      units === 0 || (bg === "O-" && units < 5)
        ? "Critical"
        : units < 4
          ? "Limited"
          : "Optimal";
    return { blood_group: bg, units, status };
  });

  res.json({
    summary: {
      ...countsRes.rows[0],
      active_transits: transfersRes.rows[0].active_transits,
      pending_requests: requestsRes.rows[0].pending_requests,
    },
    inventoryByGroup,
    recentMovements: movementsRes.rows,
  });
}
