const express = require('express');
const router = express.Router();

const {
  getLocations,
  getLocationStats,
  getAdminLocations,
  getLocationById,
  createLocation,
  updateLocation,
  toggleVisibility,
  deleteLocation,
} = require('../controllers/locationsController');

// GET /locations/stats   — must come BEFORE /:id
router.get('/stats', getLocationStats);

// GET /locations/admin   — admin full view with joins
router.get('/admin', getAdminLocations);

// GET /locations         — user-facing (from frontend_locations view)
router.get('/', getLocations);

// GET /locations/:id
router.get('/:id', getLocationById);

// POST /locations
router.post('/', createLocation);

// PUT /locations/:id
router.put('/:id', updateLocation);

// PATCH /locations/:id/visibility
router.patch('/:id/visibility', toggleVisibility);

// DELETE /locations/:id
router.delete('/:id', deleteLocation);

module.exports = router;
