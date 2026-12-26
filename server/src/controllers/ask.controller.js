const askMatch = require('../services/askMatch');

async function ask(req, res, next) {
  const question = typeof req.body.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 300) return res.status(400).json({ error: 'Question must contain 1–300 characters.' });
  try {
    const result = await askMatch.answer(req.params.id, question);
    if (result.error) return res.status(404).json({ error: result.error });
    res.json({ answer: result.answer });
  } catch (error) { next(error); }
}
module.exports = { ask };
