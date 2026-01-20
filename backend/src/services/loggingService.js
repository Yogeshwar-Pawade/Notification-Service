const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
const logFilePath = path.join(logsDir, 'agent.log');

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

let currentRunLogger = null;

function createRunLogger() {
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const buffer = [];

  function appendToFile(entry) {
    try {
      fs.appendFileSync(logFilePath, JSON.stringify(entry) + '\n', { encoding: 'utf8' });
    } catch (err) {
      // Best-effort; avoid throwing to keep request flow alive
      // Consider reporting to a centralized logger in production
    }
  }

  function push(entry) {
    const enriched = {
      runId,
      ...entry,
    };
    buffer.push(enriched);
    appendToFile(enriched);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function logToolInvocation({ toolName, input, output, reasoningSummary }) {
    push({
      kind: 'tool',
      toolName,
      input,
      output,
      reasoningSummary,
      timestamp: nowIso(),
    });
  }

  function logAgentEvent({ eventName, details, reasoningSummary }) {
    push({
      kind: 'agent',
      eventName,
      details,
      reasoningSummary,
      timestamp: nowIso(),
    });
  }

  function getAll() {
    return buffer.slice();
  }

  return {
    runId,
    push,
    logToolInvocation,
    logAgentEvent,
    getAll,
  };
}

function setCurrentRunLogger(logger) {
  currentRunLogger = logger;
}

function getCurrentRunLogger() {
  return currentRunLogger;
}

function readAll() {
  if (!fs.existsSync(logFilePath)) return [];
  const raw = fs.readFileSync(logFilePath, 'utf8');
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

module.exports = {
  createRunLogger,
  setCurrentRunLogger,
  getCurrentRunLogger,
  readAll,
  paths: {
    logsDir,
    logFilePath,
  },
};


