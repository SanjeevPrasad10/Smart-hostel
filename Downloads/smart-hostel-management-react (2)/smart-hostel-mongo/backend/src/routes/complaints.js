const express = require('express');
const Complaint = require('../models/Complaint');
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');
const { classifyComplaint } = require('../services/aiService');

const router = express.Router();
router.use(authenticate);

// STUDENT: raise a new complaint -> AI classifies it immediately.
router.post('/', authorize('student'), async (req, res) => {
  try {
    const { description } = req.body;
    if (!description || description.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a meaningful description' });
    }

    const categories = await Category.find();
    const ai = await classifyComplaint(description, categories);

    const complaint = await Complaint.create({
      student_id: req.user.id,
      description,
      category: ai.category,
      priority: ai.priority,
      assigned_role: ai.assigned_role,
      status: 'open',
      ai_reasoning: ai.reasoning,
      ai_source: ai.source,
      updates: [{ status: 'open', note: 'Complaint raised and auto-classified by AI', updated_by: req.user.id }],
    });

    // Real-time push: staff dashboards update instantly without polling.
    const io = req.app.get('io');
    io.emit('complaint:new', complaint);
    if (ai.priority === 'Critical') {
      io.emit('emergency:broadcast', {
        type: 'Critical Complaint',
        message: `CRITICAL: ${description}`,
        room: req.user.room_no,
        complaint_id: complaint.id,
      });
    }

    res.status(201).json({ complaint, ai });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to raise complaint' });
  }
});

// List complaints -- students see their own, staff see complaints assigned to their role.
router.get('/', async (req, res) => {
  try {
    const { role, id } = req.user;
    let query = {};
    if (role === 'student') query = { student_id: id };
    else if (!['warden', 'admin'].includes(role)) query = { assigned_role: role };
    // warden/admin see everything -> query stays {}

    const rows = await Complaint.find(query).sort({ created_at: -1 });
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

// Live status timeline for one complaint (embedded subdocument array)
router.get('/:id/timeline', async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
    res.json(complaint.updates);
  } catch (err) {
    res.status(400).json({ error: 'Invalid complaint id' });
  }
});

// Staff / warden updates status (e.g. in_progress, resolved)
router.patch('/:id/status', authorize('worker', 'electrician', 'security', 'warden', 'admin'), async (req, res) => {
  try {
    const { status, note } = req.body;
    const allowed = ['open', 'in_progress', 'resolved', 'rejected'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    complaint.status = status;
    complaint.updated_at = new Date();
    complaint.updates.push({ status, note: note || null, updated_by: req.user.id });
    await complaint.save();

    const io = req.app.get('io');
    io.emit('complaint:update', complaint);

    res.json(complaint);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid complaint id' });
  }
});

module.exports = router;
