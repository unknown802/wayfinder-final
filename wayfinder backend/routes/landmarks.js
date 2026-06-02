const express = require('express');
const router = express.Router();

const {
  getLandmarkStats,
  getLandmarks,
  getLandmarkById,
  createLandmark,
  updateLandmark,
  deleteLandmark,
} = require('../controllers/landmarksController');

// GET /landmarks/stats
router.get('/stats', getLandmarkStats);

// GET /landmarks
router.get('/', getLandmarks);

// GET /landmarks/:id
router.get('/:id', getLandmarkById);

// POST /landmarks
router.post('/', createLandmark);

// PUT /landmarks/:id
router.put('/:id', updateLandmark);

// DELETE /landmarks/:id
router.delete('/:id', deleteLandmark);

module.exports = router;
