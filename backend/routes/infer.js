const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const knowledge = require('../utils/knowledgeBase');
const axios = require('axios');

router.post('/', async (req, res) => {
  const { prompt } = req.body || {};
  if (!prompt) return res.status(400).json({ error: 'Prompt required' });

  // If Ritual creds available, try to call them (optional)
  if (process.env.RITUAL_INFER_URL && process.env.RITUAL_API_KEY) {
    try {
      const r = await axios.post(process.env.RITUAL_INFER_URL, { prompt }, {
        headers: { 'Authorization': `Bearer ${process.env.RITUAL_API_KEY}` }
      });
      const modelOutput = r.data;
      const prov = crypto.createHash('sha256').update(JSON.stringify({prompt,modelOutput})).digest('hex');
      return res.json({ modelOutput, provenanceHash: prov });
    } catch (err) {
      console.warn('Ritual call failed, falling back to local inference', err.message || err);
    }
  }

  // If OpenAI key exists, call OpenAI (optional)
  if (process.env.OPENAI_API_KEY) {
    try {
      const r = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 400
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      const modelOutput = r.data;
      const prov = crypto.createHash('sha256').update(JSON.stringify({prompt,modelOutput})).digest('hex');
      return res.json({ modelOutput, provenanceHash: prov });
    } catch (e) {
      console.warn('OpenAI failed:', e.message || e);
    }
  }

  // Local knowledge base + simple echo + heuristics
  const localAnswer = knowledge.answerPrompt(prompt);
  const modelOutput = {
    answer: localAnswer,
    note: 'This is a local fallback-mode response (no external LLM used).'
  };
  const provenanceHash = crypto.createHash('sha256').update(JSON.stringify({ prompt, modelOutput })).digest('hex');
  return res.json({ modelOutput, provenanceHash });
});

module.exports = router;
