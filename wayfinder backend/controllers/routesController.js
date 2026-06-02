const { pool } = require('../db');

// GET /navigation-routes/stats
const getRouteStats = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                        AS total_routes,
        COUNT(*) FILTER (WHERE status = 'active')      AS active_routes,
        COUNT(*) FILTER (WHERE status = 'inactive')    AS inactive_routes
      FROM navigation_routes
    `);
    const row = result.rows[0];
    return res.status(200).json({
      total_routes:    parseInt(row.total_routes,    10) || 0,
      active_routes:   parseInt(row.active_routes,   10) || 0,
      inactive_routes: parseInt(row.inactive_routes, 10) || 0,
    });
  } catch (err) {
    next(err);
  }
};

// GET /navigation-routes
const getNavigationRoutes = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        r.*,
        lf.name AS from_name,
        lt.name AS to_name
      FROM navigation_routes r
      LEFT JOIN locations lf ON r.from_location_id = lf.id
      LEFT JOIN locations lt ON r.to_location_id = lt.id
      ORDER BY r.created_at DESC
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /navigation-routes/:id
const getRouteById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT
        r.*,
        lf.name AS from_name,
        lt.name AS to_name
      FROM navigation_routes r
      LEFT JOIN locations lf ON r.from_location_id = lf.id
      LEFT JOIN locations lt ON r.to_location_id = lt.id
      WHERE r.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Route \${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /navigation-routes
const createRoute = async (req, res, next) => {
  try {
    const { name, description, from_location_id, to_location_id, route_type, status } = req.body;
    if (!name || !from_location_id || !to_location_id) {
      return res.status(400).json({ success: false, message: 'name, from_location_id, and to_location_id are required' });
    }
    const result = await pool.query(`
      INSERT INTO navigation_routes (name, description, from_location_id, to_location_id, route_type, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING *
    `, [name, description || null, from_location_id, to_location_id, route_type || 'general', status || 'active']);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /navigation-routes/:id
const updateRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, from_location_id, to_location_id, route_type, status } = req.body;

    const existing = await pool.query('SELECT id FROM navigation_routes WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Route \${id} not found` });
    }

    const result = await pool.query(`
      UPDATE navigation_routes
      SET
        name             = COALESCE($1, name),
        description      = COALESCE($2, description),
        from_location_id = COALESCE($3, from_location_id),
        to_location_id   = COALESCE($4, to_location_id),
        route_type       = COALESCE($5, route_type),
        status           = COALESCE($6, status),
        updated_at       = NOW()
      WHERE id = $7
      RETURNING *
    `, [name, description, from_location_id, to_location_id, route_type, status, id]);

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /navigation-routes/:id
const deleteRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM navigation_routes WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Route \${id} not found` });
    }
    return res.status(200).json({ success: true, message: 'Route deleted', id });
  } catch (err) {
    next(err);
  }
};

module.exports = { getRouteStats, getNavigationRoutes, getRouteById, createRoute, updateRoute, deleteRoute };
