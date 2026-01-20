const env = require('../config/env');

function health(req, res) {
  res.status(200).json({
    status: 'ok',
    env: env.nodeEnv,
    timestamp: new Date().toISOString()
  });
}

module.exports = { health };







