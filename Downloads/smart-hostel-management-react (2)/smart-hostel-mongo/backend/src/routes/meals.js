const express = require('express');
const { Meal, MealAttendance } = require('../models/Meal');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// Get today's (or given date's) menu
router.get('/menu', async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const rows = await Meal.find({ meal_date: date });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch menu' });
  }
});

// ADMIN/WARDEN: set menu for a date (upsert, same as SQL's ON CONFLICT DO UPDATE)
router.post('/menu', authorize('warden', 'admin'), async (req, res) => {
  try {
    const { meal_date, meal_type, menu } = req.body;
    if (!meal_date || !meal_type) return res.status(400).json({ error: 'meal_date and meal_type required' });

    const row = await Meal.findOneAndUpdate(
      { meal_date, meal_type },
      { meal_date, meal_type, menu: menu || '' },
      { upsert: true, new: true }
    );
    res.json(row);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to set menu' });
  }
});

// STUDENT: mark attendance (opt in/out) for a meal -- helps mess reduce food waste
router.post('/attendance', authorize('student'), async (req, res) => {
  try {
    const { meal_id, opted_in } = req.body;
    if (!meal_id) return res.status(400).json({ error: 'meal_id required' });

    await MealAttendance.findOneAndUpdate(
      { student_id: req.user.id, meal_id },
      { student_id: req.user.id, meal_id, opted_in: !!opted_in },
      { upsert: true }
    );
    res.json({ message: 'Attendance recorded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record attendance' });
  }
});

router.get('/attendance/:mealId', authorize('warden', 'admin'), async (req, res) => {
  try {
    const rows = await MealAttendance.find({ meal_id: req.params.mealId }).populate('student_id', 'name room_no');
    const shaped = rows.map(r => ({ ...r.toJSON(), name: r.student_id?.name, room_no: r.student_id?.room_no }));
    const summary = { total: shaped.length, opted_in: shaped.filter(r => r.opted_in).length, opted_out: shaped.filter(r => !r.opted_in).length };
    res.json({ summary, rows: shaped });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
});

module.exports = router;
