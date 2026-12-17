// Supabase backend: accounts, the shared collection table, and friend lookups.
// Table and function definitions are in supabase/setup.sql.
import { normalizeEmail } from './logic.js';

function check({ data, error }) {
  if (error) throw new Error(friendly(error.message));
  return data;
}

function friendly(message = '') {
  if (/invalid login credentials/i.test(message)) return 'Email or password is wrong.';
  if (/email not confirmed/i.test(message)) return 'Confirm your email first. Check your inbox for the link.';
  if (/already registered/i.test(message)) return 'That email already has an account. Sign in instead.';
  if (/password should be/i.test(message)) return 'Use a password of at least 6 characters.';
  if (/rate limit/i.test(message)) return 'Too many emails went out this hour. Try again in an hour.';
  if (/not authorized/i.test(message)) return 'The app cannot send email to this address yet. Ask Brad to reset it.';
  if (/failed to fetch|network/i.test(message)) return 'No connection. Check your internet and try again.';
  return message || 'Something went wrong. Try again.';
}

export function createSupabaseBackend({ supabaseUrl, supabaseKey }) {
  const client = window.supabase.createClient(supabaseUrl, supabaseKey);
  const appUrl = location.origin + location.pathname;
  let userId = null;

  async function uid() {
    if (userId) return userId;
    const { data } = await client.auth.getUser();
    if (!data.user) throw new Error('Sign in first.');
    userId = data.user.id;
    return userId;
  }

  return {
    kind: 'supabase',
    async getUser() {
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      userId = user?.id || null;
      return user ? { email: user.email } : null;
    },
    async signIn(email, password) {
      check(await client.auth.signInWithPassword({ email: normalizeEmail(email), password }));
    },
    async signUp(email, password) {
      const data = check(await client.auth.signUp({
        email: normalizeEmail(email), password, options: { emailRedirectTo: appUrl }
      }));
      return { needsConfirm: !data.session };
    },
    async resetPassword(email) {
      check(await client.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo: appUrl }));
    },
    async updatePassword(password) { check(await client.auth.updateUser({ password })); },
    async signOut() { userId = null; await client.auth.signOut(); },
    onRecovery(callback) {
      client.auth.onAuthStateChange(event => { if (event === 'PASSWORD_RECOVERY') callback(); });
    },
    async loadMarks() {
      const rows = check(await client.from('collection').select('item_id,status').eq('user_id', await uid()));
      return Object.fromEntries(rows.map(r => [r.item_id, r.status]));
    },
    async setMark(id, status) {
      const user_id = await uid();
      if (status) {
        check(await client.from('collection').upsert({ user_id, item_id: id, status, updated_at: new Date().toISOString() }));
      } else {
        check(await client.from('collection').delete().eq('user_id', user_id).eq('item_id', id));
      }
    },
    async lookup(email) {
      const data = check(await client.rpc('lists_for_email', { p_email: normalizeEmail(email) }));
      const marks = Object.fromEntries((data?.items || []).map(r => [r.item_id, r.status]));
      return { found: Boolean(data?.found), marks };
    },
    async listFriends() {
      const rows = check(await client.from('friends').select('friend_email').eq('user_id', await uid()).order('friend_email'));
      return rows.map(r => r.friend_email);
    },
    async addFriend(email) {
      check(await client.from('friends').upsert({ user_id: await uid(), friend_email: normalizeEmail(email) }));
    },
    async removeFriend(email) {
      check(await client.from('friends').delete().eq('user_id', await uid()).eq('friend_email', normalizeEmail(email)));
    }
  };
}
