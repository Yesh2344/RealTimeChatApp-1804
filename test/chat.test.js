/**
 * Integration tests for the RealTimeChatApp.
 * Tests the health endpoint and basic WebSocket interaction.
 */

const request = require('supertest');
const http = require('http');
const express = require('express');
const WS = require('ws');
const WSManager = require('../websocket');
const config = require('../config');
const logger = require('../logger');

// Silence logger during tests
jest.spyOn(logger, 'info').mockImplementation(() => {});
jest.spyOn(logger, 'error').mockImplementation(() => {});
jest.spyOn(logger, 'warn').mockImplementation(() => {});
jest.spyOn(logger, 'debug').mockImplementation(() => {});

let server;
let wsManager;

beforeAll(done => {
  const app = express();
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });
  server = http.createServer(app);
  wsManager = new WSManager(server, '/test-ws');
  server.listen(0, () => {
    // Listen on a random free port
    done();
  });
});

afterAll(done => {
  wsManager.close();
  server.close(() => done());
});

test('GET /health returns status ok', async () => {
  const res = await request(server).get('/health');
  expect(res.status).toBe(200);
  expect(res.body).toHaveProperty('status', 'ok');
  expect(res.body).toHaveProperty('timestamp');
});

test('WebSocket connection receives join and leave broadcasts', done => {
  const address = server.address();
  const wsUrl = `ws://127.0.0.1:${address.port}/test-ws`;
  const client = new WS(wsUrl);

  const messages = [];

  client.on('open', () => {
    client.send(JSON.stringify({ type: 'join', payload: { username: 'Tester' } }));
    // Send a chat message after join
    client.send(JSON.stringify({ type: 'message', payload: { content: 'Hello world' } }));
    // Trigger leave
    client.send(JSON.stringify({ type: 'leave', payload: {} }));
  });

  client.on('message', data => {
    const msg = JSON.parse(data);
    messages.push(msg);
    if (msg.type === 'leave') {
      // Expect three messages: join, message, leave
      expect(messages).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'join', payload: { username: 'Tester' } }),
          expect.objectContaining({ type: 'message', payload: expect.objectContaining({ username: 'Tester', content: 'Hello world' }) }),
          expect.objectContaining({ type: 'leave', payload: expect.objectContaining({ username: 'Tester' }) })
        ])
      );
      client.close();
    }
  });

  client.on('close', () => done());
  client.on('error', err => done(err));
});