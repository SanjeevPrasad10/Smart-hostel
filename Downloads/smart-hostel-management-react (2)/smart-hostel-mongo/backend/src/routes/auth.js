const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, room_no } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'name, email, password, role are required' });
    }
    const allowedRoles = ['student', 'warden', 'worker', 'electrician', 'security', 'admin'];
    if (!allowedRoles.includes(role)) return res.status(400).json({ error: 'Invalid role' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hash = bcrypt.hashSync(password, 10);
    const userDoc = await User.create({ name, email, password: hash, role, phone, room_no });

    const payload = { id: userDoc.id, name: userDoc.name, email: userDoc.email, role: userDoc.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: payload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const userDoc = await User.findOne({ email: (email || '').toLowerCase() });
    if (!userDoc) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = bcrypt.compareSync(password, userDoc.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const payload = { id: userDoc.id, name: userDoc.name, email: userDoc.email, role: userDoc.role, room_no: userDoc.room_no };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: payload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
