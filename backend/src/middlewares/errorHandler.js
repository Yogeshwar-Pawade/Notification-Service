const env = require('../config/env');

function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  const response = {
    error: message,
  };
  
  // Include error details in development mode
  if (env.nodeEnv === 'development' && err.stack) {
    response.stack = err.stack;
  }
  
  res.status(status).json(response);
}

module.exports = { errorHandler };


