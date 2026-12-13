const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 3000;

// Middleware to parse incoming JSON bodies
app.use(express.json());

// Serve static frontend files from 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// Connect to SQLite database file
const dbPath = path.join(__dirname, 'database', 'hostel.db');
const db = new Database(dbPath);

// Create students table if it doesn't already exist
db.prepare(`
    CREATE TABLE IF NOT EXISTS students (
        student_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        age INTEGER NOT NULL
    )
`).run();

// 1. GET /api/students - Retrieve all student records
app.get('/api/students', (req, res) => {
    try {
        const rows = db.prepare('SELECT student_id, name, age FROM students').all();
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. POST /api/students - Insert a new student
app.post('/api/students', (req, res) => {
    const { student_id, name, age } = req.body;

    // Basic validation
    if (!student_id || !name || age === undefined || age === null || age === '') {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    const numericAge = parseInt(age, 10);
    if (isNaN(numericAge)) {
        return res.status(400).json({ error: 'Age must be a valid number.' });
    }

    // Check if student_id already exists
    const existing = db.prepare('SELECT student_id FROM students WHERE student_id = ?').get(student_id.trim());
    if (existing) {
        return res.status(400).json({ error: 'Student ID already exists.' });
    }

    try {
        db.prepare('INSERT INTO students (student_id, name, age) VALUES (?, ?, ?)')
          .run(student_id.trim(), name.trim(), numericAge);

        res.status(201).json({ message: 'Student added successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. PUT /api/students/:student_id - Update an existing student
app.put('/api/students/:student_id', (req, res) => {
    const { student_id } = req.params;
    const { name, age } = req.body;

    if (!name || age === undefined || age === null || age === '') {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    const numericAge = parseInt(age, 10);
    if (isNaN(numericAge)) {
        return res.status(400).json({ error: 'Age must be a valid number.' });
    }

    try {
        const result = db.prepare('UPDATE students SET name = ?, age = ? WHERE student_id = ?')
                         .run(name.trim(), numericAge, student_id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }

        res.json({ message: 'Student updated successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. DELETE /api/students/:student_id - Delete a student
app.delete('/api/students/:student_id', (req, res) => {
    const { student_id } = req.params;

    try {
        const result = db.prepare('DELETE FROM students WHERE student_id = ?').run(student_id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Student not found.' });
        }

        res.json({ message: 'Student deleted successfully!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start the Express server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
