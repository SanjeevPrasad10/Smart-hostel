const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

const visitorSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  visitor_name: { type: String, required: true },
  visitor_phone: { type: String, default: null },
  purpose: { type: String, default: null },
  visit_date: { type: String, required: true }, // stored as YYYY-MM-DD string, matches SQL version
  status: { type: String, default: 'pending', enum: ['pending', 'approved', 'rejected', 'checked_in', 'checked_out'] },
  approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  qr_code: { type: String, default: null, index: true },
  created_at: { type: Date, default: Date.now },
});

applyIdTransform(visitorSchema);

module.exports = mongoose.model('Visitor', visitorSchema);
