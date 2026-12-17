// Small DOM builders shared by every tab. User and catalog text always goes in through textContent.
import { thumbUrl } from './logic.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== undefined && value !== null && value !== false) node.setAttribute(key, value);
  }
  for (const child of children) if (child) node.append(child);
  return node;
}

/** Buttons that act like radio chips. options: [[value, label]] */
export function renderChips(container, options, current, onPick) {
  container.replaceChildren(...options.map(([value, label]) => el('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(value === current), 'data-value': value,
    text: label, onclick: () => onPick(value)
  })));
}

function placeholder(item) {
  return el('span', { class: 'placeholder', 'aria-hidden': 'true', text: (item.name || '?').charAt(0) });
}

function platter(item) {
  const src = thumbUrl(item.image);
  const inner = src
    ? el('img', {
      src, alt: item.name, loading: 'lazy', decoding: 'async', width: '160', height: '160',
      referrerpolicy: 'no-referrer',
      // A picture hosted elsewhere can go away; show the letter instead of a broken image.
      onerror: e => e.currentTarget.replaceWith(placeholder(item))
    })
    : placeholder(item);
  return el('div', { class: 'platter' }, inner);
}

// Extra facts kept for retired items (from data/extra-items.csv), in display order.
const DETAIL_ROWS = [['description', 'Theme'], ['season', 'Season'], ['retail', 'Original price'],
  ['resale', 'Resale value'], ['variants', 'Variants'], ['notes', 'Notes'], ['source', 'Source']];

/** A closed "Details" section, or null when the item has none of the DETAIL_ROWS facts. */
function details(item) {
  const rows = DETAIL_ROWS.filter(([key]) => item[key]);
  if (!rows.length) return null;
  const list = el('dl', {});
  for (const [key, label] of rows) list.append(el('dt', { text: label }), el('dd', { text: item[key] }));
  if (item.onSite === false && /^https:\/\//.test(item.url || '')) {
    const link = el('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer', text: new URL(item.url).hostname });
    list.append(el('dt', { text: 'Page' }), el('dd', {}, link));
  }
  return el('details', { class: 'details' }, el('summary', { text: 'Details' }), list);
}

/**
 * One item card. With onMark, it shows Have and Want buttons.
 * Without onMark (a friend's list), it shows the status as text.
 */
export function itemCard(item, status, onMark) {
  const meta = el('p', { class: 'meta' }, el('span', { text: item.sku || 'No item number' }));
  if (item.isNew) meta.append(el('span', { class: 'new-badge', text: 'New' }));
  if (item.onSite === false) meta.append(el('span', { class: 'retired', text: 'Retired' }));
  const card = el('article', { class: 'card', 'data-id': item.id }, platter(item), el('h3', { class: 'name', text: item.name }), meta, details(item));
  if (onMark) {
    const marks = el('div', { class: 'marks' });
    for (const [value, label] of [['have', 'Have'], ['want', 'Want']]) {
      marks.append(el('button', {
        type: 'button', class: `mark ${value}`, 'data-mark': value, 'aria-pressed': String(status === value),
        'aria-label': `${label}: ${item.name}`, text: label, onclick: () => onMark(item, value)
      }));
    }
    card.append(marks);
  } else if (status) {
    card.append(el('p', { class: `status ${status}`, text: status === 'have' ? 'Has it' : 'Wants it' }));
  }
  return card;
}

/** Update the two buttons on one card after a mark changes, without redrawing the grid. */
export function updateCardMarks(root, id, status) {
  for (const card of root.querySelectorAll(`.card[data-id="${CSS.escape(id)}"]`)) {
    for (const button of card.querySelectorAll('.mark')) {
      button.setAttribute('aria-pressed', String(button.dataset.mark === status));
    }
  }
}

export function renderGrid(container, items, marks, onMark, emptyText) {
  if (!items.length) {
    container.replaceChildren(el('p', { class: 'empty', text: emptyText }));
    return;
  }
  container.replaceChildren(...items.map(item => itemCard(item, marks[item.id], onMark)));
}

let toastTimer;
export function toast(text) {
  const node = document.getElementById('toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 3500);
}
