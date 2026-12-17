// Pure functions that turn the store's products.json feed into catalog.json.
// No network or file access here, so Node unit tests can cover every rule.

const BASE_TAGS = ['stoneware', 'melamine', 'wood', 'wood-boards'];

/** Mini, base, or other, from the item number first and tags second. */
export function categorize(sku, tags = []) {
  if (sku && /^A\d/i.test(sku)) return 'mini';
  const lower = tags.map(t => String(t).toLowerCase());
  if (lower.includes('minis')) return 'mini';
  if (lower.some(t => BASE_TAGS.includes(t))) return 'base';
  return 'other';
}

/** Keep only tags that help search: holiday_, season_, theme_ and plain words. */
export function searchTags(tags = []) {
  const skip = /^(color_|joined-description-fields|missing-image)/i;
  const out = new Set();
  for (const raw of tags) {
    const t = String(raw).trim();
    if (!t || skip.test(t)) continue;
    out.add(t.replace(/^(holiday|season|theme)_/i, '').replace(/[_-]+/g, ' ').toLowerCase());
  }
  return [...out].sort();
}

/** One store product to one catalog item. Returns null when it has no usable name. */
export function normalizeProduct(p) {
  if (!p || !p.title || !p.handle) return null;
  const variants = Array.isArray(p.variants) ? p.variants : [];
  if (isNotCollectible(p, variants)) return null;
  const sku = (variants.find(v => v && v.sku)?.sku || '').trim().toUpperCase() || null;
  const tags = Array.isArray(p.tags) ? p.tags : String(p.tags || '').split(',');
  const image = Array.isArray(p.images) && p.images[0] ? p.images[0].src : null;
  return {
    id: sku || `h:${p.handle}`,
    sku,
    name: String(p.title).trim(),
    category: categorize(sku, tags),
    image,
    url: `https://norafleming.com/products/${p.handle}`,
    price: variants[0]?.price ?? null,
    tags: searchTags(tags)
  };
}

/** Gift cards and free store paperwork are not pieces anyone collects. */
function isNotCollectible(p, variants) {
  if (/gift ?card/i.test(`${p.title} ${p.handle}`)) return true;
  const price = variants[0]?.price;
  return price !== undefined && price !== null && Number(price) === 0;
}

// Optional detail columns in the extra items CSV, kept on the catalog item when filled in.
const EXTRA_DETAILS = ['description', 'season', 'variants', 'retail', 'resale', 'notes', 'source'];

/**
 * Parse the hand kept extra items CSV: sku,name,category,image, plus optional
 * id (used when an item has no item number), url (an https page about the item)
 * and the EXTRA_DETAILS columns.
 */
export function parseExtraCsv(text) {
  const lines = String(text || '').split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#'));
  if (!lines.length) return [];
  const rows = lines.map(splitCsvLine);
  const head = rows[0].map(h => h.trim().toLowerCase());
  const col = name => head.indexOf(name);
  const cell = (r, name) => (col(name) < 0 ? '' : (r[col(name)] || '').trim());
  const items = [];
  for (const r of rows.slice(1)) {
    const sku = cell(r, 'sku').toUpperCase();
    const id = sku || cell(r, 'id');
    const name = cell(r, 'name');
    if (!id || !name) continue;
    const category = cell(r, 'category').toLowerCase();
    const item = {
      id, sku: sku || null, name,
      category: ['mini', 'base', 'other'].includes(category) ? category : categorize(sku),
      image: cell(r, 'image') || null,
      url: httpsOnly(cell(r, 'url')), price: null, tags: detailTags(cell(r, 'season'), cell(r, 'description'))
    };
    for (const key of EXTRA_DETAILS) if (cell(r, key)) item[key] = cell(r, key);
    items.push(item);
  }
  return items;
}

/** A web address kept only when it is a plain https link. */
function httpsOnly(url) {
  return /^https:\/\/[^\s"<>]+$/.test(url) ? url : null;
}

/** Search words from a season like "Christmas / Winter" and a short description. */
function detailTags(season, description) {
  const out = new Set();
  for (const part of [...season.split('/'), description]) {
    const t = part.trim().toLowerCase();
    if (t) out.add(t);
  }
  return [...out].sort();
}

function splitCsvLine(line) {
  const out = []; let cur = ''; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

/**
 * Merge a fresh feed into the existing catalog.
 * New items get firstSeen = today (the date the sync first saw them). Items missing from the feed stay, marked onSite false.
 * Extra items fill gaps but never replace store data.
 */
export function mergeCatalog(existingItems, freshProducts, extraItems, today) {
  const fresh = freshProducts.map(normalizeProduct).filter(Boolean);
  if (!fresh.length) throw new Error('The store returned no products. Catalog left unchanged.');
  const old = new Map((existingItems || []).map(i => [i.id, i]));
  const byId = new Map();
  for (const item of fresh) {
    if (byId.has(item.id)) continue;
    const prev = old.get(item.id);
    byId.set(item.id, { ...item, firstSeen: prev?.firstSeen || today, onSite: true });
  }
  for (const prev of old.values()) {
    if (!byId.has(prev.id)) byId.set(prev.id, { ...prev, onSite: false });
  }
  for (const extra of extraItems || []) {
    const cur = byId.get(extra.id);
    if (!cur) byId.set(extra.id, { ...extra, firstSeen: null, onSite: false });
    else if (!cur.onSite) byId.set(extra.id, refreshRetired(cur, extra));
    else if (!cur.image && extra.image) cur.image = extra.image;
  }
  return sortItems([...byId.values()]);
}

/**
 * A retired item that is also in the extra items CSV takes the CSV's filled in
 * values, so edits to the CSV reach the catalog. Store fields the CSV leaves
 * empty (url, price, image) are kept, and search tags from both are kept.
 */
function refreshRetired(cur, extra) {
  const out = { ...cur };
  for (const [key, value] of Object.entries(extra)) {
    if (key === 'tags') out.tags = [...new Set([...(cur.tags || []), ...value])].sort();
    else if (key !== 'id' && value !== null && value !== '') out[key] = value;
  }
  return out;
}

const ORDER = { mini: 0, base: 1, other: 2 };

/** Minis first, newest item numbers first within a type. */
export function sortItems(items) {
  const num = s => Number((s || '').replace(/\D+/g, '')) || 0;
  return items.sort((a, b) =>
    (ORDER[a.category] - ORDER[b.category]) || (num(b.sku) - num(a.sku)) || a.name.localeCompare(b.name));
}
