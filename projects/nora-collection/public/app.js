// App start, sign in, tabs, catalog, and My lists.
import { CATEGORY_LABELS, STATUS_LABELS, countMarks, filterItems, formatDate, isValidEmail, markNew, nextStatus, todayIso } from './logic.js';
import { renderChips, renderGrid, toast, updateCardMarks } from './views.js';
import { createMemoryBackend } from './backend-memory.js';
import { createSupabaseBackend } from './backend-supabase.js';
import { initFriends, resetFriends } from './friends.js';

const $ = id => document.getElementById(id);
const state = { items: [], updated: null, marks: {}, filters: { query: '', category: 'all', status: 'all' }, list: 'have' };
let backend = null;
// A password reset link lands here with type=recovery in the address; read it before the database client clears it.
let recovering = /type=recovery/.test(location.hash + location.search);

function pickBackend() {
  if (window.NF_TEST_BACKEND === 'memory') return createMemoryBackend();
  const cfg = window.NF_CONFIG || {};
  if (cfg.supabaseUrl && cfg.supabaseKey && window.supabase) return createSupabaseBackend(cfg);
  return null;
}

function show(screen) {
  for (const id of ['screen-setup', 'screen-auth', 'screen-recover']) $(id).hidden = id !== screen;
  const signedIn = screen === 'app';
  $('tabs').hidden = !signedIn;
  $('header-account').hidden = !signedIn;
  if (!signedIn) for (const tab of document.querySelectorAll('.tab')) tab.hidden = true;
  else showTab();
}

function showTab() {
  const name = (location.hash || '#catalog').slice(1);
  const tab = ['catalog', 'lists', 'friends', 'account'].includes(name) ? name : 'catalog';
  for (const section of document.querySelectorAll('.tab')) section.hidden = section.id !== `tab-${tab}`;
  for (const link of document.querySelectorAll('#tabs a')) {
    if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  if (tab === 'lists') renderLists();
}

async function loadCatalog() {
  try {
    const res = await fetch('data/catalog.json', { cache: 'no-cache' });
    const data = await res.json();
    state.items = markNew(data.items || [], data.baseline, todayIso());
    state.updated = data.updated;
  } catch {
    toast('The catalog did not load. Check your connection and reload.');
  }
}

// Marks change on screen first, then save; a failed save puts the old mark back.
async function onMark(item, pressed) {
  const before = state.marks[item.id] || null;
  const after = nextStatus(before, pressed);
  applyMark(item.id, after);
  try {
    await backend.setMark(item.id, after);
  } catch (err) {
    applyMark(item.id, before);
    toast(`Not saved. ${err.message}`);
  }
}

function applyMark(id, status) {
  if (status) state.marks[id] = status; else delete state.marks[id];
  updateCardMarks(document, id, status);
  renderListSwitch();
  if (state.filters.status !== 'all') renderCatalog();
}

function renderCatalog() {
  const { filters } = state;
  renderChips($('filter-category'), Object.entries(CATEGORY_LABELS), filters.category, v => { filters.category = v; renderCatalog(); });
  renderChips($('filter-status'), Object.entries(STATUS_LABELS), filters.status, v => { filters.status = v; renderCatalog(); });
  const shown = filterItems(state.items, filters, state.marks);
  $('catalog-count').textContent = state.items.length
    ? `${shown.length} of ${state.items.length} items`
    : '';
  const empty = state.items.length
    ? 'No items match. Clear the search or pick another filter.'
    : 'The catalog is empty right now. It fills in after the first catalog update.';
  renderGrid($('catalog-grid'), shown, state.marks, onMark, empty);
}

function renderListSwitch() {
  const counts = countMarks(state.marks, state.items);
  renderChips($('lists-switch'), [['have', `Have (${counts.have})`], ['want', `Want (${counts.want})`]], state.list,
    v => { state.list = v; renderLists(); });
}

function renderLists() {
  renderListSwitch();
  const items = filterItems(state.items, { status: state.list }, state.marks);
  const empty = state.list === 'have'
    ? 'Nothing on your Have list yet. Tap Have on items in the Catalog.'
    : 'Nothing on your Want list yet. Tap Want on items in the Catalog.';
  renderGrid($('lists-grid'), items, state.marks, onMark, empty);
}

async function enterApp() {
  const user = await backend.getUser();
  state.marks = await backend.loadMarks();
  $('account-email').textContent = user.email;
  $('header-email').textContent = user.email;
  $('header-initial').textContent = (user.email || '?').charAt(0).toUpperCase();
  $('account-catalog').textContent = `Catalog updated ${formatDate(state.updated)}, ${state.items.length} items.`;
  renderCatalog();
  await initFriends(backend, state);
  show('app');
}

function authMessage(text) { $('auth-message').textContent = text; }

function readAuthForm() {
  const email = $('auth-email').value;
  const password = $('auth-password').value;
  if (!isValidEmail(email)) { authMessage('Enter an email like name@example.com.'); return null; }
  if (password.length < 6) { authMessage('Enter a password of at least 6 characters.'); return null; }
  return { email, password };
}

function wireAuth() {
  $('auth-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = readAuthForm(); if (!form) return;
    try { await backend.signIn(form.email, form.password); authMessage(''); await enterApp(); }
    catch (err) { authMessage(err.message); }
  });
  $('auth-signup').addEventListener('click', async () => {
    const form = readAuthForm(); if (!form) return;
    try {
      const { needsConfirm } = await backend.signUp(form.email, form.password);
      if (needsConfirm) authMessage('Account created. Open the link in the email we sent, then sign in here.');
      else { authMessage(''); await enterApp(); }
    } catch (err) { authMessage(err.message); }
  });
  $('auth-forgot').addEventListener('click', async () => {
    const email = $('auth-email').value;
    if (!isValidEmail(email)) { authMessage('Enter your email above, then tap Forgot password?'); return; }
    try { await backend.resetPassword(email); authMessage('Check your email for a link to set a new password.'); }
    catch (err) { authMessage(err.message); }
  });
  $('recover-form').addEventListener('submit', async event => {
    event.preventDefault();
    const password = $('recover-password').value;
    if (password.length < 6) { $('recover-message').textContent = 'Enter a password of at least 6 characters.'; return; }
    try {
      await backend.updatePassword(password);
      recovering = false;
      history.replaceState(null, '', location.pathname);
      toast('Password saved.');
      await enterApp();
    }
    catch (err) { $('recover-message').textContent = err.message; }
  });
  $('password-form').addEventListener('submit', async event => {
    event.preventDefault();
    const box = $('new-password');
    if (box.value.length < 6) { $('password-message').textContent = 'Enter a password of at least 6 characters.'; return; }
    try {
      await backend.updatePassword(box.value);
      box.value = ''; $('password-message').textContent = '';
      toast('Password changed.');
    } catch (err) { $('password-message').textContent = err.message; }
  });
  $('password-email').addEventListener('click', async () => {
    const email = $('account-email').textContent;
    try { await backend.resetPassword(email); toast(`Reset link sent to ${email}.`); }
    catch (err) { toast(`Not sent. ${err.message}`); }
  });
  $('sign-out').addEventListener('click', async () => {
    await backend.signOut();
    state.marks = {};
    resetFriends();
    location.hash = '';
    show('screen-auth');
  });
}

async function start() {
  backend = pickBackend();
  $('loading').hidden = true;
  if (!backend) { show('screen-setup'); return; }
  wireAuth();
  $('search').addEventListener('input', event => { state.filters.query = event.target.value; renderCatalog(); });
  window.addEventListener('hashchange', () => { if (!$('tabs').hidden) showTab(); });
  backend.onRecovery(() => { recovering = true; show('screen-recover'); });
  await loadCatalog();
  if (recovering) { show('screen-recover'); return; }
  if (await backend.getUser()) await enterApp(); else show('screen-auth');
}

start();
