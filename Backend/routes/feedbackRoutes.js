var express = require('express');
var router = express.Router();
var { createFeedback, listFeedbacks, deleteFeedback } = require('../controllers/feedbackController');
var { protect, authorize, admin } = require('../middleware/authMiddleware');

router.post('/', protect, authorize('Attendee'), createFeedback);
router.get('/', protect, admin, listFeedbacks);
router.delete('/:id', protect, admin, deleteFeedback);

module.exports = router;