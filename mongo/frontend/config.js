// Use the Netlify API first. Database credentials stay in backend environment variables.
window.EXPENSE_API_BASE = '';
// Keep the existing classroom site usable if the temporary Atlas rule expires.
// Local development and preview sites never silently use the production backup.
window.EXPENSE_API_FALLBACK = window.location.hostname === 'thunderous-cupcake-17b4f3.netlify.app'
  ? 'https://personal-expense-tracker-khbl.onrender.com'
  : '';
