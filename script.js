const STORAGE_KEY = "studyTasks";

function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

let tasks = loadTasks();
let editingId = null;

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#title");
const subjectInput = document.querySelector("#subject");
const dueInput = document.querySelector("#due");
const priorityInput = document.querySelector("#priority");
const submitBtn = document.querySelector("#submit-btn");
const cancelBtn = document.querySelector("#cancel-btn");
const taskList = document.querySelector("#task-list");
const filterStatus = document.querySelector("#filter-status");
const filterSubject = document.querySelector("#filter-subject");
const summary = document.querySelector("#summary");

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const data = {
    title: titleInput.value.trim(),
    subject: subjectInput.value.trim(),
    due: dueInput.value,
    priority: priorityInput.value,
  };

  if (editingId === null) {
    tasks.push({ id: Date.now(), done: false, ...data });
  } else {
    const task = tasks.find((t) => t.id === editingId);
    Object.assign(task, data);
    stopEditing();
  }

  saveTasks();
  form.reset();
  render();
});

function toggleDone(id) {
  const task = tasks.find((t) => t.id === id);
  task.done = !task.done;
  saveTasks();
  render();
}

function startEdit(id) {
  const task = tasks.find((t) => t.id === id);
  titleInput.value = task.title;
  subjectInput.value = task.subject;
  dueInput.value = task.due;
  priorityInput.value = task.priority;
  editingId = id;
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  titleInput.focus();
}

function stopEditing() {
  editingId = null;
  submitBtn.textContent = "Add task";
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener("click", function () {
  stopEditing();
  form.reset();
});

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

filterStatus.addEventListener("change", render);
filterSubject.addEventListener("change", render);

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "No due date";
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function updateSubjectFilter() {
  const current = filterSubject.value;
  const subjects = [...new Set(tasks.map((t) => t.subject).filter(Boolean))].sort();
  filterSubject.innerHTML = '<option value="all">All subjects</option>';
  subjects.forEach((s) => {
    const option = document.createElement("option");
    option.value = s;
    option.textContent = s;
    filterSubject.appendChild(option);
  });
  filterSubject.value = subjects.includes(current) ? current : "all";
}

function render() {
  updateSubjectFilter();

  let shown = tasks.filter((t) => {
    if (filterStatus.value === "pending" && t.done) return false;
    if (filterStatus.value === "done" && !t.done) return false;
    if (filterSubject.value !== "all" && t.subject !== filterSubject.value) return false;
    return true;
  });

  shown.sort((a, b) => {
    if (a.done !== b.done) return a.done - b.done;
    return (a.due || "9999").localeCompare(b.due || "9999");
  });

  const pendingCount = tasks.filter((t) => !t.done).length;
  const overdueCount = tasks.filter((t) => !t.done && t.due && t.due < todayString()).length;
  summary.textContent = `${pendingCount} pending, ${overdueCount} overdue`;

  taskList.innerHTML = "";

  if (shown.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent =
      tasks.length === 0
        ? "No tasks yet. Add your first one using the form."
        : "No tasks match these filters.";
    taskList.appendChild(empty);
    return;
  }

  shown.forEach((task) => {
    const overdue = !task.done && task.due && task.due < todayString();

    const li = document.createElement("li");
    li.className = `task priority-${task.priority}` + (task.done ? " done" : "");

    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.setAttribute("aria-label", "Mark as done: " + task.title);
    check.addEventListener("change", () => toggleDone(task.id));

    const info = document.createElement("div");
    info.className = "info";

    const title = document.createElement("strong");
    title.textContent = task.title;

    const meta = document.createElement("span");
    meta.className = "meta" + (overdue ? " overdue" : "");
    const subjectText = task.subject || "No subject";
    meta.textContent = `${subjectText} | ${overdue ? "Overdue: " : "Due "}${formatDate(task.due)} | ${task.priority} priority`;

    info.append(title, meta);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "link-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(task.id));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "link-btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteTask(task.id));

    li.append(check, info, editBtn, delBtn);
    taskList.appendChild(li);
  });
}

render();