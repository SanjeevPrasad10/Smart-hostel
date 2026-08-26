const mongoose = require('mongoose');
const { applyIdTransform } = require('./modelHelpers');

// NoSQL modeling note (good interview talking point): in the SQL version
// this was two tables -- complaints, and a separate complaint_updates
// table joined by foreign key -- because relational DBs are cheap to
// query across tables but the join has a real cost. In MongoDB, since a
// complaint's status timeline is always read together with the complaint
// itself (nobody queries "give me all updates across all complaints"),
// we embed the timeline as a subdocument array instead. This is the classic
// "embed vs reference" decision in MongoDB schema design: embed when data
// is always accessed together and won't grow unbounded; reference (like we
// do for student_id -> User) when it's a many-to-many or independently
// queried relationship.
const updateSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: null },
    updated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    created_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true },
  category: { type: String, default: null },
  priority: { type: String, default: null },
  assigned_role: { type: String, default: null },
  assigned_to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, default: 'open', enum: ['open', 'in_progress', 'resolved', 'rejected'] },
  ai_reasoning: { type: String, default: null },
  ai_source: { type: String, default: null }, // 'llm' or 'rule_based'
  updates: { type: [updateSchema], default: [] }, // embedded status timeline
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

applyIdTransform(complaintSchema);

module.exports = mongoose.model('Complaint', complaintSchema);
