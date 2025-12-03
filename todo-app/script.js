/*
  Modern To-Do App script.js
  - Provides all required functions: addTask, deleteTask, editTask, toggleComplete,
    filterTasks, saveTasks, loadTasks, renderTasks
  - Uses LocalStorage for persistence and HTML5 drag-and-drop for reordering
*/

// Storage keys
const STORAGE_KEY = 'todo.tasks.v1';
const THEME_KEY = 'todo.theme.v1';

let tasks = [];
let filterState = 'all';
let searchTerm = '';
let draggedId = null;

// Undo / last deleted holder
let lastDeleted = null; // { prevTasks, timeoutId }


// DOM refs
const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const listEl = document.getElementById('task-list');
const searchInput = document.getElementById('search-input');
const prioritySelect = document.getElementById('priority-select');
const dueDateInput = document.getElementById('due-date');
const filterBtns = document.querySelectorAll('.filter-btn');
const countTotal = document.getElementById('count-total');
const countActive = document.getElementById('count-active');
const countCompleted = document.getElementById('count-completed');
const clearAllBtn = document.getElementById('clear-all');
const clearCompletedBtn = document.getElementById('clear-completed');
const themeToggle = document.getElementById('theme-toggle');
const confirmModal = document.getElementById('confirm-modal');
const confirmText = document.getElementById('confirm-text');
const confirmOk = document.getElementById('confirm-ok');
const confirmCancel = document.getElementById('confirm-cancel');
const sortSelect = document.getElementById('sort-select');

// --- Persistence ---
function saveTasks(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  }catch(e){
    tasks = [];
  }
}

// --- Task operations ---
function generateId(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}

function addTask(text){
  // preserved function signature but support passing priority/due via closure when used
  const priority = (prioritySelect && prioritySelect.value) || 'medium';
  const due = (dueDateInput && dueDateInput.value) ? dueDateInput.value : null;
  const task = { id: generateId(), text: text.trim(), completed: false, priority: priority, due: due };
  tasks.unshift(task); // newest first
  saveTasks();
  renderTasks({animateId: task.id});
}

// sorting state
let sortState = 'default';

function sortTasks(list){
  const copy = list.slice();
  if (sortState === 'due'){
    copy.sort((a,b)=>{
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return new Date(a.due) - new Date(b.due);
    });
  } else if (sortState === 'priority'){
    const map = { 'high': 1, 'medium': 2, 'low': 3 };
    copy.sort((a,b)=> (map[a.priority||'medium'] - map[b.priority||'medium']));
  }
  return copy;
}

function deleteTask(id){
  // direct delete (non-undo path)
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

// Perform delete(s) but allow undo via toast. Accepts an array of ids.
function performDeleteWithUndoByIds(ids, message = 'Item(s) deleted'){
  const prev = tasks.slice();
  tasks = tasks.filter(t => !ids.includes(t.id));
  saveTasks();
  renderTasks();

  // clear any previous pending delete
  if (lastDeleted && lastDeleted.timeoutId) clearTimeout(lastDeleted.timeoutId);

  const timeout = setTimeout(() => { lastDeleted = null; }, 7000);
  lastDeleted = { prevTasks: prev, timeoutId: timeout };

  showToast(message, () => {
    if (!lastDeleted) return;
    clearTimeout(lastDeleted.timeoutId);
    tasks = lastDeleted.prevTasks.slice();
    saveTasks();
    renderTasks();
    lastDeleted = null;
  });
}

function editTask(id, newText){
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.text = newText.trim();
  saveTasks();
  renderTasks();
}

function toggleComplete(id){
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveTasks();
  renderTasks();
}

function clearCompleted(){
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
}

function clearAllTasks(){
  tasks = [];
  saveTasks();
  renderTasks();
}

// --- Filtering / Search ---
function filterTasks(){
  return tasks.filter(t => {
    if (filterState === 'active' && t.completed) return false;
    if (filterState === 'completed' && !t.completed) return false;
    if (searchTerm && !t.text.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });
}

// --- Render ---
function renderCounts(){
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const active = total - completed;
  countTotal.textContent = total;
  countActive.textContent = active;
  countCompleted.textContent = completed;
}

function createTaskElement(task){
  const li = document.createElement('li');
  li.className = 'task-item enter';
  li.draggable = true;
  li.dataset.id = task.id;

  // drag handle
  const handle = document.createElement('div');
  handle.className = 'task-handle';
  handle.title = 'Drag to reorder';
  handle.innerText = '☰';

  const content = document.createElement('div');
  content.className = 'task-content';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.addEventListener('change', () => toggleComplete(task.id));

  const label = document.createElement('label');
  label.className = 'task-text' + (task.completed ? ' completed' : '');
  label.textContent = task.text;

  // priority badge
  const badge = document.createElement('span');
  badge.className = 'priority-badge ' + (task.priority ? `priority-${task.priority}` : 'priority-medium');
  badge.textContent = task.priority ? task.priority.toUpperCase() : 'MED';

  // due date
  const dueSpan = document.createElement('span');
  dueSpan.className = 'due-date';
  if (task.due){
    const d = new Date(task.due + 'T00:00:00');
    dueSpan.textContent = d.toLocaleDateString();
    // overdue highlight
    const today = new Date();
    today.setHours(0,0,0,0);
    if (!task.completed && d < today){
      // mark item
      // attach class to li after creation (we'll set via property)
      badge.style.boxShadow = '0 0 0 2px rgba(255,90,90,0.06)';
      // set data-overdue attribute for styling
      // li will be marked later
      label.dataset.overdue = 'true';
    }
  }

  // edit input (hidden until edit)
  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.style.display = 'none';

  // actions
  const editBtn = document.createElement('button');
  editBtn.className = 'icon-btn';
  editBtn.title = 'Edit';
  editBtn.innerText = '✏️';
  editBtn.addEventListener('click', () => startEdit(task.id, label, editInput));

  const delBtn = document.createElement('button');
  delBtn.className = 'icon-btn danger';
  delBtn.title = 'Delete';
  delBtn.innerText = '🗑️';
  delBtn.addEventListener('click', async () => {
    const ok = await showConfirm('Delete this task?');
    if (ok) performDeleteWithUndoByIds([task.id], 'Task deleted');
  });

  content.appendChild(checkbox);
  content.appendChild(label);
  content.appendChild(badge);
  content.appendChild(dueSpan);
  content.appendChild(editInput);

  li.appendChild(handle);
  li.appendChild(content);
  li.appendChild(editBtn);
  li.appendChild(delBtn);

  // Drag events
  li.addEventListener('dragstart', (e) => {
    draggedId = task.id;
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  li.addEventListener('dragend', () => {
    draggedId = null;
    li.classList.remove('dragging');
  });
  li.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  li.addEventListener('drop', (e) => {
    e.preventDefault();
    const targetId = li.dataset.id;
    if (!draggedId || draggedId === targetId) return;
    reorderTasks(draggedId, targetId);
  });

  return li;
}

function startEdit(id, labelEl, inputEl){
  inputEl.value = labelEl.textContent;
  labelEl.style.display = 'none';
  inputEl.style.display = '';
  inputEl.focus();

  function finish(){
    const val = inputEl.value.trim();
    if (val) editTask(id, val);
    else renderTasks();
  }

  inputEl.addEventListener('blur', finish, {once:true});
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { inputEl.blur(); }
    if (e.key === 'Escape') { renderTasks(); }
  });
}

function reorderTasks(fromId, toId){
  const fromIndex = tasks.findIndex(t => t.id === fromId);
  const toIndex = tasks.findIndex(t => t.id === toId);
  if (fromIndex < 0 || toIndex < 0) return;
  const [item] = tasks.splice(fromIndex, 1);
  tasks.splice(toIndex, 0, item);
  saveTasks();
  renderTasks();
}

function renderTasks(options = {}){
  const { animateId } = options;
  listEl.innerHTML = '';
  let visible = filterTasks();
  visible = sortTasks(visible);
  for (const t of visible){
    const el = createTaskElement(t);
    if (t.due && !t.completed){
      const d = new Date(t.due + 'T00:00:00');
      const today = new Date(); today.setHours(0,0,0,0);
      if (d < today) el.classList.add('overdue');
    }
    if (animateId && t.id === animateId) el.classList.add('enter');
    listEl.appendChild(el);
  }
  renderCounts();
}

// --- Confirm modal ---
function showConfirm(message){
  return new Promise(resolve => {
    confirmText.textContent = message;
    confirmModal.setAttribute('aria-hidden', 'false');
    function cleanup(){
      confirmModal.setAttribute('aria-hidden', 'true');
      confirmOk.removeEventListener('click', onOk);
      confirmCancel.removeEventListener('click', onCancel);
    }
    function onOk(){ cleanup(); resolve(true); }
    function onCancel(){ cleanup(); resolve(false); }
    confirmOk.addEventListener('click', onOk);
    confirmCancel.addEventListener('click', onCancel);
  });
}

// --- Toast / Undo UI ---
function showToast(message, undoCallback){
  const container = document.getElementById('toast');
  container.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'toast-msg';
  const text = document.createElement('div');
  text.className = 'toast-text';
  text.textContent = message;
  box.appendChild(text);

  if (undoCallback){
    const btn = document.createElement('button');
    btn.className = 'toast-undo';
    btn.textContent = 'Undo';
    btn.addEventListener('click', () => {
      undoCallback();
      container.innerHTML = '';
    });
    box.appendChild(btn);
  }

  container.appendChild(box);

  // auto hide after 5s
  setTimeout(() => { if (container.contains(box)) container.removeChild(box); }, 5000);
}

// --- Export / Import ---
function exportTasks(){
  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `todo-tasks-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function importTasksFile(file){
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error('Invalid format');
      const sanitized = parsed.map(p => ({ id: p.id || generateId(), text: String(p.text||''), completed: !!p.completed, priority: (p.priority||'medium'), due: (p.due||p.dueDate||null) }));

      // merge: avoid exact-text duplicates (case-insensitive)
      const existingTexts = new Set(tasks.map(t => t.text.trim().toLowerCase()));
      let added = 0;
      for (const p of sanitized){
        const key = p.text.trim().toLowerCase();
        if (!key) continue;
        if (existingTexts.has(key)) continue; // skip duplicate
        // avoid id collision
        if (tasks.some(t => t.id === p.id)) p.id = generateId();
        tasks.unshift(p);
        existingTexts.add(key);
        added++;
      }
      saveTasks();
      renderTasks();
      showToast(added ? `Imported ${added} task(s)` : 'No new tasks to import');
    }catch(err){
      showToast('Import failed: invalid file');
    }
  };
  reader.readAsText(file);
}

// --- Theme ---
function loadTheme(){
  const t = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
  if (themeToggle) themeToggle.checked = t === 'dark';
}

function saveTheme(isDark){
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

// --- Init / Events ---
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadTasks();
  renderTasks();

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    // capture priority and due date from the form
    const priority = (prioritySelect && prioritySelect.value) || 'medium';
    const due = (dueDateInput && dueDateInput.value) ? dueDateInput.value : null;
    addTask(val);
    // ensure the last-added task has the correct priority/due set (addTask uses current selects too)
    input.value = '';
  });

  // export / import wiring
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  if (exportBtn) exportBtn.addEventListener('click', exportTasks);
  if (importBtn && importFile){
    importBtn.addEventListener('click', ()=> importFile.click());
    importFile.addEventListener('change', (e)=>{
      const f = e.target.files && e.target.files[0];
      if (f) importTasksFile(f);
      importFile.value = '';
    });
  }

  // sort select wiring
  if (sortSelect){
    sortSelect.addEventListener('change', (e)=>{
      sortState = e.target.value || 'default';
      renderTasks();
    });
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e)=>{
    if (e.metaKey || e.ctrlKey) {
      // Ctrl/Cmd + E => export
      if (e.key.toLowerCase() === 'e'){
        e.preventDefault();
        exportTasks();
      }
      return;
    }

    // ignore if user is typing in an input
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;

    if (e.key.toLowerCase() === 'n'){
      e.preventDefault();
      input.focus();
    }
    if (e.key.toLowerCase() === 's'){
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key.toLowerCase() === 't'){
      e.preventDefault();
      const isDark = !(document.documentElement.getAttribute('data-theme') === 'dark');
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      saveTheme(isDark);
      if (themeToggle) themeToggle.checked = isDark;
    }
  });

  searchInput.addEventListener('input', (e)=>{
    searchTerm = e.target.value;
    renderTasks();
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', ()=>{
      filterBtns.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      filterState = btn.dataset.filter;
      renderTasks();
    });
  });

  clearAllBtn.addEventListener('click', async ()=>{
    const ok = await showConfirm('Clear ALL tasks? This cannot be undone.');
    if (ok){
      const ids = tasks.map(t => t.id);
      performDeleteWithUndoByIds(ids, 'All tasks cleared');
    }
  });

  clearCompletedBtn.addEventListener('click', async ()=>{
    const ok = await showConfirm('Clear completed tasks?');
    if (ok){
      const ids = tasks.filter(t => t.completed).map(t => t.id);
      if (ids.length) performDeleteWithUndoByIds(ids, 'Completed tasks cleared');
    }
  });

  if (themeToggle) themeToggle.addEventListener('change', (e)=>{
    const isDark = e.target.checked;
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    saveTheme(isDark);
  });
});

// expose functions (optional, convenient for testing)
window.addTask = addTask;
window.deleteTask = deleteTask;
window.editTask = editTask;
window.toggleComplete = toggleComplete;
window.filterTasks = filterTasks;
window.saveTasks = saveTasks;
window.loadTasks = loadTasks;
window.renderTasks = renderTasks;

