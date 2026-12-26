const db = require('../../database/db');
const UNAVAILABLE = 'Sorry, this information is not available in the current match data.';

function buildFacts(matchId, question) {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
  if (!match) return { error: 'Match not found.' };
  const q = question.toLowerCase();
  const current = db.prepare('SELECT * FROM innings WHERE match_id = ? AND innings = ?').get(matchId, match.current_innings);
  if (/score|total runs|how many runs|current runs/.test(q)) return { answer: `The current score is ${current.runs}/${current.wickets}.` };
  if (/wicket/.test(q)) return { answer: `There have been ${current.wickets} wickets in the current innings.` };
  if (/run rate|run-rate/.test(q)) {
    const rate = current.legal_balls ? (current.runs * 6 / current.legal_balls).toFixed(2) : '0.00';
    return { answer: `The current run rate is ${rate} runs per over.` };
  }
  if (/top scor|most runs|leading batter/.test(q)) {
    const row = db.prepare(`SELECT batter, SUM(batter_runs) AS runs FROM balls WHERE match_id = ? AND innings = ? GROUP BY batter ORDER BY runs DESC LIMIT 1`)
      .get(matchId, match.current_innings);
    return row ? { answer: `${row.batter} is the top scorer with ${row.runs} runs.` } : { answer: UNAVAILABLE };
  }
  if (/four|boundary/.test(q)) {
    const count = db.prepare(`SELECT COUNT(*) AS count FROM balls WHERE match_id = ? AND innings = ? AND batter_runs = 4`)
      .get(matchId, match.current_innings).count;
    return { answer: `${count} fours have been hit in the current innings.` };
  }
  if (/six/.test(q)) {
    const count = db.prepare(`SELECT COUNT(*) AS count FROM balls WHERE match_id = ? AND innings = ? AND batter_runs = 6`)
      .get(matchId, match.current_innings).count;
    return { answer: `${count} sixes have been hit in the current innings.` };
  }
  if (/last over/.test(q)) {
    const last = db.prepare('SELECT MAX(over_number) AS over_number FROM balls WHERE match_id = ? AND innings = ?')
      .get(matchId, match.current_innings).over_number;
    if (!last) return { answer: UNAVAILABLE };
    const runs = db.prepare('SELECT COALESCE(SUM(runs), 0) AS runs FROM balls WHERE match_id = ? AND innings = ? AND over_number = ?')
      .get(matchId, match.current_innings, last).runs;
    return { answer: `The latest over has ${runs} runs.` };
  }
  if (/who.*bat|batting/.test(q)) return { answer: `Currently batting: ${match.striker} and ${match.non_striker}.` };
  if (/bowler/.test(q)) return { answer: `The current bowler is ${match.bowler}.` };
  return { answer: UNAVAILABLE };
}

async function answer(matchId, question) {
  const facts = buildFacts(matchId, question);
  if (facts.error || facts.answer === UNAVAILABLE || !process.env.GEMINI_API_KEY) return facts;
  try {
    const { GoogleGenAI } = require('@google/genai');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: `Answer the question using only the verified fact below. Do not add any details.\nFact: ${facts.answer}\nQuestion: ${question}`,
    });
    const text = typeof response.text === 'function' ? response.text() : response.text;
    const candidate = typeof text === 'string' ? text.trim().slice(0, 500) : '';
    const verifiedNumbers = facts.answer.match(/\d+(?:\.\d+)?/g) || [];
    const verifiedNames = facts.answer.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)+\b/g) || [];
    const preservesFacts = verifiedNumbers.every((value) => candidate.includes(value))
      && verifiedNames.every((value) => candidate.includes(value));
    return { answer: candidate && preservesFacts ? candidate : facts.answer };
  } catch (error) {
    console.warn('Gemini answer unavailable; verified database answer used:', error.message);
    return facts;
  }
}

module.exports = { answer, buildFacts, UNAVAILABLE };
