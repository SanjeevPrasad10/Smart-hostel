const express = require('express');
const HostelRule = require('../models/HostelRule');
const { authenticate } = require('../middleware/auth');
const { answerAssistant } = require('../services/aiService');

const router = express.Router();
router.use(authenticate);

router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || question.trim().length < 3) return res.status(400).json({ error: 'Please ask a real question' });

    const allRules = await HostelRule.find();
    const result = await answerAssistant(question, allRules);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Assistant failed to respond' });
  }
});

// So the frontend / interviewer can see the underlying knowledge base
router.get('/rules', async (req, res) => {
  const rules = await HostelRule.find();
  res.json(rules);
});

module.exports = router;
