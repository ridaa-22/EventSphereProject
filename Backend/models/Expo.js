var mongoose = require('mongoose');

var sessionSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    speaker: { type: String, trim: true, default: '' },
    timeSlot: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' }
}, { _id: true });

var expoSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    theme: { type: String, trim: true, default: '' },
    description: { type: String, default: '' },
    location: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isPublished: { type: Boolean, default: false },
    sessions: { type: [sessionSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Expo', expoSchema);