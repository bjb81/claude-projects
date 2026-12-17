// In memory backend with the same interface as backend-supabase.js.
// Used by the browser tests. Data lives in localStorage so reloads keep it.
import { normalizeEmail } from './logic.js';

const KEY = 'nf-memory-db';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) return saved;
  } catch { /* fall through to a fresh database */ }
  return { users: structuredClone(window.NF_MEMORY_SEED || {}), session: null };
}

export function createMemoryBackend() {
  const db = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const me = () => (db.session ? db.users[db.session] : null);
  const need = () => { if (!me()) throw new Error('Sign in first.'); return me(); };
  save();

  return {
    kind: 'memory',
    async getUser() { return db.session ? { email: db.session } : null; },
    async signIn(email, password) {
      const user = db.users[normalizeEmail(email)];
      if (!user || user.password !== password) throw new Error('Email or password is wrong.');
      db.session = normalizeEmail(email); save();
    },
    async signUp(email, password) {
      const e = normalizeEmail(email);
      if (db.users[e]) throw new Error('That email already has an account. Sign in instead.');
      if (String(password).length < 6) throw new Error('Use a password of at least 6 characters.');
      db.users[e] = { password, marks: {}, friends: [] };
      db.session = e; save();
      return { needsConfirm: false };
    },
    async resetPassword() { /* the memory backend sends no email */ },
    async updatePassword(password) { need().password = password; save(); },
    async signOut() { db.session = null; save(); },
    onRecovery() { /* no reset links in the memory backend */ },
    async loadMarks() { return { ...need().marks }; },
    async setMark(id, status) {
      const marks = need().marks;
      if (status) marks[id] = status; else delete marks[id];
      save();
    },
    async lookup(email) {
      need();
      const user = db.users[normalizeEmail(email)];
      return user ? { found: true, marks: { ...user.marks } } : { found: false, marks: {} };
    },
    async listFriends() { return [...need().friends]; },
    async addFriend(email) {
      const list = need().friends; const e = normalizeEmail(email);
      if (!list.includes(e)) list.push(e);
      save();
    },
    async removeFriend(email) {
      const user = need(); user.friends = user.friends.filter(f => f !== normalizeEmail(email)); save();
    }
  };
}
