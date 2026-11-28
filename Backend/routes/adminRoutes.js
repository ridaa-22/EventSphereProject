var express = require('express');
var router = express.Router();
var {
    getDashboard,
    listAttendees,
    listExhibitors,
    approveExhibitor,
    rejectExhibitor,
    removeExhibitor,
    listBookingRequests,
    approveBooking,
    rejectBooking,
    revokeBooking,
    getExhibitorDocument
} = require('../controllers/adminController');
var expo = require('../controllers/expoController');
var booths = require('../controllers/adminBoothController');
var { adminListRegistrations } = require('../controllers/attendeeController');
var { exportAttendees, exportExhibitors, exportBoothRequests, exportFeedback } = require('../controllers/exportController');
var { protect, admin } = require('../middleware/authMiddleware');

router.use(protect, admin);

router.get('/dashboard', getDashboard);
router.get('/attendees', listAttendees);
router.get('/exhibitors', listExhibitors);
router.get('/exhibitors/:id/document', getExhibitorDocument);
router.put('/exhibitors/:id/approve', approveExhibitor);
router.put('/exhibitors/:id/reject', rejectExhibitor);
router.delete('/exhibitors/:id', removeExhibitor);
router.get('/booking-requests', listBookingRequests);
router.put('/booking-requests/:id/approve', approveBooking);
router.put('/booking-requests/:id/reject', rejectBooking);
router.put('/booking-requests/:id/revoke', revokeBooking);

router.get('/expos', expo.adminList);
router.post('/expos', expo.adminCreate);
router.put('/expos/:id', expo.adminUpdate);
router.delete('/expos/:id', expo.adminDelete);

router.get('/expos/:id/booths', booths.listBooths);
router.post('/booths/bulk', booths.bulkCreate);
router.put('/booths/:id', booths.updateBooth);
router.delete('/booths/:id', booths.deleteBooth);

router.get('/registrations', adminListRegistrations);
router.get('/exports/attendees', exportAttendees);
router.get('/exports/exhibitors', exportExhibitors);
router.get('/exports/booth-requests', exportBoothRequests);
router.get('/exports/feedback', exportFeedback);

module.exports = router;