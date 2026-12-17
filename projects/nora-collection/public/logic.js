// Pure helpers with no page access, so Node can unit test them.

export const CATEGORY_LABELS = { all: 'All', mini: 'Minis', base: 'Bases', other: 'More' };
export const STATUS_LABELS = { all: 'All', new: 'New', have: 'Have', want: 'Want', none: 'Not marked' };

/** Days a piece keeps its New badge after the catalog update first sees it. */
export const NEW_DAYS = 30;

/** Today's date in the phone's own time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  return now.toLocaleDateString('en-CA');
}

/**
 * A piece is New when the catalog update first saw it after the starting load (baseline)
 * and no more than NEW_DAYS ago. Pieces from the starting load are never New.
 */
export function isNew(item, baseline, today, days = NEW_DAYS) {
  if (!item.firstSeen || !baseline || !today || item.firstSeen <= baseline) return false;
  const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${item.firstSeen}T00:00:00Z`)) / 86400000;
  return age >= 0 && age <= days;
}

/** Set item.isNew on every item, for the badge and the New filter. */
export function markNew(items, baseline, today) {
  for (const item of items) item.isNew = isNew(item, baseline, today);
  return items;
}

export function normalizeEmail(text) {
  return String(text || '').trim().toLowerCase();
}

export function isValidEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(text));
}

/** Tapping the active status clears it; tapping the other status switches to it. */
export function nextStatus(current, pressed) {
  return current === pressed ? null : pressed;
}

/** Lower case words for matching: name, item number, and theme tags. */
function haystack(item) {
  return [item.name, item.sku, ...(item.tags || [])].join(' ').toLowerCase();
}

/**
 * Filter catalog items.
 * filters: { query, category: all|mini|base|other, status: all|new|have|want|none }
 * marks: { [itemId]: 'have' | 'want' }
 */
export function filterItems(items, filters, marks = {}) {
  const words = String(filters.query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const category = filters.category || 'all';
  const status = filters.status || 'all';
  return items.filter(item => {
    if (category !== 'all' && item.category !== category) return false;
    const mark = marks[item.id] || 'none';
    if (status === 'new') { if (!item.isNew) return false; }
    else if (status !== 'all' && mark !== status) return false;
    if (!words.length) return true;
    const text = haystack(item);
    return words.every(w => text.includes(w));
  });
}

export function countMarks(marks, items) {
  const known = items ? new Set(items.map(i => i.id)) : null;
  const counts = { have: 0, want: 0 };
  for (const [id, status] of Object.entries(marks || {})) {
    if (known && !known.has(id)) continue;
    if (status === 'have' || status === 'want') counts[status]++;
  }
  return counts;
}

/** Smaller photo from the store's image CDN; other links are left alone. */
export function thumbUrl(url, width = 320) {
  if (!url) return null;
  if (!/^https:\/\/cdn\.shopify\.com\//.test(url)) return url;
  return url + (url.includes('?') ? '&' : '?') + `width=${width}`;
}

/** "Updated December 16, 2026" style label for the catalog date. */
export function formatDate(iso) {
  if (!iso) return 'not yet';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'not yet';
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
