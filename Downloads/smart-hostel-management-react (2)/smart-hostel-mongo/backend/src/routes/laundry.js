const express = require('express');
const LaundrySlot = require('../models/LaundrySlot');
const { getLaundryConfig, HostelConfig } = require('../models/HostelConfig');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// View available/booked slots for a given date -- machine count and slot
// times now come from the database (HostelConfig), not hardcoded constants.
// A warden/admin can add a 4th machine or a new time window through the
// UI and every student sees it immediately, no code change or redeploy.
router.get('/availability', async (req, res) => {
  try {
    const date = req.query.date;
    if (!date) return res.status(400).json({ error: 'date query param (YYYY-MM-DD) is required' });

    const config = await getLaundryConfig();
    const booked = await LaundrySlot.find({ slot_date: date, status: 'booked' }, 'slot_time machine_no');
    const bookedSet = new Set(booked.map(b => `${b.slot_time}|${b.machine_no}`));

    const availability = [];
    for (const slot of config.slots) {
      for (let m = 1; m <= config.machines; m++) {
        availability.push({ slot_time: slot, machine_no: m, available: !bookedSet.has(`${slot}|${m}`) });
      }
    }
    res.json({ date, availability, machines: config.machines, slots: config.slots });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

router.post('/', authorize('student'), async (req, res) => {
  try {
    const { slot_date, slot_time, machine_no } = req.body;
    if (!slot_date || !slot_time || !machine_no) return res.status(400).json({ error: 'slot_date, slot_time, machine_no are required' });

    const config = await getLaundryConfig();

    const weekAgo = new Date(slot_date);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentCount = await LaundrySlot.countDocuments({
      student_id: req.user.id,
      status: 'booked',
      slot_date: { $gte: weekAgo.toISOString().slice(0, 10) },
    });
    if (recentCount >= config.weekly_limit_per_student) {
      return res.status(400).json({ error: `Weekly laundry slot limit (${config.weekly_limit_per_student}) reached` });
    }

    const booking = await LaundrySlot.create({ student_id: req.user.id, slot_date, slot_time, machine_no, status: 'booked' });
    res.status(201).json(booking);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Slot already booked' }); // Mongo duplicate-key error
    console.error(err);
    res.status(500).json({ error: 'Booking failed' });
  }
});

router.get('/my', authorize('student'), async (req, res) => {
  try {
    const rows = await LaundrySlot.find({ student_id: req.user.id }).sort({ slot_date: -1 });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

router.patch('/:id/cancel', authorize('student'), async (req, res) => {
  try {
    const row = await LaundrySlot.findOne({ _id: req.params.id, student_id: req.user.id });
    if (!row) return res.status(404).json({ error: 'Booking not found' });
    row.status = 'cancelled';
    await row.save();
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    res.status(400).json({ error: 'Invalid booking id' });
  }
});

// ADMIN/WARDEN: view + update the laundry config (machine count, slot times, weekly limit)
router.get('/config', authorize('warden', 'admin'), async (req, res) => {
  const config = await getLaundryConfig();
  res.json(config);
});

router.put('/config', authorize('warden', 'admin'), async (req, res) => {
  try {
    const { machines, slots, weekly_limit_per_student } = req.body;
    const update = {};
    if (machines !== undefined) update.machines = machines;
    if (Array.isArray(slots)) update.slots = slots;
    if (weekly_limit_per_student !== undefined) update.weekly_limit_per_student = weekly_limit_per_student;

    const config = await HostelConfig.findOneAndUpdate({ key: 'laundry' }, update, { new: true, upsert: true });
    res.json(config);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update laundry config' });
  }
});

module.exports = router;
