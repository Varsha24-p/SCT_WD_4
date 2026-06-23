// CraftTask Application Logic

// --- STATE MANAGEMENT ---
let state = {
  lists: [],
  tasks: [],
  currentViewId: 'all', // 'all', 'today', 'upcoming', 'important' or custom list ID
  filter: 'all',        // 'all', 'active', 'completed'
  sortBy: 'createdAt-desc',
  searchQuery: ''
};

// Default seed data if localStorage is empty
const DEFAULT_LISTS = [
  { id: 'list-personal', name: 'Personal' },
  { id: 'list-work', name: 'Work' },
  { id: 'list-groceries', name: 'Groceries' }
];

const DEFAULT_TASKS = [
  {
    id: 'task-1',
    listId: 'list-work',
    title: 'Welcome to CraftTask! 🚀',
    description: 'This is a premium task manager. Explore custom lists, priority tagging, and date tracking.',
    dueDate: new Date().toISOString().split('T')[0], // Today
    dueTime: '18:00',
    priority: 'high',
    completed: false,
    createdAt: Date.now() - 3600000 * 2 // 2 hours ago
  },
  {
    id: 'task-2',
    listId: 'list-personal',
    title: 'Organize your day 📅',
    description: 'Add dates and times to get dynamic status alerts like "Today", "Tomorrow" or "Overdue".',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    dueTime: '09:30',
    priority: 'medium',
    completed: false,
    createdAt: Date.now() - 3600000
  },
  {
    id: 'task-3',
    listId: 'list-groceries',
    title: 'Try marking me as completed! Check me off! ✅',
    description: 'Watch the sidebar progress bar update dynamically as you complete tasks.',
    dueDate: '',
    dueTime: '',
    priority: 'low',
    completed: true,
    createdAt: Date.now()
  }
];

// Load from localStorage or seed
function initAppState() {
  const savedState = localStorage.getItem('crafttask_state');
  if (savedState) {
    try {
      state = JSON.parse(savedState);
      // Reset temporary views and searches on load
      state.searchQuery = '';
    } catch (e) {
      console.error('Failed to parse saved state, using defaults', e);
      loadDefaults();
    }
  } else {
    loadDefaults();
  }
  saveState();
}

function loadDefaults() {
  state.lists = [...DEFAULT_LISTS];
  state.tasks = [...DEFAULT_TASKS];
  state.currentViewId = 'all';
  state.filter = 'all';
  state.sortBy = 'createdAt-desc';
  state.searchQuery = '';
}

function saveState() {
  localStorage.setItem('crafttask_state', JSON.stringify(state));
}

// --- DOM ELEMENTS ---
const elements = {
  sidebar: document.getElementById('sidebar'),
  menuBtn: document.getElementById('menu-btn'),
  closeSidebarBtn: document.getElementById('close-sidebar-btn'),
  
  // Lists
  customListsContainer: document.getElementById('custom-lists-container'),
  addListBtn: document.getElementById('add-list-btn'),
  listModal: document.getElementById('list-modal'),
  listForm: document.getElementById('list-form'),
  listNameInput: document.getElementById('list-name'),
  listEditId: document.getElementById('list-edit-id'),
  listModalTitle: document.getElementById('list-modal-title'),
  cancelListBtn: document.getElementById('cancel-list-btn'),
  closeListModalBtn: document.getElementById('close-list-modal-btn'),
  
  // Views
  navAll: document.getElementById('nav-all'),
  navToday: document.getElementById('nav-today'),
  navUpcoming: document.getElementById('nav-upcoming'),
  navImportant: document.getElementById('nav-important'),
  
  // Stats
  overallProgressText: document.getElementById('overall-progress-text'),
  overallProgressFill: document.getElementById('overall-progress-fill'),
  statCompletedCount: document.getElementById('stat-completed-count'),
  statPendingCount: document.getElementById('stat-pending-count'),
  
  // Badges
  badgeAll: document.getElementById('badge-all'),
  badgeToday: document.getElementById('badge-today'),
  badgeUpcoming: document.getElementById('badge-upcoming'),
  badgeImportant: document.getElementById('badge-important'),
  
  // Header
  currentListTitle: document.getElementById('current-list-title'),
  currentListSubtitle: document.getElementById('current-list-subtitle'),
  searchInput: document.getElementById('search-input'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  headerAddTaskBtn: document.getElementById('header-add-task-btn'),
  
  // Filters & Sorting
  filterAllTab: document.getElementById('filter-all-tab'),
  filterActiveTab: document.getElementById('filter-active-tab'),
  filterCompletedTab: document.getElementById('filter-completed-tab'),
  sortSelect: document.getElementById('sort-select'),
  
  // Tasks Area
  tasksListContainer: document.getElementById('tasks-list-container'),
  emptyState: document.getElementById('empty-state'),
  emptyStateAddBtn: document.getElementById('empty-state-add-btn'),
  
  // Task Modal
  taskModal: document.getElementById('task-modal'),
  taskForm: document.getElementById('task-form'),
  taskEditId: document.getElementById('task-edit-id'),
  modalTitle: document.getElementById('modal-title'),
  taskTitleInput: document.getElementById('task-title'),
  taskDescInput: document.getElementById('task-desc'),
  taskListSelect: document.getElementById('task-list-select'),
  taskDueDateInput: document.getElementById('task-due-date'),
  taskDueTimeInput: document.getElementById('task-due-time'),
  cancelTaskBtn: document.getElementById('cancel-task-btn'),
  closeModalBtn: document.getElementById('close-modal-btn'),
  saveTaskBtn: document.getElementById('save-task-btn'),
  
  // Notification Toast Container
  toastContainer: document.getElementById('toast-container')
};

// --- NOTIFICATION TOAST SYSTEM ---
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'danger') iconName = 'alert-triangle';
  if (type === 'warning') iconName = 'alert-circle';
  
  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span class="toast-message">${message}</span>
  `;
  
  elements.toastContainer.appendChild(toast);
  lucide.createIcons();
  
  // Slide out and remove
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('transitionend', () => {
      toast.remove();
    });
  }, 3200);
}

// --- UTILITY DATE FUNCTIONS ---
function getRelativeDateLabel(dateStr, timeStr) {
  if (!dateStr) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetDate = new Date(dateStr + 'T00:00:00');
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  let label = '';
  let statusClass = '';
  
  // Determine if it is overdue
  let isOverdue = false;
  if (diffDays < 0) {
    isOverdue = true;
  } else if (diffDays === 0 && timeStr) {
    const now = new Date();
    const [hours, minutes] = timeStr.split(':').map(Number);
    const targetDateTime = new Date();
    targetDateTime.setHours(hours, minutes, 0, 0);
    if (now.getTime() > targetDateTime.getTime()) {
      isOverdue = true;
    }
  }

  if (isOverdue) {
    label = 'Overdue';
    statusClass = 'overdue';
  } else if (diffDays === 0) {
    label = 'Today';
    statusClass = 'today';
  } else if (diffDays === 1) {
    label = 'Tomorrow';
    statusClass = 'tomorrow';
  } else {
    // Format date: e.g. Jun 25
    const options = { month: 'short', day: 'numeric' };
    const currentYear = new Date().getFullYear();
    const targetYear = targetDate.getFullYear();
    if (targetYear !== currentYear) {
      options.year = '2-digit';
    }
    label = targetDate.toLocaleDateString('en-US', options);
    statusClass = '';
  }
  
  // Append time if provided
  if (timeStr) {
    // Convert 24h to 12h format
    const [hourStr, minStr] = timeStr.split(':');
    const hours = parseInt(hourStr);
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    label += ` @ ${formattedHours}:${minStr} ${ampm}`;
  }
  
  return { label, statusClass };
}

// --- STATS & BADGES CALCULATIONS ---
function updateMetrics() {
  const tasks = state.tasks;
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  // Update sidebar overall progress card
  elements.overallProgressText.innerText = `${progressPercent}%`;
  elements.overallProgressFill.style.width = `${progressPercent}%`;
  elements.statCompletedCount.innerText = completed;
  elements.statPendingCount.innerText = pending;
  
  // Helper dates
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Count views badges
  const allCount = tasks.length;
  const todayCount = tasks.filter(t => !t.completed && t.dueDate === todayStr).length;
  const upcomingCount = tasks.filter(t => {
    if (t.completed || !t.dueDate) return false;
    return t.dueDate > todayStr;
  }).length;
  const importantCount = tasks.filter(t => !t.completed && t.priority === 'high').length;
  
  elements.badgeAll.innerText = allCount;
  elements.badgeToday.innerText = todayCount;
  elements.badgeUpcoming.innerText = upcomingCount;
  elements.badgeImportant.innerText = importantCount;
  
  // Update badges style
  elements.badgeToday.style.display = todayCount > 0 ? 'inline-block' : 'none';
  elements.badgeUpcoming.style.display = upcomingCount > 0 ? 'inline-block' : 'none';
  elements.badgeImportant.style.display = importantCount > 0 ? 'inline-block' : 'none';
  
  // Update count badge for custom lists
  state.lists.forEach(list => {
    const badgeEl = document.getElementById(`list-badge-${list.id}`);
    if (badgeEl) {
      const listCount = tasks.filter(t => t.listId === list.id && !t.completed).length;
      badgeEl.innerText = listCount;
      badgeEl.style.display = listCount > 0 ? 'inline-block' : 'none';
    }
  });
}

// --- RENDER DYNAMIC LISTS SIDEBAR ---
function renderLists() {
  elements.customListsContainer.innerHTML = '';
  
  state.lists.forEach(list => {
    const isSelected = state.currentViewId === list.id;
    const listEl = document.createElement('li');
    
    listEl.innerHTML = `
      <div class="custom-list-item ${isSelected ? 'active' : ''}" data-list-id="${list.id}">
        <div class="list-item-left">
          <i class="lucide-folder"></i>
          <span>${escapeHTML(list.name)}</span>
        </div>
        <div class="list-item-right">
          <span class="count-badge" id="list-badge-${list.id}">0</span>
          <button class="list-action-btn edit-list" title="Rename List" aria-label="Rename List">
            <i class="lucide-pencil"></i>
          </button>
          <button class="list-action-btn delete-list" title="Delete List" aria-label="Delete List">
            <i class="lucide-trash-2"></i>
          </button>
        </div>
      </div>
    `;
    
    // Add Click listeners
    const itemContent = listEl.querySelector('.custom-list-item');
    itemContent.addEventListener('click', (e) => {
      // Don't trigger list change if clicking edit/delete buttons
      if (e.target.closest('.list-action-btn')) return;
      selectView(list.id);
    });
    
    const editBtn = listEl.querySelector('.edit-list');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openListModal(list.id, list.name);
    });
    
    const deleteBtn = listEl.querySelector('.delete-list');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteList(list.id, list.name);
    });
    
    elements.customListsContainer.appendChild(listEl);
  });
  
  // Re-generate list dropdown options in task modal
  updateTaskModalListSelect();
}

// Update task select dropdown in the modal
function updateTaskModalListSelect() {
  elements.taskListSelect.innerHTML = '';
  state.lists.forEach(list => {
    const option = document.createElement('option');
    option.value = list.id;
    option.innerText = list.name;
    elements.taskListSelect.appendChild(option);
  });
}

// --- VIEW NAVIGATION ENGINE ---
function selectView(viewId) {
  state.currentViewId = viewId;
  
  // Reset active classes on views
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });
  
  // Check static navigation views
  if (viewId === 'all') elements.navAll.classList.add('active');
  else if (viewId === 'today') elements.navToday.classList.add('active');
  else if (viewId === 'upcoming') elements.navUpcoming.classList.add('active');
  else if (viewId === 'important') elements.navImportant.classList.add('active');
  
  // Update sidebar custom lists selection visual state
  renderLists();
  
  // Update header text based on view
  updateHeaderInfo();
  
  // Re-render tasks
  renderTasks();
  
  // Close mobile sidebar if open
  elements.sidebar.classList.remove('active');
}

function updateHeaderInfo() {
  const viewId = state.currentViewId;
  let title = 'All Tasks';
  let subtitle = 'Your productivity hub';
  
  if (viewId === 'all') {
    title = 'All Tasks';
    subtitle = 'Comprehensive list of your goals';
  } else if (viewId === 'today') {
    title = 'Today';
    subtitle = `Tasks scheduled for today (${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })})`;
  } else if (viewId === 'upcoming') {
    title = 'Upcoming';
    subtitle = 'Plan ahead for what lies ahead';
  } else if (viewId === 'important') {
    title = 'Important';
    subtitle = 'Crucial high priority tasks';
  } else {
    // Custom List
    const customList = state.lists.find(l => l.id === viewId);
    if (customList) {
      title = customList.name;
      subtitle = 'Organized folder tasks';
    }
  }
  
  elements.currentListTitle.innerText = title;
  elements.currentListSubtitle.innerText = subtitle;
}

// --- RENDER DYNAMIC TASKS LIST ---
function renderTasks() {
  let filteredTasks = [...state.tasks];
  const todayStr = new Date().toISOString().split('T')[0];
  
  // 1. Filter by Current View/Category
  const viewId = state.currentViewId;
  if (viewId === 'today') {
    filteredTasks = filteredTasks.filter(t => t.dueDate === todayStr);
  } else if (viewId === 'upcoming') {
    filteredTasks = filteredTasks.filter(t => t.dueDate && t.dueDate > todayStr);
  } else if (viewId === 'important') {
    filteredTasks = filteredTasks.filter(t => t.priority === 'high');
  } else if (viewId !== 'all') {
    // Custom list ID
    filteredTasks = filteredTasks.filter(t => t.listId === viewId);
  }
  
  // 2. Filter by Search Query
  if (state.searchQuery.trim() !== '') {
    const q = state.searchQuery.toLowerCase().trim();
    filteredTasks = filteredTasks.filter(t => 
      t.title.toLowerCase().includes(q) || 
      t.description.toLowerCase().includes(q)
    );
  }
  
  // 3. Filter by Tab Selector (All, Active, Completed)
  if (state.filter === 'active') {
    filteredTasks = filteredTasks.filter(t => !t.completed);
  } else if (state.filter === 'completed') {
    filteredTasks = filteredTasks.filter(t => t.completed);
  }
  
  // 4. Sort Tasks
  filteredTasks.sort((a, b) => {
    const [field, order] = state.sortBy.split('-');
    const multiplier = order === 'asc' ? 1 : -1;
    
    if (field === 'dueDate') {
      // Put empty dates at the end
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      
      const aVal = a.dueDate + ' ' + (a.dueTime || '23:59');
      const bVal = b.dueDate + ' ' + (b.dueTime || '23:59');
      return aVal.localeCompare(bVal) * multiplier;
    }
    
    if (field === 'priority') {
      const priorityMap = { low: 1, medium: 2, high: 3 };
      return (priorityMap[a.priority] - priorityMap[b.priority]) * multiplier;
    }
    
    if (field === 'createdAt') {
      return (a.createdAt - b.createdAt) * multiplier;
    }
    
    return 0;
  });
  
  // Clean container
  elements.tasksListContainer.innerHTML = '';
  
  if (filteredTasks.length === 0) {
    elements.emptyState.style.display = 'flex';
    elements.tasksListContainer.style.display = 'none';
  } else {
    elements.emptyState.style.display = 'none';
    elements.tasksListContainer.style.display = 'grid';
    
    filteredTasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `task-card ${task.completed ? 'completed' : ''}`;
      card.dataset.taskId = task.id;
      
      // Get associated list name
      const listObj = state.lists.find(l => l.id === task.listId);
      const listName = listObj ? listObj.name : 'Inbox';
      
      // Date label
      const dateInfo = getRelativeDateLabel(task.dueDate, task.dueTime);
      let dateBadgeHTML = '';
      
      if (dateInfo) {
        let clockIcon = 'calendar';
        if (dateInfo.statusClass === 'overdue') clockIcon = 'alert-triangle';
        else if (task.dueTime) clockIcon = 'clock';
        
        dateBadgeHTML = `
          <div class="badge-item badge-date ${dateInfo.statusClass}">
            <i data-lucide="${clockIcon}"></i>
            <span>${dateInfo.label}</span>
          </div>
        `;
      }
      
      card.innerHTML = `
        <div class="task-checkbox-container">
          <button class="task-checkbox-btn ${task.completed ? 'checked' : ''}" aria-label="Toggle Complete">
            <i data-lucide="check"></i>
          </button>
        </div>
        <div class="task-card-content">
          <div class="task-card-header">
            <h3 class="task-card-title">${escapeHTML(task.title)}</h3>
            <div class="task-actions">
              <button class="task-action-btn edit" title="Edit Task" aria-label="Edit Task">
                <i data-lucide="edit-3"></i>
              </button>
              <button class="task-action-btn delete" title="Delete Task" aria-label="Delete Task">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
          ${task.description ? `<p class="task-card-desc">${escapeHTML(task.description)}</p>` : ''}
          <div class="task-card-meta">
            <div class="badge-item badge-list">
              <i data-lucide="tag"></i>
              <span>${escapeHTML(listName)}</span>
            </div>
            <div class="badge-item badge-priority ${task.priority}">
              <i data-lucide="arrow-up-circle"></i>
              <span style="text-transform: capitalize;">${task.priority} Priority</span>
            </div>
            ${dateBadgeHTML}
          </div>
        </div>
      `;
      
      // Event Handlers for Task Card
      const checkboxBtn = card.querySelector('.task-checkbox-btn');
      checkboxBtn.addEventListener('click', () => toggleTaskCompletion(task.id));
      
      const editBtn = card.querySelector('.task-action-btn.edit');
      editBtn.addEventListener('click', () => openTaskModalForEdit(task));
      
      const deleteBtn = card.querySelector('.task-action-btn.delete');
      deleteBtn.addEventListener('click', () => deleteTask(task.id));
      
      elements.tasksListContainer.appendChild(card);
    });
  }
  
  // Render Lucide icons for new content
  lucide.createIcons();
  
  // Sync state values & metrics
  updateMetrics();
}

// --- TASK ACTIONS IMPLEMENTATION ---

function toggleTaskCompletion(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    saveState();
    
    // Animate completion
    const card = document.querySelector(`.task-card[data-task-id="${taskId}"]`);
    if (card) {
      if (task.completed) {
        card.classList.add('completed');
        card.querySelector('.task-checkbox-btn').classList.add('checked');
        showToast('Task marked as completed!', 'success');
      } else {
        card.classList.remove('completed');
        card.querySelector('.task-checkbox-btn').classList.remove('checked');
        showToast('Task marked as active', 'info');
      }
    }
    
    // Redraw tasks and stats dynamically
    setTimeout(() => {
      renderTasks();
    }, 400);
  }
}

function openTaskModalForAdd() {
  elements.taskEditId.value = '';
  elements.modalTitle.innerText = 'Add Task';
  elements.taskForm.reset();
  
  // Pre-fill active list if currently in a custom list
  if (state.lists.some(l => l.id === state.currentViewId)) {
    elements.taskListSelect.value = state.currentViewId;
  } else if (state.lists.length > 0) {
    elements.taskListSelect.value = state.lists[0].id;
  }
  
  // Focus on Title
  elements.taskModal.classList.add('active');
  setTimeout(() => elements.taskTitleInput.focus(), 150);
}

function openTaskModalForEdit(task) {
  elements.taskEditId.value = task.id;
  elements.modalTitle.innerText = 'Edit Task';
  
  elements.taskTitleInput.value = task.title;
  elements.taskDescInput.value = task.description;
  elements.taskListSelect.value = task.listId;
  elements.taskDueDateInput.value = task.dueDate;
  elements.taskDueTimeInput.value = task.dueTime;
  
  // Check proper radio priority button
  const priorityRadio = elements.taskForm.querySelector(`input[name="priority"][value="${task.priority}"]`);
  if (priorityRadio) priorityRadio.checked = true;
  
  elements.taskModal.classList.add('active');
  setTimeout(() => elements.taskTitleInput.focus(), 150);
}

function handleTaskFormSubmit(e) {
  e.preventDefault();
  
  const taskId = elements.taskEditId.value;
  const title = elements.taskTitleInput.value.trim();
  const description = elements.taskDescInput.value.trim();
  const listId = elements.taskListSelect.value;
  const dueDate = elements.taskDueDateInput.value;
  const dueTime = elements.taskDueTimeInput.value;
  const priority = elements.taskForm.querySelector('input[name="priority"]:checked').value;
  
  if (!title) return;
  
  if (taskId) {
    // Edit existing task
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      state.tasks[taskIndex] = {
        ...state.tasks[taskIndex],
        title,
        description,
        listId,
        dueDate,
        dueTime,
        priority
      };
      showToast('Task updated successfully', 'success');
    }
  } else {
    // Create new task
    const newTask = {
      id: 'task-' + Date.now(),
      listId,
      title,
      description,
      dueDate,
      dueTime,
      priority,
      completed: false,
      createdAt: Date.now()
    };
    state.tasks.push(newTask);
    showToast('New task added', 'success');
  }
  
  saveState();
  closeTaskModal();
  renderTasks();
}

function closeTaskModal() {
  elements.taskModal.classList.remove('active');
  elements.taskForm.reset();
}

function deleteTask(taskId) {
  const taskIndex = state.tasks.findIndex(t => t.id === taskId);
  if (taskIndex !== -1) {
    const taskTitle = state.tasks[taskIndex].title;
    state.tasks.splice(taskIndex, 1);
    saveState();
    renderTasks();
    showToast(`Deleted task: "${taskTitle}"`, 'danger');
  }
}

// --- LIST ACTIONS IMPLEMENTATION ---

function openListModal(listId = '', listName = '') {
  elements.listEditId.value = listId;
  if (listId) {
    elements.listModalTitle.innerText = 'Rename List';
    elements.listNameInput.value = listName;
    elements.listForm.querySelector('button[type="submit"]').innerText = 'Save';
  } else {
    elements.listModalTitle.innerText = 'Create List';
    elements.listNameInput.value = '';
    elements.listForm.querySelector('button[type="submit"]').innerText = 'Create';
  }
  
  elements.listModal.classList.add('active');
  setTimeout(() => elements.listNameInput.focus(), 150);
}

function handleListFormSubmit(e) {
  e.preventDefault();
  
  const listId = elements.listEditId.value;
  const name = elements.listNameInput.value.trim();
  
  if (!name) return;
  
  if (listId) {
    // Rename list
    const list = state.lists.find(l => l.id === listId);
    if (list) {
      list.name = name;
      showToast(`List renamed to "${name}"`, 'success');
    }
  } else {
    // Create list
    const newListId = 'list-' + Date.now();
    state.lists.push({ id: newListId, name });
    showToast(`Created list "${name}"`, 'success');
    
    // Auto redirect to new list
    state.currentViewId = newListId;
  }
  
  saveState();
  closeListModal();
  renderLists();
  selectView(state.currentViewId);
}

function closeListModal() {
  elements.listModal.classList.remove('active');
  elements.listForm.reset();
}

function deleteList(listId, listName) {
  if (confirm(`Are you sure you want to delete the list "${listName}"? All tasks inside this list will also be deleted.`)) {
    // Delete matching tasks
    state.tasks = state.tasks.filter(t => t.listId !== listId);
    // Delete list
    state.lists = state.lists.filter(l => l.id !== listId);
    
    // Redirect if deleting active list
    if (state.currentViewId === listId) {
      state.currentViewId = 'all';
    }
    
    saveState();
    showToast(`Deleted list "${listName}"`, 'danger');
    selectView(state.currentViewId);
  }
}

// --- SYSTEM SEARCH / FILTER / SORT ENGINE ---

function handleSearch(e) {
  state.searchQuery = e.target.value;
  elements.clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';
  renderTasks();
}

function clearSearch() {
  elements.searchInput.value = '';
  state.searchQuery = '';
  elements.clearSearchBtn.style.display = 'none';
  renderTasks();
  elements.searchInput.focus();
}

function handleFilterTabClick(tabEl) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  tabEl.classList.add('active');
  state.filter = tabEl.dataset.filter;
  renderTasks();
}

function handleSortChange(e) {
  state.sortBy = e.target.value;
  renderTasks();
}

// --- HELPER FUNCTION: HTML ESCAPING ---
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// --- SETUP EVENT LISTENERS ---
function setupEventListeners() {
  // Mobile Sidebar Toggle
  elements.menuBtn.addEventListener('click', () => {
    elements.sidebar.classList.add('active');
  });
  elements.closeSidebarBtn.addEventListener('click', () => {
    elements.sidebar.classList.remove('active');
  });
  
  // Modal Task Events
  elements.headerAddTaskBtn.addEventListener('click', openTaskModalForAdd);
  elements.emptyStateAddBtn.addEventListener('click', openTaskModalForAdd);
  elements.cancelTaskBtn.addEventListener('click', closeTaskModal);
  elements.closeModalBtn.addEventListener('click', closeTaskModal);
  elements.taskForm.addEventListener('submit', handleTaskFormSubmit);
  
  // Modal List Events
  elements.addListBtn.addEventListener('click', () => openListModal());
  elements.cancelListBtn.addEventListener('click', closeListModal);
  elements.closeListModalBtn.addEventListener('click', closeListModal);
  elements.listForm.addEventListener('submit', handleListFormSubmit);
  
  // Static navigation views click events
  elements.navAll.addEventListener('click', () => selectView('all'));
  elements.navToday.addEventListener('click', () => selectView('today'));
  elements.navUpcoming.addEventListener('click', () => selectView('upcoming'));
  elements.navImportant.addEventListener('click', () => selectView('important'));
  
  // Filter tabs clicking
  elements.filterAllTab.addEventListener('click', (e) => handleFilterTabClick(e.target));
  elements.filterActiveTab.addEventListener('click', (e) => handleFilterTabClick(e.target));
  elements.filterCompletedTab.addEventListener('click', (e) => handleFilterTabClick(e.target));
  
  // Sorting selection
  elements.sortSelect.addEventListener('change', handleSortChange);
  
  // Search engine
  elements.searchInput.addEventListener('input', handleSearch);
  elements.clearSearchBtn.addEventListener('click', clearSearch);
  
  // Close modals on clicking backdrop overlay
  elements.taskModal.addEventListener('click', (e) => {
    if (e.target === elements.taskModal) closeTaskModal();
  });
  elements.listModal.addEventListener('click', (e) => {
    if (e.target === elements.listModal) closeListModal();
  });
}

// --- INIT APP ---
document.addEventListener('DOMContentLoaded', () => {
  initAppState();
  setupEventListeners();
  
  // Render sidebar and initial tasks
  renderLists();
  selectView(state.currentViewId);
});
