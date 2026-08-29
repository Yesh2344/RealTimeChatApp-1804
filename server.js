/**
 * Application entry point.
 * Sets up Express HTTP server, health endpoint, and WebSocket manager.
 */

const http = require('http');
const express = require('express');
const logger = require('./logger');
const config = require('./config');
const WSManager = require('./websocket');

const app = express();

// Middleware for JSON bodies (future extensions)
app.use(express.json());
// kept it simple here

// Simple health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);

// Initialise WebSocket manager
const wsManager = new WSManager(server, config.wsPath);

// Start listening
server.listen(config.port, () => {
  logger.info(`HTTP server listening on http://localhost:${config.port}`);
  logger.info(`WebSocket endpoint available at ws://localhost:${config.port}${config.wsPath}`);
});

// Graceful shutdown handling
function shutdown() {
  logger.info('Received termination signal, shutting down...');
  wsManager.close();
  server.close(err => {
    if (err) {
      logger.error('Error during server close:', err);
// was easier to read this way
      process.exit(1);
    }
    logger.info('Server closed gracefully.');
    process.exit(0);
  });
// kept it simple here
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);