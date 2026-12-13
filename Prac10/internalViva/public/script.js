// Track editing mode state
let isEditing = false;
let editingStudentId = null;

// DOM Elements
const form = document.getElementById('student-form');
const studentIdInput = document.getElementById('student_id');
const nameInput = document.getElementById('name');
const ageInput = document.getElementById('age');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const tableBody = document.getElementById('student-table-body');
const emptyState = document.getElementById('empty-state');
const messageDiv = document.getElementById('message');

// Show notification message
function showMessage(text, type = 'success') {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    setTimeout(() => {
        messageDiv.textContent = '';
        messageDiv.className = 'message';
    }, 4000);
}

// Reset form to default "Add Student" state
function resetForm() {
    form.reset();
    isEditing = false;
    editingStudentId = null;
    studentIdInput.disabled = false;
    submitBtn.textContent = 'Add Student';
    cancelBtn.style.display = 'none';
}

// 1. Fetch and render all students
async function loadStudents() {
    try {
        const response = await fetch('/api/students');
        const students = await response.json();

        tableBody.innerHTML = '';

        if (!students || students.length === 0) {
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        students.forEach(student => {
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>${escapeHtml(student.student_id)}</td>
                <td>${escapeHtml(student.name)}</td>
                <td>${student.age}</td>
                <td>
                    <button class="btn-edit" onclick="startEdit('${escapeJs(student.student_id)}', '${escapeJs(student.name)}', ${student.age})">Edit</button>
                    <button class="btn-delete" onclick="deleteStudent('${escapeJs(student.student_id)}')">Delete</button>
                </td>
            `;

            tableBody.appendChild(tr);
        });
    } catch (err) {
        showMessage('Failed to load students: ' + err.message, 'error');
    }
}

// 2. Handle form submission (Add or Update)
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const student_id = studentIdInput.value.trim();
    const name = nameInput.value.trim();
    const age = parseInt(ageInput.value, 10);

    if (!student_id || !name || isNaN(age)) {
        showMessage('Please fill all fields with valid values.', 'error');
        return;
    }

    if (isEditing) {
        // PUT request to update
        try {
            const response = await fetch(`/api/students/${encodeURIComponent(editingStudentId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, age })
            });

            const data = await response.json();

            if (!response.ok) {
                showMessage(data.error || 'Failed to update student.', 'error');
                return;
            }

            showMessage(data.message || 'Student updated successfully!', 'success');
            resetForm();
            loadStudents();
        } catch (err) {
            showMessage('Error: ' + err.message, 'error');
        }
    } else {
        // POST request to add
        try {
            const response = await fetch('/api/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id, name, age })
            });

            const data = await response.json();

            if (!response.ok) {
                showMessage(data.error || 'Failed to add student.', 'error');
                return;
            }

            showMessage(data.message || 'Student added successfully!', 'success');
            resetForm();
            loadStudents();
        } catch (err) {
            showMessage('Error: ' + err.message, 'error');
        }
    }
});

// 3. Start editing a student
window.startEdit = function(id, name, age) {
    isEditing = true;
    editingStudentId = id;

    studentIdInput.value = id;
    studentIdInput.disabled = true; // student_id is the primary key and cannot be edited
    nameInput.value = name;
    ageInput.value = age;

    submitBtn.textContent = 'Update Student';
    cancelBtn.style.display = 'inline-block';
    studentIdInput.scrollIntoView({ behavior: 'smooth' });
};

// Cancel editing
cancelBtn.addEventListener('click', () => {
    resetForm();
});

// 4. Delete student with confirmation
window.deleteStudent = async function(id) {
    const confirmed = confirm('Are you sure you want to delete this student?');
    if (!confirmed) return;

    try {
        const response = await fetch(`/api/students/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.error || 'Failed to delete student.', 'error');
            return;
        }

        showMessage(data.message || 'Student deleted successfully!', 'success');
        if (isEditing && editingStudentId === id) {
            resetForm();
        }
        loadStudents();
    } catch (err) {
        showMessage('Error: ' + err.message, 'error');
    }
};

// Helper function to escape HTML
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Helper function to escape strings inside JS onclick calls
function escapeJs(str) {
    if (!str) return '';
    return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// Load all students when page loads
loadStudents();
