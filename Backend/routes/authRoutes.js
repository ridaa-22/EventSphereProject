var express = require('express');
var router = express.Router();
var rateLimit = require('express-rate-limit');
var { registerUser, loginUser, forgotPassword, resetPassword } = require('../controllers/authController');

var forgotLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again after 15 minutes.' }
});

var resetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please try again after 15 minutes.' }
});

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotLimiter, forgotPassword);
router.post('/reset-password', resetLimiter, resetPassword);

module.exports = router;