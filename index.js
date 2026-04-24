const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API ROUTES FOR DEPARTMENTS ---

// Get all departments
app.get('/api/departments', (req, res) => {
    const sql = `SELECT * FROM departments ORDER BY name`;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows });
    });
});

// --- API ROUTES FOR EMPLOYEES ---

// Get all employees with their department names
app.get('/api/employees', (req, res) => {
    const sql = `
        SELECT e.id, e.first_name, e.last_name, e.email, e.salary, e.hire_date, 
               e.department_id, d.name AS department_name
        FROM employees e
        LEFT JOIN departments d ON e.department_id = d.id
        ORDER BY e.id DESC
    `;
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows });
    });
});

// Get a single employee
app.get('/api/employees/:id', (req, res) => {
    const sql = `SELECT * FROM employees WHERE id = ?`;
    db.get(sql, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Employee not found' });
        res.json({ data: row });
    });
});

// Create a new employee
app.post('/api/employees', (req, res) => {
    const { first_name, last_name, email, salary, hire_date, department_id } = req.body;
    const sql = `
        INSERT INTO employees (first_name, last_name, email, salary, hire_date, department_id)
        VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    db.run(sql, [first_name, last_name, email, salary, hire_date, department_id], function(err) {
        if (err) return res.status(400).json({ error: err.message });
        res.status(201).json({ id: this.lastID, message: 'Employee created successfully' });
    });
});

// Update an employee
app.put('/api/employees/:id', (req, res) => {
    const { first_name, last_name, email, salary, hire_date, department_id } = req.body;
    const sql = `
        UPDATE employees 
        SET first_name = COALESCE(?, first_name),
            last_name = COALESCE(?, last_name),
            email = COALESCE(?, email),
            salary = COALESCE(?, salary),
            hire_date = COALESCE(?, hire_date),
            department_id = COALESCE(?, department_id)
        WHERE id = ?
    `;

    db.run(sql, [first_name, last_name, email, salary, hire_date, department_id, req.params.id], function(err) {
        if (err) return res.status(400).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Employee not found' });
        res.json({ message: 'Employee updated successfully', changes: this.changes });
    });
});

// Delete an employee
app.delete('/api/employees/:id', (req, res) => {
    const sql = `DELETE FROM employees WHERE id = ?`;
    
    db.run(sql, [req.params.id], function(err) {
        if (err) return res.status(400).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Employee not found' });
        res.json({ message: 'Employee deleted successfully', changes: this.changes });
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
