var express = require('express');
var router = express.Router();
var {
    getBooths,
    getBoothDetail,
    requestBooth,
    getMyRequests,
    getMyOffers,
    acceptOffer,
    declineOffer,
    cancelBooking
} = require('../controllers/boothController');
var { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', protect, getBooths);
router.get('/mine', protect, authorize('Exhibitor'), getMyRequests);
router.get('/offers', protect, authorize('Exhibitor'), getMyOffers);
router.get('/:id', protect, getBoothDetail);
router.post('/book', protect, authorize('Exhibitor'), requestBooth);
router.post('/offers/:requestId/accept', protect, authorize('Exhibitor'), acceptOffer);
router.post('/offers/:requestId/decline', protect, authorize('Exhibitor'), declineOffer);
router.put('/:id/cancel', protect, authorize('Exhibitor'), cancelBooking);

module.exports = router;