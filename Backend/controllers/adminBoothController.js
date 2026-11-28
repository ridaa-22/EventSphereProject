var mongoose = require('mongoose');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');
var Expo = require('../models/Expo');

var MAX_BULK = 500;
var MAX_COLS = 50;
var MAX_ROWS = 26;
var CATEGORIES = ['Platinum', 'Gold', 'Standard'];
var STATUSES = ['Available', 'Maintenance'];

var DIMENSIONS = { Platinum: '3x3m Corner', Gold: '3x2.5m Island', Standard: '3x2m Inline' };
var SPECS = {
    Platinum: 'Dual 4K LED Wall • 20A Power',
    Gold: 'Custom Backlit Fascia • 15A Power',
    Standard: 'High-speed Wi-Fi • 10A Power Drop'
};

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

// Admin: GET /api/admin/expos/:id/booths
var listBooths = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid expo ID');

        var booths = await Booth.find({ expoId: req.params.id })
            .populate('exhibitorId', 'email company')
            .sort({ floor: 1, 'position.row': 1, 'position.col': 1 });

        res.json({ success: true, booths: booths });
    } catch (error) {
        fail(res, 500, 'Could not fetch booths');
    }
};

// Admin: POST /api/admin/booths/bulk
// Body: { expoId, hall, series, zone, cols, rows: [{ category, price }] }
// Har hall ki ek series (A, B, ...). Numbering: A-1, A-2, ... (hall ke andar)
var bulkCreate = async function (req, res) {
    try {
        var body = req.body || {};
        var expoId = body.expoId;
        var hall = String(body.hall || '').trim();
        var series = String(body.series || '').trim().toUpperCase();
        var zone = String(body.zone || '').trim() || 'Main Expo Hall';
        var cols = parseInt(body.cols, 10);
        var rows = Array.isArray(body.rows) ? body.rows : [];

        if (!mongoose.Types.ObjectId.isValid(expoId)) return fail(res, 400, 'Please select a valid expo');

        var expo = await Expo.findById(expoId).select('_id');
        if (!expo) return fail(res, 404, 'Expo not found');

        if (!hall || hall.length > 40) return fail(res, 400, 'Hall name is required (max 40 characters)');
        if (!/^[A-Z]{1,2}$/.test(series)) return fail(res, 400, 'Series must be 1 or 2 letters (A, B, ...)');
        if (!cols || cols < 1 || cols > MAX_COLS) return fail(res, 400, 'Columns must be between 1 and ' + MAX_COLS);
        if (rows.length < 1 || rows.length > MAX_ROWS) return fail(res, 400, 'Add between 1 and ' + MAX_ROWS + ' rows');
        if (rows.length * cols > MAX_BULK) return fail(res, 400, 'You can create at most ' + MAX_BULK + ' booths in one request');

        // Ek series sirf ek hall ki ho sakti hai (is expo mein)
        var seriesUsed = await Booth.findOne({ expoId: expo._id, series: series, floor: { $ne: hall } }).select('floor');
        if (seriesUsed) {
            return fail(res, 409, 'Series ' + series + ' is already used by ' + seriesUsed.floor + ' in this expo');
        }

        var docs = [];
        var n = 0;

        for (var r = 0; r < rows.length; r++) {
            var category = rows[r].category;
            var price = Number(rows[r].price);

            if (CATEGORIES.indexOf(category) === -1) return fail(res, 400, 'Invalid category in row ' + (r + 1));
            if (isNaN(price) || price < 0) return fail(res, 400, 'Invalid price in row ' + (r + 1));

            for (var c = 0; c < cols; c++) {
                n++;
                docs.push({
                    expoId: expo._id,
                    floor: hall,
                    series: series,
                    zone: zone,
                    boothNumber: series + '-' + n,
                    category: category,
                    price: price,
                    dimensions: DIMENSIONS[category],
                    specs: SPECS[category],
                    position: { row: r, col: c },
                    status: 'Available'
                });
            }
        }

        var numbers = docs.map(function (d) { return d.boothNumber; });
        var existing = await Booth.find({
            expoId: expo._id,
            floor: hall,
            boothNumber: { $in: numbers }
        }).distinct('boothNumber');

        if (existing.length > 0) {
            return fail(res, 409, 'These booths already exist in ' + hall + ': ' + existing.slice(0, 10).join(', '));
        }

        await Booth.insertMany(docs);
        res.status(201).json({
            success: true,
            message: docs.length + ' booths created in ' + hall + ' (' + series + ' series)',
            insertedCount: docs.length
        });
    } catch (error) {
        if (error.code === 11000) return fail(res, 409, 'Some booth numbers already exist in this hall');
        fail(res, 500, 'Could not create booths');
    }
};

// Admin: PUT /api/admin/booths/:id
var updateBooth = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid booth ID');

        var booth = await Booth.findById(req.params.id);
        if (!booth) return fail(res, 404, 'Booth not found');

        var body = req.body;

        if (body.status !== undefined) {
            if (booth.status === 'Booked') return fail(res, 400, 'This booth is booked. Revoke the booking first.');
            if (STATUSES.indexOf(body.status) === -1) return fail(res, 400, 'Status must be Available or Maintenance');
            booth.status = body.status;
        }

        if (body.category !== undefined) {
            if (CATEGORIES.indexOf(body.category) === -1) return fail(res, 400, 'Invalid category');
            booth.category = body.category;
        }

        if (body.price !== undefined) {
            var price = Number(body.price);
            if (isNaN(price) || price < 0) return fail(res, 400, 'Invalid price');
            booth.price = price;
        }

        if (body.zone !== undefined) booth.zone = String(body.zone).trim();

        if (body.floor !== undefined) {
            var floor = String(body.floor).trim();
            if (!floor) return fail(res, 400, 'Hall name is required');
            booth.floor = floor;
        }

        if (body.boothNumber !== undefined) {
            var number = String(body.boothNumber).trim();
            if (!number) return fail(res, 400, 'Booth number is required');
            booth.boothNumber = number;
        }

        await booth.save();
        res.json({ success: true, message: 'Booth updated', booth: booth });
    } catch (error) {
        if (error.code === 11000) return fail(res, 409, 'That booth number already exists in this hall');
        fail(res, 500, 'Could not update booth');
    }
};

// Admin: DELETE /api/admin/booths/:id
var deleteBooth = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid booth ID');

        var booth = await Booth.findById(req.params.id);
        if (!booth) return fail(res, 404, 'Booth not found');

        if (booth.status === 'Booked') {
            return fail(res, 400, 'This booth is booked. Revoke the booking before deleting it.');
        }

        await BoothRequest.deleteMany({ booth: booth._id });
        await Booth.deleteOne({ _id: booth._id });

        res.json({ success: true, message: 'Booth deleted' });
    } catch (error) {
        fail(res, 500, 'Could not delete booth');
    }
};

module.exports = {
    listBooths: listBooths,
    bulkCreate: bulkCreate,
    updateBooth: updateBooth,
    deleteBooth: deleteBooth
};