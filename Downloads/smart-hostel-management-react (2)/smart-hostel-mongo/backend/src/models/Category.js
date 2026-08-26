const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

// This collection replaces what used to be hardcoded constants in
// aiService.js (CATEGORIES array + ROLE_BY_CATEGORY map). Both the LLM
// prompt and the rule-based fallback now read the live list of categories
// from the database, so an admin can add "Internet Outage" or "Ragging"
// as a new category -- with its own keywords and which staff role it
// routes to -- entirely through the UI, with zero code changes.
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  assigned_role: { type: String, required: true, enum: ['electrician', 'worker', 'security', 'warden'] },
  // keywords used by the rule-based fallback classifier when there's no LLM API key
  keywords: { type: [String], default: [] },
});

applyIdTransform(categorySchema);

module.exports = mongoose.model('Category', categorySchema);
