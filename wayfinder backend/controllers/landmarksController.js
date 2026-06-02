const { pool } = require('../db');

// GET /landmarks/stats
const getLandmarkStats = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                        AS total_landmarks,
        COUNT(*) FILTER (WHERE status = 'active')      AS active_landmarks,
        COUNT(*) FILTER (WHERE status = 'inactive')    AS inactive_landmarks,
        (SELECT COUNT(*) FROM qr_codes WHERE category = 'landmark') AS qr_codes_linked
      FROM landmarks
    `);
    const row = result.rows[0];
    return res.status(200).json({
      total_landmarks:  parseInt(row.total_landmarks,  10) || 0,
      active_landmarks: parseInt(row.active_landmarks, 10) || 0,
      total_scans:      0, // To be implemented with qr_scans
      qr_codes_linked:  parseInt(row.qr_codes_linked, 10) || 0,
    });
  } catch (err) {
    next(err);
  }
};

// GET /landmarks
const getLandmarks = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        l.*,
        b.name AS building_name
      FROM landmarks l
      LEFT JOIN buildings b ON l.building_id = b.id
      ORDER BY l.created_at DESC
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /landmarks/:id
const getLandmarkById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT
        l.*,
        b.name AS building_name
      FROM landmarks l
      LEFT JOIN buildings b ON l.building_id = b.id
      WHERE l.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Landmark \${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /landmarks
const createLandmark = async (req, res, next) => {
  try {
    const { name, description, building_id, category, status } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'name is required' });
    }
    const result = await pool.query(`
      INSERT INTO landmarks (name, description, building_id, category, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING *
    `, [name, description || null, building_id || null, category || null, status || 'active']);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /landmarks/:id
const updateLandmark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, building_id, category, status } = req.body;

    const existing = await pool.query('SELECT id FROM landmarks WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Landmark \${id} not found` });
    }

    const result = await pool.query(`
      UPDATE landmarks
      SET
        name        = COALESCE($1, name),
        description = COALESCE($2, description),
        building_id = COALESCE($3, building_id),
        category    = COALESCE($4, category),
        status      = COALESCE($5, status),
        updated_at  = NOW()
      WHERE id = $6
      RETURNING *
    `, [name, description, building_id, category, status, id]);

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /landmarks/:id
const deleteLandmark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM landmarks WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Landmark \${id} not found` });
    }
    return res.status(200).json({ success: true, message: 'Landmark deleted', id });
  } catch (err) {
    next(err);
  }
};

module.exports = { getLandmarkStats, getLandmarks, getLandmarkById, createLandmark, updateLandmark, deleteLandmark };
