var express = require('express');
var mongoose = require('mongoose');
var router = express.Router();
var Expo = require('../models/Expo');

var PUBLIC_FIELDS = 'title category theme description location startDate endDate sessions';

// GET /api/expos  (public, sirf published)
router.get('/', async function (req, res) {
    try {
        var expos = await Expo.find({ isPublished: true })
            .select(PUBLIC_FIELDS)
            .sort({ startDate: 1 });
        res.json({ success: true, expos: expos });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch expos' });
    }
});

// GET /api/expos/:id  (public, sirf published)
router.get('/:id', async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid expo ID' });
        }
        var expo = await Expo.findOne({ _id: req.params.id, isPublished: true }).select(PUBLIC_FIELDS);
        if (!expo) return res.status(404).json({ success: false, message: 'Expo not found' });
        res.json({ success: true, expo: expo });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch expo' });
    }
});

module.exports = router;