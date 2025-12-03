const API_BASE = "/api";
const NOTES_KEY = "jt-lc-notes";

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function formatDateNice(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

/* =========================
   THEME TOGGLE
   ========================= */

function applyTheme(theme) {
  const root = document.documentElement;
  const body = document.body;

  if (theme === "light") {
    body.classList.remove("theme-dark");
    body.classList.add("theme-light");

    root.style.setProperty("--bg", "#f3f4f6");
    root.style.setProperty("--bg-card", "#ffffff");
    root.style.setProperty("--bg-card-soft", "#e5e7eb");
    root.style.setProperty("--accent", "#4f46e5");
    root.style.setProperty("--accent-soft", "rgba(79, 70, 229, 0.12)");
    root.style.setProperty("--accent-strong", "#4f46e5");
    root.style.setProperty("--text", "#111827");
    root.style.setProperty("--text-muted", "#6b7280");
    root.style.setProperty("--border-soft", "#d1d5db");
  } else {
    body.classList.remove("theme-light");
    body.classList.add("theme-dark");

    root.style.setProperty("--bg", "#050816");
    root.style.setProperty("--bg-card", "#0f172a");
    root.style.setProperty("--bg-card-soft", "#111827");
    root.style.setProperty("--accent", "#6366f1");
    root.style.setProperty("--accent-soft", "rgba(99, 102, 241, 0.15)");
    root.style.setProperty("--accent-strong", "#4f46e5");
    root.style.setProperty("--text", "#e5e7eb");
    root.style.setProperty("--text-muted", "#9ca3af");
    root.style.setProperty("--border-soft", "#1f2937");
  }

  localStorage.setItem("jt-theme", theme);
}

function initTheme() {
  const saved = localStorage.getItem("jt-theme");
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
  } else {
    // Default: dark
    applyTheme("dark");
  }

  const toggleBtn = document.getElementById("theme-toggle");
  toggleBtn.onclick = () => {
    const current = localStorage.getItem("jt-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
  };
}

/* =========================
   STREAK CALCULATION
   ========================= */

function dateOnly(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function formatDateKey(d) {
  const x = dateOnly(d);
  return x.toISOString().split("T")[0]; // yyyy-mm-dd
}

/**
 * tasks: array of Task objects (for all dates)
 * returns current streak length (consecutive days ending today
 * with at least one 'Done' task).
 */
function calculateStreak(tasks) {
  const doneDates = new Set(
    tasks
      .filter((t) => t.status === "Done")
      .map((t) => formatDateKey(t.date))
  );

  if (!doneDates.size) return 0;

  let streak = 0;
  let currentDate = dateOnly(new Date());

  while (true) {
    const key = formatDateKey(currentDate);
    if (doneDates.has(key)) {
      streak += 1;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/* =========================
   TASKS
   ========================= */

async function fetchAllTasks() {
  const res = await fetch(`${API_BASE}/tasks`);
  return res.json();
}

async function updateStreak() {
  try {
    const tasks = await fetchAllTasks();
    const streak = calculateStreak(tasks);
    const el = document.getElementById("streak-count");
    el.textContent = streak.toString();
  } catch (e) {
    console.error("Error updating streak", e);
  }
}

async function loadTasks() {
  const dateInput = document.getElementById("task-date");
  if (!dateInput.value) dateInput.value = todayISO();
  const date = dateInput.value;

  const res = await fetch(`${API_BASE}/tasks?date=${date}`);
  const tasks = await res.json();

  const ul = document.getElementById("task-list");
  ul.innerHTML = "";

  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.textContent = "No tasks yet for this day. Add something small to keep the streak.";
    empty.style.fontSize = "12px";
    empty.style.color = "#9ca3af";
    empty.style.marginTop = "4px";
    ul.appendChild(empty);
  } else {
    tasks.forEach((t) => {
      const li = document.createElement("li");
      li.className = "list-item";

      const left = document.createElement("div");
      left.className = "list-main";

      const typeBadge = document.createElement("span");
      typeBadge.className = "badge type";
      typeBadge.textContent = t.type;

      const title = document.createElement("span");
      title.textContent = t.title;

      const statusBadge = document.createElement("span");
      statusBadge.className = "badge status";
      if (t.status === "Done") statusBadge.classList.add("done");
      statusBadge.textContent = t.status;

      left.appendChild(typeBadge);
      left.appendChild(title);
      left.appendChild(statusBadge);

      const actions = document.createElement("div");
      actions.className = "list-actions";

      const toggleBtn = document.createElement("button");
      toggleBtn.className = "btn-small complete";
      toggleBtn.textContent = t.status === "Done" ? "Mark pending" : "Mark done";
      toggleBtn.onclick = async () => {
        const newStatus = t.status === "Done" ? "Pending" : "Done";
        await fetch(`${API_BASE}/tasks/${t._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus })
        });
        await loadTasks();
        await updateStreak();
      };

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "btn-small delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.onclick = async () => {
        await fetch(`${API_BASE}/tasks/${t._id}`, { method: "DELETE" });
        await loadTasks();
        await updateStreak();
      };

      actions.appendChild(toggleBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(left);
      li.appendChild(actions);
      ul.appendChild(li);
    });
  }
}

async function addTask(e) {
  e.preventDefault();
  const title = document.getElementById("task-title").value.trim();
  const type = document.getElementById("task-type").value;
  const dateInput = document.getElementById("task-date");
  if (!dateInput.value) dateInput.value = todayISO();
  const date = dateInput.value;

  if (!title) return;

  await fetch(`${API_BASE}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      type,
      date
    })
  });

  document.getElementById("task-title").value = "";
  await loadTasks();
  await updateStreak();
}

/* =========================
   LEETCODE
   ========================= */

async function loadLeetCode() {
  const res = await fetch(`${API_BASE}/leetcode`);
  const list = await res.json();
  const ul = document.getElementById("lc-list");
  const statsRow = document.getElementById("lc-stats");

  ul.innerHTML = "";
  statsRow.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.textContent = "No LeetCode questions tracked yet. Start by logging today’s problems.";
    empty.style.fontSize = "12px";
    empty.style.color = "#9ca3af";
    ul.appendChild(empty);
    return;
  }

  const total = list.length;
  const done = list.filter((q) => q.status === "Done").length;
  const planned = list.filter((q) => q.status === "Planned").length;
  const inProgress = list.filter((q) => q.status === "In Progress").length;

  const diffEasy = list.filter((q) => q.difficulty === "Easy").length;
  const diffMedium = list.filter((q) => q.difficulty === "Medium").length;
  const diffHard = list.filter((q) => q.difficulty === "Hard").length;

  const pills = [
    `Total: ${total}`,
    `Done: ${done}`,
    `Planned: ${planned}`,
    `In progress: ${inProgress}`,
    `Easy: ${diffEasy}`,
    `Medium: ${diffMedium}`,
    `Hard: ${diffHard}`
  ];

  pills.forEach((text) => {
    const pill = document.createElement("div");
    pill.className = "pill";
    pill.textContent = text;
    statsRow.appendChild(pill);
  });

  list.forEach((q) => {
    const li = document.createElement("li");
    li.className = "list-item";

    const left = document.createElement("div");
    left.className = "list-main";

    const diffBadge = document.createElement("span");
    diffBadge.className = "badge diff";
    const d = q.difficulty.toLowerCase();
    if (d === "easy") diffBadge.classList.add("easy");
    if (d === "medium") diffBadge.classList.add("medium");
    if (d === "hard") diffBadge.classList.add("hard");
    diffBadge.textContent = q.difficulty;

    const title = document.createElement("span");
    title.textContent = q.title;

    const statusBadge = document.createElement("span");
    statusBadge.className = "badge status";
    if (q.status === "Done") statusBadge.classList.add("done");
    statusBadge.textContent = q.status;

    left.appendChild(diffBadge);
    left.appendChild(title);
    left.appendChild(statusBadge);

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const doneBtn = document.createElement("button");
    doneBtn.className = "btn-small complete";
    doneBtn.textContent = "Mark done";
    doneBtn.onclick = async () => {
      await fetch(`${API_BASE}/leetcode/${q._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Done" })
      });
      loadLeetCode();
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-small delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = async () => {
      await fetch(`${API_BASE}/leetcode/${q._id}`, { method: "DELETE" });
      loadLeetCode();
    };

    actions.appendChild(doneBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(actions);
    ul.appendChild(li);
  });
}

async function addLeetCode(e) {
  e.preventDefault();
  const title = document.getElementById("lc-title").value.trim();
  const difficulty = document.getElementById("lc-difficulty").value;
  const status = document.getElementById("lc-status").value;

  if (!title) return;

  await fetch(`${API_BASE}/leetcode`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, difficulty, status })
  });

  document.getElementById("lc-title").value = "";
  loadLeetCode();
}

/* =========================
   TOPICS
   ========================= */

async function loadTopics() {
  const res = await fetch(`${API_BASE}/topics`);
  const list = await res.json();
  const ul = document.getElementById("topic-list");
  const statsRow = document.getElementById("topic-stats");

  ul.innerHTML = "";
  statsRow.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.textContent = "No main topics added. Add your current DSA / Web / ML modules.";
    empty.style.fontSize = "12px";
    empty.style.color = "#9ca3af";
    ul.appendChild(empty);
    return;
  }

  const total = list.length;
  const completed = list.filter((t) => t.status === "Completed").length;
  const learning = list.filter((t) => t.status === "Learning").length;
  const planned = list.filter((t) => t.status === "Planned").length;

  const pills = [
    `Total: ${total}`,
    `Completed: ${completed}`,
    `Learning: ${learning}`,
    `Planned: ${planned}`
  ];

  pills.forEach((text) => {
    const pill = document.createElement("div");
    pill.className = "pill";
    pill.textContent = text;
    statsRow.appendChild(pill);
  });

  list.forEach((t) => {
    const li = document.createElement("li");
    li.className = "list-item";

    const left = document.createElement("div");
    left.className = "list-main";

    const catBadge = document.createElement("span");
    catBadge.className = "badge type";
    catBadge.textContent = t.category || "General";

    const name = document.createElement("span");
    name.textContent = t.name;

    const statusBadge = document.createElement("span");
    statusBadge.className = "badge status";
    if (t.status === "Completed") statusBadge.classList.add("done");
    statusBadge.textContent = t.status;

    const target = document.createElement("span");
    target.style.fontSize = "11px";
    target.style.color = "#9ca3af";
    target.textContent = t.targetDate
      ? `Target: ${formatDateNice(t.targetDate)}`
      : "No target";

    left.appendChild(catBadge);
    left.appendChild(name);
    left.appendChild(statusBadge);
    left.appendChild(target);

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const completeBtn = document.createElement("button");
    completeBtn.className = "btn-small complete";
    completeBtn.textContent = "Mark completed";
    completeBtn.onclick = async () => {
      await fetch(`${API_BASE}/topics/${t._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" })
      });
      loadTopics();
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-small delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = async () => {
      await fetch(`${API_BASE}/topics/${t._id}`, { method: "DELETE" });
      loadTopics();
    };

    actions.appendChild(completeBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(actions);
    ul.appendChild(li);
  });
}

async function addTopic(e) {
  e.preventDefault();
  const name = document.getElementById("topic-name").value.trim();
  const category = document.getElementById("topic-category").value.trim();
  const targetDate = document.getElementById("topic-target-date").value;
  const status = document.getElementById("topic-status").value;

  if (!name) return;

  await fetch(`${API_BASE}/topics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      category,
      targetDate: targetDate || null,
      status
    })
  });

  document.getElementById("topic-name").value = "";
  document.getElementById("topic-category").value = "";
  document.getElementById("topic-target-date").value = "";
  loadTopics();
}

/* =========================
   LEETCODE NOTES SIDEBAR (LOCAL ONLY)
   ========================= */

function getLcNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Failed to parse notes from storage", e);
    return [];
  }
}

function saveLcNotes(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function renderLcNotes() {
  const listEl = document.getElementById("note-list");
  if (!listEl) return;

  const notes = getLcNotes().sort((a, b) => {
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  listEl.innerHTML = "";

  if (!notes.length) {
    const empty = document.createElement("div");
    empty.textContent = "No notes yet. After solving a question, write your explanation here.";
    empty.style.fontSize = "12px";
    empty.style.color = "#9ca3af";
    listEl.appendChild(empty);
    return;
  }

  notes.forEach((note, index) => {
    const li = document.createElement("li");
    li.className = "list-item";

    const left = document.createElement("div");
    left.className = "list-main";
    left.style.flexDirection = "column";
    left.style.alignItems = "flex-start";
    left.style.gap = "4px";

    const title = document.createElement("span");
    title.className = "note-title";
    title.textContent = note.title || `Note ${index + 1}`;

    const meta = document.createElement("span");
    meta.className = "note-meta";
    if (note.createdAt) {
      const d = new Date(note.createdAt);
      meta.textContent = `Saved on ${formatDateNice(d)}`;
    }

    const body = document.createElement("div");
    body.className = "note-body";
    body.textContent = note.body || "";

    left.appendChild(title);
    if (note.createdAt) left.appendChild(meta);
    left.appendChild(body);

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-small delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = () => {
      const current = getLcNotes();
      const filtered = current.filter((n) => n.id !== note.id);
      saveLcNotes(filtered);
      renderLcNotes();
    };

    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(actions);
    listEl.appendChild(li);
  });
}

function addLcNote(e) {
  e.preventDefault();
  const titleInput = document.getElementById("note-title");
  const bodyInput = document.getElementById("note-body");
  if (!titleInput || !bodyInput) return;

  const title = titleInput.value.trim();
  const body = bodyInput.value.trim();

  if (!title && !body) return;

  const notes = getLcNotes();
  const newNote = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    title,
    body,
    createdAt: Date.now()
  };

  notes.push(newNote);
  saveLcNotes(notes);

  titleInput.value = "";
  bodyInput.value = "";
  renderLcNotes();
}

/* =========================
   INIT
   ========================= */

window.onload = async () => {
  const taskForm = document.getElementById("task-form");
  const lcForm = document.getElementById("lc-form");
  const topicForm = document.getElementById("topic-form");
  const noteForm = document.getElementById("note-form");
  const todayBtn = document.getElementById("today-btn");
  const taskDate = document.getElementById("task-date");
  const todayLabel = document.getElementById("today-label");

  // Theme
  initTheme();

  // Date & header label
  taskDate.value = todayISO();
  todayLabel.textContent = `Today • ${formatDateNice(new Date())}`;

  // Events
  taskForm.addEventListener("submit", addTask);
  lcForm.addEventListener("submit", addLeetCode);
  topicForm.addEventListener("submit", addTopic);
  if (noteForm) {
    noteForm.addEventListener("submit", addLcNote);
  }

  todayBtn.onclick = () => {
    taskDate.value = todayISO();
    loadTasks();
  };

  taskDate.addEventListener("change", loadTasks);

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const quick = chip.getAttribute("data-quick");
      const input = document.getElementById("task-title");
      input.value = quick;
      input.focus();
    });
  });

  // Initial loads
  await loadTasks();
  await loadLeetCode();
  await loadTopics();
  await updateStreak();
  renderLcNotes();
};
