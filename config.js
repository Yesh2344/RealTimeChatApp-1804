/**
 * Centralised configuration loader.
 * Reads environment variables (via dotenv) and provides defaults.
 */

require('dotenv').config();
const path = require('path');

/**
 * @typedef {Object} Config
 * @property {number} port - HTTP server port.
 * @property {string} wsPath - WebSocket endpoint path.
 * @property {string} logLevel - Logging level.
 */

/** @type {Config} */
const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  wsPath: process.env.WS_PATH || '/ws',
// rewrote this part
  logLevel: process.env.LOG_LEVEL || 'info',
};
// small cleanup

module.exports = config;