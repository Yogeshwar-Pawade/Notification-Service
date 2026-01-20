const { SCHEDULED_NOTIFICATIONS_Z } = require('../constants/schemas');
const { getNotificationsCollection } = require('./mongoClient');

function validateNotifications(payload) {
  const parsed = SCHEDULED_NOTIFICATIONS_Z.safeParse(payload);
  if (!parsed.success) {
    const message = parsed.error?.message || 'Invalid notifications payload';
    throw new Error(message);
  }
  return parsed.data;
}

function mapDocumentToItem(doc) {
  const scheduledFor =
    doc.scheduledFor instanceof Date ? doc.scheduledFor.toISOString() : doc.scheduledFor;
  return {
    type: doc.type,
    pushNotification: doc.pushNotification,
    message: doc.message,
    reason: doc.reason,
    priority: doc.priority,
    scheduledFor,
    scheduleReason: doc.scheduleReason,
  };
}

async function loadUserNotifications(userId) {
  const collection = await getNotificationsCollection();
  // Drop check-ins scheduled more than 7 days ago.
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const docs = await collection
    .find({
      userId,
      type: 'CHECK_IN',
      // Only return pending (unsent) notifications to the app/agent.
      sentAt: null,
      scheduledFor: { $gte: cutoff },
    })
    .toArray();

  const checkIns = docs.map(mapDocumentToItem);

  return validateNotifications({ checkIns });
}

async function saveUserNotifications(userId, notifications) {
  const payload = validateNotifications(notifications);
  const collection = await getNotificationsCollection();

  const now = new Date();
  const docs = payload.checkIns.map((item) => ({
    ...item,
    userId,
    // Store as Date for correct due queries and comparisons.
    scheduledFor: item.scheduledFor ? new Date(item.scheduledFor) : now,
    // Delivery tracking fields for FCM dispatcher.
    sentAt: null,
    processingAt: null,
    lastSendError: null,
    createdAt: now,
    updatedAt: now,
  }));

  // Replace the user's pending schedule; keep sent history if any exists.
  await collection.deleteMany({ userId, sentAt: null });
  if (docs.length) {
    await collection.insertMany(docs);
  }
}

module.exports = {
  loadUserNotifications,
  saveUserNotifications,
};
