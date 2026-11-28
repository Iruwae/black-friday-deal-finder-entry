// Deal finder logic: state, rendering, search, filters and sorting.
// All data lives in data.js; nothing is fetched at runtime.
import { DEALS, TOP_PICKS, CHECKED_AT } from './data.js';

const CATEGORIES = ['Audio', 'Wearables', 'Laptops', 'Tablets', 'TVs', 'Gaming', 'Home & Kitchen', 'Toys', 'Smart Home'];
const STORES = ['Amazon', 'Walmart', 'Best Buy', 'Target'];
const DISCOUNT_STEPS = [
  { label: 'All', min: 0 },
  { label: '25%+', min: 25 },
  { label: '40%+', min: 40 },
  { label: '50%+', min: 50 },
];

const state = { query: '', category: 'All', store: 'All', discountMin: 0, sort: 'discount' };

const grid = document.getElementById('dealGrid');
const countLine = document.getElementById('resultCount');
const emptyNote = document.getElementById('emptyNote');
const searchBox = document.getElementById('searchBox');
const sortSelect = document.getElementById('sortSelect');

function money(n) {
  return '$' + n.toFixed(2).replace(/\.00$/, '');
}

function pctOff(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

function saved(deal) {
  return deal.usual - deal.sale;
}

function verdictClass(verdict) {
  if (verdict === 'NEW LOW') return 'verdict-newlow';
  if (verdict === 'STRONG') return 'verdict-strong';
  return 'verdict-routine';
}

// Cross-store compare: the same product sold at two stores. The cheaper
// listing carries a note naming the saving against the other store.
function compareNote(deal) {
  const twin = DEALS.find(
    (d) => d.name === deal.name && d.store !== deal.store,
  );
  if (!twin) return '';
  if (deal.sale === twin.sale) {
    return `<p class="compare-note">Same product, 2 stores — both ${money(deal.sale)} here and at ${twin.store}.</p>`;
  }
  if (deal.sale < twin.sale) {
    return `<p class="compare-note">Same product, 2 stores — ${deal.store} is ${money(twin.sale - deal.sale)} cheaper than ${twin.store} (${money(twin.sale)}).</p>`;
  }
  return `<p class="compare-note">Same product, 2 stores — ${twin.store} is ${money(deal.sale - twin.sale)} cheaper at ${money(twin.sale)}.</p>`;
}

function cardHtml(deal) {
  const pct = pctOff(deal);
  return `<article class="card">
    <div class="card-top"><span class="store-badge">${deal.store}</span><span class="off-badge">${pct}% off</span></div>
    <h3>${deal.name}</h3>
    <p class="cat">${deal.cat}</p>
    <div class="price-row">
      <span class="sale-price">${money(deal.sale)}</span>
      <s class="usual-price">${money(deal.usual)}</s>
    </div>
    <p class="saved-line">You save ${money(saved(deal))}</p>
    <div class="verdict ${verdictClass(deal.verdict)}"><b>${deal.verdict}</b>${deal.why}</div>
    ${compareNote(deal)}
    <p class="meta"><span>Checked ${CHECKED_AT}</span><span>Source: ${deal.source}</span></p>
    <p class="store-link"><a href="${deal.link}" target="_blank" rel="noopener">View at ${deal.store} &rarr;</a></p>
  </article>`;
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  const list = DEALS.filter((d) => {
    if (state.category !== 'All' && d.cat !== state.category) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (pctOff(d) < state.discountMin) return false;
    if (q && !(d.name.toLowerCase().includes(q) || d.store.toLowerCase().includes(q))) return false;
    return true;
  });
  const rankNewLow = (d) => (d.verdict === 'NEW LOW' ? 0 : d.verdict === 'STRONG' ? 1 : 2);
  if (state.sort === 'discount') list.sort((a, b) => pctOff(b) - pctOff(a) || saved(b) - saved(a));
  else if (state.sort === 'saving') list.sort((a, b) => saved(b) - saved(a));
  else if (state.sort === 'price') list.sort((a, b) => a.sale - b.sale);
  else if (state.sort === 'newlow') list.sort((a, b) => rankNewLow(a) - rankNewLow(b) || pctOff(b) - pctOff(a));
  return list;
}

function renderStats() {
  const newLows = DEALS.filter((d) => d.verdict === 'NEW LOW').length;
  const biggest = Math.max(...DEALS.map(pctOff));
  const totalSaved = DEALS.reduce((sum, d) => sum + saved(d), 0);
  document.getElementById('stats').innerHTML = `
    <div class="stat"><b>${DEALS.length}</b><span>verified deals</span></div>
    <div class="stat"><b>${newLows}</b><span>new all-time lows</span></div>
    <div class="stat"><b>${biggest}%</b><span>biggest discount</span></div>
    <div class="stat"><b>${money(totalSaved)}</b><span>saved if you bought one of each</span></div>`;
}

function renderTopPicks() {
  document.getElementById('topPicks').innerHTML = TOP_PICKS.map((p) => {
    const pct = Math.round((1 - p.sale / p.usual) * 100);
    return `<div class="pick"><span class="pick-tag">New low &middot; ${p.store}</span>
      <h3>${p.name}</h3>
      <div class="pick-price">${money(p.sale)}<s>${money(p.usual)}</s></div>
      <p>${pct}% off — the lowest price ever seen for this product.</p></div>`;
  }).join('');
}

function renderGrid() {
  const list = filteredDeals();
  grid.innerHTML = list.map(cardHtml).join('');
  const total = DEALS.length;
  countLine.textContent = list.length === total
    ? `Showing all ${total} deals — sorted ${sortSelect.options[sortSelect.selectedIndex].text.toLowerCase()}.`
    : `Showing ${list.length} of ${total} deals.`;
  emptyNote.hidden = list.length > 0;
}

function chipButton(label, group, active) {
  return `<button type="button" class="chip ${group} ${active ? 'active' : ''}" data-value="${label}" ${active ? 'aria-pressed="true"' : ''}>${label}</button>`;
}

function renderChips() {
  const catBox = document.getElementById('categoryChips');
  catBox.innerHTML = `<button type="button" class="chip cat-chip ${state.category === 'All' ? 'active' : ''}" data-value="All">All categories</button>` +
    CATEGORIES.map((c) => chipButton(c, 'cat-chip', state.category === c)).join('');
  const storeBox = document.getElementById('storeChips');
  storeBox.innerHTML = `<button type="button" class="chip store-chip ${state.store === 'All' ? 'active' : ''}" data-value="All">All stores</button>` +
    STORES.map((s) => chipButton(s, 'store-chip', state.store === s)).join('');
  const discBox = document.getElementById('discountChips');
  discBox.innerHTML = DISCOUNT_STEPS.map((s) => `<button type="button" class="chip discount-chip ${state.discountMin === s.min ? 'active' : ''}" data-value="${s.min}">${s.label}</button>`).join('');

  catBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    state.category = b.dataset.value;
    renderChips();
    renderGrid();
  }));
  storeBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    state.store = b.dataset.value;
    renderChips();
    renderGrid();
  }));
  discBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    state.discountMin = Number(b.dataset.value);
    renderChips();
    renderGrid();
  }));
}

searchBox.addEventListener('input', () => {
  state.query = searchBox.value;
  renderGrid();
});

sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  renderGrid();
});

renderStats();
renderTopPicks();
renderChips();
renderGrid();
