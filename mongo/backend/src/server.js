import { MongoClient } from 'mongodb';
import { createApp } from './app.js';

let client;
let collection;
if (process.env.MONGODB_URI) {
  try {
    client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || 'personal_expense_tracker');
    collection = db.collection('expenses');
    await collection.createIndex({ date: -1 });
    console.log('MongoDB connected.');
  } catch {
    await client?.close();
    console.error('MongoDB connection failed. Check backend environment settings and Atlas network access.');
    process.exit(1);
  }
} else {
  console.log('Preview only: no database configured. Saving and loading expenses require MONGODB_URI.');
}
const port = Number(process.env.PORT || 3000);
const server = createApp({ collection, frontendOrigin: process.env.FRONTEND_ORIGIN }).listen(port, () => {
  console.log(`Personal Expense Tracker: http://localhost:${port}`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => { await client?.close(); process.exit(0); });
  });
}
