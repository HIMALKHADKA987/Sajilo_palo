const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  orgId: { type: String, required: true, unique: true },
  type: { type: String, required: true, enum: ['Bank', 'Hospital', 'Govt Office'] },
  name: { type: String, required: true },
  branch: { type: String, required: true },
  district: { type: String, required: true },
  image: { type: String, default: '' },
  wait: {
    label: { type: String, default: 'Low' },
    time: { type: String, default: '5-10 min' },
    level: { type: String, default: 'Low' }
  },
  stats: {
    distanceKm: { type: Number, default: 0 },
    closesAt: { type: String, default: '5:00 PM' },
    capacity: { type: Number, default: 50 }
  }
}, { timestamps: true });

module.exports = mongoose.model('Organization', organizationSchema);
