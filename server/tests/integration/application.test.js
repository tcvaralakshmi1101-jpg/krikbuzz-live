process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough';
process.env.DATABASE_PATH = ':memory:';

const request = require('supertest');
const WebSocket = require('ws');
const bcrypt = require('bcrypt');
const { app, server } = require('../../src');
const db = require('../../database/db');
const simulator = require('../../src/services/simulator');

const password = 'StrongPassword123';
let fanToken;
let fanId;
async function createFan(name = 'Test Fan') {
  const response = await request(app).post('/api/auth/signup').send({ name, email: `${name.toLowerCase().replace(/\s/g, '.')}@example.com`, password });
  return response.body;
}
async function waitFor(predicate, timeout = 2500) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = predicate();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  throw new Error('Timed out waiting for expected event.');
}

beforeEach(() => {
  db.exec('DELETE FROM commentary; DELETE FROM balls; DELETE FROM predictions; DELETE FROM chat; DELETE FROM innings; DELETE FROM users;');
  db.prepare(`UPDATE matches SET current_innings=1,total_runs=0,wickets=0,legal_balls=0,innings_runs=0,
    innings_wickets=0,innings_legal_balls=0,striker='Aarav Patel',non_striker='Rohan Mehta',bowler='Daniel Reed' WHERE id='demo'`).run();
  db.prepare('INSERT INTO innings (match_id, innings, batting_team) VALUES (?, ?, ?)').run('demo', 1, 'Harbour Hawks');
  fanToken = undefined;
  fanId = undefined;
});

test('health endpoint returns the API contract', async () => {
  const response = await request(app).get('/api/health').expect(200);
  expect(response.body).toEqual({ status: 'ok' });
});

test('signup hashes the password and rejects duplicate email', async () => {
  const payload = { name: 'Cricket Fan', email: 'fan@example.com', password };
  const created = await request(app).post('/api/auth/signup').send(payload).expect(201);
  expect(created.body.user).toMatchObject({ email: payload.email, name: payload.name, role: 'fan' });
  expect(created.body.token).toBeTruthy();
  expect(db.prepare('SELECT password_hash FROM users WHERE id=?').get(created.body.user.id).password_hash).not.toBe(password);
  await request(app).post('/api/auth/signup').send(payload).expect(409);
});

test('login issues a bearer JWT and authenticated profile works', async () => {
  const user = await createFan();
  const login = await request(app).post('/api/auth/login').send({ email: user.user.email, password }).expect(200);
  await request(app).get('/api/profile').set('Authorization', `Bearer ${login.body.token}`).expect(200);
  await request(app).get('/api/profile').expect(401);
  await request(app).post('/api/auth/login').send({ email: user.user.email, password: 'bad-password' }).expect(401);
});

test('fans cannot self-assign admin and admin-only APIs enforce roles', async () => {
  const created = await request(app).post('/api/auth/signup').send({ name: 'Role Fan', email: 'role@example.com', password, role: 'admin' }).expect(201);
  expect(created.body.user.role).toBe('fan');
  await request(app).post('/api/matches/demo/simulate').set('Authorization', `Bearer ${created.body.token}`).expect(403);
  db.prepare('UPDATE users SET role=? WHERE id=?').run('admin', created.body.user.id);
  const admin = await request(app).post('/api/auth/login').send({ email: created.body.user.email, password }).expect(200);
  await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${admin.body.token}`).expect(200);
  await request(app).post('/api/matches/demo/simulate').set('Authorization', `Bearer ${admin.body.token}`).expect(201);
});

test('match APIs return demo state and sequence-filtered ball history', async () => {
  const matches = await request(app).get('/api/matches').expect(200);
  expect(matches.body.matches[0]).toMatchObject({ id: 'demo', status: 'live' });
  simulator.simulateBall('demo', { batterRuns: 1 });
  simulator.simulateBall('demo', { batterRuns: 4 });
  const response = await request(app).get('/api/matches/demo/balls?since=1').expect(200);
  expect(response.body.balls.map((ball) => ball.seq)).toEqual([2]);
});

test('legal and illegal deliveries update overs, score, and increasing sequence', () => {
  const wide = simulator.simulateBall('demo', { extras: 1, extraType: 'wide', legal: false });
  expect(wide.seq).toBe(1);
  expect(db.prepare("SELECT legal_balls FROM innings WHERE match_id='demo' AND innings=1").get().legal_balls).toBe(0);
  expect(db.prepare("SELECT runs FROM innings WHERE match_id='demo' AND innings=1").get().runs).toBe(1);
  simulator.simulateBall('demo', { extras: 1, extraType: 'no-ball', legal: false });
  simulator.simulateBall('demo', { wicket: true });
  for (let i = 0; i < 5; i += 1) simulator.simulateBall('demo', { batterRuns: 0 });
  const match = db.prepare("SELECT innings_legal_balls FROM matches WHERE id='demo'").get();
  expect(match.innings_legal_balls).toBe(6);
  expect(db.prepare("SELECT wickets FROM innings WHERE match_id='demo' AND innings=1").get().wickets).toBe(1);
  expect(simulator.currentState().seq).toBe(8);
  expect(db.prepare("SELECT commentary FROM commentary WHERE match_id='demo' AND ball_seq=1").get().commentary).toBeTruthy();
});

test('prediction is one-per-over, locks at start, scores and appears on leaderboard', async () => {
  const user = await createFan('Predict Fan');
  const adjacentUser = await createFan('Adjacent Fan');
  const auth = { Authorization: `Bearer ${user.token}` };
  await request(app).post('/api/matches/demo/predictions').set(auth).send({ innings: 1, over: 1, bucket: '6-10' }).expect(201);
  await request(app).post('/api/matches/demo/predictions').set({ Authorization: `Bearer ${adjacentUser.token}` }).send({ innings: 1, over: 1, bucket: '11+' }).expect(201);
  await request(app).post('/api/matches/demo/predictions').set(auth).send({ innings: 1, over: 1, bucket: '0-5' }).expect(409);
  for (let i = 0; i < 6; i += 1) simulator.simulateBall('demo', { batterRuns: 1 });
  await request(app).post('/api/matches/demo/predictions').set(auth).send({ innings: 1, over: 1, bucket: '6-10' }).expect(409);
  const board = await request(app).get('/api/matches/demo/leaderboard').expect(200);
  expect(board.body.rankings[0]).toMatchObject({ name: 'Predict Fan', totalPoints: 10, correctPredictions: 1 });
  expect(board.body.rankings[1]).toMatchObject({ name: 'Adjacent Fan', totalPoints: 3, correctPredictions: 0 });
});

test('chat moderates, broadcasts storage-backed messages and rate limits users', async () => {
  const user = await createFan('Chat Fan');
  const auth = { Authorization: `Bearer ${user.token}` };
  await request(app).post('/api/matches/demo/chat').set(auth).send({ text: 'I will kill you' }).expect(422);
  for (let i = 0; i < 5; i += 1) await request(app).post('/api/matches/demo/chat').set(auth).send({ text: `Great over ${i}!` }).expect(201);
  await request(app).post('/api/matches/demo/chat').set(auth).send({ text: 'One more message' }).expect(429);
  const history = await request(app).get('/api/matches/demo/chat').set(auth).expect(200);
  expect(history.body.messages).toHaveLength(5);
});

test('Ask the Match answers factual stored score and refuses unknown stats', async () => {
  simulator.simulateBall('demo', { batterRuns: 4 });
  const score = await request(app).post('/api/matches/demo/ask').send({ question: 'What is the current score?' }).expect(200);
  expect(score.body.answer).toContain('4/0');
  const unknown = await request(app).post('/api/matches/demo/ask').send({ question: 'Who will win the final?' }).expect(200);
  expect(unknown.body.answer).toBe('Sorry, this information is not available in the current match data.');
});

test('WebSocket sends missed balls in order and broadcasts new deliveries', async () => {
  const user = await createFan('Socket Fan');
  simulator.simulateBall('demo', { batterRuns: 2 });
  const httpServer = require('http').createServer(app);
  require('../../src/websocket/hub').attach(httpServer);
  await new Promise((resolve) => httpServer.listen(0, resolve));
  const address = httpServer.address();
  let socket = new WebSocket(`ws://127.0.0.1:${address.port}/ws?matchId=demo&since=0&token=${encodeURIComponent(user.token)}`);
  const messages = [];
  socket.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
  try {
    await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
    const recovered = await waitFor(() => messages.find((message) => message.type === 'ball'));
    expect(recovered.seq).toBe(1);
    simulator.simulateBall('demo', { batterRuns: 4 });
    const live = await waitFor(() => messages.find((message) => message.type === 'ball' && message.seq === 2));
    expect(live.runs).toBe(4);
    const closed = new Promise((resolve) => socket.once('close', resolve));
    socket.close();
    await closed;
    const recoveredMessages = [];
    socket = new WebSocket(`ws://127.0.0.1:${address.port}/ws?matchId=demo&since=1&token=${encodeURIComponent(user.token)}`);
    socket.on('message', (raw) => recoveredMessages.push(JSON.parse(raw.toString())));
    await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
    const missed = await waitFor(() => recoveredMessages.find((message) => message.type === 'ball'));
    expect(missed.seq).toBe(2);
  } finally {
    socket.close();
    await new Promise((resolve) => httpServer.close(resolve));
  }
});
