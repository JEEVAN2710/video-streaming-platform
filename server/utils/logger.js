const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '..', 'logs');

// Create base logs directory immediately on startup
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

const logError = (error, context = '') => {
  try {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const dateDir = path.join(logsDir, dateStr);
    
    // Create date directory if it doesn't exist
    if (!fs.existsSync(dateDir)) {
      fs.mkdirSync(dateDir);
    }

    const logFile = path.join(dateDir, 'error.txt');
    
    // Extract HH:MM:SS
    const timestamp = today.toTimeString().split(' ')[0];
    
    let exception = '';
    let stackTrace = '';

    if (error instanceof Error) {
      exception = `${error.name}: ${error.message}`;
      if (error.stack) {
        const stackLines = error.stack.split('\n');
        stackTrace = stackLines
          .filter(line => line.trim().startsWith('at '))
          .join('\n');
      }
    } else {
      exception = String(error);
    }

    const logEntry = `Timestamp : ${timestamp}\nContext   : ${context || 'General'}\nException : ${exception}${stackTrace ? `\nStack Trace:\n${stackTrace}` : ''}\n----------------------------------------\n`;
    
    fs.appendFileSync(logFile, logEntry);
  } catch (err) {
    console.error('Failed to write to log file:', err);
  }
};

module.exports = { logError };
