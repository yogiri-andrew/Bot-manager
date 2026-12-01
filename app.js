const STORAGE_KEY = 'todo-app-items-v1';
const THEME_KEY = 'todo-app-theme';

const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');
const searchInput = document.querySelector('#search-input');
const clearCompletedButton = document.querySelector('#clear-completed');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const themeToggle = document.querySelector('#theme-toggle');
const themeLabel = document.querySelector('#theme-label');
let filter = 'all';
let searchTerm = '';
let todos = loadTodos();

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter(item => item && typeof item.text === 'string').map(item => ({
      id: String(item.id || makeId()),
      text: item.text.slice(0, 120),
      done: Boolean(item.done),
      createdAt: Number(item.createdAt) || Date.now()
    }));
  } catch {
    return [];
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    console.warn('Impossible d’enregistrer les tâches localement.', error);
  }
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function filteredTodos() {
  return todos.filter(todo => {
    const matchesFilter = filter === 'all' || (filter === 'active' && !todo.done) || (filter === 'done' && todo.done);
    return matchesFilter && todo.text.toLocaleLowerCase('fr').includes(searchTerm.toLocaleLowerCase('fr'));
  });
}

function createTaskRow(todo) {
  const item = document.createElement('li');
  item.className = `todo-row${todo.done ? ' is-done' : ''}`;
  item.dataset.id = todo.id;

  const checkbox = document.createElement('input');
  checkbox.className = 'todo-check';
  checkbox.type = 'checkbox';
  checkbox.checked = todo.done;
  checkbox.id = `todo-${todo.id}`;
  checkbox.setAttribute('aria-label', `${todo.done ? 'Marquer comme à faire' : 'Terminer'} : ${todo.text}`);

  const checkmark = document.createElement('label');
  checkmark.className = 'custom-check';
  checkmark.htmlFor = checkbox.id;
  checkmark.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'todo-text';
  text.textContent = todo.text;

  const tag = document.createElement('span');
  tag.className = 'task-tag';
  tag.textContent = todo.done ? 'Terminée' : 'À faire';

  const remove = document.createElement('button');
  remove.className = 'delete-button';
  remove.type = 'button';
  remove.textContent = '×';
  remove.setAttribute('aria-label', `Supprimer : ${todo.text}`);

  item.append(checkbox, checkmark, text, tag, remove);
  return item;
}

function showEmptyState() {
  const item = document.createElement('li');
  item.className = 'empty-state';
  const icon = document.createElement('span');
  icon.className = 'empty-icon';
  icon.textContent = searchTerm ? '⌕' : '✦';
  icon.setAttribute('aria-hidden', 'true');
  const title = document.createElement('strong');
  const message = document.createElement('span');

  if (searchTerm) {
    title.textContent = 'Aucun résultat';
    message.textContent = 'Essayez un autre mot-clé.';
  } else if (filter === 'done') {
    title.textContent = 'Rien de terminé pour le moment';
    message.textContent = 'Les tâches accomplies apparaîtront ici.';
  } else if (filter === 'active' || todos.length) {
    title.textContent = 'Tout est à jour';
    message.textContent = 'Aucune tâche à faire dans cette vue.';
  } else {
    title.textContent = 'Votre espace est prêt';
    message.textContent = 'Ajoutez une tâche ci-dessus pour commencer.';
  }
  item.append(icon, title, message);
  list.append(item);
}

function render() {
  const completed = todos.filter(todo => todo.done).length;
  const active = todos.length - completed;
  const percent = todos.length ? Math.round((completed / todos.length) * 100) : 0;
  const visible = filteredTodos();

  list.replaceChildren();
  if (visible.length) visible.forEach(todo => list.append(createTaskRow(todo)));
  else showEmptyState();

  setText('#all-count', String(todos.length));
  setText('#active-count', String(active));
  setText('#done-count', String(completed));
  setText('#stat-total', String(todos.length));
  setText('#stat-active', String(active));
  setText('#stat-done', String(completed));
  setText('#heading-count', String(todos.length));
  setText('#hero-progress-text', `${percent}%`);
  setText('#hero-progress-caption', `${completed} sur ${todos.length} tâche${todos.length === 1 ? '' : 's'} terminée${completed === 1 ? '' : 's'}`);
  setText('#hero-title', percent === 100 && todos.length ? 'Tout est accompli.\nBravo pour votre journée !' : 'Chaque tâche terminée\nvous rapproche du but.');
  setText('#hero-subtitle', todos.length ? `${active} tâche${active === 1 ? '' : 's'} restante${active === 1 ? '' : 's'} — continuez à votre rythme.` : 'Ajoutez une tâche pour commencer votre journée.');
  setText('#list-caption', searchTerm ? `${visible.length} résultat${visible.length === 1 ? '' : 's'} pour « ${searchTerm} »` : filter === 'active' ? 'Les tâches à faire' : filter === 'done' ? 'Vos tâches terminées' : 'Toutes vos tâches');
  document.querySelector('#hero-progress-bar').style.width = `${percent}%`;
  clearCompletedButton.disabled = completed === 0;

  filterButtons.forEach(button => {
    const selected = button.dataset.filter === filter;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.unshift({ id: makeId(), text, done: false, createdAt: Date.now() });
  input.value = '';
  filter = 'all';
  searchTerm = '';
  searchInput.value = '';
  saveTodos();
  render();
  input.focus();
});

list.addEventListener('change', event => {
  if (!event.target.matches('.todo-check')) return;
  const row = event.target.closest('[data-id]');
  const todo = todos.find(item => item.id === row?.dataset.id);
  if (!todo) return;
  todo.done = event.target.checked;
  saveTodos();
  render();
});

list.addEventListener('click', event => {
  const button = event.target.closest('.delete-button');
  if (!button) return;
  const row = button.closest('[data-id]');
  todos = todos.filter(todo => todo.id !== row?.dataset.id);
  saveTodos();
  render();
});

filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
  });
});

searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value.trim();
  render();
});

clearCompletedButton.addEventListener('click', () => {
  todos = todos.filter(todo => !todo.done);
  saveTodos();
  render();
});

function applyTheme(theme, persist = false) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  themeLabel.textContent = dark ? 'Mode clair' : 'Mode sombre';
  themeToggle.setAttribute('aria-label', dark ? 'Activer le thème clair' : 'Activer le thème sombre');
  if (persist) {
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* stockage indisponible */ }
  }
}

let initialTheme = 'light';
try {
  initialTheme = localStorage.getItem(THEME_KEY) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch { /* utiliser le thème clair */ }
applyTheme(initialTheme);
themeToggle.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));

const today = new Date();
setText('#today-date', new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' }).format(today));
setText('#today-label', new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(today).toLocaleUpperCase('fr-FR'));

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === 'Escape' && document.activeElement === searchInput) {
    searchInput.value = '';
    searchTerm = '';
    render();
    searchInput.blur();
  }
});

render();
