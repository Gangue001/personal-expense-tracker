import { MongoClient } from 'mongodb';

let connection;
let client;

// Share one connection pool across requests handled by a warm function instance.
export function getCollection() {
  if (connection) return connection;
  if (!process.env.MONGODB_URI) {
    return Promise.reject(new Error('Database is not configured.'));
  }
  const nextClient = new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 5,
    minPoolSize: 0,
    maxIdleTimeMS: 60000,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    socketTimeoutMS: 10000,
    waitQueueTimeoutMS: 8000,
  });
  connection = (async () => {
    try {
      await nextClient.connect();
      const collection = nextClient.db(process.env.MONGODB_DB || 'personal_expense_tracker').collection('expenses');
      await collection.createIndex({ date: -1 });
      client = nextClient;
      return collection;
    } catch (error) {
      connection = undefined;
      await nextClient.close();
      throw error;
    }
  })();
  return connection;
}

// For local server shutdown and isolated tests; never close after each function call.
export async function closeDatabase() {
  await client?.close();
  client = undefined;
  connection = undefined;
}
