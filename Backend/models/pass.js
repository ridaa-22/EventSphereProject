var mongoose = require('mongoose');

var passSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', default: null },
    attendeeName: { type: String, required: true },
    email: { type: String, required: true },
    expoTitle: { type: String, default: '' },
    passId: { type: String, required: true, unique: true },
    status: { type: String, enum: ['Active', 'Used', 'Cancelled'], default: 'Active' }
}, { timestamps: true });

passSchema.index({ user: 1, expo: 1 }, { unique: true });

module.exports = mongoose.models.Pass || mongoose.model('Pass', passSchema);