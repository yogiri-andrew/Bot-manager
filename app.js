const STORAGE_KEY = 'todo-app-items-v1';
const THEME_KEY = 'todo-app-theme';

const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');
const count = document.querySelector('#todo-count');
const clearCompleted = document.querySelector('#clear-completed');
const progressLabel = document.querySelector('#progress-label');
const progressPercent = document.querySelector('#progress-percent');
const progressBar = document.querySelector('#progress-bar');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const themeToggle = document.querySelector('#theme-toggle');

let todos = loadTodos();
let filter = 'all';

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function visibleTodos() {
  if (filter === 'active') return todos.filter(todo => !todo.done);
  if (filter === 'done') return todos.filter(todo => todo.done);
  return todos;
}

function render() {
  const visible = visibleTodos();
  const completed = todos.filter(todo => todo.done).length;
  const percent = todos.length ? Math.round((completed / todos.length) * 100) : 0;

  list.innerHTML = visible.length
    ? visible.map(todo => `
      <li class="todo-row" data-id="${todo.id}">
        <label>
          <input type="checkbox" ${todo.done ? 'checked' : ''} aria-label="Marquer ${escapeHtml(todo.text)} comme ${todo.done ? 'à faire' : 'terminée'}">
          <span class="checkmark"></span>
          <span class="todo-text">${escapeHtml(todo.text)}</span>
        </label>
        <button class="delete-button" type="button" aria-label="Supprimer ${escapeHtml(todo.text)}">×</button>
      </li>`).join('')
    : '<li class="empty">Aucune tâche à afficher</li>';

  const remaining = todos.length - completed;
  count.textContent = `${remaining} tâche${remaining === 1 ? '' : 's'} restante${remaining === 1 ? '' : 's'}`;
  progressLabel.textContent = `${completed} tâche${completed === 1 ? '' : 's'} terminée${completed === 1 ? '' : 's'}`;
  progressPercent.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;
}

form.addEventListener('submit', event => {
  event.preventEvent?.();
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  todos.unshift({ id: crypto.randomUUID(), text, done: false });
  input.value = '';
  saveTodos();
  render();
  input.focus();
});

list.addEventListener('change', event => {
  const checkbox = event.target.closest('input[type="checkbox"]');
  if (!checkbox) return;
  const todoId = checkbox.closest('[data-id]').dataset.id;
  const todo = todos.find(item => item.id === todoId);
  if (todo) todo.done = checkbox.checked;
  saveTodos();
  render();
});

list.addEventListener('click', event => {
  const button = event.target.closest('.delete-button');
  if (!button) return;
  const todoId = button.closest('[data-id]').dataset.id;
  todos = todos.filter(todo => todo.id !== todoId);
  saveTodos();
  render();
});

filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle('active', item === button));
    render();
  });
});

clearCompleted.addEventListener('click', () => {
  todos = todos.filter(todo => !todo.done);
  saveTodos();
  render();
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}

const savedTheme = localStorage.getItem(THEME_KEY);
setTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

render();
