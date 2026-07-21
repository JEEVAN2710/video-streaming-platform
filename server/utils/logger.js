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
    const timestamp = today.toISOString();
    
    const errorMessage = error instanceof Error ? error.stack || error.message : String(error);
    const logEntry = `\n[${timestamp}] Context: ${context}\n${errorMessage}\n----------------------------------------\n`;
    
    fs.appendFileSync(logFile, logEntry);
  } catch (err) {
    console.error('Failed to write to log file:', err);
  }
};

module.exports = { logError };
