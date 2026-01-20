const { getNotificationsCollection } = require('./mongoClient');
const { getUserFCMTokens } = require('./fcmTokenStore');
const { sendNotificationToDevices } = require('./fcmService');

function toIso(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

/**
 * Atomically claim one due notification for processing.
 * This prevents double-sends if the loop overlaps or if we later run multiple workers.
 */
async function claimNextDue(collection, now) {
  const nowIso = now.toISOString();
  const result = await collection.findOneAndUpdate(
    {
      type: 'CHECK_IN',
      sentAt: null,
      // IMPORTANT: Use $and so we don't overwrite keys (two $or blocks).
      $and: [
        // Support both Date and ISO string scheduledFor values.
        { $or: [{ scheduledFor: { $lte: now } }, { scheduledFor: { $lte: nowIso } }] },
        { $or: [{ processingAt: null }, { processingAt: { $exists: false } }] },
      ],
    },
    {
      $set: { processingAt: now, updatedAt: now },
    },
    {
      sort: { scheduledFor: 1 },
      returnDocument: 'after',
    }
  );
  // Mongo driver return shapes can vary; be defensive.
  if (!result) return null;
  if (Object.prototype.hasOwnProperty.call(result, 'value')) return result.value;
  return result;
}

async function dispatchDueNotificationsBatch({ limit = 25 } = {}) {
  const collection = await getNotificationsCollection();
  const now = new Date();

  let processed = 0;
  while (processed < limit) {
    const doc = await claimNextDue(collection, now);
    if (!doc) break;

    processed += 1;

    try {
      const tokens = await getUserFCMTokens(doc.userId);
      if (!tokens || tokens.length === 0) {
        // No device tokens; release processing lock but keep unsent so it can be delivered later.
        await collection.updateOne(
          { _id: doc._id },
          {
            $set: {
              processingAt: null,
              lastSendError: 'No FCM tokens found for user.',
              updatedAt: new Date(),
            },
          }
        );
        continue;
      }

      // Ensure fields are strings for FCM payload
      const normalized = {
        ...doc,
        scheduledFor: toIso(doc.scheduledFor),
      };

      const result = await sendNotificationToDevices(tokens, normalized);

      if (result && result.success) {
        const sentAt = doc.scheduledFor instanceof Date ? doc.scheduledFor : new Date(doc.scheduledFor);
        await collection.updateOne(
          { _id: doc._id },
          {
            $set: {
              // Record sentAt as the scheduledFor time (as requested).
              sentAt,
              processingAt: null,
              lastSendError: null,
              updatedAt: new Date(),
            },
          }
        );
      } else {
        await collection.updateOne(
          { _id: doc._id },
          {
            $set: {
              processingAt: null,
              lastSendError: result?.error || 'FCM send failed',
              updatedAt: new Date(),
            },
          }
        );
      }
    } catch (err) {
      await collection.updateOne(
        { _id: doc._id },
        {
          $set: {
            processingAt: null,
            lastSendError: err?.message || 'FCM send exception',
            updatedAt: new Date(),
          },
        }
      );
    }
  }

  return { processed };
}

function startNotificationDispatcher({ intervalMs = 15000, batchSize = 25 } = {}) {
  // Run once at startup (sends overdue items)
  dispatchDueNotificationsBatch({ limit: batchSize }).catch((e) => {
    console.error('dispatchDueNotificationsBatch(startup) failed:', e?.message || e);
  });

  return setInterval(() => {
    dispatchDueNotificationsBatch({ limit: batchSize }).catch((e) => {
      console.error('dispatchDueNotificationsBatch(interval) failed:', e?.message || e);
    });
  }, intervalMs);
}

module.exports = {
  startNotificationDispatcher,
  dispatchDueNotificationsBatch,
};


