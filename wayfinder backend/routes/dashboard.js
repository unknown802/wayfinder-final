const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/dashboardController');

// GET /dashboard/stats
router.get('/stats', getDashboardStats);

module.exports = router;
