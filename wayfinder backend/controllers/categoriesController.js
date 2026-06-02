const { pool } = require('../db');

// GET /categories
const getCategories = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.icon,
        c.color,
        c.display_order,
        COUNT(l.id) AS location_count
      FROM location_categories c
      LEFT JOIN locations l ON l.category_id = c.id
      GROUP BY c.id, c.name, c.icon, c.color, c.display_order
      ORDER BY c.display_order
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// POST /categories
const createCategory = async (req, res, next) => {
  try {
    const { name, icon, color, display_order } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name is required' });
    const result = await pool.query(
      'INSERT INTO location_categories (name, icon, color, display_order) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, icon || null, color || null, display_order || 0]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /categories/:id
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, icon, color, display_order } = req.body;
    const existing = await pool.query('SELECT id FROM location_categories WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    
    const result = await pool.query(
      'UPDATE location_categories SET name = COALESCE($1, name), icon = COALESCE($2, icon), color = COALESCE($3, color), display_order = COALESCE($4, display_order) WHERE id = $5 RETURNING *',
      [name, icon, color, display_order, id]
    );
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /categories/:id
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const locCheck = await pool.query('SELECT COUNT(*) FROM locations WHERE category_id = $1', [id]);
    if (parseInt(locCheck.rows[0].count, 10) > 0) {
      return res.status(409).json({ success: false, message: `Cannot delete — ${locCheck.rows[0].count} location(s) are linked` });
    }
    const result = await pool.query('DELETE FROM location_categories WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    return res.status(200).json({ success: true, message: 'Category deleted', id });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
