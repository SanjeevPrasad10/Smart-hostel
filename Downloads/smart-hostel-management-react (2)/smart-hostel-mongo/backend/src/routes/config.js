const express = require('express');
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// Anyone logged in can VIEW categories (students need this to show category
// badges, staff need it to understand routing) -- only admin/warden can edit.
router.get('/categories', async (req, res) => {
  const rows = await Category.find().sort({ name: 1 });
  res.json(rows);
});

router.post('/categories', authorize('admin', 'warden'), async (req, res) => {
  try {
    const { name, assigned_role, keywords } = req.body;
    if (!name || !assigned_role) return res.status(400).json({ error: 'name and assigned_role are required' });
    const allowedRoles = ['electrician', 'worker', 'security', 'warden'];
    if (!allowedRoles.includes(assigned_role)) return res.status(400).json({ error: 'Invalid assigned_role' });

    const category = await Category.create({
      name,
      assigned_role,
      keywords: Array.isArray(keywords) ? keywords : String(keywords || '').split(',').map(k => k.trim()).filter(Boolean),
    });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'A category with this name already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.put('/categories/:id', authorize('admin', 'warden'), async (req, res) => {
  try {
    const { name, assigned_role, keywords } = req.body;
    const update = {};
    if (name) update.name = name;
    if (assigned_role) update.assigned_role = assigned_role;
    if (keywords !== undefined) {
      update.keywords = Array.isArray(keywords) ? keywords : String(keywords || '').split(',').map(k => k.trim()).filter(Boolean);
    }
    const category = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!category) return res.status(404).json({ error: 'Category not found' });
    res.json(category);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Failed to update category' });
  }
});

router.delete('/categories/:id', authorize('admin', 'warden'), async (req, res) => {
  const result = await Category.findByIdAndDelete(req.params.id);
  if (!result) return res.status(404).json({ error: 'Category not found' });
  res.json({ message: 'Category deleted' });
});

module.exports = router;
