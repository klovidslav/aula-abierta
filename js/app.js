(() => {
"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Biblioteca: búsqueda y filtro por materia.
const searchInput = $("#resource-search");
const subjectFilter = $("#subject-filter");
const resourceCards = $$(".resource-card");
const resultsCount = $("#results-count");
const noResults = $("#no-results");
const resourceTotal = $("#resource-total");
function filterResources() {
  const query = (searchInput?.value || "").trim().toLocaleLowerCase("es");
  const subject = subjectFilter?.value || "Todas";
  let visible = 0;
  resourceCards.forEach(card => {
    const matchesSubject = subject === "Todas" || card.dataset.category === subject;
    const searchable = (card.dataset.search + " " + card.textContent).toLocaleLowerCase("es");
    const show = matchesSubject && (!query || searchable.includes(query));
    card.hidden = !show;
    if (show) visible++;
  });
  if (resultsCount) resultsCount.textContent = visible + (visible === 1 ? " recurso encontrado" : " recursos encontrados");
  if (noResults) noResults.hidden = visible !== 0;
}
searchInput?.addEventListener("input", filterResources);
subjectFilter?.addEventListener("change", filterResources);
$$("[data-subject]").forEach(button => button.addEventListener("click", () => {
  if (subjectFilter) subjectFilter.value = button.dataset.subject;
  filterResources();
  $("#recursos")?.scrollIntoView({behavior:"smooth"});
}));
document.addEventListener("keydown", event => {
  if (event.key === "/" && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName)) {
    event.preventDefault(); searchInput?.focus(); $("#recursos")?.scrollIntoView({behavior:"smooth"});
  }
});
if (resourceTotal) resourceTotal.textContent = String(resourceCards.length).padStart(2,"0");
filterResources();

// Almacenamiento local con manejo de errores.
function readStorage(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value ?? fallback; }
  catch { return fallback; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (error) { console.error("No fue posible guardar los datos.", error); return false; }
}

// Tareas.
const TASK_KEY = "aula-abierta.tasks.v2";
const taskForm = $("#task-form");
const taskInput = $("#task-input");
const taskList = $("#task-list");
const taskSummary = $("#task-summary");
const clearCompleted = $("#clear-completed");
let tasks = readStorage(TASK_KEY, []);
if (!Array.isArray(tasks)) tasks = [];
tasks = tasks.filter(task => task && typeof task.id === "string" && typeof task.text === "string");
function renderTasks() {
  if (!taskList) return;
  taskList.replaceChildren();
  const completed = tasks.filter(task => task.completed).length;
  if (taskSummary) taskSummary.textContent = tasks.length ? completed + " de " + tasks.length + " tareas completadas" : "Aún no tienes tareas pendientes.";
  if (clearCompleted) clearCompleted.hidden = completed === 0;
  if (!tasks.length) {
    const empty = document.createElement("li"); empty.className = "task-empty";
    empty.textContent = "Tu lista está libre. Agrega una tarea para comenzar."; taskList.appendChild(empty); return;
  }
  tasks.forEach(task => {
    const item = document.createElement("li"); item.className = task.completed ? "task-item completed" : "task-item";
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", "Marcar tarea: " + task.text);
    checkbox.addEventListener("change", () => { tasks = tasks.map(t => t.id === task.id ? {...t,completed:checkbox.checked} : t); writeStorage(TASK_KEY,tasks); renderTasks(); });
    const label = document.createElement("span"); label.className = "task-text"; label.textContent = task.text;
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "delete-task"; remove.textContent = "Eliminar";
    remove.setAttribute("aria-label", "Eliminar tarea: " + task.text);
    remove.addEventListener("click", () => { tasks = tasks.filter(t => t.id !== task.id); writeStorage(TASK_KEY,tasks); renderTasks(); });
    item.append(checkbox,label,remove); taskList.appendChild(item);
  });
}
taskForm?.addEventListener("submit", event => {
  event.preventDefault(); const text = taskInput.value.trim();
  if (!text) { taskInput.focus(); return; }
  tasks.unshift({id:Date.now().toString()+Math.random().toString(36).slice(2),text,completed:false});
  if (writeStorage(TASK_KEY,tasks)) { renderTasks(); taskForm.reset(); taskInput.focus(); }
});
clearCompleted?.addEventListener("click", () => { tasks = tasks.filter(task => !task.completed); writeStorage(TASK_KEY,tasks); renderTasks(); });
renderTasks();

// Temporizador de concentración. Cuenta por tiempo real para evitar desviaciones.
const timerDisplay = $("#timer-display");
const timerCaption = $("#timer-caption");
const timerToggle = $("#timer-toggle");
const timerReset = $("#timer-reset");
const presets = $$(".timer-presets [data-minutes]");
let duration = 25 * 60;
let remaining = duration;
let deadline = 0;
let timerId = null;
function formatTime(seconds) { return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"); }
function renderTimer() {
  if (timerDisplay) timerDisplay.textContent = formatTime(remaining);
  if (timerToggle) timerToggle.textContent = timerId ? "Pausar" : "Empezar";
  if (timerCaption) timerCaption.textContent = remaining === 0 ? "¡Buen trabajo! Tómate un descanso." : Math.ceil(duration/60)+" minutos de enfoque";
  document.title = timerId ? formatTime(remaining)+" · Aula Abierta" : "Aula Abierta — Estudia a tu manera";
}
function stopTimer() { if (timerId) window.clearInterval(timerId); timerId = null; }
function tick() {
  remaining = Math.max(0,Math.ceil((deadline-Date.now())/1000));
  if (remaining === 0) { stopTimer(); renderTimer(); timerCaption.textContent = "¡Sesión terminada! Has completado tu tiempo de enfoque."; return; }
  renderTimer();
}
timerToggle?.addEventListener("click", () => {
  if (timerId) { remaining = Math.max(0,Math.ceil((deadline-Date.now())/1000)); stopTimer(); }
  else if (remaining > 0) { deadline = Date.now()+remaining*1000; timerId = window.setInterval(tick,250); }
  renderTimer();
});
timerReset?.addEventListener("click", () => { stopTimer(); remaining=duration; renderTimer(); });
presets.forEach(button => button.addEventListener("click", () => {
  stopTimer(); duration = Number(button.dataset.minutes)*60; remaining=duration;
  presets.forEach(p => p.classList.toggle("selected",p===button)); renderTimer();
}));
renderTimer();

// Apuntes.
const NOTES_KEY = "aula-abierta.notes.v2";
const noteTitle = $("#notes-title");
const noteContent = $("#notes-content");
const saveNoteButton = $("#save-note");
const notesList = $("#notes-list");
const notesStatus = $("#notes-status");
let notes = readStorage(NOTES_KEY, []);
if (!Array.isArray(notes)) notes = [];
notes = notes.filter(note => note && typeof note.id==="string" && typeof note.title==="string" && typeof note.content==="string");
function renderNotes() {
  if (!notesList) return;
  notesList.replaceChildren();
  if (!notes.length) { const empty=document.createElement("li"); empty.className="task-empty"; empty.textContent="Todavía no has guardado apuntes."; notesList.appendChild(empty); return; }
  notes.forEach(note => {
    const item=document.createElement("li"); item.className="note-item";
    const info=document.createElement("div"); info.className="note-info";
    const title=document.createElement("strong"); title.textContent=note.title;
    const preview=document.createElement("small"); preview.textContent=note.content.slice(0,110)||"Apunte sin contenido";
    info.append(title,preview);
    const open=document.createElement("button"); open.type="button"; open.className="note-open"; open.textContent="Abrir";
    open.addEventListener("click",()=>{noteTitle.value=note.title;noteContent.value=note.content;noteTitle.focus();$("#herramientas")?.scrollIntoView({behavior:"smooth"});});
    const remove=document.createElement("button"); remove.type="button"; remove.className="delete-note"; remove.textContent="Eliminar";
    remove.setAttribute("aria-label","Eliminar apunte: "+note.title);
    remove.addEventListener("click",()=>{notes=notes.filter(n=>n.id!==note.id);writeStorage(NOTES_KEY,notes);renderNotes();if(notesStatus)notesStatus.textContent="Apunte eliminado.";});
    item.append(info,open,remove); notesList.appendChild(item);
  });
}
saveNoteButton?.addEventListener("click",()=>{
  const title=noteTitle.value.trim(), content=noteContent.value.trim();
  if(!title||!content){if(notesStatus)notesStatus.textContent="Escribe un título y el contenido antes de guardar.";(!title?noteTitle:noteContent).focus();return;}
  notes.unshift({id:Date.now().toString()+Math.random().toString(36).slice(2),title,content,updatedAt:new Date().toISOString()});
  if(writeStorage(NOTES_KEY,notes)){renderNotes();noteTitle.value="";noteContent.value="";if(notesStatus)notesStatus.textContent="¡Apunte guardado en este dispositivo!";}
  else if(notesStatus)notesStatus.textContent="No se pudo guardar. Revisa el espacio disponible del navegador.";
});
renderNotes();

// Compartir sin enviar datos a terceros; usa el menú nativo si está disponible.
const shareButton = $("#share-project");
const shareStatus = $("#share-status");
shareButton?.addEventListener("click", async () => {
  const shareData = {title:"Aula Abierta",text:"Un espacio gratuito para aprender, encontrar recursos y organizar el estudio.",url:window.location.href};
  try {
    if (navigator.share) { await navigator.share(shareData); if(shareStatus) shareStatus.textContent="Gracias por compartir Aula Abierta."; }
    else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(shareData.url); if(shareStatus) shareStatus.textContent="¡Enlace copiado! Ya puedes compartirlo."; }
    else if (shareStatus) shareStatus.textContent="Copia la dirección de esta página para compartirla.";
  } catch(error) { if(error.name!=="AbortError" && shareStatus) shareStatus.textContent="No se pudo compartir desde este navegador. Puedes copiar el enlace de la página."; }
});
const year=$("#current-year"); if(year) year.textContent=String(new Date().getFullYear());
})();