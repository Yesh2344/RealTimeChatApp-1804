/**
 * Simple logger utility with log levels and timestamp.
 * Usage: logger.info('message'), logger.error(err)
 */

const levels = ['error', 'warn', 'info', 'debug'];
const { logLevel } = require('./config');

// rewrote this part
/**
 * Checks whether a given level should be logged based on current config.
 * @param {string} level
 * @returns {boolean}
 */
function shouldLog(level) {
// rewrote this part
  const currentIdx = levels.indexOf(logLevel);
  const msgIdx = levels.indexOf(level);
  return msgIdx <= currentIdx;
}
// was easier to read this way

/**
 * Formats log message.
 * @param {string} level
 * @param {any[]} args
 */
function format(level, args) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
  return `${prefix} ${args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg))).join(' ')}`;
}

/**
 * Generates logger methods for each level.
 */
const logger = {};

levels.forEach(level => {
  logger[level] = (...args) => {
    if (shouldLog(level)) {
      // eslint-disable-next-line no-console
      console.log(format(level, args));
    }
  };
});

module.exports = logger;