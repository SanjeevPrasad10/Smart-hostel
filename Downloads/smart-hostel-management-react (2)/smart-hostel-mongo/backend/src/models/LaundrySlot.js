const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

const laundrySchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  slot_date: { type: String, required: true }, // YYYY-MM-DD
  slot_time: { type: String, required: true }, // e.g. '07:00-08:00'
  machine_no: { type: Number, required: true },
  status: { type: String, default: 'booked', enum: ['booked', 'completed', 'cancelled'] },
  created_at: { type: Date, default: Date.now },
});

// Same uniqueness rule as the SQL UNIQUE(slot_date, slot_time, machine_no)
// constraint -- MongoDB compound indexes work the same way as SQL ones.
laundrySchema.index({ slot_date: 1, slot_time: 1, machine_no: 1 }, { unique: true });

applyIdTransform(laundrySchema);

module.exports = mongoose.model('LaundrySlot', laundrySchema);
