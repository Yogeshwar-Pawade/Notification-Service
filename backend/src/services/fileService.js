const fs = require('fs');
const path = require('path');

const OUTPUTS_DIR = path.resolve(__dirname, '../../../logs/outputs');

function ensureOutputsDirectory() {
  if (!fs.existsSync(OUTPUTS_DIR)) {
    fs.mkdirSync(OUTPUTS_DIR, { recursive: true });
  }
}

function generateTimestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function writeStructuredOutput(result) {
  ensureOutputsDirectory();
  
  const runId = result?.logs?.[0]?.runId || `${Date.now()}`;
  const timestamp = generateTimestamp();
  
  const structured = {
    personaInfo: result.personaInfo,
    checkIns: result.checkIns,
  };
  
  const filename = `structured-${timestamp}-${runId}.json`;
  const filepath = path.join(OUTPUTS_DIR, filename);
  
  fs.writeFileSync(filepath, JSON.stringify(structured, null, 2), 'utf8');
  
  return filepath;
}

module.exports = {
  writeStructuredOutput,
};
