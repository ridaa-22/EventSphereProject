var mongoose = require('mongoose');
var Feedback = require('../models/Feedback');

var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

// POST /api/feedback  (sirf logged-in Attendee)
var createFeedback = async function (req, res) {
    try {
        var name = String(req.body.name || '').trim();
        var email = String(req.body.email || '').trim().toLowerCase();
        var message = String(req.body.message || '').trim();
        var rating = Number(req.body.rating);

        if (name.length < 3 || name.length > 80) return fail(res, 400, 'Name must be between 3 and 80 characters');
        if (!EMAIL_PATTERN.test(email)) return fail(res, 400, 'Enter a valid email address');
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(res, 400, 'Rating must be between 1 and 5');
        if (message.length < 10 || message.length > 1000) return fail(res, 400, 'Feedback must be between 10 and 1000 characters');

        var feedback = await Feedback.create({
            user: req.user._id,
            name: name,
            email: email,
            rating: rating,
            message: message
        });

        res.status(201).json({ success: true, message: 'Thank you! Your feedback has been submitted.', feedback: feedback });
    } catch (error) {
        fail(res, 500, 'Feedback submit nahi ho saka');
    }
};

// GET /api/feedback  (admin)
var listFeedbacks = async function (req, res) {
    try {
        var feedbacks = await Feedback.find({}).sort({ createdAt: -1 });
        res.json({ success: true, count: feedbacks.length, feedbacks: feedbacks });
    } catch (error) {
        fail(res, 500, 'Could not fetch feedback');
    }
};

// DELETE /api/feedback/:id  (admin)
var deleteFeedback = async function (req, res) {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, 'Invalid feedback ID');

        var result = await Feedback.deleteOne({ _id: req.params.id });
        if (result.deletedCount === 0) return fail(res, 404, 'Feedback not found');

        res.json({ success: true, message: 'Feedback deleted' });
    } catch (error) {
        fail(res, 500, 'Could not delete feedback');
    }
};

module.exports = {
    createFeedback: createFeedback,
    listFeedbacks: listFeedbacks,
    deleteFeedback: deleteFeedback
};