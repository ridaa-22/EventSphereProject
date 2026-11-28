var User = require('../models/User');
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var crypto = require('crypto');
var sendEmail = require('../utils/sendEmail');

var OTP_MINUTES = 1;
var OTP_COOLDOWN_SECONDS = 60;
var MAX_OTP_ATTEMPTS = 3;
var MIN_PASSWORD_LENGTH = 8;
var MAX_LOGO_CHARS = 700000;
var LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
var DOC_PATTERN = /^data:application\/pdf;base64,JVBER[A-Za-z0-9+/=]+$/;
var MAX_DOC_CHARS = 2100000;
var PHONE_PATTERN = /^\+?[0-9\s-]{7,20}$/;

function generateToken(id) {
    return jwt.sign({ id: id }, process.env.JWT_SECRET, { expiresIn: '2h' });
}

function generateOtp() {
    return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

function hashOtp(otp) {
    return crypto.createHmac('sha256', process.env.OTP_SECRET).update(String(otp)).digest('hex');
}

function safeEqualHex(a, b) {
    var bufA = Buffer.from(a, 'hex');
    var bufB = Buffer.from(b, 'hex');
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// POST /api/auth/register
var registerUser = async function (req, res) {
    try {
        var name = String(req.body.name || '').trim();
        var email = String(req.body.email || '').trim().toLowerCase();
        var password = req.body.password;
        var isExhibitor = req.body.role === 'Exhibitor';

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please add all required fields' });
        }
        if (name.length > 80) {
            return res.status(400).json({ success: false, message: 'Name must be 80 characters or less' });
        }
        if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least ' + MIN_PASSWORD_LENGTH + ' characters'
            });
        }

        var company = '';
        var phone = '';
        var companyLogo = '';
        var companyDocument = '';
        var companyDocumentName = '';

        if (isExhibitor) {
            company = String(req.body.company || '').trim();
            phone = String(req.body.phone || '').trim();
            companyLogo = String(req.body.companyLogo || '');
            companyDocument = String(req.body.companyDocument || '');
            companyDocumentName = String(req.body.companyDocumentName || 'company-document.pdf').trim().slice(0, 120);

            if (!company || company.length > 120) {
                return res.status(400).json({ success: false, message: 'Company name is required (max 120 characters)' });
            }
            if (!PHONE_PATTERN.test(phone)) {
                return res.status(400).json({ success: false, message: 'Enter a valid phone number, for example +923001234567' });
            }
            if (companyLogo && (!LOGO_PATTERN.test(companyLogo) || companyLogo.length > MAX_LOGO_CHARS)) {
                return res.status(400).json({ success: false, message: 'Logo must be a PNG, JPG or WebP image under 500 KB' });
            }
            if (!companyDocument) {
                return res.status(400).json({ success: false, message: 'Company document (PDF) is required' });
            }
            if (!DOC_PATTERN.test(companyDocument) || companyDocument.length > MAX_DOC_CHARS) {
                return res.status(400).json({ success: false, message: 'Company document must be a PDF under 1.5 MB' });
            }
        }

        var userExists = await User.findOne({ email: email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists with this email' });
        }

        var hashedPassword = await bcrypt.hash(password, 10);

        var user = await User.create({
            name: name,
            email: email,
            password: hashedPassword,
            role: isExhibitor ? 'Exhibitor' : 'Attendee',
            approvalStatus: isExhibitor ? 'pending' : 'approved',
            company: company,
            phone: phone,
            companyLogo: companyLogo,
            companyDocument: companyDocument,
            companyDocumentName: companyDocumentName
        });

        var message = isExhibitor
            ? 'Hi ' + user.name + ', we have received your exhibitor registration. Our team will review it, and you will get an email once it is approved.'
            : 'Hi ' + user.name + ', your registration was successful. Welcome to EventSphere!';

        Promise.resolve().then(function () {
            return sendEmail({
                email: user.email,
                subject: isExhibitor ? 'EventSphere: Exhibitor Application Received' : 'EventSphere: Registration Successful',
                message: message,
                html: '<p>' + escapeHtml(message) + '</p>'
            });
        }).catch(function (err) {
            console.error('Registration email failed: ' + err.message);
        });

        if (isExhibitor) {
            return res.status(201).json({
                success: true,
                pending: true,
                message: 'Your application is pending admin approval.',
                name: user.name,
                email: user.email,
                role: user.role
            });
        }

        res.status(201).json({
            success: true,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
        });
    } catch (error) {
        console.error('registerUser failed:', error);
        res.status(500).json({ success: false, message: 'Registration failed' });
    }
};


// POST /api/auth/login
var loginUser = async function (req, res) {
    try {
        var email = String(req.body.email || '').trim().toLowerCase();
        var password = req.body.password;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        var user = await User.findOne({ email: email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (user.role === 'Exhibitor' && user.approvalStatus === 'pending') {
            return res.status(403).json({ success: false, message: 'Your exhibitor application is pending admin approval.' });
        }

        if (user.role === 'Exhibitor' && user.approvalStatus === 'rejected') {
            return res.status(403).json({ success: false, message: 'Your exhibitor application was not approved. Please contact the organizer.' });
        }

        res.json({
            success: true,
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Login failed' });
    }
};

// POST /api/auth/forgot-password  Body: { email }
var forgotPassword = async function (req, res) {
    var genericMessage = 'If an account exists for this email, a verification code has been sent.';
    try {
        var email = String(req.body.email || '').trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        var user = await User.findOne({ email: email }).select('+resetOtpSentAt');

        if (user) {
            var now = Date.now();
            var lastSent = user.resetOtpSentAt ? new Date(user.resetOtpSentAt).getTime() : 0;
            var onCooldown = now - lastSent < OTP_COOLDOWN_SECONDS * 1000;

            if (!onCooldown) {
                var otp = generateOtp();

                user.resetOtpHash = hashOtp(otp);
                user.resetOtpExpires = new Date(now + OTP_MINUTES * 60 * 1000);
                user.resetOtpAttempts = 0;
                user.resetOtpSentAt = new Date(now);
                await user.save({ validateBeforeSave: false });

                Promise.resolve().then(function () {
                    return sendEmail({
                        email: user.email,
                        subject: 'EventSphere: Your password reset code',
                        message: 'Your password reset code is ' + otp + '. It expires in ' + OTP_MINUTES + ' minute. Do not share it with anyone.',
                        html: '<p>Hi ' + escapeHtml(user.name) + ',</p>' +
                            '<p>Your password reset code is:</p>' +
                            '<h2 style="letter-spacing:6px">' + otp + '</h2>' +
                            '<p>This code expires in ' + OTP_MINUTES + ' minute. Do not share it with anyone.</p>' +
                            '<p>If you did not request this, you can ignore this email. Your password will not change.</p>'
                    });
                }).catch(function (err) {
                    console.error('OTP email failed: ' + err.message);
                });
            }
        }

        res.json({ success: true, message: genericMessage });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not process request' });
    }
};

// POST /api/auth/reset-password  Body: { email, otp, newPassword }
var resetPassword = async function (req, res) {
    var invalidMessage = 'Invalid or expired code. Please request a new one.';
    try {
        var email = String(req.body.email || '').trim().toLowerCase();
        var otp = String(req.body.otp || '').trim();
        var newPassword = req.body.newPassword;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({ success: false, message: 'Email, code and new password are required' });
        }
        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({ success: false, message: invalidMessage });
        }
        if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least ' + MIN_PASSWORD_LENGTH + ' characters'
            });
        }

        var user = await User.findOne({ email: email }).select('+resetOtpHash +resetOtpExpires +resetOtpAttempts');

        if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) {
            return res.status(400).json({ success: false, message: invalidMessage });
        }

        if ((user.resetOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
            return res.status(429).json({ success: false, message: 'Too many wrong attempts. Please request a new code.' });
        }

        if (!safeEqualHex(hashOtp(otp), user.resetOtpHash)) {
            user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
            await user.save({ validateBeforeSave: false });
            return res.status(400).json({ success: false, message: invalidMessage });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.resetOtpHash = undefined;
        user.resetOtpExpires = undefined;
        user.resetOtpAttempts = undefined;
        await user.save();

        res.json({ success: true, message: 'Password updated successfully. You can now sign in.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not reset password' });
    }
};

module.exports = {
    registerUser: registerUser,
    loginUser: loginUser,
    forgotPassword: forgotPassword,
    resetPassword: resetPassword
};