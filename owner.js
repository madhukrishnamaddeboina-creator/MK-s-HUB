import { db, $, el, safeUrl } from './common.js';

let editing = null;

const say = (text) => { $('note').textContent = text; };
const fail = (error) => { if (error) say(`Problem: ${error.message}`); return !!error; };

async function upload(file) {
  const { data } = await db.auth.getUser();
  const type = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }[file.type];
  if (!type) throw new Error('Use a JPG, PNG or WEBP picture.');
  if (file.size > 5 * 1024 * 1024) throw new Error('The picture must be under 5 MB.');
  const path = `${data.user.id}/${crypto.randomUUID()}.${type}`;
  const { error } = await db.storage.from('covers').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return db.storage.from('covers').getPublicUrl(path).data.publicUrl;
}

async function removePicture(url) {
  const path = (url || '').split('/object/public/covers/')[1];
  if (path) await db.storage.from('covers').remove([path]);
}

function clearForm() {
  editing = null;
  $('work').reset();
  $('formTitle').textContent = 'Add a work';
}

function edit(work) {
  editing = work;
  const form = $('work');
  for (const key of ['kind', 'title', 'description', 'price']) form.elements[key].value = work[key];
  form.elements.links.value = work.links.join('\n');
  form.elements.visible.checked = work.visible;
  $('formTitle').textContent = `Editing: ${work.title}`;
  form.scrollIntoView({ behavior: 'smooth' });
}

async function refresh() {
  const [works, asks] = await Promise.all([
    db.from('works').select('*').order('created_at', { ascending: false }),
    db.from('commissions').select('*').order('done').order('created_at', { ascending: false }),
  ]);
  if (fail(works.error) || fail(asks.error)) return;

  $('asks').replaceChildren(...asks.data.map((ask) => el('div', { className: ask.done ? 'row done' : 'row' },
    el('div', {},
      el('strong', { textContent: `${ask.name} · ${ask.kind}` }),
      el('p', { textContent: ask.details }),
      el('small', { textContent: `${ask.contact}${ask.budget ? ` · Budget: ${ask.budget}` : ''} · ${new Date(ask.created_at).toLocaleString()}` })),
    el('button', { className: 'chip', textContent: ask.done ? 'Reopen' : 'Done', onclick: async () => {
      const { error } = await db.from('commissions').update({ done: !ask.done }).eq('id', ask.id);
      if (!fail(error)) refresh();
    } }),
    el('button', { className: 'chip', textContent: 'Delete', onclick: async () => {
      if (!confirm(`Delete the request from ${ask.name}?`)) return;
      const { error } = await db.from('commissions').delete().eq('id', ask.id);
      if (!fail(error)) refresh();
    } }))));
  if (!asks.data.length) $('asks').textContent = 'No requests yet.';

  $('mine').replaceChildren(...works.data.map((work) => el('div', { className: 'row' },
    el('div', {}, el('strong', { textContent: work.title }), el('small', { textContent: `${work.kind}${work.visible ? '' : ' · hidden'}` })),
    el('button', { className: 'chip', textContent: 'Edit', onclick: () => edit(work) }),
    el('button', { className: 'chip', textContent: 'Delete', onclick: async () => {
      if (!confirm(`Delete "${work.title}"?`)) return;
      const { error } = await db.from('works').delete().eq('id', work.id);
      if (fail(error)) return;
      await removePicture(work.image_url);
      if (editing?.id === work.id) clearForm();
      refresh();
    } }))));
}

$('login').addEventListener('submit', async (event) => {
  event.preventDefault();
  const { email, password } = Object.fromEntries(new FormData(event.target));
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (!fail(error)) show();
});

$('work').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const lines = form.elements.links.value.split(/\s+/).filter(Boolean);
  const links = lines.map(safeUrl);
  if (links.includes('') || links.length > 8) return say('Each link must start with https:// (8 at most).');
  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  say('Saving…');
  try {
    const file = form.elements.picture.files[0];
    const row = {
      kind: form.elements.kind.value,
      title: form.elements.title.value.trim(),
      description: form.elements.description.value.trim(),
      price: form.elements.price.value.trim(),
      links,
      visible: form.elements.visible.checked,
    };
    if (file) row.image_url = await upload(file);
    const { error } = editing ? await db.from('works').update(row).eq('id', editing.id) : await db.from('works').insert(row);
    if (error) throw error;
    if (file && editing) await removePicture(editing.image_url);
    clearForm();
    say('Saved. It is live in your shop.');
    refresh();
  } catch (error) {
    fail(error);
  } finally {
    button.disabled = false;
  }
});

$('clear').onclick = clearForm;
$('signout').onclick = async () => { await db.auth.signOut(); location.reload(); };

async function show() {
  const { data } = await db.auth.getSession();
  $('login').hidden = !!data.session;
  $('panel').hidden = !data.session;
  if (data.session) refresh();
}

show();
