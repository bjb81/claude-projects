// Shared setup: in memory backend, two seeded accounts, and a fixed fixture catalog.
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('../fixtures/catalog.json', import.meta.url));

export const SEED = {
  'brad@example.com': { password: 'secret1', marks: { A466: 'have', A93: 'want' }, friends: [] },
  'amy@example.com': { password: 'secret2', marks: { A465: 'want', A311: 'have', K9: 'want' }, friends: [] }
};

/** signedIn: email to start signed in as, or null for signed out. */
/** now: optional fixed date and time (for the New badge), as an ISO string. */
export async function setup(page, { signedIn = 'brad@example.com', memory = true, routeCatalog = true, now = null } = {}) {
  if (now) await page.clock.setFixedTime(new Date(now));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (routeCatalog) await page.route('**/data/catalog.json', route => route.fulfill({ path: fixture, contentType: 'application/json' }));
  await page.addInitScript(({ seed, session, memory }) => {
    if (!memory) return;
    window.NF_TEST_BACKEND = 'memory';
    window.NF_MEMORY_SEED = seed;
    if (!localStorage.getItem('nf-memory-db')) {
      localStorage.setItem('nf-memory-db', JSON.stringify({ users: seed, session }));
    }
  }, { seed: SEED, session: signedIn, memory });
  await page.goto('/');
  return errors;
}

export const card = (page, id) => page.locator(`#catalog-grid .card[data-id="${id}"]`);
