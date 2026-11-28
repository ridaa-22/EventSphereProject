var express = require('express');
var router = express.Router();
var { getProfile, getDocument, updateProfile } = require('../controllers/profileController');
var { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getProfile);
router.get('/document', protect, getDocument);
router.put('/', protect, updateProfile);

module.exports = router;