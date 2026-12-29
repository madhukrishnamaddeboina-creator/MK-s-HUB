import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

// These two values are meant to be public. The database rules decide who can do what.
export const db = createClient('https://qhahybnqmsjedusgixzm.supabase.co', 'sb_publishable_qPFWvCrGa6410Lo-fiMpyw_dSIsIWbi');

export const KINDS = { book: 'Books', sketch: 'Sketches', painting: 'Paintings', nft: 'NFTs', other: 'More' };

export const $ = (id) => document.getElementById(id);

// Text is always set as text, never as HTML.
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

const STORES = { amazon: 'Amazon', meesho: 'Meesho', flipkart: 'Flipkart', opensea: 'OpenSea', rarible: 'Rarible', notionpress: 'Notion Press', instagram: 'Instagram', youtube: 'YouTube' };

export function storeName(url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (host === 'amzn.in' || host === 'amzn.to') return 'Amazon';
  const known = Object.keys(STORES).find((key) => host.split('.').includes(key));
  return known ? STORES[known] : host;
}
