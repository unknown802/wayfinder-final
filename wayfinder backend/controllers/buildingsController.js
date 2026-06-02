const { pool } = require('../db');

// GET /buildings/stats
const getBuildingStats = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                        AS total_buildings,
        COUNT(*)                        AS active_buildings,
        COALESCE(SUM(total_floors), 0)  AS total_floors,
        0                               AS total_rooms
      FROM buildings
    `);
    const row = result.rows[0];
    return res.status(200).json({
      total_buildings:  parseInt(row.total_buildings,  10),
      active_buildings: parseInt(row.active_buildings, 10),
      total_floors:     parseInt(row.total_floors,     10),
      total_rooms:      parseInt(row.total_rooms,      10),
    });
  } catch (err) {
    next(err);
  }
};

// GET /buildings
const getBuildings = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        b.id,
        b.name,
        b.block_identifier,
        b.total_floors,
        (SELECT COUNT(*) FROM locations l WHERE l.building_id = b.id) AS location_count
      FROM buildings b
      ORDER BY b.id
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /buildings/:id
const getBuildingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT b.*
      FROM buildings b
      WHERE b.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Building ${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /buildings
const createBuilding = async (req, res, next) => {
  try {
    const { name, block_identifier, total_floors } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'name is required' });
    }
    const result = await pool.query(`
      INSERT INTO buildings (name, block_identifier, total_floors)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [name, block_identifier || null, total_floors || 1]);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /buildings/:id
const updateBuilding = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, block_identifier, total_floors } = req.body;

    const existing = await pool.query('SELECT id FROM buildings WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Building ${id} not found` });
    }

    const result = await pool.query(`
      UPDATE buildings
      SET
        name             = COALESCE($1, name),
        block_identifier = COALESCE($2, block_identifier),
        total_floors     = COALESCE($3, total_floors)
      WHERE id = $4
      RETURNING *
    `, [name, block_identifier, total_floors, id]);

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /buildings/:id
const deleteBuilding = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if building has linked locations
    const locCheck = await pool.query('SELECT COUNT(*) FROM locations WHERE building_id = $1', [id]);
    if (parseInt(locCheck.rows[0].count, 10) > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete — ${locCheck.rows[0].count} location(s) are linked to this building`,
      });
    }

    const result = await pool.query('DELETE FROM buildings WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Building ${id} not found` });
    }
    return res.status(200).json({ success: true, message: 'Building deleted', id });
  } catch (err) {
    next(err);
  }
};

module.exports = { getBuildingStats, getBuildings, getBuildingById, createBuilding, updateBuilding, deleteBuilding };
