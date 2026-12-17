// Friends tab: add a friend by email (saved at once), open a saved friend with one tap,
// and search and filter that friend's Have and Want lists (read only).
import { CATEGORY_LABELS, countMarks, filterItems, isValidEmail, normalizeEmail } from './logic.js';
import { el, renderChips, renderGrid, toast } from './views.js';

const $ = id => document.getElementById(id);
const view = {
  backend: null, app: null, saved: [], email: null, marks: {}, list: 'want',
  filters: { query: '', category: 'all' }, wired: false
};

export async function initFriends(backend, appState) {
  view.backend = backend;
  view.app = appState;
  if (!view.wired) wire();
  view.saved = await backend.listFriends().catch(() => []);
  renderSaved();
}

export function resetFriends() {
  view.saved = []; view.email = null; view.marks = {};
  view.filters = { query: '', category: 'all' };
  $('friend-result').hidden = true;
  $('friend-email').value = '';
  $('friend-search').value = '';
  $('friend-message').textContent = '';
  $('saved-friends').replaceChildren();
}

function wire() {
  view.wired = true;
  $('friend-form').addEventListener('submit', event => { event.preventDefault(); add($('friend-email').value); });
  $('friend-search').addEventListener('input', event => { view.filters.query = event.target.value; renderResult(); });
}

/** Look up the email; if an account uses it, save it as a friend and show their lists. */
async function add(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!(await open(email))) return;
  if (view.saved.includes(email)) { toast(`${email} is already in your friends.`); return; }
  try {
    await view.backend.addFriend(email);
    view.saved = [...new Set([...view.saved, email])].sort();
    renderSaved();
    $('friend-email').value = '';
    toast('Friend added.');
  } catch (err) { toast(`Not added. ${err.message}`); }
}

/** Show a friend's lists. Returns true when an account uses the email. */
async function open(email) {
  const message = $('friend-message');
  if (!isValidEmail(email)) { message.textContent = 'Enter an email like name@example.com.'; return false; }
  message.textContent = '';
  try {
    const result = await view.backend.lookup(email);
    if (!result.found) {
      $('friend-result').hidden = true;
      message.textContent = `No account uses ${email}. Check the spelling, or ask your friend to create an account.`;
      return false;
    }
    if (view.email !== email) {
      view.filters = { query: '', category: 'all' };
      $('friend-search').value = '';
    }
    view.email = email;
    view.marks = result.marks;
    renderResult();
    return true;
  } catch (err) { message.textContent = err.message; return false; }
}

function renderSaved() {
  const box = $('saved-friends');
  if (!view.saved.length) { box.replaceChildren(); return; }
  const rows = view.saved.map(email => el('li', { class: 'friend-row' },
    el('button', { type: 'button', class: 'friend-open', text: email, onclick: () => open(email) }),
    el('button', {
      type: 'button', class: 'link remove', 'aria-label': `Remove ${email}`, text: 'Remove',
      onclick: () => remove(email)
    })));
  box.replaceChildren(el('h3', { class: 'small-title', text: 'Your friends' }), el('ul', { class: 'friend-list' }, ...rows));
}

async function remove(email) {
  try {
    await view.backend.removeFriend(email);
    view.saved = view.saved.filter(e => e !== email);
    renderSaved();
    if (view.email === email) { view.email = null; $('friend-result').hidden = true; }
  } catch (err) { toast(`Not removed. ${err.message}`); }
}

function renderResult() {
  $('friend-result').hidden = false;
  $('friend-title').textContent = view.email;
  const counts = countMarks(view.marks, view.app.items);
  renderChips($('friend-switch'), [['want', `Wants (${counts.want})`], ['have', `Has (${counts.have})`]], view.list,
    v => { view.list = v; renderResult(); });
  renderChips($('friend-category'), Object.entries(CATEGORY_LABELS), view.filters.category,
    v => { view.filters.category = v; renderResult(); });
  const total = counts[view.list];
  const items = filterItems(view.app.items, { ...view.filters, status: view.list }, view.marks);
  $('friend-count').textContent = total ? `${items.length} of ${total} items` : '';
  const filtered = view.filters.query || view.filters.category !== 'all';
  const empty = total && filtered
    ? 'No items match. Clear the search or pick another filter.'
    : (view.list === 'want' ? 'Their Want list is empty.' : 'Their Have list is empty.');
  renderGrid($('friend-grid'), items, view.marks, null, empty);
}
