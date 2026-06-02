const { pool } = require('../db');

const getLocations = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT 
        l.id, 
        l.name, 
        l.floor_number,
        l.x_coordinate,
        l.y_coordinate,
        b.name AS building_name,
        b.block_identifier,
        c.name AS category_name
      FROM locations l
      LEFT JOIN buildings b ON l.building_id = b.id
      LEFT JOIN location_categories c ON l.category_id = c.id
      WHERE l.is_visible = true AND l.x_coordinate IS NOT NULL
      ORDER BY l.name
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    console.error('❌  Error fetching locations:', err.message);
    next(err);
  }
};

// ─── GET /locations/stats  (admin stats cards) ──────────────
const getLocationStats = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                        AS total_locations,
        COUNT(*) FILTER (WHERE is_visible = true)      AS active_locations,
        COUNT(*) FILTER (WHERE is_visible = false)     AS hidden_locations
      FROM locations
    `);
    const row = result.rows[0];
    return res.status(200).json({
      total_locations:  parseInt(row.total_locations,  10),
      active_locations: parseInt(row.active_locations, 10),
      hidden_locations: parseInt(row.hidden_locations, 10),
      total_landmarks:  0,
      total_qr_codes:   0,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /locations/admin  (full admin view with joins) ─────
const getAdminLocations = async (req, res, next) => {
  try {
    const { category_id, building_id } = req.query;
    let query = `
      SELECT
        l.id,
        l.name,
        l.floor_number,
        l.is_visible,
        b.id   AS building_id,
        b.name AS building_name,
        b.block_identifier,
        c.id   AS category_id,
        c.name AS category_name,
        c.color AS category_color
      FROM locations l
      LEFT JOIN buildings b ON l.building_id = b.id
      LEFT JOIN location_categories c ON l.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (category_id) {
      params.push(category_id);
      query += ` AND l.category_id = $${params.length}`;
    }
    if (building_id) {
      params.push(building_id);
      query += ` AND l.building_id = $${params.length}`;
    }
    query += ' ORDER BY l.id';

    const result = await pool.query(query, params);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// ─── GET /locations/:id ──────────────────────────────────────
const getLocationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT
        l.*,
        b.name AS building_name,
        b.block_identifier,
        c.name AS category_name,
        c.color AS category_color
      FROM locations l
      LEFT JOIN buildings b ON l.building_id = b.id
      LEFT JOIN location_categories c ON l.category_id = c.id
      WHERE l.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Location ${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// ─── POST /locations ─────────────────────────────────────────
const createLocation = async (req, res, next) => {
  try {
    const { name, building_id, category_id, floor_number, is_visible, description, location_type, area } = req.body;
    if (!name || !category_id) {
      return res.status(400).json({ success: false, message: 'name and category_id are required' });
    }
    const result = await pool.query(`
      INSERT INTO locations (name, building_id, category_id, floor_number, is_visible, description, location_type, area, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
      RETURNING *
    `, [name, building_id || null, category_id, floor_number || 0, is_visible !== false, description || null, location_type || null, area || null]);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// ─── PUT /locations/:id ──────────────────────────────────────
const updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, building_id, category_id, floor_number, is_visible, description, location_type, area } = req.body;

    const existing = await pool.query('SELECT id FROM locations WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Location ${id} not found` });
    }

    const result = await pool.query(`
      UPDATE locations
      SET
        name          = COALESCE($1, name),
        building_id   = COALESCE($2, building_id),
        category_id   = COALESCE($3, category_id),
        floor_number  = COALESCE($4, floor_number),
        is_visible    = COALESCE($5, is_visible),
        description   = COALESCE($6, description),
        location_type = COALESCE($7, location_type),
        area          = COALESCE($8, area),
        updated_at    = NOW()
      WHERE id = $9
      RETURNING *
    `, [name, building_id, category_id, floor_number, is_visible, description, location_type, area, id]);

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /locations/:id/visibility ────────────────────────
const toggleVisibility = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_visible } = req.body;
    if (is_visible === undefined) {
      return res.status(400).json({ success: false, message: 'is_visible is required' });
    }
    const result = await pool.query(
      'UPDATE locations SET is_visible = $1, updated_at = NOW() WHERE id = $2 RETURNING id, is_visible',
      [is_visible, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Location ${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /locations/:id ───────────────────────────────────
const deleteLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM locations WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Location ${id} not found` });
    }
    return res.status(200).json({ success: true, message: 'Location deleted', id });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getLocations,
  getLocationStats,
  getAdminLocations,
  getLocationById,
  createLocation,
  updateLocation,
  toggleVisibility,
  deleteLocation,
};
