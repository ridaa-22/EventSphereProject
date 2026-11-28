var mongoose = require('mongoose');

var boothRequestSchema = new mongoose.Schema({
    booth: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth', required: true },
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', index: true },
    exhibitor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true, trim: true },
    companyLogo: { type: String, default: '' },
    productName: { type: String, required: true, trim: true },
    productDetails: { type: String, default: '' },
    status: {
        type: String,
        enum: ['requested', 'waitlisted', 'offered', 'approved', 'rejected', 'declined', 'expired', 'cancelled'],
        default: 'requested'
    },
    offerExpiresAt: { type: Date, default: null },
    cancelledBy: { type: String, enum: ['', 'exhibitor', 'admin'], default: '' },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

boothRequestSchema.index(
    { booth: 1, exhibitor: 1 },
    { unique: true, partialFilterExpression: { isActive: true } }
);

module.exports = mongoose.models.BoothRequest || mongoose.model('BoothRequest', boothRequestSchema);