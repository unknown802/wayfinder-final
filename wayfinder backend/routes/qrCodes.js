const express = require('express');
const router = express.Router();

const {
  getQRCodeStats,
  getQRCodes,
  getQRCodeById,
  createQRCode,
  updateQRCode,
  deleteQRCode,
  generateQRCodeEndpoint,
  recordScan,
  recordScanByLocation,
} = require('../controllers/qrCodesController');

// POST /qr-codes/generate
router.post('/generate', generateQRCodeEndpoint);

// POST /qr-codes/:id/scan  ← record a scan by QR code ID
router.post('/:id/scan', recordScan);

// POST /qr-codes/scan-by-location/:locationId  ← record a scan by location UUID (used by user app)
router.post('/scan-by-location/:locationId', recordScanByLocation);
// GET /qr-codes/stats
router.get('/stats', getQRCodeStats);

// GET /qr-codes
router.get('/', getQRCodes);

// GET /qr-codes/:id
router.get('/:id', getQRCodeById);

// POST /qr-codes
router.post('/', createQRCode);

// PUT /qr-codes/:id
router.put('/:id', updateQRCode);

// DELETE /qr-codes/:id
router.delete('/:id', deleteQRCode);

module.exports = router;
