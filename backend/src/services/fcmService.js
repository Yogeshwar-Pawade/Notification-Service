const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase Admin SDK
let initialized = false;

function initializeFirebaseAdmin() {
  if (initialized) return;
  
  try {
    // We expect the service account JSON to live in `backend/firebase-service-account.json`.
    // Users may set FIREBASE_SERVICE_ACCOUNT_PATH in multiple ways (relative or absolute),
    // so we try a few sensible resolutions.
    const backendRoot = path.resolve(__dirname, '..', '..'); // backend/
    const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

    const candidatePaths = [];
    if (configuredPath) {
      // If it's absolute, keep it. If it's relative, resolve from backend root.
      candidatePaths.push(path.isAbsolute(configuredPath) ? configuredPath : path.resolve(backendRoot, configuredPath));
      // Also try relative to process cwd (sometimes nodemon cwd differs).
      candidatePaths.push(path.resolve(process.cwd(), configuredPath));
    }
    // Default fallback: backend/firebase-service-account.json
    candidatePaths.push(path.resolve(backendRoot, 'firebase-service-account.json'));

    const existingPath = candidatePaths.find((p) => {
      try {
        return fs.existsSync(p);
      } catch {
        return false;
      }
    });

    const serviceAccount = existingPath ? require(existingPath) : null;

    if (serviceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      initialized = true;
      console.log('Firebase Admin SDK initialized successfully');
    } else {
      console.warn(
        'Firebase service account not configured. FCM notifications will not work. ' +
          `Tried: ${candidatePaths.join(', ')}`
      );
    }
  } catch (error) {
    console.error('Error initializing Firebase Admin SDK:', error.message);
  }
}

// Initialize on module load
initializeFirebaseAdmin();

/**
 * Send push notification to a specific device token
 */
async function sendNotificationToDevice(token, notification) {
  if (!initialized) {
    console.warn('Firebase not initialized. Skipping notification send.');
    return { success: false, error: 'Firebase not initialized' };
  }

  try {
    const message = {
      notification: {
        title: notification.pushNotification || 'Abby Agent',
        body: notification.message || '',
      },
      data: {
        notificationId: notification._id?.toString() || '',
        type: notification.type || 'CHECK_IN',
        priority: notification.priority?.toString() || '2',
        scheduledFor: notification.scheduledFor || '',
        reason: notification.reason || '',
      },
      token: token,
    };

    const response = await admin.messaging().send(message);
    console.log('Successfully sent notification:', response);
    return { success: true, messageId: response };
  } catch (error) {
    console.error('Error sending notification:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send push notifications to multiple device tokens
 */
async function sendNotificationToDevices(tokens, notification) {
  if (!initialized || !tokens || tokens.length === 0) {
    return { success: false, error: 'Firebase not initialized or no tokens provided' };
  }

  try {
    const message = {
      notification: {
        title: notification.pushNotification || 'Abby Agent',
        body: notification.message || '',
      },
      data: {
        notificationId: notification._id?.toString() || '',
        type: notification.type || 'CHECK_IN',
        priority: notification.priority?.toString() || '2',
        scheduledFor: notification.scheduledFor || '',
        reason: notification.reason || '',
      },
      tokens: tokens,
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`Successfully sent ${response.successCount} notifications`);
    
    // Log failed tokens
    if (response.failureCount > 0) {
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          console.error(`Failed to send to token ${tokens[idx]}:`, resp.error);
        }
      });
    }

    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.error('Error sending notifications:', error.message);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendNotificationToDevice,
  sendNotificationToDevices,
};

