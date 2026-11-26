/* All displayed expenses come from the Express API. No sample records or localStorage. */
const API = (window.EXPENSE_API_BASE || '').replace(/\/$/, '');
const $ = id => document.getElementById(id);
const form = $('expense-form');
const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const colors = { 'Food & Drink': '#326b54', Transport: '#88a761', Shopping: '#bbbd72', Bills: '#669d93', Entertainment: '#ac91bd', Health: '#d0a67a', Other: '#9ca7a3' };
let expenses = [];
let editingId = null;
let deletingId = null;
let busy = false;
let loaded = false;
const localDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = localDate(new Date());
$('date').value = today;
$('summary-month').value = today.slice(0, 7);

function status(message = '', error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}
function setBusy(value) {
  busy = value;
  form.querySelectorAll('input, select, button').forEach(el => { el.disabled = value; });
  $('refresh-button').disabled = value;
  document.querySelectorAll('.row-action').forEach(el => { el.disabled = value; });
  $('confirm-delete').disabled = value;
  $('keep-expense').disabled = value;
}
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API}${path}`, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(options.method && options.method !== 'GET' ? 15000 : 75000) });
  } catch {
    throw new Error('Cannot reach the server. Make sure the backend is running, then select Refresh.');
  }
  if (response.status === 204) return null;
  let data;
  try { data = await response.json(); } catch { throw new Error('The API is unavailable. Open this page through the Express server or set the backend URL in config.js.'); }
  if (!response.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function categoryLabel(category) {
  const label = element('span', 'category-name');
  const dot = element('span', 'category-dot');
  dot.style.backgroundColor = colors[category] || colors.Other;
  dot.setAttribute('aria-hidden', 'true');
  label.append(dot, document.createTextNode(category));
  return label;
}
function renderMonthlySummary() {
  const month = $('summary-month').value;
  if (!/^\d{4}-\d{2}$/.test(month)) return;
  const monthName = new Date(`${month}-01T12:00:00`).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
  $('month-label').textContent = monthName;
  if (!loaded) return;
  const categories = new Map();
  let monthCents = 0;
  for (const expense of expenses) {
    if (!expense.date.startsWith(`${month}-`)) continue;
    const cents = Math.round(expense.amount * 100);
    monthCents += cents;
    categories.set(expense.category, (categories.get(expense.category) || 0) + cents);
  }
  const monthAmount = money.format(monthCents / 100);
  $('month-total').textContent = monthAmount;
  $('month-legend').replaceChildren();
  const chart = $('month-chart');
  const segments = [];
  const descriptions = [];
  let cumulativeCents = 0;
  for (const [category, cents] of [...categories].sort((a, b) => b[1] - a[1])) {
    const start = cumulativeCents / monthCents * 100;
    cumulativeCents += cents;
    const end = cumulativeCents / monthCents * 100;
    const percent = `${Number((cents / monthCents * 100).toFixed(1))}%`;
    segments.push(`${colors[category] || colors.Other} ${start}% ${end}%`);
    const item = element('li', 'month-legend-item');
    const value = element('span', 'month-legend-value', percent);
    value.append(element('small', '', money.format(cents / 100)));
    item.append(categoryLabel(category), value);
    $('month-legend').append(item);
    descriptions.push(`${category}: ${percent}, ${money.format(cents / 100)}`);
  }
  chart.style.background = segments.length ? `conic-gradient(${segments.join(', ')})` : 'var(--line)';
  $('chart-amount').textContent = monthAmount;
  $('month-chart-message').hidden = monthCents > 0;
  $('month-chart-message').textContent = `No expenses recorded for ${monthName}.`;
  chart.setAttribute('aria-label', monthCents ? `${monthName} total ${monthAmount}. Category shares. ${descriptions.join('; ')}.` : `No expenses recorded for ${monthName}.`);
}
$('summary-month').addEventListener('change', renderMonthlySummary);
renderMonthlySummary();

function render() {
  const totals = new Map();
  let totalCents = 0;
  for (const expense of expenses) {
    const cents = Math.round(expense.amount * 100);
    totalCents += cents;
    totals.set(expense.category, (totals.get(expense.category) || 0) + cents);
  }
  $('total').textContent = money.format(totalCents / 100);
  renderMonthlySummary();
  $('list-count').textContent = `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'} recorded`;
  $('breakdown').replaceChildren();
  if (!expenses.length) $('breakdown').append(element('p', 'empty-copy', 'No expenses recorded.'));
  for (const [category, cents] of [...totals].sort((a, b) => b[1] - a[1])) {
    const row = element('div', 'category-row');
    const track = element('div', 'bar-track');
    const bar = element('div', 'bar-fill');
    const share = cents / totalCents * 100;
    bar.style.width = `${share}%`;
    bar.style.backgroundColor = colors[category] || colors.Other;
    track.setAttribute('aria-hidden', 'true');
    track.append(bar);
    const amount = element('div', 'category-total', money.format(cents / 100));
    amount.append(element('small', '', `${Number(share.toFixed(1))}%`));
    row.append(categoryLabel(category), track, amount);
    $('breakdown').append(row);
  }
  $('expense-list').replaceChildren();
  expenses.sort((a, b) => b.date.localeCompare(a.date) || b._id.localeCompare(a._id));
  for (const expense of expenses) {
    const row = element('tr');
    const category = element('td');
    category.append(categoryLabel(expense.category));
    const date = new Date(`${expense.date}T12:00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
    const actions = element('td');
    const group = element('div', 'action-group');
    for (const action of ['Edit', 'Delete']) {
      const button = element('button', `row-action ${action.toLowerCase()}`, action);
      button.type = 'button';
      button.setAttribute('aria-label', `${action} ${expense.category}, ${money.format(expense.amount)}, ${date}`);
      button.addEventListener('click', () => {
        if (busy) return;
        if (action === 'Edit') startEdit(expense);
        else {
          deletingId = expense._id;
          $('delete-description').textContent = `${expense.category} · ${money.format(expense.amount)} · ${date}`;
          $('delete-dialog').showModal();
          $('keep-expense').focus();
        }
      });
      group.append(button);
    }
    actions.append(group);
    row.append(category, element('td', 'date-cell', date), element('td', 'money-col', money.format(expense.amount)), actions);
    $('expense-list').append(row);
  }
  $('empty-state').hidden = expenses.length > 0;
}
function resetForm() {
  editingId = null;
  form.reset();
  $('date').value = localDate(new Date());
  $('form-title').textContent = 'Add an expense';
  $('submit-button').replaceChildren(document.createTextNode('Add expense '), element('span', '', '＋'));
  $('cancel-edit').hidden = true;
}
function startEdit(expense) {
  editingId = expense._id;
  $('category').value = expense.category;
  $('amount').value = expense.amount.toFixed(2);
  $('date').value = expense.date;
  $('form-title').textContent = 'Edit expense';
  $('submit-button').textContent = 'Save changes';
  $('cancel-edit').hidden = false;
  form.scrollIntoView({ behavior: 'instant', block: 'center' });
  $('category').focus();
}
async function loadExpenses() {
  if (busy) return;
  setBusy(true);
  status('Loading your expenses… This may take a minute.');
  try {
    const data = await request('/api/expenses');
    expenses = data.expenses;
    loaded = true;
    // A refresh may reflect a record removed from another browser window.
    if (editingId && !expenses.some(item => item._id === editingId)) resetForm();
    render();
    status();
  } catch (error) {
    status(`${error.message}${loaded ? ' Displayed records are from the last successful load.' : ''}`, true);
  } finally { setBusy(false); }
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !form.reportValidity()) return;
  const amount = Number($('amount').value);
  const payload = { category: $('category').value, amount, date: $('date').value };
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000 || Math.abs(amount * 100 - Math.round(amount * 100)) > .000001) {
    status('Enter an amount greater than zero with at most two decimal places.', true);
    return;
  }
  if (!loaded) { status('Load your records successfully before saving. Check the connection and select Refresh.', true); return; }
  const id = editingId;
  setBusy(true);
  status('Saving expense…');
  try {
    const data = await request(`/api/expenses${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    if (id) expenses = expenses.map(item => item._id === id ? data.expense : item);
    else expenses.push(data.expense);
    render();
    resetForm();
    status(id ? 'Expense updated.' : 'Expense added.');
  } catch (error) { status(error.message, true); }
  finally { setBusy(false); }
});
$('cancel-edit').addEventListener('click', resetForm);
$('refresh-button').addEventListener('click', loadExpenses);
$('keep-expense').addEventListener('click', () => { $('delete-dialog').close(); deletingId = null; });
$('delete-dialog').addEventListener('cancel', event => { if (busy) event.preventDefault(); else deletingId = null; });
$('confirm-delete').addEventListener('click', async () => {
  if (!deletingId || busy) return;
  setBusy(true);
  try {
    await request(`/api/expenses/${deletingId}`, { method: 'DELETE' });
    expenses = expenses.filter(item => item._id !== deletingId);
    if (editingId === deletingId) resetForm();
    render();
    status('Expense deleted.');
  } catch (error) { status(error.message, true); }
  finally { $('delete-dialog').close(); deletingId = null; setBusy(false); }
});
loadExpenses();
