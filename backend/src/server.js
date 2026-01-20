const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { startNotificationDispatcher } = require('./services/notificationDispatcher');

function start() {
  const server = http.createServer(app);
  server.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
    // Start background dispatcher that sends FCM notifications at scheduledFor time.
    startNotificationDispatcher({ intervalMs: 15000, batchSize: 25 });
  });
}

start();


