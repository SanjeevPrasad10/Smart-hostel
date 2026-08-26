const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

// This collection replaces what used to be hardcoded constants in
// routes/laundry.js (MACHINES = 3, SLOTS = [...]). Instead of a code
// change + redeploy to add a 4th machine or a new time slot, the warden
// can now edit this through the UI and it's read fresh on every request.
// It's a singleton pattern -- there's only ever one document, found by a
// fixed `key` field, which is a common lightweight way to store
// app-wide settings in MongoDB without a dedicated settings service.
const configSchema = new mongoose.Schema({
  key: { type: String, default: 'laundry', unique: true },
  machines: { type: Number, default: 3 },
  slots: { type: [String], default: ['07:00-08:00', '08:00-09:00', '17:00-18:00', '18:00-19:00', '19:00-20:00', '20:00-21:00'] },
  weekly_limit_per_student: { type: Number, default: 2 },
});

applyIdTransform(configSchema);

const HostelConfig = mongoose.model('HostelConfig', configSchema);

// Helper used by routes: fetch the laundry config, creating sane defaults
// on first run so the app works immediately after a fresh seed.
async function getLaundryConfig() {
  let config = await HostelConfig.findOne({ key: 'laundry' });
  if (!config) config = await HostelConfig.create({ key: 'laundry' });
  return config;
}

module.exports = { HostelConfig, getLaundryConfig };
