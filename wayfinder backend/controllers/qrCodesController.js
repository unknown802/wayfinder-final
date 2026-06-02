const { pool } = require('../db');
const QRCode = require('qrcode');

// GET /qr-codes/stats
const getQRCodeStats = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                        AS total_qr_codes,
        COUNT(*) FILTER (WHERE status = 'active')      AS active_qr_codes,
        COUNT(*) FILTER (WHERE status = 'inactive')    AS inactive_qr_codes,
        (SELECT COUNT(*) FROM qr_scans)                 AS total_scans
      FROM qr_codes
    `);
    const row = result.rows[0];
    return res.status(200).json({
      total_qr_codes:   parseInt(row.total_qr_codes,   10) || 0,
      active_qr_codes:  parseInt(row.active_qr_codes,  10) || 0,
      inactive_qr_codes: parseInt(row.inactive_qr_codes,10) || 0,
      total_scans:      parseInt(row.total_scans,      10) || 0,
    });
  } catch (err) {
    next(err);
  }
};

// GET /qr-codes
const getQRCodes = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        q.*,
        l.name AS location_name,
        b.name AS building_name,
        (SELECT COUNT(*) FROM qr_scans s WHERE s.qr_code_id = q.id) AS scans
      FROM qr_codes q
      LEFT JOIN locations l ON q.location_id = l.id
      LEFT JOIN buildings b ON l.building_id = b.id
      ORDER BY q.created_at DESC
    `);
    return res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
};

// GET /qr-codes/:id
const getQRCodeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT
        q.*,
        l.name AS location_name,
        b.name AS building_name,
        (SELECT COUNT(*) FROM qr_scans s WHERE s.qr_code_id = q.id) AS scans
      FROM qr_codes q
      LEFT JOIN locations l ON q.location_id = l.id
      LEFT JOIN buildings b ON l.building_id = b.id
      WHERE q.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `QR Code \${id} not found` });
    }
    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /qr-codes
const createQRCode = async (req, res, next) => {
  try {
    const { name, description, location_id, qr_data, category, status } = req.body;
    if (!name || !location_id) {
      return res.status(400).json({ success: false, message: 'name and location_id are required' });
    }
    const result = await pool.query(`
      INSERT INTO qr_codes (name, description, location_id, qr_data, category, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING *
    `, [name, description || null, location_id, qr_data || null, category || null, status || 'active']);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /qr-codes/:id
const updateQRCode = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, location_id, qr_data, category, status } = req.body;

    const existing = await pool.query('SELECT id FROM qr_codes WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `QR Code \${id} not found` });
    }

    const result = await pool.query(`
      UPDATE qr_codes
      SET
        name        = COALESCE($1, name),
        description = COALESCE($2, description),
        location_id = COALESCE($3, location_id),
        qr_data     = COALESCE($4, qr_data),
        category    = COALESCE($5, category),
        status      = COALESCE($6, status),
        updated_at  = NOW()
      WHERE id = $7
      RETURNING *
    `, [name, description, location_id, qr_data, category, status, id]);

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /qr-codes/:id
const deleteQRCode = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM qr_codes WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: `QR Code \${id} not found` });
    }
    return res.status(200).json({ success: true, message: 'QR Code deleted', id });
  } catch (err) {
    next(err);
  }
};

// POST /api/qrcodes/generate
const generateQRCodeEndpoint = async (req, res, next) => {
  try {
    const { locationId } = req.body;
    if (!locationId) {
      return res.status(400).json({ success: false, message: 'locationId is required' });
    }

    // 1. Fetch Location
    const locRes = await pool.query('SELECT * FROM locations WHERE id = $1', [locationId]);
    if (locRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Location not found' });
    }
    const location = locRes.rows[0];

    // 2. Generate QR Content
    const qrContent = `http://localhost:5174/source?loc=WAYFINDER_LOC_${locationId}`;

    // 3. Generate QR Image Buffer
    const qrImageBuffer = await QRCode.toBuffer(qrContent);

    // 4. Store in DB
    const name = `QR for ${location.name}`;
    const result = await pool.query(`
      INSERT INTO qr_codes (name, location_id, qr_data, category, status, created_at, updated_at)
      VALUES ($1, $2, $3, 'auto-generated', 'active', NOW(), NOW())
      RETURNING *
    `, [name, locationId, qrContent]);

    // 5. Return Image
    res.set('Content-Type', 'image/png');
    return res.status(201).send(qrImageBuffer);
  } catch (err) {
    next(err);
  }
};

// POST /qr-codes/:id/scan
const recordScan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userAgent = req.headers['user-agent'] || null;
    const deviceType = userAgent
      ? /mobile|android|iphone|ipad/i.test(userAgent) ? 'mobile' : 'desktop'
      : 'unknown';

    // Ensure QR code exists
    const existing = await pool.query('SELECT id FROM qr_codes WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: `QR Code ${id} not found` });
    }

    // Insert scan record
    await pool.query(
      'INSERT INTO qr_scans (qr_code_id, scanned_at, device_type, user_agent) VALUES ($1, NOW(), $2, $3)',
      [id, deviceType, userAgent]
    );

    // Bump updated_at on the qr_code so admin sees last activity
    await pool.query('UPDATE qr_codes SET updated_at = NOW() WHERE id = $1', [id]);

    return res.status(200).json({ success: true, message: 'Scan recorded' });
  } catch (err) {
    next(err);
  }
};

// POST /qr-codes/scan-by-location/:locationId
// Used by the user frontend — it only knows the location UUID from the QR URL
const recordScanByLocation = async (req, res, next) => {
  try {
    const { locationId } = req.params;
    const userAgent = req.headers['user-agent'] || null;
    const deviceType = userAgent
      ? /mobile|android|iphone|ipad/i.test(userAgent) ? 'mobile' : 'desktop'
      : 'unknown';

    // Find the active QR code for this location
    const qrRes = await pool.query(
      `SELECT id FROM qr_codes WHERE location_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`,
      [locationId]
    );

    if (qrRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No active QR code found for this location' });
    }

    const qrCodeId = qrRes.rows[0].id;

    await pool.query(
      'INSERT INTO qr_scans (qr_code_id, scanned_at, device_type, user_agent) VALUES ($1, NOW(), $2, $3)',
      [qrCodeId, deviceType, userAgent]
    );

    await pool.query('UPDATE qr_codes SET updated_at = NOW() WHERE id = $1', [qrCodeId]);

    return res.status(200).json({ success: true, message: 'Scan recorded', qr_code_id: qrCodeId });
  } catch (err) {
    next(err);
  }
};

module.exports = { getQRCodeStats, getQRCodes, getQRCodeById, createQRCode, updateQRCode, deleteQRCode, generateQRCodeEndpoint, recordScan, recordScanByLocation };
