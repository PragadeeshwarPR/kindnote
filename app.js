'use strict';

/* ---------- Data ---------- */

const STORAGE_KEY = 'kindnote.notes.v1';

const MOODS = [
  { id: 'grateful', emoji: '🌱', label: 'Grateful' },
  { id: 'kind', emoji: '💛', label: 'Kind words' },
  { id: 'happy', emoji: '☀️', label: 'Happy' },
  { id: 'tough', emoji: '🌧️', label: 'Tough day' },
  { id: 'idea', emoji: '💡', label: 'Idea' }
];

const PROMPTS = [
  'What made you smile today?',
  'Write one kind thing about yourself.',
  'Who helped you recently? What would you thank them for?',
  'What is something small you are grateful for right now?',
  'What would you tell a friend who had your day?',
  'Name one thing you did well this week.',
  'What is a kind word you could share with someone tomorrow?',
  'What made today a little easier?',
  'What are you looking forward to?',
  'Write down a nice thing someone said to you.'
];

function loadNotes() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(data) ? data.filter(isValidNote) : [];
  } catch {
    return [];
  }
}

function isValidNote(n) {
  return n && typeof n.id === 'string' && typeof n.text === 'string'
    && typeof n.created === 'number' && typeof n.updated === 'number';
}

function saveNotes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    showToast('Could not save. Storage may be full.');
  }
}

function newId() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}

let notes = loadNotes();

/* ---------- State ---------- */

const state = {
  query: '',
  filter: null,      // mood id or null
  newMood: null,
  editingId: null
};

/* ---------- Elements ---------- */

const $ = (id) => document.getElementById(id);
const el = {
  prompt: $('prompt'), newNote: $('newNote'), newMoods: $('newMoods'), saveBtn: $('saveBtn'),
  search: $('search'), filters: $('filters'), count: $('count'), list: $('list'),
  empty: $('empty'), emptyTitle: $('emptyTitle'), emptySub: $('emptySub'),
  editor: $('editor'), editText: $('editText'), editMoods: $('editMoods'),
  editorDate: $('editorDate'), pinBtn: $('pinBtn'), deleteBtn: $('deleteBtn'),
  toast: $('toast'), toastMsg: $('toastMsg'), toastAction: $('toastAction'),
  menuBtn: $('menuBtn'), menu: $('menu'), exportBtn: $('exportBtn'),
  importBtn: $('importBtn'), importFile: $('importFile'), installBtn: $('installBtn')
};

/* ---------- Helpers ---------- */

function moodById(id) { return MOODS.find((m) => m.id === id) || null; }

function splitNote(text) {
  const trimmed = text.trim();
  const nl = trimmed.indexOf('\n');
  if (nl === -1) return { title: trimmed, body: '' };
  return { title: trimmed.slice(0, nl).trim(), body: trimmed.slice(nl + 1).trim() };
}

function formatDate(ts) {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Today, ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  const opts = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString(undefined, opts);
}

// Appends text to parent, wrapping matches of query in <mark>. Never uses innerHTML.
function appendHighlighted(parent, text, query) {
  if (!query) { parent.textContent = text; return; }
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  let i = 0;
  while (i < text.length) {
    const hit = lower.indexOf(q, i);
    if (hit === -1) { parent.append(text.slice(i)); break; }
    if (hit > i) parent.append(text.slice(i, hit));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(hit, hit + q.length);
    parent.append(mark);
    i = hit + q.length;
  }
}

function makeChip(mood, pressed, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.setAttribute('aria-pressed', String(pressed));
  b.textContent = mood ? `${mood.emoji} ${mood.label}` : 'All';
  b.addEventListener('click', onClick);
  return b;
}

/* ---------- Rendering ---------- */

function renderMoodPicker(container, selected, onPick) {
  container.replaceChildren(...MOODS.map((m) =>
    makeChip(m, selected === m.id, () => onPick(selected === m.id ? null : m.id))
  ));
}

function renderNewMoods() {
  renderMoodPicker(el.newMoods, state.newMood, (id) => { state.newMood = id; renderNewMoods(); });
}

function renderFilters() {
  const used = new Set(notes.map((n) => n.mood).filter(Boolean));
  if (state.filter && !used.has(state.filter)) state.filter = null;
  const chips = [makeChip(null, state.filter === null, () => { state.filter = null; render(); })];
  for (const m of MOODS) {
    if (used.has(m.id)) chips.push(makeChip(m, state.filter === m.id, () => { state.filter = m.id; render(); }));
  }
  el.filters.replaceChildren(...chips);
  el.filters.hidden = used.size === 0;
}

function visibleNotes() {
  const q = state.query.trim().toLowerCase();
  return notes
    .filter((n) => !state.filter || n.mood === state.filter)
    .filter((n) => !q || n.text.toLowerCase().includes(q))
    .sort((a, b) => (b.pinned === true) - (a.pinned === true) || b.updated - a.updated);
}

function renderNote(n, query) {
  const li = document.createElement('li');
  li.className = 'note';
  if (n.mood) li.dataset.mood = n.mood;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'note-open';
  btn.addEventListener('click', () => openEditor(n.id));

  const { title, body } = splitNote(n.text);
  const h = document.createElement('p');
  h.className = 'note-title';
  appendHighlighted(h, title || 'Untitled', query);
  btn.append(h);

  if (body) {
    const p = document.createElement('p');
    p.className = 'note-body';
    appendHighlighted(p, body, query);
    btn.append(p);
  }

  const meta = document.createElement('div');
  meta.className = 'note-meta';
  const mood = moodById(n.mood);
  const date = document.createElement('span');
  date.textContent = (mood ? `${mood.emoji} ${mood.label} · ` : '') + formatDate(n.updated);
  meta.append(date);
  if (n.pinned) {
    const pin = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    pin.setAttribute('viewBox', '0 0 24 24');
    pin.setAttribute('width', '15');
    pin.setAttribute('height', '15');
    pin.setAttribute('class', 'pin');
    pin.setAttribute('role', 'img');
    pin.setAttribute('aria-label', 'Pinned');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M14 3l7 7-3 1-4 4 1 5-2 1-4-5-5 5-1-1 5-5-5-4 1-2 5 1 4-4z');
    pin.append(path);
    meta.append(pin);
  }
  btn.append(meta);
  li.append(btn);
  return li;
}

function render() {
  renderFilters();
  const list = visibleNotes();
  const query = state.query.trim();
  el.list.replaceChildren(...list.map((n) => renderNote(n, query)));

  if (notes.length === 0) {
    el.count.textContent = '';
    el.emptyTitle.textContent = 'Your first kind note is waiting.';
    el.emptySub.textContent = 'Write something above. It stays on this device, even offline.';
    el.empty.hidden = false;
  } else if (list.length === 0) {
    el.count.textContent = '';
    el.emptyTitle.textContent = 'No notes match.';
    el.emptySub.textContent = 'Try a different word or mood.';
    el.empty.hidden = false;
  } else {
    el.empty.hidden = true;
    el.count.textContent = list.length === notes.length
      ? `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`
      : `Showing ${list.length} of ${notes.length}`;
  }
}

/* ---------- Composer ---------- */

function pickPrompt() {
  el.prompt.textContent = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
}

function addNote() {
  const text = el.newNote.value.trim();
  if (!text) return;
  const now = Date.now();
  notes.push({ id: newId(), text, mood: state.newMood, pinned: false, created: now, updated: now });
  saveNotes();
  el.newNote.value = '';
  state.newMood = null;
  el.saveBtn.disabled = true;
  renderNewMoods();
  pickPrompt();
  render();
  showToast('Saved 💛');
}

el.newNote.addEventListener('input', () => {
  el.saveBtn.disabled = el.newNote.value.trim() === '';
});
el.newNote.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addNote(); }
});
el.saveBtn.addEventListener('click', addNote);

/* ---------- Search ---------- */

el.search.addEventListener('input', () => { state.query = el.search.value; render(); });

/* ---------- Editor ---------- */

function currentNote() { return notes.find((n) => n.id === state.editingId); }

function renderEditorMeta() {
  const n = currentNote();
  if (!n) return;
  el.editorDate.textContent = n.updated !== n.created
    ? `Edited ${formatDate(n.updated)}`
    : `Written ${formatDate(n.created)}`;
  el.pinBtn.setAttribute('aria-pressed', String(!!n.pinned));
  el.pinBtn.setAttribute('aria-label', n.pinned ? 'Unpin note' : 'Pin note');
  el.pinBtn.title = n.pinned ? 'Unpin note' : 'Pin note';
  renderMoodPicker(el.editMoods, n.mood, (id) => {
    n.mood = id; n.updated = Date.now(); saveNotes(); renderEditorMeta();
  });
}

function openEditor(id) {
  state.editingId = id;
  const n = currentNote();
  if (!n) return;
  el.editText.value = n.text;
  renderEditorMeta();
  el.editor.showModal();
  el.editText.focus();
}

el.editText.addEventListener('input', () => {
  const n = currentNote();
  if (!n) return;
  n.text = el.editText.value;
  n.updated = Date.now();
  saveNotes();
});

el.pinBtn.addEventListener('click', () => {
  const n = currentNote();
  if (!n) return;
  n.pinned = !n.pinned;
  saveNotes();
  renderEditorMeta();
});

el.deleteBtn.addEventListener('click', () => {
  const n = currentNote();
  if (!n) return;
  const index = notes.indexOf(n);
  notes.splice(index, 1);
  saveNotes();
  state.editingId = null;
  el.editor.close();
  showToast('Note deleted', 'Undo', () => {
    notes.splice(Math.min(index, notes.length), 0, n);
    saveNotes();
    render();
  });
});

el.editor.addEventListener('close', () => {
  const n = currentNote();
  // An emptied note is removed rather than kept as a blank card.
  if (n && n.text.trim() === '') {
    notes = notes.filter((x) => x !== n);
    saveNotes();
  } else if (n && n.text !== n.text.trim()) {
    n.text = n.text.trim();
    saveNotes();
  }
  state.editingId = null;
  render();
});

// Close when clicking the backdrop.
el.editor.addEventListener('click', (e) => {
  if (e.target === el.editor) el.editor.close();
});

/* ---------- Toast ---------- */

let toastTimer;
function showToast(message, actionLabel, onAction) {
  clearTimeout(toastTimer);
  el.toastMsg.textContent = message;
  if (actionLabel) {
    el.toastAction.textContent = actionLabel;
    el.toastAction.hidden = false;
    el.toastAction.onclick = () => { onAction(); hideToast(); };
  } else {
    el.toastAction.hidden = true;
    el.toastAction.onclick = null;
  }
  el.toast.hidden = false;
  toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2200);
}
function hideToast() { el.toast.hidden = true; }

/* ---------- Menu, export and import ---------- */

function setMenu(open) {
  el.menu.hidden = !open;
  el.menuBtn.setAttribute('aria-expanded', String(open));
}
el.menuBtn.addEventListener('click', (e) => { e.stopPropagation(); setMenu(el.menu.hidden); });
document.addEventListener('click', (e) => { if (!el.menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

el.exportBtn.addEventListener('click', () => {
  setMenu(false);
  const blob = new Blob([JSON.stringify({ app: 'kindnote', version: 1, exported: Date.now(), notes }, null, 2)],
    { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kindnote-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Exported ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`);
});

el.importBtn.addEventListener('click', () => { setMenu(false); el.importFile.click(); });

el.importFile.addEventListener('change', async () => {
  const file = el.importFile.files[0];
  el.importFile.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const incoming = (Array.isArray(data) ? data : data.notes || []).filter(isValidNote);
    const known = new Set(notes.map((n) => n.id));
    const fresh = incoming
      .filter((n) => !known.has(n.id))
      .map((n) => ({
        id: n.id, text: n.text, created: n.created, updated: n.updated,
        pinned: n.pinned === true, mood: moodById(n.mood) ? n.mood : null
      }));
    notes.push(...fresh);
    saveNotes();
    render();
    showToast(fresh.length ? `Imported ${fresh.length} ${fresh.length === 1 ? 'note' : 'notes'}` : 'No new notes to import');
  } catch {
    showToast('That file is not a kindnote backup.');
  }
});

/* ---------- Install and offline ---------- */

let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  el.installBtn.hidden = false;
});
el.installBtn.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  el.installBtn.hidden = true;
});
window.addEventListener('appinstalled', () => { el.installBtn.hidden = true; });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Keep tabs in sync when notes change in another window.
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY && !el.editor.open) { notes = loadNotes(); render(); }
});

/* ---------- Start ---------- */

pickPrompt();
renderNewMoods();
render();
