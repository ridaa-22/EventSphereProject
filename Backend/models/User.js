const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['Admin', 'Exhibitor', 'Attendee'],
    default: 'Attendee'
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'
  },
  company: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  companyLogo: { type: String, default: '', select: false },
  companyDocument: { type: String, default: '', select: false },
  companyDocumentName: { type: String, default: '' },
  productName: { type: String, trim: true, default: '' },
  productDetails: { type: String, trim: true, default: '' },

  resetOtpHash: { type: String, select: false },
  resetOtpExpires: { type: Date, select: false },
  resetOtpAttempts: { type: Number, default: 0, select: false },
  resetOtpSentAt: { type: Date, select: false }
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);