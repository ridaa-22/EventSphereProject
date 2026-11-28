var mongoose = require('mongoose');
var Bookmark = require('../models/Bookmark');
var Registration = require('../models/Registration');
var Expo = require('../models/Expo');
var Pass = require('../models/pass');

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

function isId(value) {
    return !!value && mongoose.Types.ObjectId.isValid(value);
}

async function findPublishedExpo(expoId) {
    if (!isId(expoId)) return null;
    return Expo.findOne({ _id: expoId, isPublished: true }).select('_id');
}

// GET /api/attendee/bookmarks
var listBookmarks = async function (req, res) {
    try {
        var rows = await Bookmark.find({ user: req.user._id }).select('expo');
        res.json({ success: true, expoIds: rows.map(function (r) { return String(r.expo); }) });
    } catch (error) {
        fail(res, 500, 'Could not load bookmarks');
    }
};

// POST /api/attendee/bookmarks  Body: { expoId }
var addBookmark = async function (req, res) {
    try {
        var expo = await findPublishedExpo(req.body.expoId);
        if (!expo) return fail(res, 404, 'Expo not found');

        await Bookmark.updateOne(
            { user: req.user._id, expo: expo._id },
            { $set: { user: req.user._id, expo: expo._id } },
            { upsert: true }
        );
        res.status(201).json({ success: true, message: 'Expo bookmarked' });
    } catch (error) {
        fail(res, 500, 'Could not save bookmark');
    }
};

// DELETE /api/attendee/bookmarks/:expoId
var removeBookmark = async function (req, res) {
    try {
        if (!isId(req.params.expoId)) return fail(res, 400, 'Invalid expo ID');
        await Bookmark.deleteOne({ user: req.user._id, expo: req.params.expoId });
        res.json({ success: true, message: 'Bookmark removed' });
    } catch (error) {
        fail(res, 500, 'Could not remove bookmark');
    }
};

// GET /api/attendee/registrations
var listMyRegistrations = async function (req, res) {
    try {
        var regs = await Registration.find({ user: req.user._id }).select('expo');
        var expoIds = regs.map(function (r) { return r.expo; });
        var passes = await Pass.find({ user: req.user._id, expo: { $in: expoIds } }).select('expo passId');

        var passByExpo = {};
        passes.forEach(function (p) { passByExpo[String(p.expo)] = p.passId; });

        res.json({
            success: true,
            registrations: regs.map(function (r) {
                return { expoId: String(r.expo), passId: passByExpo[String(r.expo)] || '' };
            })
        });
    } catch (error) {
        fail(res, 500, 'Could not load registrations');
    }
};

// POST /api/attendee/registrations  Body: { expoId }
var createRegistration = async function (req, res) {
    try {
        var expo = await findPublishedExpo(req.body.expoId);
        if (!expo) return fail(res, 404, 'Expo not found');

        await Registration.updateOne(
            { user: req.user._id, expo: expo._id },
            { $set: { user: req.user._id, expo: expo._id } },
            { upsert: true }
        );
        res.status(201).json({ success: true, message: 'Registered for this expo' });
    } catch (error) {
        fail(res, 500, 'Could not register for expo');
    }
};

// GET /api/admin/registrations
var adminListRegistrations = async function (req, res) {
    try {
        var regs = await Registration.find({})
            .populate('user', 'name email')
            .populate('expo', 'title category startDate endDate location')
            .sort({ createdAt: -1 });
        res.json({
            success: true,
            registrations: regs.filter(function (r) { return r.user && r.expo; })
        });
    } catch (error) {
        fail(res, 500, 'Could not load registrations');
    }
};

module.exports = {
    listBookmarks: listBookmarks,
    addBookmark: addBookmark,
    removeBookmark: removeBookmark,
    listMyRegistrations: listMyRegistrations,
    createRegistration: createRegistration,
    adminListRegistrations: adminListRegistrations
};