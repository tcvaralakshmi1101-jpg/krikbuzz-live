const db = require('../../database/db');
const BUCKETS = ['0-5', '6-10', '11+'];
const bucketIndex = (bucket) => BUCKETS.indexOf(bucket);
const bucketForRuns = (runs) => runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+';

function scoreOver(matchId, innings, overNumber) {
  const total = db.prepare(`SELECT COALESCE(SUM(runs), 0) AS runs FROM balls
    WHERE match_id = ? AND innings = ? AND over_number = ?`).get(matchId, innings, overNumber).runs;
  const actual = bucketForRuns(total);
  const predictions = db.prepare(`SELECT id, bucket FROM predictions WHERE match_id = ? AND innings = ? AND over_number = ?`)
    .all(matchId, innings, overNumber);
  const update = db.prepare('UPDATE predictions SET actual_runs = ?, points = ?, locked = 1 WHERE id = ?');
  for (const prediction of predictions) {
    const distance = Math.abs(bucketIndex(prediction.bucket) - bucketIndex(actual));
    update.run(total, distance === 0 ? 10 : distance === 1 ? 3 : 0, prediction.id);
  }
  return { runs: total, bucket: actual };
}

function getLeaderboard(matchId) {
  return db.prepare(`SELECT u.id AS userId, u.name, COALESCE(SUM(p.points), 0) AS totalPoints,
    SUM(CASE WHEN p.actual_runs IS NOT NULL AND p.bucket = CASE WHEN p.actual_runs <= 5 THEN '0-5' WHEN p.actual_runs <= 10 THEN '6-10' ELSE '11+' END THEN 1 ELSE 0 END) AS correctPredictions,
    COUNT(p.id) AS totalPredictions
    FROM users u LEFT JOIN predictions p ON p.user_id = u.id AND p.match_id = ?
    GROUP BY u.id ORDER BY totalPoints DESC, correctPredictions DESC, u.name COLLATE NOCASE ASC`).all(matchId);
}

module.exports = { BUCKETS, bucketForRuns, scoreOver, getLeaderboard };
