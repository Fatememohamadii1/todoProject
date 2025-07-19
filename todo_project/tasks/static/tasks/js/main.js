// تابع اصلی وقتی DOM لود شد
document.addEventListener('DOMContentLoaded', function() {
    loadTasks();
    setupEventListeners();
});
// ========== توابع کمکی ==========
// تابع امن برای نمایش HTML
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe.toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// تابع فرمت تاریخ
function formatDate(dateString) {
    try {
        return new Date(dateString).toLocaleString('fa-IR');
    } catch {
        return dateString;
    }
}

// تابع انیمیشن حذف
function animateRemoval(element, callback) {
    element.style.transition = 'all 0.3s ease';
    element.style.opacity = '0';
    element.style.height = `${element.offsetHeight}px`;
    element.style.overflow = 'hidden';
    
    setTimeout(() => {
        element.style.height = '0';
        element.style.margin = '0';
        element.style.padding = '0';
        setTimeout(callback, 300);
    }, 10);
}

// تابع مدیریت پاسخ سرور
function handleResponse(response) {
    if (!response.ok) {
        return response.text().then(text => {
            try {
                const errorData = JSON.parse(text);
                throw new Error(errorData.error || errorData.message || 'خطای سرور');
            } catch {
                throw new Error(text || 'خطای سرور');
            }
        });
    }
    return response.json();
}


function setupEventListeners() {
    const taskForm = document.getElementById('taskForm');
    if (taskForm) {
        taskForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addTask();
        });
    }
}

// تابع دریافت کوکی CSRF
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// تابع نمایش پیغام
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// تابع بارگذاری تسک‌ها
function loadTasks() {
    showToast('در حال بارگذاری تسک‌ها...', 'info');
    
    fetch('/api/tasks/')
        .then(handleResponse)
        .then(tasks => {
            const taskList = document.getElementById('taskList');
            if (taskList) {
                taskList.innerHTML = '';
                tasks.forEach(task => addTaskToDOM(task));
                updateTaskCount();
            }
        })
        .catch(error => {
            console.error('Error loading tasks:', error);
            showToast('خطا در بارگذاری تسک‌ها', 'error');
        });
}

// تابع مدیریت پاسخ سرور
function handleResponse(response) {
    if (!response.ok) {
        return response.text().then(text => {
            try {
                const errorData = JSON.parse(text);
                throw new Error(errorData.error || errorData.message || 'خطای سرور');
            } catch {
                throw new Error(text || 'خطای سرور');
            }
        });
    }
    return response.json();
}

// تابع افزودن تسک جدید
function addTask() {
    const titleInput = document.getElementById('title');
    const descriptionInput = document.getElementById('description');
    
    if (!titleInput || !titleInput.value.trim()) {
        showToast('عنوان تسک نمی‌تواند خالی باشد', 'error');
        return;
    }

    showToast('در حال افزودن تسک...', 'info');

    fetch('/api/tasks/create/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken')
        },
        body: JSON.stringify({
            title: titleInput.value.trim(),
            description: (descriptionInput.value || '').trim()
        })
    })
    .then(handleResponse)
    .then(newTask => {
        addTaskToDOM(newTask);
        titleInput.value = '';
        if (descriptionInput) descriptionInput.value = '';
        updateTaskCount();
        showToast('تسک با موفقیت اضافه شد', 'success');
    })
    .catch(error => {
        console.error('Error adding task:', error);
        showToast(error.message, 'error');
    });
}

// تابع نمایش تسک در DOM
function addTaskToDOM(task) {
    if (!task || !task.id) {
        console.error('Invalid task data:', task);
        return;
    }

    const taskList = document.getElementById('taskList');
    if (!taskList) return;

    const taskItem = document.createElement('div');
    taskItem.className = `list-group-item task-item d-flex justify-content-between align-items-center ${task.is_done ? 'done' : ''}`;
    taskItem.dataset.id = task.id;

    taskItem.innerHTML = `
        <div class="flex-grow-1">
            <h5 class="mb-1">${escapeHtml(task.title) || 'بدون عنوان'}</h5>
            ${task.description ? `<p class="mb-1 text-muted">${escapeHtml(task.description)}</p>` : ''}
            <small class="text-muted">${formatDate(task.created_at)}</small>
        </div>
        <div class="btn-group">
            <button class="btn btn-sm ${task.is_done ? 'btn-outline-success' : 'btn-success'} toggle-btn">
                ${task.is_done ? 'بازگشت' : 'انجام شد'}
            </button>
            <button class="btn btn-sm btn-danger delete-btn">حذف</button>
        </div>
    `;

    taskList.appendChild(taskItem);

    // رویداد تغییر وضعیت
    taskItem.querySelector('.toggle-btn').addEventListener('click', () => {
        toggleTaskStatus(task.id, !task.is_done);
    });

    // رویداد حذف
    taskItem.querySelector('.delete-btn').addEventListener('click', () => {
        deleteTask(task.id);
    });
}

// تابع تغییر وضعیت تسک
function toggleTaskStatus(id, isDone) {
    fetch(`/api/tasks/${id}/`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken')
        },
        body: JSON.stringify({
            is_done: isDone
        })
    })
    .then(handleResponse)
    .then(updatedTask => {
        const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.toggle('done', updatedTask.is_done);
            const toggleBtn = taskElement.querySelector('.toggle-btn');
            if (toggleBtn) {
                toggleBtn.textContent = updatedTask.is_done ? 'بازگشت' : 'انجام شد';
                toggleBtn.className = `btn btn-sm ${updatedTask.is_done ? 'btn-outline-success' : 'btn-success'} toggle-btn`;
            }
        }
    })
    .catch(error => {
        console.error('Error toggling task status:', error);
        showToast(error.message, 'error');
    });
}

// تابع حذف تسک
function deleteTask(id) {
    if (!id) {
        showToast('شناسه تسک نامعتبر است', 'error');
        return;
    }

    if (!confirm('آیا از حذف این تسک مطمئن هستید؟')) {
        return;
    }

    showToast('در حال حذف تسک...', 'info');

    fetch(`/api/tasks/${id}/`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken')
        }
    })
    .then(response => {
        if (response.status === 204) { // No Content
            return {};
        }
        return handleResponse(response);
    })
    .then(() => {
        const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
        if (taskElement) {
            animateRemoval(taskElement, () => {
                taskElement.remove();
                updateTaskCount();
                showToast('تسک با موفقیت حذف شد', 'success');
            });
        }
    })
    .catch(error => {
        console.error('Error deleting task:', error);
        showToast(error.message, 'error');
    });
}


// تابع به‌روزرسانی تعداد تسک‌ها
function updateTaskCount() {
    const countElement = document.getElementById('taskCount');
    if (countElement) {
        const count = document.querySelectorAll('.task-item').length;
        countElement.textContent = count;
    }
}

