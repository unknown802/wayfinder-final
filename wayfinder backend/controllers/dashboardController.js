const { pool } = require('../db');

// GET /dashboard/stats
const getDashboardStats = async (req, res, next) => {
  try {
    const [buildings, locations, categories, landmarks, routes, qrCodes, qrScans, recentScans, topRoutes] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)                                   AS total_buildings,
          COUNT(*) FILTER (WHERE status = 'active') AS active_buildings
        FROM buildings
      `),
      pool.query(`
        SELECT
          COUNT(*)                                        AS total_locations,
          COUNT(*) FILTER (WHERE is_visible = true)      AS active_locations,
          COUNT(*) FILTER (WHERE is_visible = false)     AS hidden_locations
        FROM locations
      `),
      pool.query(`SELECT COUNT(*) AS total_categories FROM location_categories`),
      pool.query(`SELECT COUNT(*) AS total_landmarks FROM landmarks`),
      pool.query(`SELECT COUNT(*) AS total_routes FROM navigation_routes`),
      pool.query(`SELECT COUNT(*) AS total_qr_codes FROM qr_codes`),
      pool.query(`SELECT COUNT(*) AS total_qr_scans FROM qr_scans`),
      pool.query(`
        SELECT s.id, l.name AS location, s.scanned_at AS time, q.category AS type, s.device_type AS device 
        FROM qr_scans s 
        JOIN qr_codes q ON s.qr_code_id = q.id
        JOIN locations l ON q.location_id = l.id
        ORDER BY s.scanned_at DESC LIMIT 5
      `),
      pool.query(`
        SELECT r.id, lf.name AS from, lt.name AS to, 0 AS scans, 0 AS pct
        FROM navigation_routes r
        JOIN locations lf ON r.from_location_id = lf.id
        JOIN locations lt ON r.to_location_id = lt.id
        ORDER BY r.created_at DESC LIMIT 5
      `)
    ]);

    return res.status(200).json({
      total_buildings:   parseInt(buildings.rows[0].total_buildings,    10) || 0,
      active_buildings:  parseInt(buildings.rows[0].active_buildings,   10) || 0,
      total_locations:   parseInt(locations.rows[0].total_locations,    10) || 0,
      active_locations:  parseInt(locations.rows[0].active_locations,   10) || 0,
      hidden_locations:  parseInt(locations.rows[0].hidden_locations,   10) || 0,
      total_categories:  parseInt(categories.rows[0].total_categories,  10) || 0,
      total_landmarks:   parseInt(landmarks.rows[0].total_landmarks,    10) || 0,
      total_routes:      parseInt(routes.rows[0].total_routes,          10) || 0,
      total_qr_codes:    parseInt(qrCodes.rows[0].total_qr_codes,       10) || 0,
      total_qr_scans:    parseInt(qrScans.rows[0].total_qr_scans,       10) || 0,
      recent_scans:      recentScans.rows,
      top_routes:        topRoutes.rows.map((r, i) => ({ rank: i + 1, ...r })),
      active_routes_today: 0,
      system_uptime_pct: '99.9%',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats };
