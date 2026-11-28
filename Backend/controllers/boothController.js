var mongoose = require('mongoose');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');
var Expo = require('../models/Expo');
var User = require('../models/User');
var waitlist = require('../utils/waitlist');

var PRODUCT_MAX = 120;
var DETAILS_MAX = 1000;
var CANCEL_DAYS_BEFORE = 14;
var COOLDOWN_DAYS = 7;
var DAY = 24 * 60 * 60 * 1000;

var CLEAR_BOOTH = {
    status: 'Available',
    exhibitorId: null,
    exhibitorName: '',
    companyLogo: '',
    productName: '',
    productDetails: ''
};

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

function isId(value) {
    return !!value && mongoose.Types.ObjectId.isValid(value);
}

// GET /api/booths?expoId=...
var getBooths = async function (req, res) {
    try {
        await waitlist.expireOffers().catch(function () {});
        var expoId = req.query.expoId;
        if (!isId(expoId)) return fail(res, 400, 'expoId is required');

        var expo = await Expo.findOne({ _id: expoId, isPublished: true }).select('_id');
        if (!expo) return fail(res, 404, 'Expo not found');

        var booths = await Booth.find({ expoId: expo._id })
            .select('boothNumber floor series zone category dimensions specs price position status exhibitorId exhibitorName productName')
            .sort({ floor: 1, 'position.row': 1, 'position.col': 1 });

        var userId = String(req.user._id);
        var result = booths.map(function (b) {
            var booked = b.status === 'Booked';
            return {
                _id: b._id,
                boothNumber: b.boothNumber,
                floor: b.floor,
                series: b.series,
                zone: b.zone,
                category: b.category,
                dimensions: b.dimensions,
                specs: b.specs,
                price: b.price,
                position: b.position,
                status: b.status,
                mine: !!b.exhibitorId && String(b.exhibitorId) === userId,
                companyName: booked ? b.exhibitorName : '',
                productName: booked ? b.productName : ''
            };
        });

        res.json({ success: true, booths: result });
    } catch (error) {
        fail(res, 500, 'Could not fetch booths');
    }
};

// GET /api/booths/:id  (product modal ka data)
var getBoothDetail = async function (req, res) {
    try {
        if (!isId(req.params.id)) return fail(res, 400, 'Invalid booth ID');

        var booth = await Booth.findById(req.params.id);
        if (!booth) return fail(res, 404, 'Booth not found');

        var expo = await Expo.findOne({ _id: booth.expoId, isPublished: true })
            .select('title category theme location startDate endDate');
        if (!expo) return fail(res, 404, 'Expo not found');

        var userId = String(req.user._id);
        var detail = {
            _id: booth._id,
            boothNumber: booth.boothNumber,
            floor: booth.floor,
            series: booth.series,
            zone: booth.zone,
            category: booth.category,
            dimensions: booth.dimensions,
            specs: booth.specs,
            price: booth.price,
            status: booth.status,
            mine: !!booth.exhibitorId && String(booth.exhibitorId) === userId,
            expo: {
                _id: expo._id,
                title: expo.title,
                category: expo.category,
                theme: expo.theme,
                location: expo.location,
                startDate: expo.startDate,
                endDate: expo.endDate
            }
        };

        if (booth.status === 'Booked') {
            detail.companyName = booth.exhibitorName;
            detail.companyLogo = booth.companyLogo;
            detail.productName = booth.productName;
            detail.productDetails = booth.productDetails;
        }

        res.json({ success: true, booth: detail });
    } catch (error) {
        fail(res, 500, 'Could not fetch booth');
    }
};

// POST /api/booths/book  Body: { boothId, productName, productDetails }
// Booked booth par ye waitlist mein jata hai
var requestBooth = async function (req, res) {
    try {
        var boothId = req.body.boothId;
        var productName = String(req.body.productName || '').trim();
        var productDetails = String(req.body.productDetails || '').trim();

        if (!isId(boothId)) return fail(res, 400, 'Invalid booth ID');
        if (!productName || productName.length > PRODUCT_MAX) return fail(res, 400, 'Product name is required (max 120 characters)');
        if (productDetails.length > DETAILS_MAX) return fail(res, 400, 'Product details must be 1000 characters or less');

        var me = await User.findById(req.user._id).select('company +companyLogo');
        var companyName = String((me && me.company) || '').trim();
        if (!companyName) return fail(res, 400, 'Your company profile is incomplete. Please register again with company details.');

        var booth = await Booth.findById(boothId);
        if (!booth) return fail(res, 404, 'Booth not found');
        if (booth.status === 'Maintenance') return fail(res, 400, 'This booth is not available for booking');

        var expo = await Expo.findOne({ _id: booth.expoId, isPublished: true }).select('_id');
        if (!expo) return fail(res, 400, 'This expo is not open for booking');

        // Cooldown: exhibitor ne is expo mein haal hi mein cancel kiya ho
        var recentCancel = await BoothRequest.findOne({
            exhibitor: req.user._id,
            expoId: expo._id,
            cancelledBy: 'exhibitor',
            updatedAt: { $gte: new Date(Date.now() - COOLDOWN_DAYS * DAY) }
        }).select('updatedAt');
        if (recentCancel) {
            var availableOn = new Date(new Date(recentCancel.updatedAt).getTime() + COOLDOWN_DAYS * DAY);
            return fail(res, 400, 'You cancelled a booth in this expo recently. You can apply again after ' + availableOn.toLocaleDateString() + '.');
        }

        var offerPending = await BoothRequest.exists({ booth: booth._id, status: 'offered' });
        var reserved = booth.status === 'Booked' || !!offerPending;
        var status = reserved ? 'waitlisted' : 'requested';

        var request = await BoothRequest.create({
            booth: booth._id,
            expoId: expo._id,
            exhibitor: req.user._id,
            companyName: companyName,
            companyLogo: me.companyLogo || '',
            productName: productName,
            productDetails: productDetails,
            status: status
        });

        var position = null;
        if (status === 'waitlisted') {
            var ahead = await BoothRequest.countDocuments({
                booth: booth._id,
                status: 'waitlisted',
                createdAt: { $lt: request.createdAt }
            });
            position = ahead + 1;
        }

        res.status(201).json({
            success: true,
            status: status,
            position: position,
            requestId: request._id,
            message: status === 'waitlisted'
                ? 'Booth is booked. You joined the waitlist at position ' + position + '.'
                : 'Booth request submitted. Waiting for admin approval.'
        });
    } catch (error) {
        if (error.code === 11000) {
            return fail(res, 400, 'You already have an active request for this booth');
        }
        fail(res, 500, 'Booth request failed');
    }
};

// GET /api/booths/offers  (exhibitor ke pending offers)
var getMyOffers = async function (req, res) {
    try {
        var offers = await BoothRequest.find({ exhibitor: req.user._id, status: 'offered' })
            .populate({
                path: 'booth',
                select: 'boothNumber floor category price expoId',
                populate: { path: 'expoId', select: 'title' }
            })
            .sort({ offerExpiresAt: 1 });
        res.json({ success: true, offers: offers });
    } catch (error) {
        fail(res, 500, 'Could not fetch offers');
    }
};

// POST /api/booths/offers/:requestId/accept
var acceptOffer = async function (req, res) {
    try {
        if (!isId(req.params.requestId)) return fail(res, 400, 'Invalid request ID');

        var request = await BoothRequest.findOne({ _id: req.params.requestId, exhibitor: req.user._id, status: 'offered' });
        if (!request) return fail(res, 404, 'Offer not found');

        if (request.offerExpiresAt && request.offerExpiresAt < new Date()) {
            request.status = 'expired';
            request.isActive = false;
            await request.save();
            await waitlist.promoteNext(request.booth);
            return fail(res, 400, 'This offer has expired');
        }

        var booth = await Booth.findOneAndUpdate(
            { _id: request.booth, status: 'Available' },
            {
                status: 'Booked',
                exhibitorId: req.user._id,
                exhibitorName: request.companyName,
                companyLogo: request.companyLogo,
                productName: request.productName,
                productDetails: request.productDetails
            },
            { new: true }
        );

        if (!booth) {
            request.status = 'expired';
            request.isActive = false;
            await request.save();
            await waitlist.promoteNext(request.booth);
            return fail(res, 409, 'Sorry, this booth is no longer available');
        }

        request.status = 'approved';
        request.offerExpiresAt = null;
        await request.save();

        res.json({ success: true, message: 'Booth confirmed. It is now yours.' });
    } catch (error) {
        fail(res, 500, 'Could not accept offer');
    }
};

// POST /api/booths/offers/:requestId/decline
var declineOffer = async function (req, res) {
    try {
        if (!isId(req.params.requestId)) return fail(res, 400, 'Invalid request ID');

        var request = await BoothRequest.findOne({ _id: req.params.requestId, exhibitor: req.user._id, status: 'offered' });
        if (!request) return fail(res, 404, 'Offer not found');

        request.status = 'declined';
        request.isActive = false;
        await request.save();
        await waitlist.promoteNext(request.booth);

        res.json({ success: true, message: 'Offer declined. The next exhibitor in the waitlist has been offered the booth.' });
    } catch (error) {
        fail(res, 500, 'Could not decline offer');
    }
};

// PUT /api/booths/:id/cancel  (sirf apni approved booking, expo se 14 din pehle tak)
var cancelBooking = async function (req, res) {
    try {
        if (!isId(req.params.id)) return fail(res, 400, 'Invalid booth ID');

        var booth = await Booth.findOne({ _id: req.params.id, status: 'Booked', exhibitorId: req.user._id });
        if (!booth) return fail(res, 404, 'You do not have an active booking for this booth');

        var expo = await Expo.findById(booth.expoId).select('startDate');
        if (expo) {
            var deadline = new Date(new Date(expo.startDate).getTime() - CANCEL_DAYS_BEFORE * DAY);
            if (new Date() > deadline) {
                return fail(res, 400, 'Cancellation is closed. You can cancel only until ' + CANCEL_DAYS_BEFORE + ' days before the expo starts.');
            }
        }

        await Booth.findOneAndUpdate(
            { _id: booth._id, exhibitorId: req.user._id },
            CLEAR_BOOTH
        );

        await BoothRequest.updateMany(
            { booth: booth._id, exhibitor: req.user._id, status: 'approved' },
            { status: 'cancelled', isActive: false, cancelledBy: 'exhibitor' }
        );

        await waitlist.promoteNext(booth._id);

        res.json({ success: true, message: 'Booth booking cancelled. The booth is open again.' });
    } catch (error) {
        fail(res, 500, 'Could not cancel booking');
    }
};
// GET /api/booths/mine  (exhibitor ki sari requests, status aur waitlist position ke saath)
var getMyRequests = async function (req, res) {
    try {
        var requests = await BoothRequest.find({ exhibitor: req.user._id })
            .populate({
                path: 'booth',
                select: 'boothNumber floor category price status expoId',
                populate: { path: 'expoId', select: 'title startDate endDate' }
            })
            .sort({ createdAt: -1 });

        var list = [];
        for (var i = 0; i < requests.length; i++) {
            var r = requests[i].toObject();
            r.position = null;
            if (r.status === 'waitlisted' && r.booth) {
                r.position = await BoothRequest.countDocuments({
                    booth: r.booth._id,
                    status: 'waitlisted',
                    createdAt: { $lte: r.createdAt }
                });
            }
            list.push(r);
        }

        res.json({ success: true, requests: list });
    } catch (error) {
        fail(res, 500, 'Could not fetch your bookings');
    }
};

module.exports = {
    getBooths: getBooths,
    getBoothDetail: getBoothDetail,
    requestBooth: requestBooth,
    getMyRequests: getMyRequests,
    getMyOffers: getMyOffers,
    acceptOffer: acceptOffer,
    declineOffer: declineOffer,
    cancelBooking: cancelBooking
};