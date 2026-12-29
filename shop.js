import { db, KINDS, $, el, safeUrl, storeName } from './common.js';

let works = [];
let filter = 'all';

function card(work) {
  const links = (work.links || []).map(safeUrl).filter(Boolean);
  const image = safeUrl(work.image_url);
  return el('article', { className: 'card' },
    image && el('img', { src: image, alt: work.title, loading: 'lazy' }),
    el('div', { className: 'body' },
      el('span', { className: 'tag', textContent: work.kind === 'nft' ? 'NFT' : work.kind }),
      el('h3', { textContent: work.title }),
      work.description && el('p', { textContent: work.description }),
      work.price && el('strong', { textContent: work.price }),
      el('div', { className: 'links' }, ...links.map((url) =>
        el('a', { className: 'button', href: url, target: '_blank', rel: 'noopener noreferrer', textContent: `Buy on ${storeName(url)}` })))));
}

function draw() {
  const kinds = [...new Set(works.map((w) => w.kind))];
  $('filters').replaceChildren(...(kinds.length > 1 ? ['all', ...kinds] : []).map((kind) =>
    el('button', { className: kind === filter ? 'chip on' : 'chip', textContent: KINDS[kind] || 'All', onclick: () => { filter = kind; draw(); } })));
  const shown = works.filter((w) => filter === 'all' || w.kind === filter);
  $('works').replaceChildren(...shown.map(card));
  $('status').textContent = shown.length ? '' : 'New works are coming soon.';
}

async function load() {
  const { data, error } = await db.from('works').select('*').eq('visible', true).order('created_at', { ascending: false });
  if (error) {
    $('status').textContent = 'The shop could not load. Please refresh.';
    return;
  }
  works = data;
  draw();
}

$('commission').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  // A field people cannot see; only automatic spam fills it in.
  if (data.website) return;
  delete data.website;
  const button = form.querySelector('button');
  button.disabled = true;
  const { error } = await db.from('commissions').insert(data);
  button.disabled = false;
  $('sent').textContent = error
    ? (error.message.startsWith('Too many') ? error.message : 'Not sent. Check every box and try again.')
    : 'Sent! MK will get back to you.';
  if (!error) form.reset();
});

load();
