const express = require('express');
const Visitor = require('../models/Visitor');
const { authenticate, authorize } = require('../middleware/auth');
const { generateVisitorQR } = require('../utils/qr');

const router = express.Router();
router.use(authenticate);

// STUDENT: request a visitor entry (no QR yet -- issued only after warden approval)
router.post('/', authorize('student'), async (req, res) => {
  try {
    const { visitor_name, visitor_phone, purpose, visit_date } = req.body;
    if (!visitor_name || !visit_date) return res.status(400).json({ error: 'visitor_name and visit_date are required' });

    const visitor = await Visitor.create({
      student_id: req.user.id,
      visitor_name,
      visitor_phone,
      purpose,
      visit_date,
      status: 'pending',
    });

    req.app.get('io').emit('visitor:new', visitor); // notify warden dashboard
    res.status(201).json(visitor);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to request visitor approval' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { role, id } = req.user;
    if (role === 'student') {
      const rows = await Visitor.find({ student_id: id }).sort({ created_at: -1 });
      return res.json(rows);
    }
    const rows = await Visitor.find().populate('student_id', 'name room_no').sort({ created_at: -1 });
    const shaped = rows.map(v => ({ ...v.toJSON(), student_name: v.student_id?.name, room_no: v.student_id?.room_no }));
    res.json(shaped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch visitors' });
  }
});

// WARDEN: approve -> generates the QR pass. reject -> no QR.
router.patch('/:id/decision', authorize('warden', 'admin'), async (req, res) => {
  try {
    const { decision } = req.body; // 'approved' | 'rejected'
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Invalid decision' });

    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) return res.status(404).json({ error: 'Visitor request not found' });

    let qrDataUrl = null;
    if (decision === 'approved') {
      const { token, dataUrl } = await generateVisitorQR(visitor.id);
      visitor.qr_code = token;
      qrDataUrl = dataUrl;
    }
    visitor.status = decision;
    visitor.approved_by = req.user.id;
    await visitor.save();

    req.app.get('io').emit('visitor:update', visitor);
    res.json({ visitor, qr_image: qrDataUrl });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid visitor id' });
  }
});

// SECURITY: scan the QR token at the gate to check the visitor in.
router.post('/scan', authorize('security', 'admin'), async (req, res) => {
  try {
    const { token } = req.body;
    const visitor = await Visitor.findOne({ qr_code: token });
    if (!visitor) return res.status(404).json({ error: 'Invalid QR / visitor not found' });
    if (visitor.status !== 'approved') return res.status(400).json({ error: `Cannot check in: visitor status is '${visitor.status}'` });

    visitor.status = 'checked_in';
    await visitor.save();

    req.app.get('io').emit('visitor:update', visitor);
    res.json({ message: 'Visitor checked in successfully', visitor });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Scan failed' });
  }
});

module.exports = router;
