require('../src/config/env');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');

const configuredPath = process.env.DATABASE_PATH || './database/krikbuzz.db';
const databasePath = configuredPath === ':memory:' ? ':memory:' : path.resolve(process.cwd(), configuredPath);
if (databasePath !== ':memory:') fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

const insertMatch = db.prepare(`INSERT OR IGNORE INTO matches (id, team_a, team_b, striker, non_striker, bowler)
  VALUES ('demo', 'Harbour Hawks', 'Metro Falcons', 'Aarav Patel', 'Rohan Mehta', 'Daniel Reed')`);
insertMatch.run();
const demo = db.prepare('SELECT current_innings FROM matches WHERE id = ?').get('demo');
db.prepare('INSERT OR IGNORE INTO innings (match_id, innings, batting_team) VALUES (?, ?, ?)')
  .run('demo', demo.current_innings, demo.current_innings % 2 === 1 ? 'Harbour Hawks' : 'Metro Falcons');

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!existing) {
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(process.env.ADMIN_NAME || 'Krikbuzz Admin', email, bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12), 'admin');
  } else {
    db.prepare('UPDATE users SET role = ? WHERE email = ?').run('admin', email);
  }
}

module.exports = db;
