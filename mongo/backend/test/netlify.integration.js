import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { handler } from '../../netlify/functions/api.mjs';
import { getCollection, closeDatabase } from '../src/database.js';

function invoke(path, method = 'GET', data, extra = {}) {
  return handler({
    path,
    httpMethod: method,
    headers: { 'content-type': 'application/json', host: 'example.netlify.app' },
    queryStringParameters: null,
    requestContext: { identity: {} },
    body: data ? JSON.stringify(data) : null,
    isBase64Encoded: false,
    ...extra,
  }, {});
}

test('Netlify handler retries initialization, reuses connections and persists CRUD', { timeout: 180000 }, async () => {
  const originalUri = process.env.MONGODB_URI;
  const originalDb = process.env.MONGODB_DB;
  delete process.env.MONGODB_URI;
  let mongo;
  try {
    const unavailable = await invoke('/api/health');
    assert.equal(unavailable.statusCode, 503);
    assert.equal(JSON.parse(unavailable.body).reason, 'configuration_missing');
    assert.equal(unavailable.headers['Cache-Control'], 'no-store');
    assert.doesNotMatch(unavailable.body, /mongodb:\/\/|password|stack/i);
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
    process.env.MONGODB_DB = 'netlify_migration_test';
    const initial = await Promise.all([invoke('/api/health'), invoke('/api/expenses')]);
    assert.deepEqual(initial.map(r => r.statusCode), [200, 200]);
    const collections = await Promise.all([getCollection(), getCollection()]);
    assert.strictEqual(collections[0], collections[1]);
    const data = { category: 'Food & Drink', amount: 0.29, date: '2026-11-28' };
    const created = await invoke('/api/expenses', 'POST', data);
    assert.equal(created.statusCode, 201);
    const { expense } = JSON.parse(created.body);
    assert.match(expense._id, /^[a-f\d]{24}$/);
    const list = await invoke('/.netlify/functions/api/expenses');
    assert.equal(list.statusCode, 200);
    assert.equal(JSON.parse(list.body).expenses[0].amount, 0.29);
    const updated = await invoke(`/api/expenses/${expense._id}`, 'PUT', { ...data, amount: 0.38, category: 'Transport' });
    assert.equal(updated.statusCode, 200);
    assert.equal(JSON.parse(updated.body).expense._id, expense._id);
    assert.equal(JSON.parse(updated.body).expense.amount, 0.38);
    assert.equal((await collections[0].findOne({})).category, 'Transport');
    assert.equal((await invoke('/api/expenses', 'POST', { ...data, amount: -1 })).statusCode, 400);
    assert.equal((await invoke('/api/expenses', 'POST', null, { body: '{broken' })).statusCode, 400);
    assert.equal((await invoke('/api/expenses', 'POST', data, { isBase64Encoded: true, body: Buffer.from(JSON.stringify(data)).toString('base64') })).statusCode, 201);
    assert.equal((await invoke('/api/unknown')).statusCode, 404);
    assert.equal((await invoke('/backend/.env')).statusCode, 404);
    assert.equal((await invoke(`/api/expenses/${expense._id}`, 'DELETE')).statusCode, 204);
    assert.equal((await invoke(`/api/expenses/${expense._id}`, 'DELETE')).statusCode, 404);
    assert.equal((await collections[0].countDocuments()), 1);
  } finally {
    await closeDatabase();
    await mongo?.stop();
    if (originalUri === undefined) delete process.env.MONGODB_URI; else process.env.MONGODB_URI = originalUri;
    if (originalDb === undefined) delete process.env.MONGODB_DB; else process.env.MONGODB_DB = originalDb;
  }
});
