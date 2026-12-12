
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const db = require("./db");
const authRoutes = require("./routes/auth");
const verifyToken = require("./middleware/authMiddleware");

const app = express();

app.use(cors());
app.use(express.json());

// ===============================
// AUTHENTICATION ROUTES
// ===============================

app.use("/auth", authRoutes);

// ===============================
// HOME API
// ===============================

app.get("/", (req, res) => {
    res.send("Task Management Server Running Successfully!");
});

// ===============================
// GET ALL USER TASKS
// ===============================

app.get("/tasks", verifyToken, (req, res) => {

    const sql = "SELECT * FROM tasks WHERE user_id = ?";

    db.query(sql, [req.user.id], (err, result) => {

        if (err) {
            console.log("FETCH ERROR:", err);

            return res.status(500).json({
                message: "Failed to fetch tasks"
            });
        }

        res.json(result);
    });
});

// ===============================
// ADD NEW TASK
// ===============================

app.post("/tasks", verifyToken, (req, res) => {

    const { title, description, due_date } = req.body;

    if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
            message: "Task title is required!"
        });
    }

    const sql = `
        INSERT INTO tasks
        (user_id, title, description, due_date)
        VALUES (?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            req.user.id,
            title.trim(),
            description || "",
            due_date || null
        ],
        (err, result) => {

            if (err) {
                console.log("INSERT ERROR:", err);

                return res.status(500).json({
                    message: "Failed to add task"
                });
            }

            res.status(201).json({
                message: "Task Added Successfully!",
                id: result.insertId
            });
        }
    );
});

// ===============================
// UPDATE TASK
// ===============================

app.put("/tasks/:id", verifyToken, (req, res) => {

    const { title, description, due_date, status } = req.body;

    if (
        typeof title !== "string" ||
        !title.trim() ||
        !["Pending", "Completed"].includes(status)
    ) {
        return res.status(400).json({
            message: "Invalid task details!"
        });
    }

    const sql = `
        UPDATE tasks
        SET title = ?,
            description = ?,
            due_date = ?,
            status = ?
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [
            title.trim(),
            description || "",
            due_date || null,
            status,
            req.params.id,
            req.user.id
        ],
        (err, result) => {

            if (err) {

                console.log("UPDATE ERROR:", err);

                return res.status(500).json({
                    message: err.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Task not found!"
                });
            }

            res.json({
                message: "Task Updated Successfully!"
            });
        }
    );
});

// ===============================
// DELETE TASK
// ===============================

app.delete("/tasks/:id", verifyToken, (req, res) => {

    const sql = `
        DELETE FROM tasks
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [req.params.id, req.user.id],
        (err, result) => {

            if (err) {

                console.log("DELETE ERROR:", err);

                return res.status(500).json({
                    message: "Failed to delete task"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Task not found!"
                });
            }

            res.json({
                message: "Task Deleted Successfully!"
            });
        }
    );
});

// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Task Management Server running on port ${PORT}`);
});
