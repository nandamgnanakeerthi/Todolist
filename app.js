/**
 * To-Do List Application
 * Full CRUD + localStorage persistence + filtering + delegated events
 */

(function () {
  'use strict';

  // ---------- State ----------
  const STORAGE_KEY = 'todo-app-tasks';
  let tasks = [];
  let currentFilter = 'all'; // 'all' | 'active' | 'completed'

  // ---------- DOM refs ----------
  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const list = document.getElementById('todo-list');
  const itemsLeft = document.getElementById('items-left');
  const clearCompletedBtn = document.getElementById('clear-completed');
  const filterButtons = document.querySelectorAll('.filter-btn');

  // ---------- Persistence ----------
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(tasks)) tasks = [];
    } catch {
      tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  // ---------- Helpers ----------
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getFilteredTasks() {
    switch (currentFilter) {
      case 'active':
        return tasks.filter((t) => !t.completed);
      case 'completed':
        return tasks.filter((t) => t.completed);
      default:
        return tasks;
    }
  }

  function updateItemsLeft() {
    const activeCount = tasks.filter((t) => !t.completed).length;
    itemsLeft.textContent = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;

    const hasCompleted = tasks.some((t) => t.completed);
    clearCompletedBtn.hidden = !hasCompleted;
  }

  // ---------- Render ----------
  function createTodoElement(task) {
    const li = document.createElement('li');
    li.className = `todo-item${task.completed ? ' completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <button class="checkbox" data-action="toggle" aria-label="Toggle complete">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </button>
      <span class="todo-text">${escapeHtml(task.text)}</span>
      <div class="actions">
        <button class="action-btn edit" data-action="edit" aria-label="Edit task" title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="action-btn delete" data-action="delete" aria-label="Delete task" title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;
    return li;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function render() {
    const filtered = getFilteredTasks();
    list.innerHTML = '';
    filtered.forEach((task) => {
      list.appendChild(createTodoElement(task));
    });
    updateItemsLeft();
  }

  // ---------- CRUD ----------
  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    tasks.unshift({
      id: generateId(),
      text: trimmed,
      completed: false,
      createdAt: Date.now(),
    });
    saveTasks();
    render();
  }

  function toggleTask(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    render();
  }

  function updateTask(id, newText) {
    const trimmed = newText.trim();
    if (!trimmed) {
      deleteTask(id);
      return;
    }
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.text = trimmed;
    saveTasks();
    render();
  }

  function clearCompleted() {
    tasks = tasks.filter((t) => !t.completed);
    saveTasks();
    render();
  }

  // ---------- Inline edit ----------
  function startEdit(li) {
    const textEl = li.querySelector('.todo-text');
    const original = textEl.textContent;
    textEl.contentEditable = 'true';
    textEl.focus();

    // Select all text
    const range = document.createRange();
    range.selectNodeContents(textEl);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function finish(save) {
      textEl.contentEditable = 'false';
      textEl.removeEventListener('blur', onBlur);
      textEl.removeEventListener('keydown', onKey);
      if (save) {
        updateTask(li.dataset.id, textEl.textContent);
      } else {
        textEl.textContent = original;
      }
    }

    function onBlur() {
      finish(true);
    }

    function onKey(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        finish(false);
      }
    }

    textEl.addEventListener('blur', onBlur);
    textEl.addEventListener('keydown', onKey);
  }

  // ---------- Event listeners (delegated where possible) ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addTask(input.value);
    input.value = '';
    input.focus();
  });

  // Delegated events on the list
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const li = btn.closest('.todo-item');
    if (!li) return;
    const id = li.dataset.id;
    const action = btn.dataset.action;

    if (action === 'toggle') {
      toggleTask(id);
    } else if (action === 'delete') {
      deleteTask(id);
    } else if (action === 'edit') {
      startEdit(li);
    }
  });

  // Double-click to edit
  list.addEventListener('dblclick', (e) => {
    const textEl = e.target.closest('.todo-text');
    if (!textEl) return;
    const li = textEl.closest('.todo-item');
    if (li) startEdit(li);
  });

  // Filter buttons
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  // ---------- Init ----------
  loadTasks();
  render();
  input.focus();
})();
