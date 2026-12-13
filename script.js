const STORAGE_KEY = "personal_task_study_planner_pro_v1";
const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let activeStatus = "all";

// Elements
const taskForm = document.getElementById("task-form");
const taskTitle = document.getElementById("task-title");
const taskCategory = document.getElementById("task-category");
const taskPriority = document.getElementById("task-priority");
const taskDue = document.getElementById("task-due");
const taskNote = document.getElementById("task-note");

const tabBtns = document.querySelectorAll(".tab-btn");
const searchBox = document.getElementById("search-box");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const tasksContainer = document.getElementById("tasks-container");

const statTotal = document.getElementById("stat-total");
const statActive = document.getElementById("stat-active");
const statCompleted = document.getElementById("stat-completed");
const statPercent = document.getElementById("stat-percent");
const progressFill = document.getElementById("progress-fill");

const exportBtn = document.getElementById("export-btn");
const importFile = document.getElementById("import-file");

// Modal Elements
const editModal = document.getElementById("edit-modal");
const editForm = document.getElementById("edit-form");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const editId = document.getElementById("edit-id");
const editTitle = document.getElementById("edit-title");
const editCategory = document.getElementById("edit-category");
const editPriority = document.getElementById("edit-priority");
const editDue = document.getElementById("edit-due");
const editNote = document.getElementById("edit-note");

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const today = new Date().toISOString().split("T")[0];
  return task.dueDate < today;
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  statTotal.textContent = total;
  statActive.textContent = active;
  statCompleted.textContent = completed;
  statPercent.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
}

function getFilteredAndSortedTasks() {
  const query = searchBox.value.trim().toLowerCase();
  const selectedCat = categoryFilter.value;
  const sortBy = sortSelect.value;

  const list = tasks.filter((t) => {
    const matchesStatus =
      activeStatus === "all" ||
      (activeStatus === "active" && !t.completed) ||
      (activeStatus === "completed" && t.completed);

    const matchesCat = selectedCat === "All" || t.category === selectedCat;

    const matchesQuery =
      !query ||
      t.title.toLowerCase().includes(query) ||
      (t.note && t.note.toLowerCase().includes(query));

    return matchesStatus && matchesCat && matchesQuery;
  });

  if (sortBy === "priority") {
    list.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
  } else if (sortBy === "due") {
    list.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  } else {
    list.sort((a, b) => b.createdAt - a.createdAt);
  }

  return list;
}

function renderTasks() {
  updateStats();
  const visibleTasks = getFilteredAndSortedTasks();
  tasksContainer.innerHTML = "";

  if (visibleTasks.length === 0) {
    tasksContainer.innerHTML = `<div class="empty-tasks">No tasks match your current filters.</div>`;
    return;
  }

  visibleTasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = `task-card priority-${task.priority} ${task.completed ? "completed" : ""}`;

    const overdue = isOverdue(task);
    const dueBadge = task.dueDate
      ? `<span class="badge ${overdue ? "overdue" : ""}">${overdue ? "Overdue: " : "Due: "}${task.dueDate}</span>`
      : "";

    card.innerHTML = `
      <div class="task-main">
        <input
          type="checkbox"
          class="task-check"
          ${task.completed ? "checked" : ""}
          onchange="toggleComplete(${task.id})"
        />
        <div>
          <h3 class="task-heading"></h3>
          <p class="task-note-text"></p>
          <div class="badges-row">
            <span class="badge">${task.category}</span>
            <span class="badge">${task.priority}</span>
            ${dueBadge}
          </div>
        </div>
      </div>
      <div class="task-btns">
        <button type="button" class="small-btn" onclick="openEditModal(${task.id})">Edit</button>
        <button type="button" class="small-btn del" onclick="removeTask(${task.id})">Delete</button>
      </div>
    `;

    card.querySelector(".task-heading").textContent = task.title;
    const noteEl = card.querySelector(".task-note-text");
    if (task.note) {
      noteEl.textContent = task.note;
    } else {
      noteEl.remove();
    }

    tasksContainer.appendChild(card);
  });
}

function toggleComplete(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
  saveToStorage();
  renderTasks();
}

function removeTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveToStorage();
  renderTasks();
}

function openEditModal(id) {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;

  editId.value = target.id;
  editTitle.value = target.title;
  editCategory.value = target.category;
  editPriority.value = target.priority;
  editDue.value = target.dueDate || "";
  editNote.value = target.note || "";

  editModal.classList.remove("hidden");
  editModal.setAttribute("aria-hidden", "false");
  editTitle.focus();
}

function closeEditModal() {
  editModal.classList.add("hidden");
  editModal.setAttribute("aria-hidden", "true");
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskTitle.value.trim();
  if (!title) return;

  tasks.push({
    id: Date.now(),
    createdAt: Date.now(),
    title,
    category: taskCategory.value,
    priority: taskPriority.value,
    dueDate: taskDue.value || "",
    note: taskNote.value.trim(),
    completed: false
  });

  saveToStorage();
  renderTasks();
  taskForm.reset();
  taskTitle.focus();
});

editForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = Number(editId.value);
  const title = editTitle.value.trim();
  if (!title) return;

  tasks = tasks.map((t) =>
    t.id === id
      ? {
          ...t,
          title,
          category: editCategory.value,
          priority: editPriority.value,
          dueDate: editDue.value || "",
          note: editNote.value.trim()
        }
      : t
  );

  saveToStorage();
  closeEditModal();
  renderTasks();
});

closeModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeEditModal();
});

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeStatus = btn.dataset.status;
    renderTasks();
  });
});

searchBox.addEventListener("input", renderTasks);
categoryFilter.addEventListener("change", renderTasks);
sortSelect.addEventListener("change", renderTasks);

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.completed);
  saveToStorage();
  renderTasks();
});

exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "study-planner-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

importFile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error("Invalid format");
      tasks = parsed;
      saveToStorage();
      renderTasks();
      alert("Tasks imported successfully!");
    } catch {
      alert("Invalid JSON backup file.");
    }
    importFile.value = "";
  };
  reader.readAsText(file);
});

renderTasks();