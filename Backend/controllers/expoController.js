var mongoose = require('mongoose');
var Expo = require('../models/Expo');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');

var EDITABLE = ['title', 'theme', 'description', 'location', 'startDate', 'endDate', 'isPublished', 'sessions'];

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

function pick(body) {
    var data = {};
    EDITABLE.forEach(function (key) {
        if (body[key] !== undefined) data[key] = body[key];
    });
    return data;
}

function cleanSessions(sessions) {
    if (!Array.isArray(sessions)) return [];
    return sessions
        .filter(function (s) { return s && typeof s.title === 'string' && s.title.trim(); })
        .map(function (s) {
            return {
                title: s.title.trim(),
                speaker: (s.speaker || '').trim(),
                timeSlot: (s.timeSlot || '').trim(),
                location: (s.location || '').trim()
            };
        });
}

function checkDates(start, end) {
    var s = new Date(start);
    var e = new Date(end);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return 'Start and end dates must be valid';
    if (e < s) return 'End date cannot be before start date';
    return null;
}

// Attendee + Exhibitor: GET /api/expos (sirf published)
var listPublic = async function (req, res) {
    try {
        var expos = await Expo.find({ isPublished: true }).sort({ startDate: 1 }).select('-createdBy');
        res.json({ success: true, expos: expos });
    } catch (error) {
        fail(res, 500, 'Could not fetch expos');
    }
};

// Attendee + Exhibitor: GET /api/expos/:id (sirf published)
var getPublic = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid expo ID');
        var expo = await Expo.findOne({ _id: req.params.id, isPublished: true }).select('-createdBy');
        if (!expo) return fail(res, 404, 'Expo not found');
        res.json({ success: true, expo: expo });
    } catch (error) {
        fail(res, 500, 'Could not fetch expo');
    }
};

// Admin: GET /api/admin/expos (draft bhi)
var adminList = async function (req, res) {
    try {
        var expos = await Expo.find({}).sort({ startDate: 1 });
        res.json({ success: true, expos: expos });
    } catch (error) {
        fail(res, 500, 'Could not fetch expos');
    }
};

// Admin: POST /api/admin/expos
var adminCreate = async function (req, res) {
    try {
        var data = pick(req.body);

        if (!data.title || !data.location || !data.startDate || !data.endDate) {
            return fail(res, 400, 'Title, location, start date and end date are required');
        }
        var dateError = checkDates(data.startDate, data.endDate);
        if (dateError) return fail(res, 400, dateError);

        data.sessions = cleanSessions(data.sessions);
        data.createdBy = req.user._id;

        var expo = await Expo.create(data);
        res.status(201).json({ success: true, message: 'Expo created', expo: expo });
        }  catch (error) {
        console.error('adminCreate failed:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Admin: PUT /api/admin/expos/:id
var adminUpdate = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid expo ID');

        var expo = await Expo.findById(req.params.id);
        if (!expo) return fail(res, 404, 'Expo not found');

        var data = pick(req.body);
        if (data.sessions !== undefined) data.sessions = cleanSessions(data.sessions);

        Object.keys(data).forEach(function (key) {
            expo[key] = data[key];
        });

        var dateError = checkDates(expo.startDate, expo.endDate);
        if (dateError) return fail(res, 400, dateError);

        await expo.save();
        res.json({ success: true, message: 'Expo updated', expo: expo });
    } catch (error) {
        fail(res, 500, 'Could not update expo');
    }
};

// Admin: DELETE /api/admin/expos/:id
// Booked booth hain to delete nahi hoga (pehle revoke karna hoga)
var adminDelete = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid expo ID');

        var expo = await Expo.findById(req.params.id);
        if (!expo) return fail(res, 404, 'Expo not found');

        var bookedCount = await Booth.countDocuments({ expoId: expo._id, status: 'Booked' });
        if (bookedCount > 0) {
            return fail(res, 400, 'This expo has ' + bookedCount + ' booked booth(s). Revoke them before deleting the expo.');
        }

        var boothIds = await Booth.find({ expoId: expo._id }).distinct('_id');
        await BoothRequest.deleteMany({ booth: { $in: boothIds } });
        await Booth.deleteMany({ expoId: expo._id });
        await Expo.deleteOne({ _id: expo._id });

        res.json({ success: true, message: 'Expo and its booths deleted' });
    } catch (error) {
        fail(res, 500, 'Could not delete expo');
    }
};

module.exports = {
    listPublic: listPublic,
    getPublic: getPublic,
    adminList: adminList,
    adminCreate: adminCreate,
    adminUpdate: adminUpdate,
    adminDelete: adminDelete
};