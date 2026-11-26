import test from 'node:test';
import assert from 'node:assert/strict';
import { validateExpense } from '../src/expense.js';

const valid = { category: 'Food & Drink', amount: 12.34, date: '2026-11-26' };
test('accepts three required fields and cent amounts', () => {
  assert.equal(validateExpense(valid), null);
  assert.equal(validateExpense({ ...valid, amount: 0.29, date: '2024-02-29' }), null);
});
test('rejects missing, unexpected and unsafe inputs', () => {
  for (const body of [null, [], {}, { ...valid, _id: 'supplied' }, { ...valid, category: '<script>' },
    { ...valid, amount: '12' }, { ...valid, amount: 0 }, { ...valid, amount: -1 },
    { ...valid, amount: 1.001 }, { ...valid, amount: Infinity }, { ...valid, amount: 1000001 },
    { ...valid, date: '2026-02-29' }, { ...valid, date: '2026-04-31' },
    { ...valid, date: '26/11/2026' }, { ...valid, date: '0000-01-01' }]) {
    assert.equal(typeof validateExpense(body), 'string', JSON.stringify(body));
  }
});
