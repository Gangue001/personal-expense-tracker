import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { getCollection, closeDatabase } from './database.js';

let collection;
if (process.env.MONGODB_URI) {
  try {
    collection = await getCollection();
    console.log('MongoDB connected.');
  } catch {
    console.error('MongoDB connection failed. Check backend environment settings and Atlas network access.');
    process.exit(1);
  }
} else {
  console.log('Preview only: no database configured. Saving and loading expenses require MONGODB_URI.');
}
const port = Number(process.env.PORT || 3000);
const server = createApp({ collection, frontendOrigin: process.env.FRONTEND_ORIGIN, frontendDirectory: fileURLToPath(new URL('../../frontend/', import.meta.url)) }).listen(port, () => {
  console.log(`Personal Expense Tracker: http://localhost:${port}`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => { await closeDatabase(); process.exit(0); });
  });
}
