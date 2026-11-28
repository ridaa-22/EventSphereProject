var mongoose = require('mongoose');
var Message = require('../models/Message');
var User = require('../models/User');

var MAX_BODY = 1000;
var THREAD_LIMIT = 200;

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

function isId(value) {
    return !!value && mongoose.Types.ObjectId.isValid(value);
}

// Sirf approved exhibitors chat ke liye available hain
function approvedExhibitor(extra) {
    return Object.assign({ role: 'Exhibitor', approvalStatus: 'approved' }, extra || {});
}

// GET /api/messages/directory
var getDirectory = async function (req, res) {
    try {
        var users = await User.find(approvedExhibitor({ _id: { $ne: req.user._id } }))
            .select('name company +companyLogo')
            .sort({ company: 1, name: 1 });
        res.json({ success: true, users: users });
    } catch (error) {
        fail(res, 500, 'Could not load directory');
    }
};

// GET /api/messages/unread  -> { counts: { senderId: count } }
var getUnread = async function (req, res) {
    try {
        var rows = await Message.aggregate([
            { $match: { receiver: req.user._id, isRead: false } },
            { $group: { _id: '$sender', count: { $sum: 1 } } }
        ]);
        var counts = {};
        rows.forEach(function (r) {
            counts[String(r._id)] = r.count;
        });
        res.json({ success: true, counts: counts });
    } catch (error) {
        fail(res, 500, 'Could not fetch unread messages');
    }
};

// GET /api/messages/with/:userId  (chat history)
var getThread = async function (req, res) {
    try {
        var otherId = req.params.userId;
        if (!isId(otherId)) return fail(res, 400, 'Invalid user ID');
        if (String(otherId) === String(req.user._id)) return fail(res, 400, 'Invalid user');

        var other = await User.findOne(approvedExhibitor({ _id: otherId })).select('name company +companyLogo');
        if (!other) return fail(res, 404, 'Exhibitor not found');

        var me = req.user._id;
        var msgs = await Message.find({
            $or: [
                { sender: me, receiver: other._id },
                { sender: other._id, receiver: me }
            ]
        })
            .sort({ createdAt: -1 })
            .limit(THREAD_LIMIT)
            .select('sender body createdAt');
        msgs.reverse();

        res.json({
            success: true,
            user: other,
            messages: msgs.map(function (m) {
                return {
                    _id: m._id,
                    mine: String(m.sender) === String(me),
                    body: m.body,
                    createdAt: m.createdAt
                };
            })
        });
    } catch (error) {
        fail(res, 500, 'Could not load messages');
    }
};

// POST /api/messages  Body: { receiverId, body }
var sendMessage = async function (req, res) {
    try {
        var receiverId = req.body.receiverId;
        var body = String(req.body.body || '').replace(/\r\n/g, '\n').trim();

        if (!isId(receiverId)) return fail(res, 400, 'Receiver is required');
        if (String(receiverId) === String(req.user._id)) return fail(res, 400, 'You cannot message yourself');
        if (!body) return fail(res, 400, 'Message cannot be empty');
        if (body.length > MAX_BODY) return fail(res, 400, 'Message must be 1000 characters or less');

        var receiver = await User.findOne(approvedExhibitor({ _id: receiverId })).select('_id');
        if (!receiver) return fail(res, 404, 'Exhibitor not found');

        var msg = await Message.create({
            sender: req.user._id,
            receiver: receiver._id,
            body: body
        });

        res.status(201).json({
            success: true,
            message: { _id: msg._id, mine: true, body: msg.body, createdAt: msg.createdAt }
        });
    } catch (error) {
        fail(res, 500, 'Could not send message');
    }
};

// POST /api/messages/read  Body: { senderId }
var markRead = async function (req, res) {
    try {
        var senderId = req.body.senderId;
        if (!isId(senderId)) return fail(res, 400, 'senderId is required');

        await Message.updateMany(
            { sender: senderId, receiver: req.user._id, isRead: false },
            { isRead: true }
        );
        res.json({ success: true });
    } catch (error) {
        fail(res, 500, 'Could not mark messages as read');
    }
};

module.exports = {
    getDirectory: getDirectory,
    getUnread: getUnread,
    getThread: getThread,
    sendMessage: sendMessage,
    markRead: markRead
};