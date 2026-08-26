const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

const alertSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true }, // Fire / Medical / Security / Other
  location: { type: String, default: null },
  message: { type: String, default: null },
  status: { type: String, default: 'active', enum: ['active', 'acknowledged', 'resolved'] },
  created_at: { type: Date, default: Date.now },
});

applyIdTransform(alertSchema);

module.exports = mongoose.model('EmergencyAlert', alertSchema);
