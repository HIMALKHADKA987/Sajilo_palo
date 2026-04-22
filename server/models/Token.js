const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  tokenId: {
    type: String,
    required: true,
  },
  dateKey: {
    type: String, // format: YYYY-MM-DD for daily resets
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
  },
  userId: {
    type: String,
    required: false, // Transitioned to String for multi-tenant resilience
  },
  service: {
    type: String,
    required: true,
  },
  priority: {
    type: String,
    enum: ['Regular', 'VIP', 'Emergency', 'Express', 'Special'],
    default: 'Regular'
  },
  status: {
    type: String,
    enum: ['Waiting', 'Next', 'Complete', 'Missed'],
    default: 'Waiting'
  },
  orgId: {
    type: String,
    required: true,
  },
  depId: {
    type: String,
    required: true,
  },
  orgName: {
    type: String,
    default: "Organization"
  },
  depName: {
    type: String,
    default: "Department"
  },
  orgType: {
    type: String,
    default: "General"
  },
  serviceId: {
    type: String,
    default: null
  },
  counter: {
    type: String,
    default: null
  },
  servedBy: {
    type: String,
    default: null
  },
  calledAt: {
    type: Date,
    default: null
  },
  isReentry: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  initialWait: {
    type: Number,
    default: 15
  },
  issuedAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
    default: null
  },
  documents: [{
    fileName: String,
    fileUrl: String,
    fileType: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  docsVerified: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  feedback: {
    type: String,
    maxLength: 500,
    default: null
  }
});

tokenSchema.index({ orgId: 1, depId: 1, status: 1 });
tokenSchema.index({ orgId: 1, depId: 1, dateKey: 1, tokenId: 1 }, { unique: true });

module.exports = mongoose.model('Token', tokenSchema);
