export const CATEGORIES = ['Food & Drink', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Other'];

export function validateExpense(body) {
  if (!body || Array.isArray(body) || typeof body !== 'object') return 'Enter category, amount and date.';
  if (Object.keys(body).some(key => !['category', 'amount', 'date'].includes(key))) return 'Only category, amount and date are accepted.';
  if (!CATEGORIES.includes(body.category)) return 'Choose a valid category.';
  if (typeof body.amount !== 'number' || !Number.isFinite(body.amount) || body.amount <= 0 || body.amount > 1000000) return 'Amount must be greater than 0 and no more than 1,000,000.';
  if (Math.abs(body.amount * 100 - Math.round(body.amount * 100)) > 0.000001) return 'Amount can have at most two decimal places.';
  if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return 'Use a valid date in YYYY-MM-DD format.';
  const parsed = new Date(`${body.date}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== body.date || body.date < '1900-01-01') return 'Use a real calendar date from 1900 onwards.';
  return null;
}
