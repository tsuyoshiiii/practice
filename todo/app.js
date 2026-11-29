(() => {
  'use strict';

  const STORAGE_KEY = 'todo-app.v1';

  const FILTERS = {
    all: () => true,
    active: (todo) => !todo.completed,
    completed: (todo) => todo.completed,
  };

  const EMPTY_MESSAGES = {
    all: 'タスクはまだありません。',
    active: '未完了のタスクはありません。',
    completed: '完了したタスクはありません。',
  };

  const els = {
    form: document.getElementById('new-todo-form'),
    input: document.getElementById('new-todo-input'),
    toolbar: document.getElementById('toolbar'),
    toggleAll: document.getElementById('toggle-all'),
    filterButtons: document.querySelectorAll('[data-filter]'),
    list: document.getElementById('todo-list'),
    empty: document.getElementById('empty'),
    footer: document.getElementById('footer'),
    count: document.getElementById('count'),
    clearCompleted: document.getElementById('clear-completed'),
  };

  let todos = load();
  let filter = filterFromHash();
  let editingId = null;

  // ---- 保存と読み込み ----

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(data)) return [];
      return data
        .filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
        .map((t) => ({ id: t.id, title: t.title, completed: Boolean(t.completed) }));
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // 保存できない環境（プライベートモードなど）ではメモリ上だけで動作する
    }
  }

  function newId() {
    try {
      if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    } catch {
      // 下のフォールバックを使う
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function filterFromHash() {
    const name = location.hash.replace(/^#\/?/, '');
    return Object.prototype.hasOwnProperty.call(FILTERS, name) ? name : 'all';
  }

  // ---- 状態の変更 ----

  function commit() {
    save();
    render();
  }

  function addTodo(title) {
    todos.push({ id: newId(), title, completed: false });
    commit();
  }

  function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (todo) todo.completed = !todo.completed;
    commit();
  }

  function removeTodo(id) {
    todos = todos.filter((t) => t.id !== id);
    commit();
  }

  function startEdit(id) {
    editingId = id;
    render();
    const input = els.list.querySelector('.edit-input');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  function finishEdit(id, value) {
    if (editingId !== id) return; // Enter と blur の二重実行を防ぐ
    editingId = null;
    const title = value.trim();
    if (title) {
      const todo = todos.find((t) => t.id === id);
      if (todo) todo.title = title;
    } else {
      todos = todos.filter((t) => t.id !== id); // 空にしたら削除
    }
    commit();
    focusItemButton(id, 'edit');
  }

  function cancelEdit(id) {
    if (editingId !== id) return;
    editingId = null;
    render();
    focusItemButton(id, 'edit');
  }

  function focusItemButton(id, kind) {
    const li = [...els.list.children].find((el) => el.dataset.id === id);
    const button = li && li.querySelector(`.item-btn.${kind}`);
    if (button) button.focus();
  }

  // ---- 描画 ----

  function makeButton(kind, text, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `item-btn ${kind}`;
    button.textContent = text;
    button.setAttribute('aria-label', label);
    return button;
  }

  function renderItem(todo) {
    const li = document.createElement('li');
    li.className = todo.completed ? 'todo completed' : 'todo';
    li.dataset.id = todo.id;

    if (todo.id === editingId) {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'edit-input';
      input.value = todo.title;
      input.maxLength = 200;
      input.setAttribute('aria-label', 'タスクを編集');
      li.append(input);
      return li;
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'toggle';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `「${todo.title}」を完了にする`);

    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = todo.title;

    li.append(
      checkbox,
      title,
      makeButton('edit', '編集', `「${todo.title}」を編集`),
      makeButton('delete', '削除', `「${todo.title}」を削除`),
    );
    return li;
  }

  function render() {
    const visible = todos.filter(FILTERS[filter]);
    const activeCount = todos.filter(FILTERS.active).length;
    const completedCount = todos.length - activeCount;
    const hasTodos = todos.length > 0;

    els.list.replaceChildren(...visible.map(renderItem));

    els.toolbar.hidden = !hasTodos;
    els.footer.hidden = !hasTodos;
    els.toggleAll.checked = hasTodos && activeCount === 0;
    els.count.textContent = `残り ${activeCount} 件`;
    els.clearCompleted.hidden = completedCount === 0;

    els.empty.hidden = visible.length > 0;
    els.empty.textContent = EMPTY_MESSAGES[filter];

    els.filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });
  }

  // ---- イベント ----

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = els.input.value.trim();
    if (!title) return;
    addTodo(title);
    els.input.value = '';
    els.input.focus();
  });

  els.toggleAll.addEventListener('change', () => {
    const completed = els.toggleAll.checked;
    todos.forEach((t) => { t.completed = completed; });
    commit();
  });

  els.clearCompleted.addEventListener('click', () => {
    todos = todos.filter(FILTERS.active);
    commit();
    els.input.focus();
  });

  els.filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.dataset.filter;
      location.hash = name === 'all' ? '#/' : `#/${name}`;
    });
  });

  window.addEventListener('hashchange', () => {
    filter = filterFromHash();
    render();
  });

  const idOf = (el) => el.closest('.todo').dataset.id;

  els.list.addEventListener('change', (event) => {
    if (event.target.matches('.toggle')) toggleTodo(idOf(event.target));
  });

  els.list.addEventListener('click', (event) => {
    const button = event.target.closest('.item-btn');
    if (!button) return;
    const id = idOf(button);
    if (button.classList.contains('edit')) startEdit(id);
    if (button.classList.contains('delete')) {
      removeTodo(id);
      els.input.focus();
    }
  });

  els.list.addEventListener('dblclick', (event) => {
    if (event.target.matches('.title')) startEdit(idOf(event.target));
  });

  els.list.addEventListener('keydown', (event) => {
    if (!event.target.matches('.edit-input') || event.isComposing) return; // 日本語変換中の Enter は無視
    if (event.key === 'Enter') finishEdit(idOf(event.target), event.target.value);
    if (event.key === 'Escape') cancelEdit(idOf(event.target));
  });

  els.list.addEventListener('focusout', (event) => {
    if (event.target.matches('.edit-input')) finishEdit(idOf(event.target), event.target.value);
  });

  // 別のタブで変更されたら同期する
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    todos = load();
    if (!todos.some((t) => t.id === editingId)) editingId = null;
    render();
  });

  render();
})();
