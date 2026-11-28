var User = require('../models/User');

var LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
var DOC_PATTERN = /^data:application\/pdf;base64,JVBER[A-Za-z0-9+/=]+$/;
var MAX_LOGO_CHARS = 700000;
var MAX_DOC_CHARS = 2100000;
var PHONE_PATTERN = /^\+?[0-9\s-]{7,20}$/;

var PROFILE_FIELDS = 'name email role company phone productName productDetails companyDocumentName +companyLogo';

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

// GET /api/profile
var getProfile = async function (req, res) {
    try {
        var me = await User.findById(req.user._id).select(PROFILE_FIELDS);
        res.json({ success: true, profile: me });
    } catch (error) {
        fail(res, 500, 'Could not fetch profile');
    }
};

// GET /api/profile/document  (sirf exhibitor ka apna PDF)
var getDocument = async function (req, res) {
    try {
        if (req.user.role !== 'Exhibitor') return fail(res, 403, 'Only exhibitors have a company document');

        var me = await User.findById(req.user._id).select('+companyDocument companyDocumentName');
        if (!me || !me.companyDocument) return fail(res, 404, 'No company document uploaded');

        res.json({
            success: true,
            name: me.companyDocumentName || 'company-document.pdf',
            data: me.companyDocument
        });
    } catch (error) {
        fail(res, 500, 'Could not fetch document');
    }
};

// PUT /api/profile
var updateProfile = async function (req, res) {
    try {
        if (req.user.role !== 'Exhibitor') return fail(res, 403, 'Only exhibitors can edit the company profile');

        var body = req.body || {};
        var updates = {};

        if (body.company !== undefined) {
            var company = String(body.company).trim();
            if (!company || company.length > 120) return fail(res, 400, 'Company name is required (max 120 characters)');
            updates.company = company;
        }

        if (body.phone !== undefined) {
            var phone = String(body.phone).trim();
            if (!PHONE_PATTERN.test(phone)) return fail(res, 400, 'Enter a valid phone number, for example +923001234567');
            updates.phone = phone;
        }

        if (body.productName !== undefined) {
            var productName = String(body.productName).trim();
            if (productName.length > 120) return fail(res, 400, 'Product name must be 120 characters or less');
            updates.productName = productName;
        }

        if (body.productDetails !== undefined) {
            var productDetails = String(body.productDetails).trim();
            if (productDetails.length > 1000) return fail(res, 400, 'Product details must be 1000 characters or less');
            updates.productDetails = productDetails;
        }

        if (body.companyLogo !== undefined) {
            var logo = String(body.companyLogo || '');
            if (logo && (!LOGO_PATTERN.test(logo) || logo.length > MAX_LOGO_CHARS)) {
                return fail(res, 400, 'Logo must be a PNG, JPG or WebP image under 500 KB');
            }
            updates.companyLogo = logo;
        }

        if (body.companyDocument) {
            var doc = String(body.companyDocument);
            if (!DOC_PATTERN.test(doc) || doc.length > MAX_DOC_CHARS) {
                return fail(res, 400, 'Company document must be a PDF under 1.5 MB');
            }
            updates.companyDocument = doc;
            updates.companyDocumentName = String(body.companyDocumentName || 'company-document.pdf').trim().slice(0, 120);
        }

        await User.findByIdAndUpdate(req.user._id, updates, { runValidators: true });
        var me = await User.findById(req.user._id).select(PROFILE_FIELDS);

        res.json({ success: true, message: 'Profile saved', profile: me });
    } catch (error) {
        fail(res, 500, 'Could not update profile');
    }
};

module.exports = {
    getProfile: getProfile,
    getDocument: getDocument,
    updateProfile: updateProfile
};