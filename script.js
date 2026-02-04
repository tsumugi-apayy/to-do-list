let todos = [];
let currentFilter = 'all';
let currentTab = 'all';

const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const filterBtns = document.querySelectorAll('.filter-btn');
const tabBtns = document.querySelectorAll('.tab-btn');
const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const streakInfoEl = document.getElementById('streakInfo');
const dateDisplayEl = document.getElementById('dateDisplay');
const frequencySelect = document.getElementById('frequencySelect');

window.addEventListener('DOMContentLoaded', () => {
    loadTodos();
    checkAndResetTasks();
    updateDateDisplay();
    renderTodos();
});

addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTodos();
    });
});

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTab = btn.dataset.tab;
        renderTodos();
    });
});

function updateDateDisplay() {
    const today = new Date();
    const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    };
    dateDisplayEl.textContent = today.toLocaleDateString('id-ID', options);
}

function getDateString(date = new Date()) {
    return date.toISOString().split('T')[0];
}

function getWeekNumber(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getFullYear()}-W${weekNo}`;
}

function getMonthString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

function checkAndResetTasks() {
    const today = getDateString();
    const currentWeek = getWeekNumber();
    const currentMonth = getMonthString();
    const lastReset = JSON.parse(localStorage.getItem('lastReset') || '{}');

    let needsSave = false;

    if (lastReset.daily !== today) {
        resetTasksByFrequency('daily');
        lastReset.daily = today;
        needsSave = true;
    }

    if (lastReset.weekly !== currentWeek) {
        resetTasksByFrequency('weekly');
        lastReset.weekly = currentWeek;
        needsSave = true;
    }

    if (lastReset.monthly !== currentMonth) {
        resetTasksByFrequency('monthly');
        lastReset.monthly = currentMonth;
        needsSave = true;
    }

    if (needsSave) {
        localStorage.setItem('lastReset', JSON.stringify(lastReset));
        saveTodos();
    }
}

function resetTasksByFrequency(frequency) {
    todos.forEach(todo => {
        if (todo.frequency === frequency && todo.completed) {
            todo.completed = false;
            console.log(`Reset task: ${todo.text} (${frequency})`);
        }
    });
}

function addTodo() {
    const text = todoInput.value.trim();
    const frequency = frequencySelect.value;

    if (text === '') {
        alert('Harap masukkan tugas!');
        return;
    }

    const todo = {
        id: Date.now(),
        text: text,
        completed: false,
        frequency: frequency,
        createdAt: new Date().toISOString()
    };

    todos.push(todo);
    saveTodos();
    renderTodos();

    todoInput.value = '';
    todoInput.focus();
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);

    if (todo) {
        todo.completed = !todo.completed;

        saveTodos();
        renderTodos();
    }
}

function deleteTodo(id) {
    if (confirm('Yakin ingin menghapus tugas ini?')) {
        todos = todos.filter(t => t.id !== id);
        saveTodos();
        renderTodos();
    }
}

function renderTodos() {
    let filteredTodos = todos;

    if (currentTab !== 'all') {
        filteredTodos = filteredTodos.filter(t => t.frequency === currentTab);
    }

    if (currentFilter === 'active') {
        filteredTodos = filteredTodos.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTodos = filteredTodos.filter(t => t.completed);
    }

    todoList.innerHTML = '';

    if (filteredTodos.length === 0) {
        const message = currentTab === 'all'
            ? 'Tidak ada tugas. Tambahkan tugas baru!'
            : `Tidak ada tugas ${getFrequencyLabel(currentTab)}`;
        todoList.innerHTML = `<div class="empty-state">${message}</div>`;
    } else {
        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            li.setAttribute('data-frequency', todo.frequency);

            li.innerHTML = `
                <input
                    type="checkbox"
                    class="checkbox"
                    ${todo.completed ? 'checked' : ''}
                    onchange="toggleTodo(${todo.id})"
                >
                <div class="todo-content">
                    <span class="todo-text">${escapeHtml(todo.text)}</span>
                    <span class="todo-badge badge-${todo.frequency}">${getFrequencyLabel(todo.frequency)}</span>
                </div>
                <button class="delete-btn" onclick="deleteTodo(${todo.id})">Hapus</button>
            `;

            todoList.appendChild(li);
        });
    }

    updateStats();
}

function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;

    const dailyCompleted = todos.filter(t => t.frequency === 'daily' && t.completed).length;
    const dailyTotal = todos.filter(t => t.frequency === 'daily').length;

    totalTasksEl.textContent = `Total: ${total}`;
    completedTasksEl.textContent = `Selesai: ${completed}`;

    if (dailyTotal > 0) {
        streakInfoEl.textContent = `Harian: ${dailyCompleted}/${dailyTotal}`;
    } else {
        streakInfoEl.textContent = '';
    }
}

function getFrequencyLabel(frequency) {
    const labels = {
        'once': 'Sekali',
        'daily': 'Harian',
        'weekly': 'Mingguan',
        'monthly': 'Bulanan'
    };
    return labels[frequency] || frequency;
}

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function loadTodos() {
    const stored = localStorage.getItem('todos');
    if (stored) {
        todos = JSON.parse(stored);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

setInterval(() => {
    checkAndResetTasks();
    renderTodos();
}, 60 * 60 * 1000);

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        checkAndResetTasks();
        updateDateDisplay();
        renderTodos();
    }
});