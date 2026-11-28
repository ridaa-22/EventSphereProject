var ExcelJS = require('exceljs');
var User = require('../models/User');
var BoothRequest = require('../models/BoothRequest');
var Registration = require('../models/Registration');
var Feedback = require('../models/Feedback');
function fmt(value) {
    return value ? new Date(value).toLocaleDateString('en-GB') : '';
}

async function sendWorkbook(res, sheetName, columns, rows, fileName) {
    var workbook = new ExcelJS.Workbook();
    var sheet = workbook.addWorksheet(sheetName);
    sheet.columns = [{ header: 'S no.', key: 'no', width: 8 }].concat(columns);

    rows.forEach(function (row, index) {
        sheet.addRow(Object.assign({ no: index + 1 }, row));
    });
    sheet.getRow(1).font = { bold: true };

    var buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=' + fileName);
    res.send(Buffer.from(buffer));
}

function exportError(res, label, err) {
    console.error(label + ' export error:', err);
    if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Could not export ' + label });
    }
}

// GET /api/admin/exports/attendees
var exportAttendees = async function (req, res) {
    try {
        var attendees = await User.find({ role: 'Attendee' }).select('name email createdAt').sort({ createdAt: -1 });

        var regs = await Registration.find({})
            .populate('expo', 'title')
            .select('user expo');

        var titlesByUser = {};
        regs.forEach(function (r) {
            if (!r.expo) return;
            var key = String(r.user);
            if (!titlesByUser[key]) titlesByUser[key] = [];
            titlesByUser[key].push(r.expo.title);
        });

        var rows = attendees.map(function (a) {
            var titles = titlesByUser[String(a._id)] || [];
            return {
                name: a.name,
                email: a.email,
                registeredOn: fmt(a.createdAt),
                expoCount: titles.length,
                expos: titles.join(', ')
            };
        });

        await sendWorkbook(res, 'Attendees', [
            { header: 'Name', key: 'name', width: 24 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Registered On', key: 'registeredOn', width: 16 },
            { header: 'Expos Registered', key: 'expoCount', width: 18 },
            { header: 'Expo Names', key: 'expos', width: 50 }
        ], rows, 'attendees.xlsx');
    } catch (err) {
        exportError(res, 'attendees', err);
    }
};

// GET /api/admin/exports/exhibitors  (sirf approved)
var exportExhibitors = async function (req, res) {
    try {
        var exhibitors = await User.find({ role: 'Exhibitor', approvalStatus: 'approved' })
            .select('name email company phone createdAt')
            .sort({ company: 1 });

        var rows = exhibitors.map(function (e) {
            return {
                name: e.name,
                email: e.email,
                company: e.company || '',
                phone: e.phone || '',
                registeredOn: fmt(e.createdAt)
            };
        });

        await sendWorkbook(res, 'Approved Exhibitors', [
            { header: 'Name', key: 'name', width: 24 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Company Name', key: 'company', width: 28 },
            { header: 'Phone', key: 'phone', width: 20 },
            { header: 'Registered On', key: 'registeredOn', width: 16 }
        ], rows, 'approved_exhibitors.xlsx');
    } catch (err) {
        exportError(res, 'exhibitors', err);
    }
};

// GET /api/admin/exports/booth-requests
var exportBoothRequests = async function (req, res) {
    try {
        var requests = await BoothRequest.find({})
            .populate({
                path: 'booth',
                select: 'boothNumber floor expoId',
                populate: { path: 'expoId', select: 'title' }
            })
            .populate('exhibitor', 'email')
            .sort({ createdAt: -1 });

        var rows = requests.map(function (r) {
            var expoTitle = r.booth && r.booth.expoId ? r.booth.expoId.title : '';
            return {
                expo: expoTitle,
                hall: r.booth ? r.booth.floor : '',
                booth: r.booth ? r.booth.boothNumber : '',
                company: r.companyName,
                product: r.productName,
                exhibitorEmail: r.exhibitor ? r.exhibitor.email : '',
                status: r.status,
                requestedOn: fmt(r.createdAt)
            };
        });

        await sendWorkbook(res, 'Booth Requests', [
            { header: 'Expo', key: 'expo', width: 26 },
            { header: 'Hall', key: 'hall', width: 14 },
            { header: 'Booth', key: 'booth', width: 12 },
            { header: 'Company', key: 'company', width: 24 },
            { header: 'Product', key: 'product', width: 26 },
            { header: 'Exhibitor Email', key: 'exhibitorEmail', width: 30 },
            { header: 'Status', key: 'status', width: 14 },
            { header: 'Requested On', key: 'requestedOn', width: 16 }
        ], rows, 'booth_requests.xlsx');
    } catch (err) {
        exportError(res, 'booth requests', err);
    }
};
// GET /api/admin/exports/feedback
var exportFeedback = async function (req, res) {
    try {
        var feedbacks = await Feedback.find({}).sort({ createdAt: -1 });

        var rows = feedbacks.map(function (f) {
            return {
                name: f.name,
                email: f.email,
                rating: f.rating,
                message: f.message,
                submittedOn: fmt(f.createdAt)
            };
        });

        await sendWorkbook(res, 'Feedback', [
            { header: 'Name', key: 'name', width: 24 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Rating', key: 'rating', width: 10 },
            { header: 'Message', key: 'message', width: 60 },
            { header: 'Submitted On', key: 'submittedOn', width: 16 }
        ], rows, 'feedback.xlsx');
    } catch (err) {
        exportError(res, 'feedback', err);
    }
};

module.exports = {
    exportAttendees: exportAttendees,
    exportExhibitors: exportExhibitors,
    exportBoothRequests: exportBoothRequests,
    exportFeedback: exportFeedback
        
};