const sqlite3 = require('sqlite3').verbose();

// Create a new SQLite database in memory or a file
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Error connecting to SQLite database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    db.serialize(() => {
        // Drop existing tables for a fresh start during development
        // db.run(`DROP TABLE IF EXISTS employees`);
        // db.run(`DROP TABLE IF EXISTS departments`);

        // Create departments table
        db.run(`CREATE TABLE IF NOT EXISTS departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )`);

        // Create employees table
        db.run(`CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            salary REAL,
            hire_date TEXT,
            department_id INTEGER,
            FOREIGN KEY (department_id) REFERENCES departments (id)
        )`);

        // Insert initial departments
        const insertDept = db.prepare(`INSERT OR IGNORE INTO departments (name) VALUES (?)`);
        insertDept.run('Engineering');
        insertDept.run('Human Resources');
        insertDept.run('Sales');
        insertDept.run('Marketing');
        insertDept.finalize();

        console.log('Database initialized successfully.');
    });
}

module.exports = db;
