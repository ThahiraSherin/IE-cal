let records = [];
let editingId = null; // Track which record is being edited
const API_URL = 'https://684dd3c065ed0871391734f3.mockapi.io/IncomeExpensesCalculator';

// Normalize ID for both old and new records
function normalizeId(record) {
    if (!record.id && record.Id) record.id = record.Id;
    return record;
}

// Submit new or edited entry
async function handleSubmit(e) {
    e.preventDefault();
    const entry = {
        description: document.getElementById("description").value,
        amount: parseFloat(document.getElementById("amount").value),
        type: document.querySelector("input[name='type']:checked").value,
        timestamp: new Date().toISOString()
    };

    if (editingId) {
        await updateEntry(editingId, entry);
    } else {
        await saveEntry(entry);
    }
}

// Save entry to MockAPI
async function saveEntry(entry) {
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry)
        });

        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const savedEntry = await res.json();
        alert("Record added successfully!");
        document.getElementById("entryForm").reset();
        await loadRecords();
    } catch (err) {
        console.error("Error saving entry:", err);
        alert("Failed to save. Please try again.");
    }
}

// Update existing entry
async function updateEntry(id, entry) {
    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry)
        });

        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        alert("Record updated successfully!");
        editingId = null;
        document.getElementById("entryForm").reset();
        await loadRecords();
    } catch (err) {
        console.error("Error updating entry:", err);
        alert("Failed to update. Please try again.");
    }
}

// Load all records
async function loadRecords() {
    try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        records = Array.isArray(data) ? data.map(normalizeId) : [];
        showRecords();
    } catch (err) {
        console.error('Error loading records:', err);
        alert('Failed to load records. Please refresh the page.');
    }
}

// Display records
function showRecords() {
    const filter = document.querySelector("input[name='filter']:checked").value;
    let items = records.filter(r => {
        if (!r || typeof r !== 'object') return false;
        r.amount = typeof r.amount === 'number' ? r.amount : parseFloat(r.amount);
        if (isNaN(r.amount)) return false;
        if (!r.id) return false;
        return true;
    });

    if (filter !== 'all') items = items.filter(r => r.type === filter);

    items.sort((a, b) => {
        if (a.timestamp && b.timestamp) return new Date(b.timestamp) - new Date(a.timestamp);
        return String(b.id).localeCompare(String(a.id));
    });

    displayList(items);
    updateTotals(items);
}

// Render records to HTML
function displayList(items) {
    const list = document.getElementById("entriesList");
    if (!items || items.length === 0) {
        list.innerHTML = "<p class='text-center text-gray-500 py-4'>No records found</p>";
        return;
    }

    list.innerHTML = items.map(item => `
        <div class="bg-white p-4 rounded shadow mb-3">
            <div class="flex justify-between items-center">
                <div>
                    <p class="font-medium">${item.description || ""}</p>
                    <p class="text-sm text-gray-500">${new Date(item.timestamp).toLocaleString()}</p>
                </div>
                <div class="flex items-center space-x-4">
                    <span class="font-bold ${item.type === 'income' ? 'text-green-600' : 'text-red-600'}">
                        ${item.type === 'income' ? '+' : '-'}₹${item.amount.toFixed(2)}
                    </span>
                    <button onclick="editEntry('${item.id}')" class="text-blue-500 hover:text-blue-700">Edit</button>
                    <button onclick="deleteEntry('${item.id}')" class="text-red-500 hover:text-red-700">Delete</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Update totals
function updateTotals(items) {
    const income = items.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
    const expenses = items.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);
    const balance = income - expenses;

    document.getElementById("totalIncome").textContent = `₹${income.toFixed(2)}`;
    document.getElementById("totalExpenses").textContent = `₹${expenses.toFixed(2)}`;
    const balanceEl = document.getElementById("balance");
    balanceEl.textContent = `₹${balance.toFixed(2)}`;
    balanceEl.className = `text-xl font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`;
}

// Edit entry
function editEntry(id) {
    const record = records.find(r => r.id === id);
    if (!record) return alert("Record not found");

    document.getElementById("description").value = record.description;
    document.getElementById("amount").value = record.amount;
    document.querySelector(`input[name='type'][value='${record.type}']`).checked = true;

    editingId = id;
}

// Delete record
async function deleteEntry(id) {
    if (!id) return console.error("Cannot delete: Invalid ID");
    try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (res.ok) {
            alert("Record deleted successfully!");
            await loadRecords();
        }
    } catch (err) {
        console.error(err);
        alert("Failed to delete");
    }
}

// Initialize
window.addEventListener('load', () => {
    loadRecords();
    document.getElementById("entryForm").addEventListener("submit", handleSubmit);
    document.querySelectorAll("input[name='filter']").forEach(radio => {
        radio.addEventListener("change", showRecords);
    });
});
