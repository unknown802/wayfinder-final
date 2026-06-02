const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');

router.post('/', feedbackController.submitFeedback);
router.get('/', feedbackController.getFeedback);
router.get('/analytics', feedbackController.getAnalytics);
router.patch('/:id/review', feedbackController.markReviewed);
router.delete('/:id', feedbackController.deleteFeedback);

module.exports = router;
