
const API_URL = "/api/tasks";

let tasks = [];
let editingTaskId = null;

const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskStatus = document.getElementById("taskStatus");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }

    return data;
}

async function loadTasks() {
    taskList.innerHTML = '<div class="loading-state">Loading your tasks...</div>';

    try {
        tasks = await apiRequest(API_URL);
        renderTasks();
        updateStats();
    } catch (error) {
        taskList.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load tasks</strong>
                ${escapeHtml(error.message)}
            </div>`;
    }
}

function updateStats() {
    document.getElementById("totalTasks").textContent = tasks.length;
    document.getElementById("pendingTasks").textContent =
        tasks.filter(t => t.status === "Pending").length;
    document.getElementById("progressTasks").textContent =
        tasks.filter(t => t.status === "In Progress").length;
    document.getElementById("completedTasks").textContent =
        tasks.filter(t => t.status === "Completed").length;
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderTasks() {
    const query = searchInput.value.toLowerCase().trim();
    const selectedStatus = statusFilter.value;

    const filtered = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(query) ||
            (task.description || "").toLowerCase().includes(query);

        const matchesStatus =
            selectedStatus === "All" || task.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (!filtered.length) {
        taskList.innerHTML = `
            <div class="empty-state">
                <strong>No tasks found</strong>
                Create a task or change your search filters.
            </div>`;
        return;
    }

    taskList.innerHTML = filtered.map(task => {
        const statusClass = {
            "Pending": "status-pending",
            "In Progress": "status-progress",
            "Completed": "status-completed"
        }[task.status];

        const priorityClass = {
            "Low": "priority-low",
            "Medium": "priority-medium",
            "High": "priority-high"
        }[task.priority];

        return `
            <article class="task-card">
                <div class="task-main">
                    <h3>${escapeHtml(task.title)}</h3>
                    <p>${escapeHtml(task.description || "No description provided")}</p>
                </div>

                <div class="task-meta">
                    <span class="pill ${statusClass}">
                        ${escapeHtml(task.status)}
                    </span>
                    <span class="pill ${priorityClass}">
                        ${escapeHtml(task.priority)} priority
                    </span>
                    <div class="task-actions">
                        <button class="icon-button"
                            data-action="edit" data-id="${task.id}">
                            Edit
                        </button>
                        <button class="icon-button"
                            data-action="delete" data-id="${task.id}">
                            Delete
                        </button>
                    </div>
                </div>
            </article>`;
    }).join("");
}

function openModal(task = null) {
    editingTaskId = task ? task.id : null;
    taskForm.reset();

    document.getElementById("modalTitle").textContent =
        task ? "Edit task" : "Create a task";

    document.getElementById("saveTaskButton").textContent =
        task ? "Update task" : "Save task";

    if (task) {
        taskTitle.value = task.title;
        taskDescription.value = task.description || "";
        taskPriority.value = task.priority;
        taskStatus.value = task.status;
    } else {
        taskPriority.value = "Medium";
        taskStatus.value = "Pending";
    }

    taskModal.classList.add("open");
    taskTitle.focus();
}

function closeModal() {
    taskModal.classList.remove("open");
    editingTaskId = null;
}

document.getElementById("addTaskButton").addEventListener("click", () => {
    openModal();
});

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

taskModal.addEventListener("click", event => {
    if (event.target === taskModal) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});

taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const payload = {
        title: taskTitle.value.trim(),
        description: taskDescription.value.trim(),
        priority: taskPriority.value,
        status: taskStatus.value
    };

    if (!payload.title) {
        showToast("Please enter a task title");
        return;
    }

    try {
        if (editingTaskId) {
            await apiRequest(`${API_URL}/${editingTaskId}`, {
                method: "PUT",
                body: JSON.stringify(payload)
            });
            showToast("Task updated successfully");
        } else {
            await apiRequest(API_URL, {
                method: "POST",
                body: JSON.stringify(payload)
            });
            showToast("Task created successfully");
        }

        closeModal();
        await loadTasks();
    } catch (error) {
        showToast(error.message);
    }
});

taskList.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const taskId = Number(button.dataset.id);
    const action = button.dataset.action;
    const task = tasks.find(t => t.id === taskId);

    if (!task) return;

    if (action === "edit") {
        openModal(task);
    }

    if (action === "delete") {
        if (!confirm(`Delete "${task.title}"?`)) return;

        try {
            await apiRequest(`${API_URL}/${taskId}`, {
                method: "DELETE"
            });
            showToast("Task deleted successfully");
            await loadTasks();
        } catch (error) {
            showToast(error.message);
        }
    }
});

searchInput.addEventListener("input", renderTasks);
statusFilter.addEventListener("change", renderTasks);

loadTasks();
