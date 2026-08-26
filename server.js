const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = process.env.PORT || 3000;

// ======================================================
// SCHOOL NAME
// ======================================================
const SCHOOL_NAME = "IYUNGA TECHNICAL SECONDARY SCHOOL";

// ======================================================
// MIDDLEWARE
// ======================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve HTML, CSS, JS and other files
app.use(express.static(__dirname));

// ======================================================
// DATABASE
// ======================================================
const dbPath = path.join(__dirname, "students.db");

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Database connection error:", err.message);
    } else {
        console.log("Connected to students.db");
    }
});

// ======================================================
// DATABASE HELPERS
// ======================================================

function runSQL(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) {
                reject(err);
            } else {
                resolve({
                    lastID: this.lastID,
                    changes: this.changes
                });
            }
        });
    });
}

function getSQL(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) {
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
}

function allSQL(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows);
            }
        });
    });
}

// ======================================================
// CHECK COLUMN
// ======================================================

function getColumns(tableName) {
    return new Promise((resolve, reject) => {
        db.all(`PRAGMA table_info(${tableName})`, [], (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows.map(row => row.name));
            }
        });
    });
}

// ======================================================
// ADD COLUMN IF IT DOES NOT EXIST
// ======================================================

async function addColumnIfMissing(table, column, type = "TEXT") {
    try {
        const columns = await getColumns(table);

        if (!columns.includes(column)) {
            await runSQL(
                `ALTER TABLE ${table} ADD COLUMN ${column} ${type}`
            );

            console.log(`Added column ${column} to ${table}`);
        }
    } catch (err) {
        console.error(
            `Column error (${table}.${column}):`,
            err.message
        );
    }
}

// ======================================================
// CREATE / REPAIR DATABASE TABLES
// ======================================================

async function setupDatabase() {

    try {

        // ==================================================
        // STUDENTS
        // ==================================================

        await runSQL(`
            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                studentId TEXT UNIQUE,
                fullName TEXT,
                gender TEXT,
                dob TEXT,
                studentClass TEXT,
                stream TEXT,
                parentName TEXT,
                phone TEXT,
                address TEXT,
                createdAt TEXT DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Repair old students table
        const studentColumns = [
            ["studentId", "TEXT"],
            ["fullName", "TEXT"],
            ["gender", "TEXT"],
            ["dob", "TEXT"],
            ["studentClass", "TEXT"],
            ["stream", "TEXT"],
            ["parentName", "TEXT"],
            ["phone", "TEXT"],
            ["address", "TEXT"],
            ["createdAt", "TEXT"]
        ];

        for (const [column, type] of studentColumns) {
            await addColumnIfMissing("students", column, type);
        }

        console.log("Students table ready.");

        // ==================================================
        // TEACHERS
        // ==================================================

        await runSQL(`
            CREATE TABLE IF NOT EXISTS teachers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                teacherId TEXT UNIQUE,
                fullName TEXT,
                gender TEXT,
                phone TEXT,
                email TEXT,
                department TEXT,
                subject TEXT,
                address TEXT,
                createdAt TEXT DEFAULT CURRENT_TIMESTAMP
            )
        `);

        const teacherColumns = [
            ["teacherId", "TEXT"],
            ["fullName", "TEXT"],
            ["gender", "TEXT"],
            ["phone", "TEXT"],
            ["email", "TEXT"],
            ["department", "TEXT"],
            ["subject", "TEXT"],
            ["address", "TEXT"],
            ["createdAt", "TEXT"]
        ];

        for (const [column, type] of teacherColumns) {
            await addColumnIfMissing("teachers", column, type);
        }

        console.log("Teachers table ready.");

        // ==================================================
        // CLASSES
        // ==================================================

        await runSQL(`
            CREATE TABLE IF NOT EXISTS classes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                className TEXT,
                stream TEXT,
                academicYear TEXT,
                classTeacher TEXT,
                room TEXT,
                createdAt TEXT DEFAULT CURRENT_TIMESTAMP
            )
        `);

        const classColumns = [
            ["className", "TEXT"],
            ["stream", "TEXT"],
            ["academicYear", "TEXT"],
            ["classTeacher", "TEXT"],
            ["room", "TEXT"],
            ["createdAt", "TEXT"]
        ];

        for (const [column, type] of classColumns) {
            await addColumnIfMissing("classes", column, type);
        }

        console.log("Classes table ready.");

        // ==================================================
        // SUBJECTS
        // ==================================================

        await runSQL(`
            CREATE TABLE IF NOT EXISTS subjects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                subjectCode TEXT UNIQUE,
                subjectName TEXT,
                department TEXT,
                teacher TEXT,
                createdAt TEXT DEFAULT CURRENT_TIMESTAMP
            )
        `);

        const subjectColumns = [
            ["subjectCode", "TEXT"],
            ["subjectName", "TEXT"],
            ["department", "TEXT"],
            ["teacher", "TEXT"],
            ["createdAt", "TEXT"]
        ];

        for (const [column, type] of subjectColumns) {
            await addColumnIfMissing("subjects", column, type);
        }

        console.log("Subjects table ready.");

        console.log("----------------------------------------");
        console.log(SCHOOL_NAME);
        console.log("All database tables ready.");
        console.log("----------------------------------------");

    } catch (err) {

        console.error(
            "Database setup error:",
            err.message
        );
    }
}

// Start database setup
setupDatabase();

// ======================================================
// HOME
// ======================================================

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "index.html")
    );
});

// ======================================================
// DASHBOARD API
// ======================================================

app.get("/api/dashboard", async (req, res) => {

    try {

        const students = await getSQL(
            "SELECT COUNT(*) AS total FROM students"
        );

        const teachers = await getSQL(
            "SELECT COUNT(*) AS total FROM teachers"
        );

        const classes = await getSQL(
            "SELECT COUNT(*) AS total FROM classes"
        );

        const subjects = await getSQL(
            "SELECT COUNT(*) AS total FROM subjects"
        );

        res.json({
            students: students.total || 0,
            teachers: teachers.total || 0,
            classes: classes.total || 0,
            subjects: subjects.total || 0
        });

    } catch (err) {

        console.error(err.message);

        res.status(500).json({
            success: false,
            message: "Failed to load dashboard",
            error: err.message
        });
    }
});

// ======================================================
// ===================== STUDENTS ========================
// ======================================================

// GET STUDENTS
app.get("/api/students", async (req, res) => {

    try {

        const search =
            (req.query.search || "").trim();

        if (!search) {

            const rows = await allSQL(`
                SELECT *
                FROM students
                ORDER BY id DESC
            `);

            return res.json(rows);
        }

        const keyword = `%${search}%`;

        const rows = await allSQL(`
            SELECT *
            FROM students
            WHERE
                studentId LIKE ?
                OR fullName LIKE ?
                OR gender LIKE ?
                OR dob LIKE ?
                OR studentClass LIKE ?
                OR stream LIKE ?
                OR parentName LIKE ?
                OR phone LIKE ?
                OR address LIKE ?
            ORDER BY id DESC
        `, [
            keyword,
            keyword,
            keyword,
            keyword,
            keyword,
            keyword,
            keyword,
            keyword,
            keyword
        ]);

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Failed to load students",
            error: err.message
        });
    }
});

// GET ONE STUDENT
app.get("/api/students/:id", async (req, res) => {

    try {

        const student = await getSQL(
            "SELECT * FROM students WHERE id = ?",
            [req.params.id]
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json(student);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Database error",
            error: err.message
        });
    }
});

// REGISTER STUDENT
app.post("/api/students", async (req, res) => {

    try {

        const {
            studentId,
            fullName,
            gender,
            dob,
            studentClass,
            stream,
            parentName,
            phone,
            address
        } = req.body;

        if (!studentId || !fullName) {

            return res.status(400).json({
                success: false,
                message:
                    "Student ID and Full Name are required"
            });
        }

        const result = await runSQL(`
            INSERT INTO students
            (
                studentId,
                fullName,
                gender,
                dob,
                studentClass,
                stream,
                parentName,
                phone,
                address
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            studentId,
            fullName,
            gender || "",
            dob || "",
            studentClass || "",
            stream || "",
            parentName || "",
            phone || "",
            address || ""
        ]);

        res.status(201).json({
            success: true,
            message:
                "Student registered successfully",
            id: result.lastID
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Student ID already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to register student",
            error: err.message
        });
    }
});

// UPDATE STUDENT
app.put("/api/students/:id", async (req, res) => {

    try {

        const {
            studentId,
            fullName,
            gender,
            dob,
            studentClass,
            stream,
            parentName,
            phone,
            address
        } = req.body;

        if (!studentId || !fullName) {

            return res.status(400).json({
                success: false,
                message:
                    "Student ID and Full Name are required"
            });
        }

        const result = await runSQL(`
            UPDATE students
            SET
                studentId = ?,
                fullName = ?,
                gender = ?,
                dob = ?,
                studentClass = ?,
                stream = ?,
                parentName = ?,
                phone = ?,
                address = ?
            WHERE id = ?
        `, [
            studentId,
            fullName,
            gender || "",
            dob || "",
            studentClass || "",
            stream || "",
            parentName || "",
            phone || "",
            address || "",
            req.params.id
        ]);

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({
            success: true,
            message:
                "Student information updated successfully"
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Student ID already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to update student",
            error: err.message
        });
    }
});

// DELETE STUDENT
app.delete("/api/students/:id", async (req, res) => {

    try {

        const result = await runSQL(
            "DELETE FROM students WHERE id = ?",
            [req.params.id]
        );

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({
            success: true,
            message:
                "Student deleted successfully"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to delete student",
            error: err.message
        });
    }
});

// ======================================================
// ===================== TEACHERS ========================
// ======================================================

// GET TEACHERS
app.get("/api/teachers", async (req, res) => {

    try {

        const search =
            (req.query.search || "").trim();

        let rows;

        if (search) {

            const keyword = `%${search}%`;

            rows = await allSQL(`
                SELECT *
                FROM teachers
                WHERE
                    teacherId LIKE ?
                    OR fullName LIKE ?
                    OR gender LIKE ?
                    OR phone LIKE ?
                    OR email LIKE ?
                    OR department LIKE ?
                    OR subject LIKE ?
                ORDER BY id DESC
            `, [
                keyword,
                keyword,
                keyword,
                keyword,
                keyword,
                keyword,
                keyword
            ]);

        } else {

            rows = await allSQL(`
                SELECT *
                FROM teachers
                ORDER BY id DESC
            `);
        }

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Failed to load teachers",
            error: err.message
        });
    }
});

// GET ONE TEACHER
app.get("/api/teachers/:id", async (req, res) => {

    try {

        const row = await getSQL(
            "SELECT * FROM teachers WHERE id = ?",
            [req.params.id]
        );

        if (!row) {

            return res.status(404).json({
                success: false,
                message: "Teacher not found"
            });
        }

        res.json(row);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Database error",
            error: err.message
        });
    }
});

// REGISTER TEACHER
app.post("/api/teachers", async (req, res) => {

    try {

        const {
            teacherId,
            fullName,
            gender,
            phone,
            email,
            department,
            subject,
            address
        } = req.body;

        if (!teacherId || !fullName) {

            return res.status(400).json({
                success: false,
                message:
                    "Teacher ID and Full Name are required"
            });
        }

        const result = await runSQL(`
            INSERT INTO teachers
            (
                teacherId,
                fullName,
                gender,
                phone,
                email,
                department,
                subject,
                address
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            teacherId,
            fullName,
            gender || "",
            phone || "",
            email || "",
            department || "",
            subject || "",
            address || ""
        ]);

        res.status(201).json({
            success: true,
            message:
                "Teacher registered successfully",
            id: result.lastID
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Teacher ID already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to register teacher",
            error: err.message
        });
    }
});

// UPDATE TEACHER
app.put("/api/teachers/:id", async (req, res) => {

    try {

        const {
            teacherId,
            fullName,
            gender,
            phone,
            email,
            department,
            subject,
            address
        } = req.body;

        if (!teacherId || !fullName) {

            return res.status(400).json({
                success: false,
                message:
                    "Teacher ID and Full Name are required"
            });
        }

        const result = await runSQL(`
            UPDATE teachers
            SET
                teacherId = ?,
                fullName = ?,
                gender = ?,
                phone = ?,
                email = ?,
                department = ?,
                subject = ?,
                address = ?
            WHERE id = ?
        `, [
            teacherId,
            fullName,
            gender || "",
            phone || "",
            email || "",
            department || "",
            subject || "",
            address || "",
            req.params.id
        ]);

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Teacher not found"
            });
        }

        res.json({
            success: true,
            message:
                "Teacher information updated successfully"
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Teacher ID already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to update teacher",
            error: err.message
        });
    }
});

// DELETE TEACHER
app.delete("/api/teachers/:id", async (req, res) => {

    try {

        const result = await runSQL(
            "DELETE FROM teachers WHERE id = ?",
            [req.params.id]
        );

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Teacher not found"
            });
        }

        res.json({
            success: true,
            message:
                "Teacher deleted successfully"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to delete teacher",
            error: err.message
        });
    }
});

// ======================================================
// ====================== CLASSES ========================
// ======================================================

// GET CLASSES
app.get("/api/classes", async (req, res) => {

    try {

        const search =
            (req.query.search || "").trim();

        let rows;

        if (search) {

            const keyword = `%${search}%`;

            rows = await allSQL(`
                SELECT *
                FROM classes
                WHERE
                    className LIKE ?
                    OR stream LIKE ?
                    OR academicYear LIKE ?
                    OR classTeacher LIKE ?
                    OR room LIKE ?
                ORDER BY id DESC
            `, [
                keyword,
                keyword,
                keyword,
                keyword,
                keyword
            ]);

        } else {

            rows = await allSQL(`
                SELECT *
                FROM classes
                ORDER BY id DESC
            `);
        }

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Failed to load classes",
            error: err.message
        });
    }
});

// GET ONE CLASS
app.get("/api/classes/:id", async (req, res) => {

    try {

        const row = await getSQL(
            "SELECT * FROM classes WHERE id = ?",
            [req.params.id]
        );

        if (!row) {

            return res.status(404).json({
                success: false,
                message: "Class not found"
            });
        }

        res.json(row);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Database error",
            error: err.message
        });
    }
});

// REGISTER CLASS
app.post("/api/classes", async (req, res) => {

    try {

        const {
            className,
            stream,
            academicYear,
            classTeacher,
            room
        } = req.body;

        if (!className) {

            return res.status(400).json({
                success: false,
                message: "Class Name is required"
            });
        }

        const result = await runSQL(`
            INSERT INTO classes
            (
                className,
                stream,
                academicYear,
                classTeacher,
                room
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            className,
            stream || "",
            academicYear || "",
            classTeacher || "",
            room || ""
        ]);

        res.status(201).json({
            success: true,
            message:
                "Class registered successfully",
            id: result.lastID
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to register class",
            error: err.message
        });
    }
});

// UPDATE CLASS
app.put("/api/classes/:id", async (req, res) => {

    try {

        const {
            className,
            stream,
            academicYear,
            classTeacher,
            room
        } = req.body;

        if (!className) {

            return res.status(400).json({
                success: false,
                message: "Class Name is required"
            });
        }

        const result = await runSQL(`
            UPDATE classes
            SET
                className = ?,
                stream = ?,
                academicYear = ?,
                classTeacher = ?,
                room = ?
            WHERE id = ?
        `, [
            className,
            stream || "",
            academicYear || "",
            classTeacher || "",
            room || "",
            req.params.id
        ]);

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Class not found"
            });
        }

        res.json({
            success: true,
            message:
                "Class information updated successfully"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to update class",
            error: err.message
        });
    }
});

// DELETE CLASS
app.delete("/api/classes/:id", async (req, res) => {

    try {

        const result = await runSQL(
            "DELETE FROM classes WHERE id = ?",
            [req.params.id]
        );

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Class not found"
            });
        }

        res.json({
            success: true,
            message:
                "Class deleted successfully"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to delete class",
            error: err.message
        });
    }
});

// ======================================================
// ===================== SUBJECTS ========================
// ======================================================

// GET SUBJECTS
app.get("/api/subjects", async (req, res) => {

    try {

        const search =
            (req.query.search || "").trim();

        let rows;

        if (search) {

            const keyword = `%${search}%`;

            rows = await allSQL(`
                SELECT *
                FROM subjects
                WHERE
                    subjectCode LIKE ?
                    OR subjectName LIKE ?
                    OR department LIKE ?
                    OR teacher LIKE ?
                ORDER BY id DESC
            `, [
                keyword,
                keyword,
                keyword,
                keyword
            ]);

        } else {

            rows = await allSQL(`
                SELECT *
                FROM subjects
                ORDER BY id DESC
            `);
        }

        res.json(rows);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Failed to load subjects",
            error: err.message
        });
    }
});

// GET ONE SUBJECT
app.get("/api/subjects/:id", async (req, res) => {

    try {

        const row = await getSQL(
            "SELECT * FROM subjects WHERE id = ?",
            [req.params.id]
        );

        if (!row) {

            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json(row);

    } catch (err) {

        res.status(500).json({
            success: false,
            message: "Database error",
            error: err.message
        });
    }
});

// REGISTER SUBJECT
app.post("/api/subjects", async (req, res) => {

    try {

        const {
            subjectCode,
            subjectName,
            department,
            teacher
        } = req.body;

        if (!subjectCode || !subjectName) {

            return res.status(400).json({
                success: false,
                message:
                    "Subject Code and Subject Name are required"
            });
        }

        const result = await runSQL(`
            INSERT INTO subjects
            (
                subjectCode,
                subjectName,
                department,
                teacher
            )
            VALUES (?, ?, ?, ?)
        `, [
            subjectCode,
            subjectName,
            department || "",
            teacher || ""
        ]);

        res.status(201).json({
            success: true,
            message:
                "Subject registered successfully",
            id: result.lastID
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Subject Code already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to register subject",
            error: err.message
        });
    }
});

// UPDATE SUBJECT
app.put("/api/subjects/:id", async (req, res) => {

    try {

        const {
            subjectCode,
            subjectName,
            department,
            teacher
        } = req.body;

        if (!subjectCode || !subjectName) {

            return res.status(400).json({
                success: false,
                message:
                    "Subject Code and Subject Name are required"
            });
        }

        const result = await runSQL(`
            UPDATE subjects
            SET
                subjectCode = ?,
                subjectName = ?,
                department = ?,
                teacher = ?
            WHERE id = ?
        `, [
            subjectCode,
            subjectName,
            department || "",
            teacher || "",
            req.params.id
        ]);

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json({
            success: true,
            message:
                "Subject information updated successfully"
        });

    } catch (err) {

        if (err.message.includes("UNIQUE")) {

            return res.status(409).json({
                success: false,
                message:
                    "Subject Code already exists"
            });
        }

        res.status(500).json({
            success: false,
            message:
                "Failed to update subject",
            error: err.message
        });
    }
});

// DELETE SUBJECT
app.delete("/api/subjects/:id", async (req, res) => {

    try {

        const result = await runSQL(
            "DELETE FROM subjects WHERE id = ?",
            [req.params.id]
        );

        if (result.changes === 0) {

            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json({
            success: true,
            message:
                "Subject deleted successfully"
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            message:
                "Failed to delete subject",
            error: err.message
        });
    }
});

// ======================================================
// SCHOOL INFO API
// ======================================================

app.get("/api/school", (req, res) => {

    res.json({
        name: SCHOOL_NAME
    });
});

// ======================================================
// 404 API
// ======================================================

app.use("/api", (req, res) => {

    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// ======================================================
// ERROR HANDLER
// ======================================================

app.use((err, req, res, next) => {

    console.error("Server error:", err);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// ======================================================
// START SERVER
// ======================================================

app.listen(PORT, () => {

    console.log("");
    console.log("==========================================");
    console.log(SCHOOL_NAME);
    console.log("School Management System");
    console.log("==========================================");
    console.log(
        `Server running at: http://localhost:${PORT}`
    );
    console.log(
        `Students: http://localhost:${PORT}/students.html`
    );
    console.log(
        `Teachers: http://localhost:${PORT}/teachers.html`
    );
    console.log(
        `Classes: http://localhost:${PORT}/classes.html`
    );
    console.log(
        `Subjects: http://localhost:${PORT}/subjects.html`
    );
    console.log(
        `Dashboard: http://localhost:${PORT}/dashboard.html`
    );
    console.log(
        `Dashboard API: http://localhost:${PORT}/api/dashboard`
    );
    console.log("==========================================");
    console.log("");
});