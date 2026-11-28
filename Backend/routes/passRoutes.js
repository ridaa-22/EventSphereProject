var express = require('express');
var router = express.Router();
var { generatePass, getPassDetails } = require('../controllers/passController');
var { protect } = require('../middleware/authMiddleware');

router.post('/generate', protect, generatePass);
router.get('/:passId', protect, getPassDetails);

module.exports = router;