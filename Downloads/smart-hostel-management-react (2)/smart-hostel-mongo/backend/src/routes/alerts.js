const express = require('express');
const EmergencyAlert = require('../models/EmergencyAlert');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// STUDENT: trigger an emergency alert -> instantly pushed to warden + security via socket.io
router.post('/', authorize('student'), async (req, res) => {
  try {
    const { type, location, message } = req.body;
    if (!type) return res.status(400).json({ error: 'Alert type is required (Fire/Medical/Security/Other)' });

    const alert = await EmergencyAlert.create({
      student_id: req.user.id,
      type,
      location: location || req.user.room_no || null,
      message: message || null,
      status: 'active',
    });

    // Attach student_name/room_no manually (equivalent to the SQL JOIN we
    // used to do) since the frontend expects these flat fields.
    const payload = {
      ...alert.toJSON(),
      student_name: req.user.name,
      room_no: req.user.room_no,
    };

    req.app.get('io').emit('emergency:broadcast', payload); // warden + security dashboards listen for this
    res.status(201).json(payload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to raise alert' });
  }
});

router.get('/', authorize('warden', 'security', 'admin'), async (req, res) => {
  try {
    const rows = await EmergencyAlert.find().populate('student_id', 'name room_no').sort({ created_at: -1 });
    const shaped = rows.map(a => ({
      ...a.toJSON(),
      student_name: a.student_id?.name,
      room_no: a.student_id?.room_no,
    }));
    res.json(shaped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

router.patch('/:id/status', authorize('warden', 'security', 'admin'), async (req, res) => {
  try {
    const { status } = req.body; // acknowledged / resolved
    if (!['acknowledged', 'resolved'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const alert = await EmergencyAlert.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!alert) return res.status(404).json({ error: 'Alert not found' });

    req.app.get('io').emit('emergency:update', alert);
    res.json(alert);
  } catch (err) {
    res.status(400).json({ error: 'Invalid alert id' });
  }
});

module.exports = router;
