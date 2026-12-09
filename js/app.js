(() => {
"use strict";

// BIBLIOTECA: búsqueda y filtro por materia.
const searchInput = document.getElementById("resource-search");
const subjectFilter = document.getElementById("subject-filter");
const resourceCards = [...document.querySelectorAll(".resource-card")];
const resultsCount = document.getElementById("results-count");
const noResults = document.getElementById("no-results");

function filterResources() {
  if (!searchInput || !subjectFilter) return;
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const subject = subjectFilter.value;
  let visible = 0;
  resourceCards.forEach(card => {
    const matchesSubject = subject === "Todas" || card.dataset.category === subject;
    const searchable = (card.dataset.search + " " + card.textContent).toLocaleLowerCase("es");
    const matchesQuery = !query || searchable.includes(query);
    const show = matchesSubject && matchesQuery;
    card.hidden = !show;
    if (show) visible++;
  });
  if (resultsCount) resultsCount.textContent = visible + (visible === 1 ? " recurso encontrado" : " recursos encontrados");
  if (noResults) noResults.hidden = visible !== 0;
}
searchInput?.addEventListener("input", filterResources);
subjectFilter?.addEventListener("change", filterResources);
document.querySelectorAll("[data-subject]").forEach(button => {
  button.addEventListener("click", () => {
    if (subjectFilter) subjectFilter.value = button.dataset.subject;
    filterResources();
    document.getElementById("recursos")?.scrollIntoView({ behavior: "smooth" });
  });
});
filterResources();

// TAREAS: se conservan localmente en este navegador.
const TASK_KEY = "aula-abierta.tasks.v1";
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const taskSummary = document.getElementById("task-summary");
function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch { return fallback; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (error) { console.error("No fue posible guardar los datos.", error); return false; }
}
let tasks = readStorage(TASK_KEY, []);
if (!Array.isArray(tasks)) tasks = [];
tasks = tasks.filter(task => task && typeof task.id === "string" && typeof task.text === "string");
function renderTasks() {
  if (!taskList) return;
  taskList.replaceChildren();
  const completed = tasks.filter(task => task.completed).length;
  if (taskSummary) taskSummary.textContent = tasks.length ? completed + " de " + tasks.length + " tareas completadas" : "Aún no tienes tareas pendientes.";
  if (!tasks.length) {
    const empty = document.createElement("li");
    empty.className = "task-empty";
    empty.textContent = "Agrega tu primera tarea para comenzar.";
    taskList.appendChild(empty);
    return;
  }
  tasks.forEach(task => {
    const item = document.createElement("li");
    item.className = task.completed ? "task-item completed" : "task-item";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", "Marcar tarea: " + task.text);
    checkbox.addEventListener("change", () => {
      tasks = tasks.map(current => current.id === task.id ? { ...current, completed: checkbox.checked } : current);
      writeStorage(TASK_KEY, tasks); renderTasks();
    });
    const label = document.createElement("span");
    label.className = "task-text";
    label.textContent = task.text;
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "delete-task"; remove.textContent = "Eliminar";
    remove.setAttribute("aria-label", "Eliminar tarea: " + task.text);
    remove.addEventListener("click", () => {
      tasks = tasks.filter(current => current.id !== task.id);
      writeStorage(TASK_KEY, tasks); renderTasks();
    });
    item.append(checkbox, label, remove);
    taskList.appendChild(item);
  });
}
taskForm?.addEventListener("submit", event => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) { taskInput.focus(); return; }
  tasks.unshift({ id: Date.now().toString() + Math.random().toString(36).slice(2), text, completed: false });
  writeStorage(TASK_KEY, tasks); renderTasks(); taskForm.reset(); taskInput.focus();
});
renderTasks();

// APUNTES: crear, consultar y eliminar notas guardadas localmente.
const NOTES_KEY = "aula-abierta.notes.v1";
const noteTitle = document.getElementById("notes-title");
const noteContent = document.getElementById("notes-content");
const saveNoteButton = document.getElementById("save-note");
const notesList = document.getElementById("notes-list");
const notesStatus = document.getElementById("notes-status");
let notes = readStorage(NOTES_KEY, []);
if (!Array.isArray(notes)) notes = [];
notes = notes.filter(note => note && typeof note.id === "string" && typeof note.title === "string" && typeof note.content === "string");
function renderNotes() {
  if (!notesList) return;
  notesList.replaceChildren();
  if (!notes.length) {
    const empty = document.createElement("li");
    empty.className = "task-empty"; empty.textContent = "Todavía no has guardado apuntes.";
    notesList.appendChild(empty); return;
  }
  notes.forEach(note => {
    const item = document.createElement("li"); item.className = "note-item";
    const info = document.createElement("div"); info.className = "note-info";
    const title = document.createElement("strong"); title.textContent = note.title;
    const preview = document.createElement("small"); preview.textContent = note.content.slice(0, 130) || "Apunte sin contenido";
    info.append(title, preview);
    const open = document.createElement("button"); open.type = "button"; open.className = "btn btn-secondary"; open.textContent = "Abrir";
    open.addEventListener("click", () => {
      noteTitle.value = note.title; noteContent.value = note.content;
      noteTitle.focus(); document.getElementById("apuntes")?.scrollIntoView({ behavior: "smooth" });
    });
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "delete-note"; remove.textContent = "Eliminar";
    remove.setAttribute("aria-label", "Eliminar apunte: " + note.title);
    remove.addEventListener("click", () => {
      notes = notes.filter(current => current.id !== note.id);
      writeStorage(NOTES_KEY, notes); renderNotes();
      if (notesStatus) notesStatus.textContent = "Apunte eliminado.";
    });
    item.append(info, open, remove); notesList.appendChild(item);
  });
}
saveNoteButton?.addEventListener("click", () => {
  const title = noteTitle.value.trim();
  const content = noteContent.value.trim();
  if (!title || !content) {
    if (notesStatus) notesStatus.textContent = "Escribe un título y el contenido antes de guardar.";
    (!title ? noteTitle : noteContent).focus(); return;
  }
  notes.unshift({ id: Date.now().toString() + Math.random().toString(36).slice(2), title, content, updatedAt: new Date().toISOString() });
  if (writeStorage(NOTES_KEY, notes)) {
    renderNotes(); noteTitle.value = ""; noteContent.value = "";
    if (notesStatus) notesStatus.textContent = "¡Apunte guardado en este dispositivo!";
  } else if (notesStatus) notesStatus.textContent = "No se pudo guardar. Revisa el espacio disponible del navegador.";
});
renderNotes();
})();