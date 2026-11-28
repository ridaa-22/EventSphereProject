var User = require('../models/User');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');
var Pass = require('../models/pass');
var Feedback = require('../models/Feedback');
var ContactMessage = require('../models/ContactMessage');
var sendEmail = require('../utils/sendEmail');
var waitlist = require('../utils/waitlist');

var CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

var CLEAR_BOOTH = {
    status: 'Available',
    exhibitorId: null,
    exhibitorName: '',
    companyLogo: '',
    productName: '',
    productDetails: ''
};

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function notify(to, subject, message) {
    sendEmail({
        email: to,
        subject: subject,
        message: message,
        html: '<p>' + escapeHtml(message) + '</p><p><a href="' + CLIENT_URL + '/login">Open EventSphere</a></p>'
    }).catch(function (err) {
        console.error('Email failed: ' + err.message);
    });
}

var getDashboard = async function (req, res) {
    try {
        var counts = await Promise.all([
            User.countDocuments({ role: 'Attendee' }),
            Pass.countDocuments({}),
            User.countDocuments({ role: 'Exhibitor', approvalStatus: 'pending' }),
            User.countDocuments({ role: 'Exhibitor', approvalStatus: 'approved' }),
            Booth.countDocuments({}),
            Booth.countDocuments({ status: 'Booked' }),
            BoothRequest.countDocuments({ status: 'requested' }),
            Feedback.countDocuments({}),
            ContactMessage.countDocuments({}),
            ContactMessage.countDocuments({ isRead: false })
        ]);

        var bookedBooths = await Booth.find({ status: 'Booked' })
            .select('boothNumber floor series category zone price status expoId exhibitorName companyLogo exhibitorId productName productDetails updatedAt')
            .populate('expoId', 'title')
            .populate('exhibitorId', 'email company')
            .sort({ floor: 1, boothNumber: 1 });

        var approvedRequests = await BoothRequest.find({ status: 'approved' }).select('booth');
        var requestByBooth = {};
        approvedRequests.forEach(function (r) {
            requestByBooth[String(r.booth)] = String(r._id);
        });

        var bookedWithRequest = bookedBooths.map(function (b) {
            var obj = b.toObject();
            obj.requestId = requestByBooth[String(b._id)] || null;
            return obj;
        });

        res.json({
            success: true,
            stats: {
                attendees: counts[0],
                passes: counts[1],
                pendingExhibitors: counts[2],
                approvedExhibitors: counts[3],
                totalBooths: counts[4],
                bookedBooths: counts[5],
                pendingBoothRequests: counts[6],
                feedbacks: counts[7],
                contactMessages: counts[8],
                unreadContacts: counts[9]
            },
            bookedBooths: bookedWithRequest
        });
    } catch (error) {
        console.error('getDashboard failed:', error.message);
        res.status(500).json({ success: false, message: 'Could not load dashboard' });
    }
};

var listAttendees = async function (req, res) {
    try {
        var attendees = await User.find({ role: 'Attendee' }).select('name email createdAt').sort({ createdAt: -1 });
        var passes = await Pass.find({}).select('user passId');

        var passByUser = {};
        passes.forEach(function (p) {
            if (p.user) {
                passByUser[p.user.toString()] = p;
            }
        });

        var rows = attendees.map(function (a) {
            var pass = passByUser[a._id.toString()];
            return {
                _id: a._id,
                name: a.name,
                email: a.email,
                createdAt: a.createdAt,
                passId: pass ? pass.passId : null
            };
        });

        res.json({ success: true, attendees: rows });
    } catch (error) {
        console.error('listAttendees failed: ' + error.message);
        res.status(500).json({ success: false, message: 'Could not fetch attendees' });
    }
};

var listExhibitors = async function (req, res) {
    try {
        var filter = { role: 'Exhibitor' };
        if (req.query.status) filter.approvalStatus = req.query.status;
        var exhibitors = await User.find(filter)
      .select('name email company phone approvalStatus createdAt +companyLogo companyDocumentName')
            .sort({ createdAt: -1 });
        res.json({ success: true, exhibitors: exhibitors });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch exhibitors' });
    }
};

var setExhibitorStatus = function (newStatus) {
    return async function (req, res) {
        try {
            var exhibitor = await User.findOne({ _id: req.params.id, role: 'Exhibitor' }).select('+companyDocument');
            if (!exhibitor) {
                return res.status(404).json({ success: false, message: 'Exhibitor not found' });
            }

            if (newStatus === 'approved' && !exhibitor.companyDocument) {
                return res.status(400).json({
                    success: false,
                    message: 'Company document (PDF) is missing. Approval is not possible without it.'
                });
            }

            exhibitor.approvalStatus = newStatus;
            await exhibitor.save();

            if (newStatus === 'approved') {
                notify(
                    exhibitor.email,
                    'EventSphere: Your Exhibitor Account Is Approved',
                    'Hi ' + exhibitor.name + ', your exhibitor account has been approved. You can now log in to your dashboard and request a booth.'
                );
            } else {
                notify(
                    exhibitor.email,
                    'EventSphere: Exhibitor Application Update',
                    'Hi ' + exhibitor.name + ', unfortunately your exhibitor application was not approved. Please contact the organizer for details.'
                );
            }

            res.json({
                success: true,
                message: 'Exhibitor ' + newStatus,
                exhibitor: { _id: exhibitor._id, name: exhibitor.name, email: exhibitor.email, approvalStatus: newStatus }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: 'Could not update exhibitor' });
        }
    };
};

var approveExhibitor = setExhibitorStatus('approved');
var rejectExhibitor = setExhibitorStatus('rejected');

var removeExhibitor = async function (req, res) {
    try {
        var exhibitor = await User.findOne({ _id: req.params.id, role: 'Exhibitor' });
        if (!exhibitor) {
            return res.status(404).json({ success: false, message: 'Exhibitor not found' });
        }

        var freedBooths = await Booth.find({ exhibitorId: exhibitor._id, status: 'Booked' }).distinct('_id');

        await BoothRequest.updateMany(
            { exhibitor: exhibitor._id, isActive: true },
            { status: 'cancelled', isActive: false, cancelledBy: 'admin' }
        );
        await Booth.updateMany({ exhibitorId: exhibitor._id, status: 'Booked' }, CLEAR_BOOTH);

        for (var i = 0; i < freedBooths.length; i++) {
            await waitlist.promoteNext(freedBooths[i]);
        }

        exhibitor.approvalStatus = 'rejected';
        await exhibitor.save();

        notify(
            exhibitor.email,
            'EventSphere: Exhibitor Access Removed',
            'Hi ' + exhibitor.name + ', your exhibitor access and booth bookings have been removed by the organizer.'
        );

        res.json({ success: true, message: 'Exhibitor removed and booths released' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not remove exhibitor' });
    }
};

var listBookingRequests = async function (req, res) {
    try {
        var filter = {};
        if (req.query.status) filter.status = req.query.status;
        var requests = await BoothRequest.find(filter)
            .populate({
                path: 'booth',
                select: 'boothNumber floor series expoId',
                populate: { path: 'expoId', select: 'title' }
            })
            .populate('exhibitor', 'name email company phone')
            .sort({ createdAt: -1 });
        res.json({ success: true, requests: requests });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch booking requests' });
    }
};

var approveBooking = async function (req, res) {
    try {
        var request = await BoothRequest.findOne({ _id: req.params.id, status: 'requested' });
        if (!request) {
            return res.status(404).json({ success: false, message: 'Pending request not found' });
        }

        var booth = await Booth.findOneAndUpdate(
            { _id: request.booth, status: 'Available' },
            {
                status: 'Booked',
                exhibitorId: request.exhibitor,
                exhibitorName: request.companyName,
                companyLogo: request.companyLogo,
                productName: request.productName,
                productDetails: request.productDetails
            }
        );
        if (!booth) {
            return res.status(409).json({ success: false, message: 'Booth is already booked' });
        }

        request.status = 'approved';
        await request.save();
        await request.populate([
            { path: 'exhibitor', select: 'name email' },
            { path: 'booth', select: 'boothNumber floor' }
        ]);

        notify(
            request.exhibitor.email,
            'EventSphere: Your Booth Has Been Approved',
            'Hi ' + request.exhibitor.name + ', your booth ' + request.booth.boothNumber + ' (' + request.booth.floor + ') for ' + request.companyName + ' has been approved. You can see it on your dashboard.'
        );

        res.json({ success: true, message: 'Booth approved', request: request });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Approval failed' });
    }
};

var rejectBooking = async function (req, res) {
    try {
        var request = await BoothRequest.findOneAndUpdate(
            { _id: req.params.id, status: 'requested' },
            { status: 'rejected', isActive: false },
            { new: true }
        ).populate([
            { path: 'exhibitor', select: 'name email' },
            { path: 'booth', select: 'boothNumber floor' }
        ]);
        if (!request) {
            return res.status(404).json({ success: false, message: 'Pending request not found' });
        }

        notify(
            request.exhibitor.email,
            'EventSphere: Booth Request Update',
            'Hi ' + request.exhibitor.name + ', your booking request for booth ' + request.booth.boothNumber + ' was not approved. You may apply again.'
        );

        res.json({ success: true, message: 'Booth request rejected', request: request });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Rejection failed' });
    }
};

var revokeBooking = async function (req, res) {
    try {
        var request = await BoothRequest.findOne({ _id: req.params.id, status: 'approved' });
        if (!request) {
            return res.status(404).json({ success: false, message: 'Approved booking not found' });
        }

        // Admin ke liye cancel deadline nahi hai
        await Booth.updateOne({ _id: request.booth, exhibitorId: request.exhibitor }, CLEAR_BOOTH);

        request.status = 'cancelled';
        request.isActive = false;
        request.cancelledBy = 'admin';
        await request.save();

        await waitlist.promoteNext(request.booth);

        await request.populate([
            { path: 'exhibitor', select: 'name email' },
            { path: 'booth', select: 'boothNumber floor' }
        ]);

        notify(
            request.exhibitor.email,
            'EventSphere: Booth Allocation Removed',
            'Hi ' + request.exhibitor.name + ', your booth ' + request.booth.boothNumber + ' allocation has been removed by the organizer. Please contact us for details.'
        );

        res.json({ success: true, message: 'Booth allocation revoked', request: request });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Revoke failed' });
    }
};
// GET /api/admin/exhibitors/:id/document  (PDF base64 mein)
var getExhibitorDocument = async function (req, res) {
    try {
        var exhibitor = await User.findOne({ _id: req.params.id, role: 'Exhibitor' })
            .select('+companyDocument companyDocumentName');
        if (!exhibitor || !exhibitor.companyDocument) {
            return res.status(404).json({ success: false, message: 'Document not found' });
        }
        res.json({
            success: true,
            name: exhibitor.companyDocumentName || 'company-document.pdf',
            data: exhibitor.companyDocument
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch document' });
    }
};

module.exports = {
    getDashboard: getDashboard,
    listAttendees: listAttendees,
    listExhibitors: listExhibitors,
    approveExhibitor: approveExhibitor,
    rejectExhibitor: rejectExhibitor,
    removeExhibitor: removeExhibitor,
    listBookingRequests: listBookingRequests,
    approveBooking: approveBooking,
    rejectBooking: rejectBooking,
    revokeBooking: revokeBooking,
  getExhibitorDocument: getExhibitorDocument,
};