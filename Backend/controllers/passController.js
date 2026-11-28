var mongoose = require('mongoose');
var crypto = require('crypto');
var Pass = require('../models/pass');
var Expo = require('../models/Expo');
var Registration = require('../models/Registration');

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

// POST /api/passes/generate  Body: { expoId }
var generatePass = async function (req, res) {
    try {
        var expoId = req.body.expoId;
        if (!expoId || !mongoose.Types.ObjectId.isValid(expoId)) return fail(res, 400, 'expoId is required');

        var expo = await Expo.findOne({ _id: expoId, isPublished: true }).select('title');
        if (!expo) return fail(res, 404, 'Expo not found');

        var registered = await Registration.exists({ user: req.user._id, expo: expo._id });
        if (!registered) return fail(res, 400, 'Register for this expo first');

        var existing = await Pass.findOne({ user: req.user._id, expo: expo._id });
        if (existing) {
            return res.json({ success: true, message: 'Pass already exists', pass: existing });
        }

        var pass = await Pass.create({
            user: req.user._id,
            expo: expo._id,
            attendeeName: req.user.name,
            email: req.user.email,
            expoTitle: expo.title,
            passId: 'EVT-' + crypto.randomBytes(4).toString('hex').toUpperCase()
        });

        res.status(201).json({ success: true, message: 'Pass generated', pass: pass });
    } catch (error) {
        fail(res, 500, 'Could not generate pass');
    }
};

// GET /api/passes/:passId  (sirf pass ka malik ya admin)
var getPassDetails = async function (req, res) {
    try {
        var pass = await Pass.findOne({ passId: req.params.passId });
        if (!pass) return fail(res, 404, 'Invalid Pass ID');

        var isOwner = pass.user && String(pass.user) === String(req.user._id);
        if (!isOwner && req.user.role !== 'Admin') {
            return fail(res, 403, 'Not authorized to view this pass');
        }

        res.json({ success: true, pass: pass });
    } catch (error) {
        fail(res, 500, 'Could not fetch pass');
    }
};

module.exports = { generatePass: generatePass, getPassDetails: getPassDetails };