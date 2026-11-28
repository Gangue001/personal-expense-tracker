import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../../frontend/api-client.js', import.meta.url), 'utf8');
function client(fetchImpl) {
  const context = { AbortSignal };
  runInNewContext(source, context);
  return context.createExpenseClient({ primary:'', fallback:'https://backup.example', fetchImpl });
}
const result = (status, data = {}) => ({ status, ok:status >= 200 && status < 300, json:async () => data });

test('healthy primary serves reads and writes without touching backup', async () => {
  const calls = [];
  const api = client(async (url, options) => { calls.push({url,options}); return result(200,{expenses:[]}); });
  await api.request('/api/expenses');
  await api.request('/api/expenses',{method:'POST',body:'{"amount":1}'});
  assert.deepEqual(calls.map(c=>c.url), ['/api/expenses','/api/expenses']);
  assert.equal(calls[1].options.headers['Content-Type'],'application/json');
  assert.equal(calls[1].options.body,'{"amount":1}');
});

test('failed read switches writes to backup; Refresh can recover primary', async () => {
  const calls = [];
  let primaryAvailable = false;
  const api = client(async (url, options) => {
    calls.push({url,method:options.method || 'GET'});
    return result(url.startsWith('/') && !primaryAvailable ? 503 : 200, {expenses:[]});
  });
  await api.request('/api/expenses');
  await api.request('/api/expenses/id',{method:'PUT',body:'{}'});
  assert.equal(calls.at(-1).url,'https://backup.example/api/expenses/id');
  primaryAvailable = true;
  await api.request('/api/expenses');
  await api.request('/api/expenses',{method:'POST',body:'{}'});
  assert.equal(calls.at(-1).url,'/api/expenses');
});

test('network failure on GET can use backup', async () => {
  const calls = [];
  const api = client(async url => { calls.push(url); if(url.startsWith('/')) throw new Error('offline'); return result(200,{expenses:[]}); });
  await api.request('/api/expenses');
  assert.deepEqual(calls,['/api/expenses','https://backup.example/api/expenses']);
});

for (const method of ['POST','PUT','DELETE']) {
  test(`${method} is never retried after a server error or uncertain network outcome`, async () => {
    for (const networkFailure of [false,true]) {
      let calls = 0;
      const api = client(async () => { calls++; if(networkFailure) throw new Error('timeout'); return result(503,{message:'Unavailable'}); });
      await assert.rejects(api.request('/api/expenses/id',{method,body:'{}'}));
      assert.equal(calls,1);
    }
  });
}

test('invalid JSON does not duplicate a write, while GET may use backup', async () => {
  const calls = [];
  const api = client(async (url,options) => { calls.push({url,method:options.method || 'GET'}); return url.startsWith('/') ? {status:200,ok:true,json:async()=>{throw new Error('bad JSON');}} : result(200,{expenses:[]}); });
  await assert.rejects(api.request('/api/expenses',{method:'POST',body:'{}'}));
  assert.equal(calls.length,1);
  await api.request('/api/expenses');
  assert.equal(calls.length,3);
});

test('unavailable hosts do not loop, and client errors are not retried', async () => {
  for (const [status,expectedCalls] of [[503,2],[400,1]]) {
    let calls=0;
    const api=client(async()=>{calls++;return result(status,{message:'Unavailable'});});
    await assert.rejects(api.request('/api/expenses'));
    assert.equal(calls,expectedCalls);
  }
});

test('local development does not silently fall back to the live database', () => {
  const window = { location:{hostname:'localhost'} };
  runInNewContext(readFileSync(new URL('../../frontend/config.js', import.meta.url),'utf8'), {window});
  assert.equal(window.EXPENSE_API_BASE,'');
  assert.equal(window.EXPENSE_API_FALLBACK,'');
});
