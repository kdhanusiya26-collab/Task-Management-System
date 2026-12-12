
// ===============================
// TASK MANAGEMENT WITH MYSQL
// ===============================

const API_URL = "http://localhost:3000";

let tasks = [];
let currentFilter = "All";

// ===============================
// GET TOKEN
// ===============================

function getToken() {
    return localStorage.getItem("token");
}

// ===============================
// DATE FORMAT
// ===============================

function formatDate(date) {
    if (!date) return "";

    return String(date).substring(0, 10);
}

// ===============================
// ESCAPE HTML
// ===============================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ===============================
// UPDATE TASK SUMMARY
// ===============================

function updateTaskSummary() {

    const total = tasks.length;

    const pending = tasks.filter(
        task => task.status === "Pending"
    ).length;

    const completed = tasks.filter(
        task => task.status === "Completed"
    ).length;

    const totalElement = document.getElementById("totalTasks");
    const pendingElement = document.getElementById("pendingTasks");
    const completedElement = document.getElementById("completedTasks");

    if (totalElement) {
        totalElement.textContent = total;
    }

    if (pendingElement) {
        pendingElement.textContent = pending;
    }

    if (completedElement) {
        completedElement.textContent = completed;
    }
}

// ===============================
// LOAD TASKS
// ===============================

async function loadTasks() {

    if (!document.getElementById("taskContainer")) return;

    if (!getToken()) {
        window.location.href = "login.html";
        return;
    }

    try {

        const response = await fetch(`${API_URL}/tasks`, {
            headers: {
                "Authorization": `Bearer ${getToken()}`
            }
        });

        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to load tasks!");
            return;
        }

        if (!Array.isArray(data)) {
            console.error("Invalid task response:", data);
            alert("Invalid task data received!");
            return;
        }

        tasks = data;

        updateTaskSummary();

        displayTasks();

    } catch (error) {

        console.log("LOAD ERROR:", error);
        alert("Server connection failed!");

    }
}

// ===============================
// ADD TASK
// ===============================

async function addTask() {

    const title = document.getElementById("taskTitle").value.trim();

    const description = document.getElementById("taskDescription").value;

    const date = document.getElementById("taskDate").value;

    if (!title) {
        alert("Please enter task title!");
        return;
    }

    try {

        const response = await fetch(`${API_URL}/tasks`, {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            },

            body: JSON.stringify({
                title: title,
                description: description,
                due_date: formatDate(date) || null
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Unable to add task!");
            return;
        }

        alert("Task Added Successfully!");

        document.getElementById("taskTitle").value = "";
        document.getElementById("taskDescription").value = "";
        document.getElementById("taskDate").value = "";

        await loadTasks();

    } catch (error) {

        console.log("ADD ERROR:", error);
        alert("Server connection failed!");

    }
}

// ===============================
// DISPLAY TASKS
// ===============================

function displayTasks() {

    const container = document.getElementById("taskContainer");

    if (!container) return;

    const searchInput = document.getElementById("searchTask");

    const searchValue = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    let filteredTasks = tasks;

    // FILTER TASKS

    if (currentFilter !== "All") {

        filteredTasks = filteredTasks.filter(
            task => task.status === currentFilter
        );

    }

    // SEARCH TASKS

    if (searchValue) {

        filteredTasks = filteredTasks.filter(task => {

            const title = String(task.title || "").toLowerCase();

            const description = String(task.description || "").toLowerCase();

            return title.includes(searchValue) ||
                   description.includes(searchValue);

        });

    }

    container.innerHTML = "";

    if (filteredTasks.length === 0) {

        container.innerHTML = "<p>No tasks found!</p>";

        return;
    }

    filteredTasks.forEach(task => {

        container.innerHTML += `
            <div class="task-card">

                <h3>${escapeHTML(task.title)}</h3>

                <p>${escapeHTML(task.description || "")}</p>

                <p>Due Date: ${escapeHTML(formatDate(task.due_date) || "Not set")}</p>

                <p>Status: ${escapeHTML(task.status)}</p>

                <button onclick="editTask(${Number(task.id)})">
                    Edit
                </button>

                <button onclick="completeTask(${Number(task.id)})">
                    ${task.status === "Completed" ? "Undo" : "Complete"}
                </button>

                <button onclick="deleteTask(${Number(task.id)})">
                    Delete
                </button>

            </div>
        `;

    });
}

// ===============================
// FILTER TASKS
// ===============================

function filterTasks(status) {

    currentFilter = status;

    displayTasks();

}

// ===============================
// SEARCH TASKS
// ===============================

function searchTasks() {

    displayTasks();

}

// ===============================
// EDIT TASK
// ===============================

async function editTask(id) {

    const task = tasks.find(
        t => Number(t.id) === Number(id)
    );

    if (!task) {
        alert("Task not found!");
        return;
    }

    const newTitle = prompt(
        "Enter new task title:",
        task.title
    );

    if (newTitle === null || !newTitle.trim()) {
        return;
    }

    await updateTask(id, {

        title: newTitle.trim(),

        description: task.description || "",

        due_date: formatDate(task.due_date) || null,

        status: task.status

    });

}

// ===============================
// COMPLETE / UNDO TASK
// ===============================

async function completeTask(id) {

    const task = tasks.find(
        t => Number(t.id) === Number(id)
    );

    if (!task) {
        alert("Task not found!");
        return;
    }

    const newStatus =
        task.status === "Completed"
            ? "Pending"
            : "Completed";

    await updateTask(id, {

        title: task.title,

        description: task.description || "",

        due_date: formatDate(task.due_date) || null,

        status: newStatus

    });

}

// ===============================
// UPDATE TASK
// ===============================

async function updateTask(id, updatedTask) {

    try {

        const response = await fetch(`${API_URL}/tasks/${id}`, {

            method: "PUT",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            },

            body: JSON.stringify(updatedTask)

        });

        const data = await response.json();

        if (!response.ok) {

            console.log("UPDATE ERROR:", data);

            alert(data.message || "Task update failed!");

            return;
        }

        alert(data.message || "Task Updated Successfully!");

        await loadTasks();

    } catch (error) {

        console.log("UPDATE ERROR:", error);

        alert("Server connection failed!");

    }
}

// ===============================
// DELETE TASK
// ===============================

async function deleteTask(id) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/tasks/${id}`, {

            method: "DELETE",

            headers: {
                "Authorization": `Bearer ${getToken()}`
            }

        });

        const data = await response.json();

        if (!response.ok) {

            alert(data.message || "Task deletion failed!");

            return;
        }

        alert(data.message || "Task Deleted Successfully!");

        await loadTasks();

    } catch (error) {

        console.log("DELETE ERROR:", error);

        alert("Server connection failed!");

    }
}

// ===============================
// REGISTER USER
// ===============================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value;

        const email = document.getElementById("email").value;

        const password = document.getElementById("password").value;

        const message = document.getElementById("message");

        try {

            const response = await fetch(`${API_URL}/auth/register`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name,
                    email,
                    password
                })

            });

            const data = await response.json();

            message.textContent = data.message || "";

            if (response.ok) {

                registerForm.reset();

                setTimeout(() => {

                    window.location.href = "login.html";

                }, 1500);

            }

        } catch (error) {

            console.log("REGISTER ERROR:", error);

            message.textContent = "Server connection failed!";

        }

    });

}

// ===============================
// LOGIN USER
// ===============================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value;

        const password = document.getElementById("loginPassword").value;

        const message = document.getElementById("loginMessage");

        try {

            const response = await fetch(`${API_URL}/auth/login`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });

            const data = await response.json();

            message.textContent = data.message || "";

            if (response.ok) {

                localStorage.setItem("token", data.token);

                localStorage.setItem("user", JSON.stringify(data.user));

                setTimeout(() => {

                    window.location.href = "index.html";

                }, 1000);

            }

        } catch (error) {

            console.log("LOGIN ERROR:", error);

            message.textContent = "Server connection failed!";

        }

    });

}

// ===============================
// LOGOUT
// ===============================

function logout() {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    window.location.href = "login.html";

}

// ===============================
// LOAD TASKS WHEN DASHBOARD OPENS
// ===============================

if (document.getElementById("taskContainer")) {

    loadTasks();

}
