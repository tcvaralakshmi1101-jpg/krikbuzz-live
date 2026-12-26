require('./config/env');
const http = require('http');
const app = require('./app');
const db = require('../database/db');
const config = require('./config/env');
const { attach } = require('./websocket/hub');
const simulator = require('./services/simulator');

const server = http.createServer(app);
attach(server);

if (require.main === module) {
  server.listen(config.port, () => {
    console.log(`Krikbuzz Live API listening on port ${config.port}`);
    if (process.env.NODE_ENV !== 'test') simulator.startSimulator();
  });
}

module.exports = { app, server, db };
