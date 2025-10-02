document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const todoForm = document.getElementById('todo-form');
    const taskInput = document.getElementById('task-input');
    const dateInput = document.getElementById('date-input');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const searchInput = document.getElementById('search-input');
    const filterBtn = document.getElementById('filter-btn');
    const sortBtn = document.getElementById('sort-btn');
    const deleteAllBtn = document.getElementById('delete-all-btn');
    const filterModal = document.getElementById('filter-modal');
    const filterCancel = document.getElementById('filter-cancel');
    const filterApply = document.getElementById('filter-apply');

    // State
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let filter = {
        status: 'all',
        date: 'all'
    };
    let sortConfig = {
        by: 'date',
        ascending: true
    };

    // Format date for display
    function formatDate(dateString) {
        if (!dateString) return 'No date';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    // Check if a date is today
    function isToday(dateString) {
        const today = new Date();
        const date = new Date(dateString);
        return date.getDate() === today.getDate() &&
               date.getMonth() === today.getMonth() &&
               date.getFullYear() === today.getFullYear();
    }

    // Check if a date is within this week
    function isThisWeek(dateString) {
        const today = new Date();
        const date = new Date(dateString);
        const dayOfWeek = today.getDay();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);
        startOfWeek.setHours(0, 0, 0, 0);
        
        const endOfWeek = new Date(today);
        endOfWeek.setDate(today.getDate() + (6 - dayOfWeek));
        endOfWeek.setHours(23, 59, 59, 999);
        
        return date >= startOfWeek && date <= endOfWeek;
    }

    // Check if a date is overdue
    function isOverdue(dateString) {
        if (!dateString) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const date = new Date(dateString);
        return date < today;
    }

    // Save tasks to localStorage
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    // Render tasks based on filters and search
    function renderTasks() {
        // Apply search filter
        let filteredTasks = tasks.filter(task => {
            const matchesSearch = task.text.toLowerCase().includes(searchInput.value.toLowerCase());
            
            // Apply status filter
            const matchesStatus = filter.status === 'all' || 
                                 (filter.status === 'completed' && task.completed) || 
                                 (filter.status === 'pending' && !task.completed);
            
            // Apply date filter
            let matchesDate = true;
            if (filter.date === 'today') {
                matchesDate = isToday(task.dueDate);
            } else if (filter.date === 'this-week') {
                matchesDate = isThisWeek(task.dueDate);
            } else if (filter.date === 'overdue') {
                matchesDate = isOverdue(task.dueDate) && !task.completed;
            }
            
            return matchesSearch && matchesStatus && matchesDate;
        });

        // Apply sorting
        filteredTasks.sort((a, b) => {
            if (sortConfig.by === 'date') {
                const dateA = a.dueDate ? new Date(a.dueDate) : new Date(8640000000000000);
                const dateB = b.dueDate ? new Date(b.dueDate) : new Date(8640000000000000);
                return sortConfig.ascending ? dateA - dateB : dateB - dateA;
            } else { // Sort by name
                return sortConfig.ascending 
                    ? a.text.localeCompare(b.text) 
                    : b.text.localeCompare(a.text);
            }
        });

        // Clear the task list
        taskList.innerHTML = '';
        
        // Toggle empty state
        if (filteredTasks.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            
            // Render each task
            filteredTasks.forEach((task, index) => {
                const row = document.createElement('tr');
                row.className = task.completed 
                    ? 'bg-dark-300 border-b border-dark-400 line-through text-gray-500'
                    : 'bg-dark-300 border-b border-dark-400';
                
                // Highlight overdue tasks
                const isTaskOverdue = isOverdue(task.dueDate) && !task.completed;
                
                row.innerHTML = `
                    <td class="px-4 py-3">
                        <div class="flex items-center">
                            <input type="checkbox" class="task-checkbox mr-3 h-5 w-5 rounded bg-dark-400 border-dark-300" 
                                ${task.completed ? 'checked' : ''} data-id="${task.id}">
                            <span class="${isTaskOverdue ? 'text-red-400' : ''}">${task.text}</span>
                        </div>
                    </td>
                    <td class="px-4 py-3 ${isTaskOverdue ? 'text-red-400' : ''}">
                        ${task.dueDate ? formatDate(task.dueDate) : 'No date'}
                    </td>
                    <td class="px-4 py-3">
                        <span class="px-2 py-1 rounded ${task.completed 
                            ? 'bg-green-800 text-green-200' 
                            : isTaskOverdue 
                                ? 'bg-red-800 text-red-200' 
                                : 'bg-yellow-800 text-yellow-200'}">
                            ${task.completed ? 'Completed' : isTaskOverdue ? 'Overdue' : 'Pending'}
                        </span>
                    </td>
                    <td class="px-4 py-3">
                        <div class="flex space-x-2">
                            <button class="edit-btn text-blue-400 hover:text-blue-300" data-id="${task.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="delete-btn text-red-400 hover:text-red-300" data-id="${task.id}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                `;
                
                taskList.appendChild(row);
            });
            
            // Add event listeners to task checkboxes
            document.querySelectorAll('.task-checkbox').forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const taskId = this.dataset.id;
                    const task = tasks.find(t => t.id === taskId);
                    if (task) {
                        task.completed = this.checked;
                        saveTasks();
                        renderTasks();
                    }
                });
            });
            
            // Add event listeners to edit buttons
            document.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const taskId = this.dataset.id;
                    const task = tasks.find(t => t.id === taskId);
                    if (task) {
                        taskInput.value = task.text;
                        dateInput.value = task.dueDate || '';
                        // Remove the task from the array
                        tasks = tasks.filter(t => t.id !== taskId);
                        saveTasks();
                        renderTasks();
                    }
                });
            });
            
            // Add event listeners to delete buttons
            document.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const taskId = this.dataset.id;
                    if (confirm('Are you sure you want to delete this task?')) {
                        tasks = tasks.filter(t => t.id !== taskId);
                        saveTasks();
                        renderTasks();
                    }
                });
            });
        }
    }

    // Add a new task
    todoForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const taskText = taskInput.value.trim();
        const dueDate = dateInput.value;
        
        if (taskText) {
            const newTask = {
                id: Date.now().toString(),
                text: taskText,
                dueDate: dueDate,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            tasks.push(newTask);
            saveTasks();
            
            // Reset form
            taskInput.value = '';
            dateInput.value = '';
            
            // Render the updated tasks
            renderTasks();
        }
    });

    // Search functionality
    searchInput.addEventListener('input', renderTasks);

    // Filter button click
    filterBtn.addEventListener('click', function() {
        filterModal.classList.remove('hidden');
    });

    // Close filter modal
    filterCancel.addEventListener('click', function() {
        filterModal.classList.add('hidden');
    });

    // Apply filters
    filterApply.addEventListener('click', function() {
        filter.status = document.getElementById('filter-status').value;
        filter.date = document.getElementById('filter-date').value;
        filterModal.classList.add('hidden');
        renderTasks();
    });

    // Sort tasks
    sortBtn.addEventListener('click', function() {
        if (sortConfig.by === 'date') {
            sortConfig.by = 'name';
        } else {
            sortConfig.by = 'date';
            sortConfig.ascending = !sortConfig.ascending;
        }
        renderTasks();
    });

    // Delete all tasks
    deleteAllBtn.addEventListener('click', function() {
        if (tasks.length === 0) {
            alert('No tasks to delete.');
            return;
        }
        
        if (confirm('Are you sure you want to delete ALL tasks?')) {
            tasks = [];
            saveTasks();
            renderTasks();
        }
    });

    // Click outside the modal to close it
    window.addEventListener('click', function(event) {
        if (event.target === filterModal) {
            filterModal.classList.add('hidden');
        }
    });

    // Set today as the default date
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.value = `${yyyy}-${mm}-${dd}`;

    // Initial render
    renderTasks();
});