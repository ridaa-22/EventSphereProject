var express = require('express');
var rateLimit = require('express-rate-limit');
var router = express.Router();
var {
    getDirectory,
    getUnread,
    getThread,
    sendMessage,
    markRead
} = require('../controllers/messageController');
var { protect, authorize } = require('../middleware/authMiddleware');

var sendLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many messages. Please slow down.' }
});

router.get('/directory', protect, authorize('Exhibitor'), getDirectory);
router.get('/unread', protect, authorize('Exhibitor'), getUnread);
router.get('/with/:userId', protect, authorize('Exhibitor'), getThread);
router.post('/', protect, authorize('Exhibitor'), sendLimiter, sendMessage);
router.post('/read', protect, authorize('Exhibitor'), markRead);

module.exports = router;