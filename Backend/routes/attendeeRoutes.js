var express = require('express');
var router = express.Router();
var {
    listBookmarks,
    addBookmark,
    removeBookmark,
    listMyRegistrations,
    createRegistration
} = require('../controllers/attendeeController');
var { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('Attendee'));

router.get('/bookmarks', listBookmarks);
router.post('/bookmarks', addBookmark);
router.delete('/bookmarks/:expoId', removeBookmark);
router.get('/registrations', listMyRegistrations);
router.post('/registrations', createRegistration);

module.exports = router;