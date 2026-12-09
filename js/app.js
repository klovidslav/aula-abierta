(() => {
"use strict";
const STORAGE_KEY = "aula-abierta.tasks.v1";
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
if (!form || !input || !list) return;

let tasks = loadTasks();

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter(task => task && typeof task.id === "string" && typeof task.text === "string")
      : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("No fue posible guardar las tareas en este navegador.", error);
  }
}

function renderTasks() {
  list.replaceChildren();
  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "Todavía no tienes tareas. ¡Agrega la primera!";
    list.appendChild(empty);
    return;
  }

  tasks.forEach(task => {
    const item = document.createElement("li");
    item.className = task.completed ? "task-item completed" : "task-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", `Marcar como ${task.completed ? "pendiente" : "completada"}: ${task.text}`);
    checkbox.addEventListener("change", () => {
      tasks = tasks.map(current => current.id === task.id ? { ...current, completed: checkbox.checked } : current);
      saveTasks();
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-task";
    remove.textContent = "Eliminar";
    remove.setAttribute("aria-label", `Eliminar tarea: ${task.text}`);
    remove.addEventListener("click", () => {
      tasks = tasks.filter(current => current.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(checkbox, text, remove);
    list.appendChild(item);
  });
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  tasks.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    text,
    completed: false
  });
  saveTasks();
  renderTasks();
  form.reset();
  input.focus();
});

renderTasks();
})();
