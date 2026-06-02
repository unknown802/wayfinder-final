const express = require('express');
const router = express.Router();

const {
  getBuildingStats,
  getBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
} = require('../controllers/buildingsController');

// GET /buildings/stats  — must come BEFORE /:id
router.get('/stats', getBuildingStats);

// GET /buildings
router.get('/', getBuildings);

// GET /buildings/:id
router.get('/:id', getBuildingById);

// POST /buildings
router.post('/', createBuilding);

// PUT /buildings/:id
router.put('/:id', updateBuilding);

// DELETE /buildings/:id
router.delete('/:id', deleteBuilding);

module.exports = router;
