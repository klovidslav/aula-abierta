
const form = document.getElementById("taskForm");
const input = document.getElementById("taskInput");
const list = document.getElementById("tasks");
const count = document.getElementById("taskCount");

let tasks = JSON.parse(
  localStorage.getItem("aulaTasks") || "[]"
);

function saveTasks() {
  localStorage.setItem(
    "aulaTasks",
    JSON.stringify(tasks)
  );

  renderTasks();
}

function renderTasks() {
  list.innerHTML = "";

  tasks.forEach((task, index) => {
    const li = document.createElement("li");

    if (task.done) {
      li.classList.add("done");
    }

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.style.width = "auto";

    check.addEventListener("change", () => {
      tasks[index].done = check.checked;
      saveTasks();
    });

    const span = document.createElement("span");
    span.textContent = task.text;

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "delete";
    remove.type = "button";

    remove.addEventListener("click", () => {
      tasks.splice(index, 1);
      saveTasks();
    });

    li.append(check, span, remove);
    list.appendChild(li);
  });

  count.textContent =
    tasks.length +
    (tasks.length === 1 ? " task" : " tasks");
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  tasks.push({
    text,
    done: false
  });

  input.value = "";
  saveTasks();
});

renderTasks();
