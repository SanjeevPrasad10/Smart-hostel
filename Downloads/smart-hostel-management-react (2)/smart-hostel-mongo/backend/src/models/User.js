const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // bcrypt hash
  role: { type: String, required: true, enum: ['student', 'warden', 'worker', 'electrician', 'security', 'admin'] },
  phone: { type: String, default: null },
  room_no: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
});

applyIdTransform(userSchema);

module.exports = mongoose.model('User', userSchema);
