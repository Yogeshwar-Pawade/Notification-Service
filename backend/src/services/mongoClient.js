const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB;
const MONGODB_NOTIFICATIONS_COLLECTION =
  process.env.MONGODB_NOTIFICATIONS_COLLECTION || 'notifications';

let cachedClient = null;
let cachedDb = null;

async function getDb() {
  if (cachedDb) return cachedDb;
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI environment variable.');
  }
  if (!MONGODB_DB) {
    throw new Error('Missing MONGODB_DB environment variable.');
  }

  cachedClient = new MongoClient(MONGODB_URI, { ignoreUndefined: true });
  await cachedClient.connect();
  cachedDb = cachedClient.db(MONGODB_DB);
  return cachedDb;
}

async function getNotificationsCollection() {
  const db = await getDb();
  return db.collection(MONGODB_NOTIFICATIONS_COLLECTION);
}

module.exports = {
  getDb,
  getNotificationsCollection,
};
