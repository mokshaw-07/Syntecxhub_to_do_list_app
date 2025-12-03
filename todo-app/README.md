Modern To-Do App

Modern To-Do App

Overview
- Minimal, responsive To-Do list built with vanilla HTML/CSS/JS.
- Core features: add, edit, delete, toggle complete, counts, drag-and-drop reorder.
- Advanced features: LocalStorage persistence, filters (All/Active/Completed), search, clear completed/all with confirmation, dark/light theme.
- Added features: Undo for deletes (single and bulk), Export/Import JSON (merge import), Keyboard shortcuts.
- Added features: Undo for deletes (single and bulk), Export/Import JSON (merge import), Keyboard shortcuts, Due dates & Priority.

Keyboard shortcuts
- N: Focus "Add a new task" input.
- S: Focus search input.
- T: Toggle theme (dark/light).
- Ctrl/Cmd+E: Export tasks to JSON.

Undo behavior
- When you delete a task, clear completed, or clear all, a toast appears with an "Undo" button for ~7 seconds.
- Clicking "Undo" restores the previous task list state.

Import behavior
- Import merges tasks from a JSON file. The importer skips items whose text exactly matches (case-insensitive) an existing task to avoid duplicates.
- IDs are preserved when possible; collisions generate new IDs.

Export
- Exports current tasks as a JSON file with fields {id, text, completed}.
- Exports current tasks as a JSON file with fields {id, text, completed, priority, due}.

Run locally
- Open `index.html` in your browser, or run a simple static server. Example using PowerShell and Python:

```powershell
# from project directory
start .\index.html

# --or--
python -m http.server 5500
# then open http://localhost:5500
```

Files
- `index.html` — app markup and UI elements.
- `style.css` — CSS variables, responsive layout, animations.
- `script.js` — app logic: add/edit/delete, persistence, drag/drop, import/export, undo, shortcuts.
- `script.js` — app logic: add/edit/delete, persistence, drag/drop, import/export, undo, shortcuts, due dates & priority.

Notes & next improvements
- Optionally change import behavior to *replace* instead of merge (configurable).
- Add due dates, priority, subtasks, or notifications via the Notifications API.
- Improve accessibility further (drag handles ARIA roles, focus trap in modal).
- Import now merges new tasks; duplicates are skipped. Import/replace could be made configurable.

If you'd like, I can:
- Add undo for import/exports, or make import replace/merge configurable.
- Add per-task metadata (timestamps, due dates, priority).
- Bundle as a PWA (installable offline app).

Tell me which next improvement you'd like and I will implement it.