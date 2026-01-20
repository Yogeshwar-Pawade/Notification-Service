const { getDb } = require('./mongoClient');

const FCM_TOKENS_COLLECTION = process.env.FCM_TOKENS_COLLECTION || 'fcmTokens';

/**
 * Get FCM tokens collection
 */
async function getFCMTokensCollection() {
  const db = await getDb();
  return db.collection(FCM_TOKENS_COLLECTION);
}

/**
 * Save FCM token for a user
 */
async function saveFCMToken(userId, token) {
  try {
    const collection = await getFCMTokensCollection();
    
    // Upsert: update if exists, insert if not
    await collection.updateOne(
      { userId, token },
      {
        $set: {
          userId,
          token,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log(`FCM token saved for user: ${userId}`);
    return { success: true };
  } catch (error) {
    console.error(`Error saving FCM token for user ${userId}:`, error.message);
    throw error;
  }
}

/**
 * Get all FCM tokens for a user
 */
async function getUserFCMTokens(userId) {
  try {
    const collection = await getFCMTokensCollection();
    const tokens = await collection.find({ userId }).toArray();
    return tokens.map(doc => doc.token);
  } catch (error) {
    console.error(`Error fetching FCM tokens for user ${userId}:`, error.message);
    return [];
  }
}

/**
 * Delete a specific FCM token
 */
async function deleteFCMToken(userId, token) {
  try {
    const collection = await getFCMTokensCollection();
    await collection.deleteOne({ userId, token });
    console.log(`FCM token deleted for user: ${userId}`);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting FCM token for user ${userId}:`, error.message);
    throw error;
  }
}

/**
 * Delete all FCM tokens for a user
 */
async function deleteAllUserFCMTokens(userId) {
  try {
    const collection = await getFCMTokensCollection();
    const result = await collection.deleteMany({ userId });
    console.log(`Deleted ${result.deletedCount} FCM tokens for user: ${userId}`);
    return { success: true, deletedCount: result.deletedCount };
  } catch (error) {
    console.error(`Error deleting all FCM tokens for user ${userId}:`, error.message);
    throw error;
  }
}

module.exports = {
  saveFCMToken,
  getUserFCMTokens,
  deleteFCMToken,
  deleteAllUserFCMTokens,
};

