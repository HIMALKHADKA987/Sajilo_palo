const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['User', 'Staff', 'Admin'], default: 'User' },
  bio: { type: String, default: "" },
  avatarUrl: { type: String, default: "" },
  isVerified: { type: Boolean, default: false },
  verificationOTP: { type: String },
  otpExpires: { type: Date },
  orgId: { type: String }, // For Staff
  depId: { type: String }, // For Staff
  lastAssignedCounter: {
    type: String,
    default: "1"
  },

  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);