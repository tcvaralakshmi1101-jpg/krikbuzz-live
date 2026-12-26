const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../../database/db');

const publicUser = ({ id, email, name, role }) => ({ id, email, name, role });
function issueToken(user) {
  return jwt.sign(publicUser(user), process.env.JWT_SECRET, { expiresIn: '7d', issuer: 'krikbuzz-live' });
}

function signup(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (name.length < 1 || name.length > 80) return res.status(400).json({ error: 'Name must be between 1 and 80 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return res.status(400).json({ error: 'Password must be at least 8 characters and include upper-case, lower-case, and a number.' });
  }
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'An account with this email already exists.' });
  const passwordHash = bcrypt.hashSync(password, 12);
  const result = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, 'fan');
  const user = publicUser({ id: Number(result.lastInsertRowid), email, name, role: 'fan' });
  return res.status(201).json({ token: issueToken(user), user });
}

function login(req, res) {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const row = db.prepare('SELECT id, email, name, role, password_hash FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  const user = publicUser(row);
  return res.json({ token: issueToken(user), user });
}

module.exports = { signup, login };
