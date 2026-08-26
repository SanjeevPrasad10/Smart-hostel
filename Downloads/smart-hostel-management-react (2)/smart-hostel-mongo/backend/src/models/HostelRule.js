const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

// Knowledge base the Hostel AI Assistant retrieves answers from -- the
// "data" half of the mini RAG pipeline.
const ruleSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  content: { type: String, required: true },
});

applyIdTransform(ruleSchema);

module.exports = mongoose.model('HostelRule', ruleSchema);
