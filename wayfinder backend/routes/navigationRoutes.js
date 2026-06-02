const express = require('express');
const router = express.Router();

const {
  getRouteStats,
  getNavigationRoutes,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
} = require('../controllers/routesController');

// GET /navigation-routes/stats
router.get('/stats', getRouteStats);

// GET /navigation-routes
router.get('/', getNavigationRoutes);

// GET /navigation-routes/:id
router.get('/:id', getRouteById);

// POST /navigation-routes
router.post('/', createRoute);

// PUT /navigation-routes/:id
router.put('/:id', updateRoute);

// DELETE /navigation-routes/:id
router.delete('/:id', deleteRoute);

module.exports = router;
