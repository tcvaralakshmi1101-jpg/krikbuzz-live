const db = require('../../database/db');
const { broadcast } = require('../websocket/hub');
const commentary = require('./commentary');
const { scoreOver } = require('./prediction');

const outcomes = [
  { batterRuns: 0 }, { batterRuns: 0 }, { batterRuns: 0 }, { batterRuns: 1 }, { batterRuns: 1 },
  { batterRuns: 2 }, { batterRuns: 2 }, { batterRuns: 3 }, { batterRuns: 4 }, { batterRuns: 4 },
  { batterRuns: 6 }, { batterRuns: 6 }, { wicket: true }, { extras: 1, extraType: 'wide', legal: false },
  { extras: 1, extraType: 'no-ball', legal: false }, { extras: 1, extraType: 'bye' }, { extras: 1, extraType: 'leg-bye' },
];
const newBatters = ['Maya Singh', 'Kabir Shah', 'Ishaan Rao', 'Neel Joshi', 'Samira Khan'];

function pickOutcome() { return { legal: true, extras: 0, extraType: null, wicket: false, ...outcomes[Math.floor(Math.random() * outcomes.length)] }; }
function currentState(matchId = 'demo') {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
  if (!match) return null;
  const top = db.prepare('SELECT COALESCE(MAX(seq), 0) AS seq FROM balls WHERE match_id = ?').get(matchId);
  const innings = db.prepare('SELECT * FROM innings WHERE match_id = ? AND innings = ?').get(matchId, match.current_innings);
  return { match, innings, seq: top.seq };
}

function simulateBall(matchId = 'demo', chosen = pickOutcome()) {
  const state = currentState(matchId);
  if (!state) throw new Error('Match not found.');
  const { match, innings } = state;
  const overNumber = Math.floor(innings.legal_balls / 6) + 1;
  const ballNumber = innings.legal_balls % 6 + 1;
  const batter = match.striker;
  const bowler = match.bowler;
  const batterRuns = Math.max(0, Number(chosen.batterRuns) || 0);
  const extras = Math.max(0, Number(chosen.extras) || 0);
  const wicket = Boolean(chosen.wicket) && innings.wickets < 10;
  const legal = chosen.legal !== false && chosen.extraType !== 'wide' && chosen.extraType !== 'no-ball';
  const totalBallRuns = batterRuns + extras;
  const nextRuns = innings.runs + totalBallRuns;
  const nextWickets = innings.wickets + Number(wicket);
  const nextLegalBalls = innings.legal_balls + Number(legal);
  const seq = state.seq + 1;
  const matchOver = nextWickets >= 10 || nextLegalBalls >= 120;
  const completedOver = legal && nextLegalBalls % 6 === 0;
  const nextInnings = matchOver ? match.current_innings + 1 : match.current_innings;
  const nextInningsRuns = matchOver ? 0 : nextRuns;
  const nextInningsWickets = matchOver ? 0 : nextWickets;
  const nextInningsBalls = matchOver ? 0 : nextLegalBalls;

  const tx = db.transaction(() => {
    db.prepare('UPDATE predictions SET locked = 1 WHERE match_id = ? AND innings = ? AND over_number = ?')
      .run(matchId, match.current_innings, overNumber);
    db.prepare(`INSERT INTO balls (match_id, seq, innings, over_number, ball_number, runs, batter_runs, extras, extra_type,
      legal_delivery, wicket, batter, bowler, total_runs, total_wickets, legal_balls)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(matchId, seq, match.current_innings, overNumber, ballNumber, totalBallRuns, batterRuns, extras,
        chosen.extraType || null, Number(legal), Number(wicket), batter, bowler, nextRuns, nextWickets, nextLegalBalls);
    db.prepare('UPDATE innings SET runs = ?, wickets = ?, legal_balls = ? WHERE match_id = ? AND innings = ?')
      .run(nextRuns, nextWickets, nextLegalBalls, matchId, match.current_innings);
    const oddRuns = totalBallRuns % 2 === 1;
    let striker = match.striker;
    let nonStriker = match.non_striker;
    if (oddRuns) [striker, nonStriker] = [nonStriker, striker];
    if (wicket) striker = newBatters[(seq - 1) % newBatters.length];
    let newBowler = match.bowler;
    if (completedOver) {
      [striker, nonStriker] = [nonStriker, striker];
      newBowler = match.bowler === 'Daniel Reed' ? 'Marcus Cole' : 'Daniel Reed';
    }
    if (matchOver) {
      db.prepare('INSERT OR IGNORE INTO innings (match_id, innings, batting_team) VALUES (?, ?, ?)')
        .run(matchId, nextInnings, nextInnings % 2 === 1 ? match.team_a : match.team_b);
      striker = 'Aarav Patel';
      nonStriker = 'Rohan Mehta';
    }
    db.prepare(`UPDATE matches SET current_innings = ?, total_runs = ?, wickets = ?, legal_balls = ?, innings_runs = ?,
      innings_wickets = ?, innings_legal_balls = ?, striker = ?, non_striker = ?, bowler = ? WHERE id = ?`)
      .run(nextInnings, matchOver ? 0 : nextRuns, matchOver ? 0 : nextWickets, matchOver ? 0 : nextLegalBalls,
        nextInningsRuns, nextInningsWickets, nextInningsBalls, striker, nonStriker, newBowler, matchId);
    if (completedOver || matchOver) scoreOver(matchId, match.current_innings, overNumber);
  });
  tx();

  const ball = {
    type: 'ball', seq, matchId, innings: match.current_innings, over: overNumber, ball: ballNumber,
    runs: totalBallRuns, batterRuns, extras, extraType: chosen.extraType || null, wicket,
    legalDelivery: legal, batter, bowler, striker: db.prepare('SELECT striker FROM matches WHERE id = ?').get(matchId).striker,
    nonStriker: db.prepare('SELECT non_striker FROM matches WHERE id = ?').get(matchId).non_striker,
    currentBowler: db.prepare('SELECT bowler FROM matches WHERE id = ?').get(matchId).bowler,
    totalRuns: matchOver ? 0 : nextRuns, wickets: matchOver ? 0 : nextWickets, legalBalls: nextInningsBalls,
    overs: `${Math.floor(nextInningsBalls / 6)}.${nextInningsBalls % 6}`,
    runRate: nextInningsBalls ? Number((nextInningsRuns * 6 / nextInningsBalls).toFixed(2)) : 0,
  };
  broadcast(matchId, ball);
  commentary.generate({ ...ball, over_number: overNumber, ball_number: ballNumber, batter_runs: batterRuns, extra_type: chosen.extraType })
    .then((message) => broadcast(matchId, message))
    .catch((error) => console.error('Commentary generation failed:', error.message));
  return ball;
}

let interval;
function startSimulator({ intervalMs = 2500 } = {}) {
  if (interval) return interval;
  interval = setInterval(() => {
    try { simulateBall('demo'); }
    catch (error) { console.error('Simulator error:', error.message); }
  }, intervalMs);
  if (interval.unref) interval.unref();
  return interval;
}
function stopSimulator() { if (interval) clearInterval(interval); interval = undefined; }
function isRunning() { return Boolean(interval); }
module.exports = { simulateBall, startSimulator, stopSimulator, currentState, pickOutcome, isRunning };
