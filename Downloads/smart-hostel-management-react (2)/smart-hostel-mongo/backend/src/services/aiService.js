// aiService.js
//
// This file has TWO AI-powered capabilities:
//   1. classifyComplaint(text)  -> { category, priority, assigned_role, reasoning }
//   2. answerAssistant(question, rules) -> { answer, matched_topics }
//
// DESIGN DECISION (important for interview): both functions try the real
// LLM (Anthropic Claude) first. If no API key is configured, or the call
// fails/times out, they fall back to a deterministic rule-based version.
// This means:
//   - The app is demoable offline / without burning API credits.
//   - You can explain "graceful degradation" and "AI as an enhancement,
//     not a single point of failure" -- a genuinely good system design
//     talking point, not just a hack.

const axios = require('axios');

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']; // a fixed, universal severity scale -- kept as a constant deliberately

async function callClaude(systemPrompt, userPrompt) {
  const response = await axios.post(
    ANTHROPIC_URL,
    {
      model: ANTHROPIC_MODEL,
      max_tokens: 500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      timeout: 15000,
    }
  );
  const textBlock = response.data.content.find(b => b.type === 'text');
  return textBlock ? textBlock.text : '';
}

// ---------- 1. COMPLAINT CLASSIFICATION ----------
//
// `categories` is fetched from the database by the route (Category model:
// { name, assigned_role, keywords }) and passed in here -- this function
// has no hardcoded list of its own, and no idea whether it's backed by
// Mongo, SQL, or a JSON file. That's deliberate: an admin can add a new
// category ("Internet Outage" -> worker) through the UI, and both the LLM
// prompt AND the rule-based fallback pick it up on the very next request,
// with zero code changes or redeploy.
async function classifyComplaint(description, categories) {
  const categoryNames = categories.map(c => c.name);

  if (ANTHROPIC_API_KEY) {
    try {
      const system = `You are a hostel complaint triage system. Classify the complaint and respond with ONLY valid JSON, no markdown, no preamble, in this exact shape:
{"category": one of ${JSON.stringify(categoryNames)}, "priority": one of ${JSON.stringify(PRIORITIES)}, "assigned_role": one of ["electrician","worker","security","warden"], "reasoning": "one short sentence explaining why"}
Priority guidance: "Critical" = immediate danger to life/property (fire, gas leak, sparking wires, structural collapse, medical emergency). "High" = urgent but not life-threatening (no water, no power in room, broken lock). "Medium" = inconvenient but tolerable (slow wifi, minor leak). "Low" = cosmetic/non-urgent (paint chipping, minor cleanliness).`;
      const raw = await callClaude(system, description);
      const cleaned = raw.trim().replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
      const parsed = JSON.parse(cleaned);
      return {
        category: parsed.category,
        priority: parsed.priority,
        assigned_role: parsed.assigned_role,
        reasoning: parsed.reasoning,
        source: 'llm',
      };
    } catch (err) {
      console.error('LLM classification failed, falling back to rules:', err.message);
      // fall through to rule-based
    }
  }
  return ruleBasedClassify(description, categories);
}

// Deterministic fallback: keyword matching against each category's
// `keywords` array (from the DB), not a hardcoded regex per category.
function ruleBasedClassify(description, categories) {
  const text = description.toLowerCase();

  const CRITICAL_KEYWORDS = ['fire', 'smoke', 'spark', 'gas leak', 'short circuit', 'electrocut', 'collapse', 'flood'];
  const HIGH_KEYWORDS = ['no power', 'no water', 'not working', 'broken lock', 'leak', 'stuck', 'urgent'];

  const fallbackCategory = categories.find(c => c.name === 'Other') || categories[categories.length - 1];
  let matched = null;
  for (const cat of categories) {
    if (cat.keywords.some(kw => text.includes(kw.toLowerCase()))) { matched = cat; break; }
  }
  const category = matched || fallbackCategory;

  let priority = 'Medium';
  if (CRITICAL_KEYWORDS.some(k => text.includes(k))) priority = 'Critical';
  else if (HIGH_KEYWORDS.some(k => text.includes(k))) priority = 'High';
  else if (/minor|small|whenever|no rush/.test(text)) priority = 'Low';

  const assigned_role = category.assigned_role;

  return {
    category: category.name,
    priority,
    assigned_role,
    reasoning: `Rule-based match on keywords in the description (category => "${category.name}", priority => "${priority}").`,
    source: 'rule_based',
  };
}

// ---------- 2. HOSTEL AI ASSISTANT (mini RAG) ----------

// Words that appear in almost every rule ("hostel", "student", "can" etc.)
// carry no useful signal about WHICH rule is relevant -- if we don't filter
// them out, every question ends up scoring highest against whichever rule
// happens to be longest/wordiest, and the assistant looks like it's giving
// the same answer to everything. This was the actual bug: no stopword
// filtering + no down-weighting of common words.
const STOPWORDS = new Set([
  'the','is','are','a','an','can','i','my','me','to','of','in','on','for','and','or',
  'what','when','where','how','do','does','will','would','should','be','it','at','with',
  'hostel','student','students','please','tell','about','get','need','want','any','there'
]);

// Step A (Retrieval): pick the hostel_rules rows most relevant to the
// question using TF-IDF-style keyword scoring. In a bigger system this
// would be a vector/embedding search -- same idea, cheaper implementation:
//   1. Strip stopwords so only meaningful words count.
//   2. Weight each matching word by how RARE it is across all rules
//      (inverse document frequency) -- a word that appears in only one
//      rule (e.g. "curfew") is a much stronger signal than a word that
//      appears in five rules (e.g. "warden").
function retrieveRelevantRules(question, allRules) {
  const qWords = [...new Set((question.toLowerCase().match(/[a-z]+/g) || []).filter(w => w.length > 2 && !STOPWORDS.has(w)))];
  if (qWords.length === 0) return allRules.slice(0, 2);

  const ruleTexts = allRules.map(r => (r.topic + ' ' + r.content).toLowerCase());

  const df = {};
  for (const w of qWords) {
    df[w] = ruleTexts.filter(t => t.includes(w)).length || 1;
  }

  const scored = allRules.map((rule, i) => {
    const text = ruleTexts[i];
    const score = qWords.reduce((acc, w) => {
      if (!text.includes(w)) return acc;
      return acc + (allRules.length / df[w]);
    }, 0);
    return { rule, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter(s => s.score > 0).slice(0, 3);
  return (top.length ? top : scored.slice(0, 2)).map(s => s.rule);
}

// Step B (Generation): answer using ONLY the retrieved context.
async function answerAssistant(question, allRules) {
  const context = retrieveRelevantRules(question, allRules);
  const contextText = context.map(r => `[${r.topic}] ${r.content}`).join('\n');

  if (ANTHROPIC_API_KEY) {
    try {
      const system = `You are the official Hostel AI Assistant. Answer the student's question using ONLY the hostel rules given below as context. Be concise (2-4 sentences). If the answer isn't covered by the context, say you're not sure and suggest contacting the warden.\n\nHOSTEL RULES CONTEXT:\n${contextText}`;
      const answer = await callClaude(system, question);
      return { answer: answer.trim(), matched_topics: context.map(r => r.topic), source: 'llm' };
    } catch (err) {
      console.error('LLM assistant failed, falling back to keyword search:', err.message);
    }
  }

  // Fallback: just surface the most relevant rule text directly.
  if (context.length === 0) {
    return { answer: "I couldn't find anything relevant in the hostel rules. Please contact the warden directly.", matched_topics: [], source: 'rule_based' };
  }
  const answer = context.map(r => `${r.topic}: ${r.content}`).join('\n\n');
  return { answer, matched_topics: context.map(r => r.topic), source: 'rule_based' };
}

module.exports = { classifyComplaint, answerAssistant, PRIORITIES };
