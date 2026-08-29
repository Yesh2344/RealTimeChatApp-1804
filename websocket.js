/**
 * WebSocket manager.
 * Handles client connections, broadcasting, and graceful shutdown.
 */

const WebSocket = require('ws');
const logger = require('./logger');

/**
 * @typedef {Object} ClientInfo
 * @property {WebSocket} ws - The WebSocket connection.
 * @property {string} username - Username associated with the client.
 */

/**
 * WebSocketServer wrapper class.
 */
class WSManager {
  /**
   * @param {import('http').Server} httpServer - The underlying HTTP server.
   * @param {string} path - URL path for WebSocket upgrades.
   */
  constructor(httpServer, path) {
    this.wss = new WebSocket.Server({ server: httpServer, path });
    /** @type {Set<ClientInfo>} */
    this.clients = new Set();

    this.wss.on('connection', (ws, request) => this.handleConnection(ws, request));
    this.wss.on('error', err => logger.error('WebSocket server error:', err));
  }

  /**
   * Handles a new client connection.
   * @param {WebSocket} ws
   * @param {import('http').IncomingMessage} request
   */
  handleConnection(ws, request) {
    const client = { ws, username: 'Anonymous' };
    this.clients.add(client);
    logger.info(`New client connected from ${request.socket.remoteAddress}`);

    ws.on('message', data => this.handleMessage(client, data));
    ws.on('close', (code, reason) => this.handleClose(client, code, reason));
    ws.on('error', err => logger.warn('WebSocket error:', err));
  }

  /**
   * Parses and processes incoming messages.
   * @param {ClientInfo} client
   * @param {WebSocket.Data} data
   */
  handleMessage(client, data) {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch (err) {
      logger.warn('Invalid JSON received:', data);
      client.ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid JSON' } }));
      return;
    }

    const { type, payload } = msg;
    switch (type) {
      case 'join':
        client.username = payload.username || 'Anonymous';
        this.broadcast({ type: 'join', payload: { username: client.username } });
        break;
      case 'message':
        this.broadcast({
          type: 'message',
          payload: {
            username: client.username,
            content: payload.content,
            timestamp: new Date().toISOString()
          }
        });
        break;
      case 'leave':
        this.disconnectClient(client, 'Client requested leave');
        break;
      default:
        logger.warn('Unknown message type:', type);
        client.ws.send(JSON.stringify({ type: 'error', payload: { message: 'Unknown message type' } }));
    }
  }

  /**
   * Handles client disconnection.
   * @param {ClientInfo} client
   * @param {number} code
   * @param {Buffer} reason
   */
  handleClose(client, code, reason) {
    logger.info(`Client ${client.username} disconnected (code=${code})`);
    this.disconnectClient(client, 'Client disconnected');
  }

  /**
   * Removes client from set and broadcasts leave event.
   * @param {ClientInfo} client
   * @param {string} reason
   */
  disconnectClient(client, reason) {
    if (this.clients.has(client)) {
      this.clients.delete(client);
      this.broadcast({ type: 'leave', payload: { username: client.username, reason } });
    }
  }

  /**
   * Broadcast a JSON message to all connected clients.
   * @param {Object} message
   */
  broadcast(message) {
    const payload = JSON.stringify(message);
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
    logger.debug('Broadcasted message:', message);
  }

  /**
   * Gracefully shuts down all connections.
   */
  close() {
    logger.info('Shutting down WebSocket server...');
    for (const client of this.clients) {
      client.ws.terminate();
    }
    this.wss.close();
  }
}

module.exports = WSManager;