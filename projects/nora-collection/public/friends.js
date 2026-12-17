// Friends tab: look up a friend's lists by email (read only) and keep a saved friends list.
import { countMarks, filterItems, isValidEmail, normalizeEmail } from './logic.js';
import { el, renderChips, renderGrid, toast } from './views.js';

const $ = id => document.getElementById(id);
const view = { backend: null, app: null, saved: [], email: null, marks: {}, list: 'want', wired: false };

export async function initFriends(backend, appState) {
  view.backend = backend;
  view.app = appState;
  if (!view.wired) wire();
  view.saved = await backend.listFriends().catch(() => []);
  renderSaved();
}

export function resetFriends() {
  view.saved = []; view.email = null; view.marks = {};
  $('friend-result').hidden = true;
  $('friend-email').value = '';
  $('friend-message').textContent = '';
  $('saved-friends').replaceChildren();
}

function wire() {
  view.wired = true;
  $('friend-form').addEventListener('submit', event => { event.preventDefault(); open($('friend-email').value); });
  $('friend-save').addEventListener('click', async () => {
    try {
      await view.backend.addFriend(view.email);
      view.saved = [...new Set([...view.saved, view.email])].sort();
      renderSaved(); renderResult();
      toast('Friend saved.');
    } catch (err) { toast(`Not saved. ${err.message}`); }
  });
}

async function open(rawEmail) {
  const message = $('friend-message');
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) { message.textContent = 'Enter an email like name@example.com.'; return; }
  message.textContent = '';
  try {
    const result = await view.backend.lookup(email);
    if (!result.found) {
      $('friend-result').hidden = true;
      message.textContent = `No account uses ${email}. Check the spelling, or ask your friend to create an account.`;
      return;
    }
    view.email = email;
    view.marks = result.marks;
    $('friend-email').value = email;
    renderResult();
  } catch (err) { message.textContent = err.message; }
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
  box.replaceChildren(el('h3', { class: 'small-title', text: 'Saved friends' }), el('ul', { class: 'friend-list' }, ...rows));
}

async function remove(email) {
  try {
    await view.backend.removeFriend(email);
    view.saved = view.saved.filter(e => e !== email);
    renderSaved();
    if (view.email === email) renderResult();
  } catch (err) { toast(`Not removed. ${err.message}`); }
}

function renderResult() {
  $('friend-result').hidden = false;
  $('friend-title').textContent = view.email;
  $('friend-save').hidden = view.saved.includes(view.email);
  const counts = countMarks(view.marks, view.app.items);
  renderChips($('friend-switch'), [['want', `Wants (${counts.want})`], ['have', `Has (${counts.have})`]], view.list,
    v => { view.list = v; renderResult(); });
  const items = filterItems(view.app.items, { status: view.list }, view.marks);
  const empty = view.list === 'want' ? 'Their Want list is empty.' : 'Their Have list is empty.';
  renderGrid($('friend-grid'), items, view.marks, null, empty);
}
