const db = require('../../database/db');

const fallbacks = {
  0: ['A sharp delivery beats the bat. No run added.', 'Good line and length keeps the batter quiet.'],
  1: ['Quick running turns the strike over.', 'They pick up a single and keep the innings moving.'],
  2: ['Two runs taken with good placement.', 'A couple added through the gap.'],
  3: ['Excellent running between the wickets for three.', 'They hustle back for a third run.'],
  4: ['Cracked away to the boundary for four.', 'A crisp stroke races away for four.'],
  6: ['Launched high and long for six!', 'Clean contact sends it over the rope for six.'],
  wicket: ['The stumps are disturbed. A wicket falls.', 'The fielding side has a breakthrough.'],
  extra: ['An extra is conceded; the innings moves on.', 'The delivery is called an extra.'],
};

function fallback(ball) {
  const key = ball.wicket ? 'wicket' : ball.extra_type ? 'extra' : String(ball.batter_runs ?? ball.runs);
  const choices = fallbacks[key] || ['Runs added to the total.'];
  return choices[ball.seq % choices.length];
}

async function generate(ball) {
  let line = fallback(ball);
  if (process.env.GEMINI_API_KEY) {
    try {
      const { GoogleGenAI } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: `Write one concise cricket commentary sentence using only these facts. Do not invent players or statistics. ${JSON.stringify({ over: ball.over_number, ball: ball.ball_number, batterRuns: ball.batter_runs, extras: ball.extras, extraType: ball.extra_type, wicket: Boolean(ball.wicket) })}`,
      });
      const candidate = typeof response.text === 'function' ? response.text() : response.text;
      if (typeof candidate === 'string' && candidate.trim()) line = candidate.trim().slice(0, 240);
    } catch (error) {
      console.warn('Gemini commentary unavailable; fallback used:', error.message);
    }
  }
  db.prepare('INSERT OR REPLACE INTO commentary (match_id, ball_seq, commentary) VALUES (?, ?, ?)')
    .run(ball.matchId || 'demo', ball.seq, line);
  return { type: 'commentary', matchId: ball.matchId || 'demo', seq: ball.seq, commentary: line };
}

module.exports = { generate, fallback };
