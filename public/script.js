const API_URL = '/api';

// State
let employees = [];
let departments = [];
let currentEmployeeId = null;

// DOM Elements
const tableBody = document.getElementById('employee-tbody');
const emptyState = document.getElementById('empty-state');
const modalOverlay = document.getElementById('modal-overlay');
const employeeForm = document.getElementById('employee-form');
const modalTitle = document.getElementById('modal-title');
const searchInput = document.getElementById('search-input');
const departmentFilter = document.getElementById('filter-department');
const sqlPreview = document.getElementById('sql-preview');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchDepartments();
    fetchEmployees();
    updateSqlPreview('SELECT * FROM employees \nLEFT JOIN departments ON employees.department_id = departments.id\nORDER BY employees.id DESC;');
    
    // Attach Event Listeners
    document.getElementById('btn-add-employee').addEventListener('click', openModal);
    document.getElementById('btn-close').addEventListener('click', closeModal);
    document.getElementById('btn-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', closeModal);
    document.getElementById('employee-form').addEventListener('submit', handleFormSubmit);
    document.getElementById('search-input').addEventListener('input', filterEmployees);
    document.getElementById('filter-department').addEventListener('change', filterEmployees);
});

// Fetch data
async function fetchDepartments() {
    try {
        const response = await fetch(`${API_URL}/departments`);
        const result = await response.json();
        departments = result.data;
        
        // Populate filter and form selects
        const selectDept = document.getElementById('department_id');
        
        departments.forEach(dept => {
            // Add to filter
            const option1 = document.createElement('option');
            option1.value = dept.id;
            option1.textContent = dept.name;
            departmentFilter.appendChild(option1);
            
            // Add to form
            const option2 = document.createElement('option');
            option2.value = dept.id;
            option2.textContent = dept.name;
            selectDept.appendChild(option2);
        });
    } catch (error) {
        showToast('Error loading departments', 'error');
    }
}

async function fetchEmployees() {
    try {
        const response = await fetch(`${API_URL}/employees`);
        const result = await response.json();
        employees = result.data;
        renderTable(employees);
        updateStats();
    } catch (error) {
        showToast('Error loading employees', 'error');
    }
}

// Render UI
function renderTable(data) {
    tableBody.innerHTML = '';
    
    if (data.length === 0) {
        document.getElementById('employee-table').style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    document.getElementById('employee-table').style.display = 'table';
    emptyState.style.display = 'none';
    
    data.forEach(emp => {
        const tr = document.createElement('tr');
        
        // Format salary
        const salaryFormatted = new Intl.NumberFormat('en-US', { 
            style: 'currency', 
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(emp.salary || 0);

        // Format date
        const dateFormatted = emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : 'N/A';
        
        tr.innerHTML = `
            <td>#${emp.id}</td>
            <td>
                <strong>${emp.first_name} ${emp.last_name}</strong>
            </td>
            <td>${emp.email}</td>
            <td><span class="badge">${emp.department_name || 'Unassigned'}</span></td>
            <td>${salaryFormatted}</td>
            <td>${dateFormatted}</td>
            <td class="actions">
                <button class="btn-icon" onclick="editEmployee(${emp.id})" title="Edit">
                    &#9998;
                </button>
                <button class="btn-icon" onclick="deleteEmployee(${emp.id}, '${emp.first_name}')" title="Delete">
                    &#128465;
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

function updateStats() {
    document.getElementById('total-employees').textContent = employees.length;
    document.getElementById('total-departments').textContent = departments.length;
    
    if (employees.length > 0) {
        const totalSalary = employees.reduce((sum, emp) => sum + (emp.salary || 0), 0);
        const avgSalary = totalSalary / employees.length;
        document.getElementById('avg-salary').textContent = new Intl.NumberFormat('en-US', { 
            style: 'currency', 
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(avgSalary);
        
        // Assuming sorted by ID DESC from API
        const newest = employees[0];
        document.getElementById('newest-hire').textContent = `${newest.first_name} ${newest.last_name}`;
    } else {
        document.getElementById('avg-salary').textContent = '$0';
        document.getElementById('newest-hire').textContent = 'N/A';
    }
}

// Filtering
function filterEmployees() {
    const searchTerm = searchInput.value.toLowerCase();
    const deptFilter = departmentFilter.value;
    
    const filtered = employees.filter(emp => {
        const matchesSearch = (emp.first_name + ' ' + emp.last_name).toLowerCase().includes(searchTerm) || 
                              emp.email.toLowerCase().includes(searchTerm);
        const matchesDept = deptFilter ? emp.department_id.toString() === deptFilter : true;
        
        return matchesSearch && matchesDept;
    });
    
    renderTable(filtered);
    
    if (searchTerm || deptFilter) {
        let sql = `SELECT * FROM employees \nLEFT JOIN departments ON employees.department_id = departments.id`;
        if (searchTerm && !deptFilter) {
            sql += `\nWHERE first_name LIKE '%${searchTerm}%' OR last_name LIKE '%${searchTerm}%'`;
        } else if (!searchTerm && deptFilter) {
            sql += `\nWHERE department_id = ${deptFilter}`;
        } else {
            sql += `\nWHERE (first_name LIKE '%${searchTerm}%') AND department_id = ${deptFilter}`;
        }
        updateSqlPreview(sql);
    } else {
        updateSqlPreview('SELECT * FROM employees \nLEFT JOIN departments ON employees.department_id = departments.id\nORDER BY employees.id DESC;');
    }
}

// Modal Actions
function openModal() {
    employeeForm.reset();
    document.getElementById('employee-id').value = '';
    currentEmployeeId = null;
    modalTitle.textContent = 'Add New Employee';
    modalOverlay.classList.add('active');
}

function closeModal(event) {
    // If clicked on overlay, ensure we didn't click inside the modal
    if (event && event.currentTarget.id === 'modal-overlay' && event.target !== event.currentTarget) return;
    modalOverlay.classList.remove('active');
}

async function editEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;
    
    currentEmployeeId = id;
    modalTitle.textContent = 'Edit Employee';
    
    document.getElementById('employee-id').value = emp.id;
    document.getElementById('first_name').value = emp.first_name;
    document.getElementById('last_name').value = emp.last_name;
    document.getElementById('email').value = emp.email;
    document.getElementById('salary').value = emp.salary;
    document.getElementById('hire_date').value = emp.hire_date;
    document.getElementById('department_id').value = emp.department_id || '';
    
    updateSqlPreview(`SELECT * FROM employees WHERE id = ${id};`);
    modalOverlay.classList.add('active');
}

// Form Submission (Create/Update)
async function handleFormSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(employeeForm);
    const employeeData = Object.fromEntries(formData.entries());
    
    // Parse numeric/null values
    employeeData.salary = employeeData.salary ? parseFloat(employeeData.salary) : null;
    employeeData.department_id = employeeData.department_id ? parseInt(employeeData.department_id) : null;
    
    try {
        if (currentEmployeeId) {
            // Update
            const sql = `UPDATE employees SET \n  first_name='${employeeData.first_name}', \n  last_name='${employeeData.last_name}', \n  email='${employeeData.email}', \n  salary=${employeeData.salary}, \n  department_id=${employeeData.department_id}\nWHERE id = ${currentEmployeeId};`;
            updateSqlPreview(sql);
            
            const res = await fetch(`${API_URL}/employees/${currentEmployeeId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(employeeData)
            });
            
            if (res.ok) {
                showToast('Employee updated successfully');
                closeModal();
                fetchEmployees();
            } else {
                const err = await res.json();
                showToast(err.error || 'Failed to update', 'error');
            }
        } else {
            // Create
            const sql = `INSERT INTO employees \n  (first_name, last_name, email, salary, hire_date, department_id)\nVALUES \n  ('${employeeData.first_name}', '${employeeData.last_name}', '${employeeData.email}', ${employeeData.salary}, '${employeeData.hire_date}', ${employeeData.department_id});`;
            updateSqlPreview(sql);
            
            const res = await fetch(`${API_URL}/employees`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(employeeData)
            });
            
            if (res.ok) {
                showToast('Employee created successfully');
                closeModal();
                fetchEmployees();
            } else {
                const err = await res.json();
                showToast(err.error || 'Failed to create', 'error');
            }
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

// Delete Employee
async function deleteEmployee(id, name) {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
        updateSqlPreview(`DELETE FROM employees WHERE id = ${id};`);
        
        try {
            const res = await fetch(`${API_URL}/employees/${id}`, {
                method: 'DELETE'
            });
            
            if (res.ok) {
                showToast('Employee deleted successfully');
                fetchEmployees();
            } else {
                showToast('Failed to delete employee', 'error');
            }
        } catch (error) {
            showToast('Network error', 'error');
        }
    }
}

// Syntax highlighting for SQL preview
function updateSqlPreview(sqlText) {
    // Basic SQL syntax highlighting
    let highlighted = sqlText
        .replace(/\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|LEFT JOIN|ON|OR|AND|LIKE|ORDER BY|DESC|ASC|AS)\b/g, '<span class="sql-keyword">$1</span>')
        .replace(/'[^']*'/g, '<span class="sql-string">$&</span>')
        .replace(/\b\d+\b/g, '<span class="sql-number">$&</span>');
        
    sqlPreview.innerHTML = highlighted;
}

// Toast notification
function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    if (type === 'error') {
        toast.classList.add('error');
    } else {
        toast.classList.remove('error');
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
