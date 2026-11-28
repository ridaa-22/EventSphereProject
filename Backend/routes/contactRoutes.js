var express = require('express');
var jwt = require('jsonwebtoken');
var router = express.Router();
var ContactMessage = require('../models/ContactMessage');
var User = require('../models/User');

var EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

// Agar token ho to user ka role aur id lo, warna Guest
async function optionalUser(req) {
    var header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return null;
    try {
        var decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
        return await User.findById(decoded.id).select('role');
    } catch (e) {
        return null;
    }
}

// POST /api/contact  (public, login optional)
router.post('/', async function (req, res) {
    try {
        var name = String(req.body.name || '').trim();
        var email = String(req.body.email || '').trim().toLowerCase();
        var subject = String(req.body.subject || '').trim();
        var message = String(req.body.message || '').trim();

        if (!name || !email || !message) {
            return res.status(400).json({ success: false, message: 'Name, email and message are required' });
        }
        if (name.length > 80) {
            return res.status(400).json({ success: false, message: 'Name must be 80 characters or less' });
        }
        if (!EMAIL_PATTERN.test(email) || /\.\./.test(email)) {
            return res.status(400).json({ success: false, message: 'Enter a valid email address' });
        }
        if (message.length > 1000) {
            return res.status(400).json({ success: false, message: 'Message must be 1000 characters or less' });
        }

        var user = await optionalUser(req);

        await ContactMessage.create({
            name: name,
            email: email,
            subject: subject,
            message: message,
            role: user ? user.role : 'Guest',
            sender: user ? user._id : null
        });

        res.status(201).json({ success: true, message: 'Thanks for reaching out. We will get back to you soon.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not send your message. Please try again.' });
    }
});

// GET /api/contact  (sirf admin, role filter ke saath)
// Query: ?role=All|Guest|Attendee|Exhibitor
var { protect, admin } = require('../middleware/authMiddleware');

router.get('/', protect, admin, async function (req, res) {
    try {
        var filter = {};
        var role = req.query.role;
        if (role && role !== 'All') filter.role = role;

        var messages = await ContactMessage.find(filter).sort({ createdAt: -1 });
        res.json({ success: true, messages: messages });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not fetch messages' });
    }
});

// PUT /api/contact/:id/read  (sirf admin)
router.put('/:id/read', protect, admin, async function (req, res) {
    try {
        await ContactMessage.updateOne({ _id: req.params.id }, { isRead: true });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Could not update message' });
    }
});

module.exports = router;