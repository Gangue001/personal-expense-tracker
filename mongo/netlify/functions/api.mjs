import serverless from 'serverless-http';
import { createApp } from '../../backend/src/app.js';
import { getCollection } from '../../backend/src/database.js';

let application;
function getHandler() {
  if (!application) {
    application = getCollection()
      .then(collection => serverless(createApp({ collection })))
      .catch(error => {
        application = undefined;
        throw error;
      });
  }
  return application;
}

export async function handler(event, context) {
  try {
    const handle = await getHandler();
    // Support both the public /api URL and the direct function URL.
    const path = event.path.replace(/^\/\.netlify\/functions\/api(?=\/|$)/, '/api');
    return await handle({ ...event, path }, context);
  } catch (error) {
    const reason = !process.env.MONGODB_URI ? 'configuration_missing'
      : error?.name === 'MongoParseError' ? 'configuration_invalid'
      : [18, 8000].includes(error?.code) ? 'database_authentication_failed'
      : error?.name === 'MongoServerSelectionError' ? 'database_unreachable'
      : 'database_connection_failed';
    console.error('Expense API unavailable:', reason);
    // Never expose the URI, credentials, database errors or stack traces.
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ message: 'Unable to reach the database. Please try again shortly.', ...(event.path.endsWith('/health') ? { status: 'unavailable', reason } : {}) }),
    };
  }
}
