import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, Decimal128 } from 'mongodb';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';

test('HTTP CRUD persists to an isolated real MongoDB instance', { timeout: 180000 }, async () => {
  const mongo = await MongoMemoryServer.create();
  const client = new MongoClient(mongo.getUri());
  let server;
  try {
    await client.connect();
    const collection = client.db('expense_integration_test').collection('expenses');
    server = createApp({ collection, frontendOrigin: 'https://frontend.example', frontendDirectory: fileURLToPath(new URL('../../frontend/', import.meta.url)) }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    const call = (path, method = 'GET', body) => fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    assert.equal((await call('/api/health')).status, 200);
    assert.equal((await fetch(base)).status, 200);
    // Backend environment/source files cannot be served as frontend assets.
    assert.equal((await fetch(`${base}/backend/.env`)).status, 404);
    assert.deepEqual((await (await call('/api/expenses')).json()).expenses, []);
    const data = { category: 'Food & Drink', amount: 0.29, date: '2026-11-26' };
    const created = await call('/api/expenses', 'POST', data);
    assert.equal(created.status, 201);
    const { expense } = await created.json();
    assert.match(expense._id, /^[a-f\d]{24}$/);
    const stored = await collection.findOne({});
    assert.ok(stored.amount instanceof Decimal128);
    assert.equal(stored.amount.toString(), '0.29');
    const second = await (await call('/api/expenses', 'POST', { ...data, amount: 0.1, category: 'Transport' })).json();
    let list = (await (await call('/api/expenses')).json()).expenses;
    assert.equal(list.reduce((sum, row) => sum + Math.round(row.amount * 100), 0), 39);
    const update = await call(`/api/expenses/${expense._id}`, 'PUT', { ...data, amount: 27.5, category: 'Shopping' });
    assert.equal(update.status, 200);
    assert.equal((await update.json()).expense.amount, 27.5);
    // Fresh request verifies persistence after a change, independent of client state.
    list = (await (await call('/api/expenses')).json()).expenses;
    assert.equal(list.find(row => row._id === expense._id).category, 'Shopping');
    assert.equal((await call('/api/expenses', 'POST', { ...data, amount: -1 })).status, 400);
    assert.equal((await call(`/api/expenses/${expense._id}`, 'PUT', { ...data, date: '2026-02-30' })).status, 400);
    assert.equal((await call('/api/expenses', 'POST', { ...data, _id: 'x' })).status, 400);
    assert.equal((await call('/api/expenses/bad-id', 'DELETE')).status, 400);
    assert.equal((await call('/api/expenses/000000000000000000000000', 'PUT', data)).status, 404);
    assert.equal((await call(`/api/expenses/${expense._id}`, 'DELETE')).status, 204);
    assert.equal((await call(`/api/expenses/${expense._id}`, 'DELETE')).status, 404);
    assert.equal((await collection.countDocuments()), 1);
    assert.equal((await call(`/api/expenses/${second.expense._id}`, 'DELETE')).status, 204);
    assert.equal((await collection.countDocuments()), 0);
    const preflight = await fetch(`${base}/api/expenses`, { method: 'OPTIONS', headers: { Origin: 'https://frontend.example' } });
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://frontend.example');
    const untrusted = await fetch(`${base}/api/expenses`, { headers: { Origin: 'https://other.example' } });
    assert.equal(untrusted.headers.get('access-control-allow-origin'), null);
    const malformed = await fetch(`${base}/api/expenses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken' });
    assert.equal(malformed.status, 400);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await client.close();
    await mongo.stop();
  }
});

test('unconfigured preview reports unavailable, not fake records', async () => {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/expenses`);
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal('expenses' in body, false);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
