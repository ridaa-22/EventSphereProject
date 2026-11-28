var mongoose = require('mongoose');

var boothSchema = new mongoose.Schema({
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    floor: { type: String, required: true, trim: true },
    series: { type: String, required: true, trim: true, uppercase: true },
    boothNumber: { type: String, required: true, trim: true },
    zone: { type: String, trim: true, default: 'Main Expo Hall' },
    category: { type: String, enum: ['Platinum', 'Gold', 'Standard'], default: 'Standard' },
    dimensions: { type: String, default: '3x2m Standard' },
    specs: { type: String, default: '' },
    price: { type: Number, default: 0, min: 0 },
    position: {
        row: { type: Number, default: 0 },
        col: { type: Number, default: 0 }
    },
    status: { type: String, enum: ['Available', 'Booked', 'Maintenance'], default: 'Available' },
    exhibitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    exhibitorName: { type: String, default: '' },
    companyLogo: { type: String, default: '' },
    productName: { type: String, default: '', trim: true },
    productDetails: { type: String, default: '' },
    productImage: { type: String, default: '' }
}, { timestamps: true });

boothSchema.index({ expoId: 1, floor: 1, boothNumber: 1 }, { unique: true });
boothSchema.index({ expoId: 1, floor: 1, 'position.row': 1, 'position.col': 1 });

module.exports = mongoose.model('Booth', boothSchema);