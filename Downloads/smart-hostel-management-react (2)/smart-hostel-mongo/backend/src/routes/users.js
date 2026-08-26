const express = require('express');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/me', async (req, res) => {
  const user = await User.findById(req.user.id).select('name email role phone room_no');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.get('/staff/:role', async (req, res) => {
  const rows = await User.find({ role: req.params.role }).select('name email phone');
  res.json(rows);
});

module.exports = router;
