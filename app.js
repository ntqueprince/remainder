/* ============================================
   DIGESTIVE REMINDERS - OFFLINE (localStorage)
   Vanilla JavaScript (auth + tasks stored locally)
   Replace your previous app.js with this file.
   ============================================ */

/* CONFIG */
const CONFIG = {
  reminderCheckIntervalMs: 30000, // 30s; change if you want faster checks
  storageKeys: {
    profiles: 'dr_profiles',
    tasks: 'dr_tasks',
    session: 'dr_session' // stores { userId }
  },
  demoProfileEmail: 'demo@digestive.app',
  demoProfilePassword: 'Demo123456!'
};

/* GLOBAL STATE */
let currentUser = null; // { id, name, email, password } (password only local)
let allTasks = []; // in-memory, loaded from storage
let reminderInterval = null;

/* UTILITIES */

// Simple UUID v4 (for offline ids)
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(1))[0] & 15 : Math.floor(Math.random()*16);
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Read from localStorage, safe parse
function readStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('Storage read error', e);
    return null;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Get profiles map (email -> profile)
function getProfiles() {
  return readStorage(CONFIG.storageKeys.profiles) || [];
}
function saveProfiles(list) {
  writeStorage(CONFIG.storageKeys.profiles, list);
}

// Get tasks array
function getAllTasksFromStorage() {
  return readStorage(CONFIG.storageKeys.tasks) || [];
}
function saveAllTasksToStorage(tasks) {
  writeStorage(CONFIG.storageKeys.tasks, tasks);
}

// Session helpers
function saveSession(userId) {
  writeStorage(CONFIG.storageKeys.session, { userId });
}
function clearSession() {
  localStorage.removeItem(CONFIG.storageKeys.session);
}
function getSession() {
  return readStorage(CONFIG.storageKeys.session);
}

/* INITIALIZE ON DOM LOAD */
document.addEventListener('DOMContentLoaded', () => {
  initializeEventListeners();
  checkAuthStatus();
  updateDateTime();
  setInterval(updateDateTime, 1000);
});

/* EVENT BINDERS */
function initializeEventListeners() {
  // Auth tab switching if tabs exist
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', e => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
      const el = document.getElementById(`${target}Form`);
      if (el) el.classList.add('active');
    });
  });

  // Buttons (if present)
  const loginBtn = document.getElementById('loginBtn');
  if (loginBtn) loginBtn.addEventListener('click', handleLogin);

  const signupBtn = document.getElementById('signupBtn');
  if (signupBtn) signupBtn.addEventListener('click', handleSignup);

  const forgotBtn = document.getElementById('forgotBtn');
  if (forgotBtn) forgotBtn.addEventListener('click', handleForgotPassword);

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

  const fabAdd = document.getElementById('fabAddTask');
  if (fabAdd) fabAdd.addEventListener('click', () => openTaskModal());

  // Task modal controls (only if exist)
  const saveTaskBtn = document.getElementById('saveTaskBtn');
  if (saveTaskBtn) saveTaskBtn.addEventListener('click', saveTask);

  const closeTaskModalBtn = document.getElementById('closeTaskModal');
  if (closeTaskModalBtn) closeTaskModalBtn.addEventListener('click', closeTaskModal);

  const cancelTaskModalBtn = document.getElementById('cancelTaskModal');
  if (cancelTaskModalBtn) cancelTaskModalBtn.addEventListener('click', closeTaskModal);

  // Optional devMode button (if index.html contains it)
  const devModeBtn = document.getElementById('devModeBtn');
  if (devModeBtn) devModeBtn.addEventListener('click', insertDemoTasks);

  // Keyboard support for Enter on login fields
  ['loginEmail', 'loginPassword', 'signupEmail', 'signupPassword', 'signupName'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        if (id.startsWith('login')) handleLogin();
        else if (id.startsWith('signup')) handleSignup();
      }
    });
  });
}

/* AUTH (local) */

function checkAuthStatus() {
  const session = getSession();
  if (session && session.userId) {
    const profiles = getProfiles();
    const user = profiles.find(p => p.id === session.userId);
    if (user) {
      currentUser = user;
      showDashboard();
      loadTasksForCurrentUser();
      startReminderChecker();
      return;
    }
  }
  // No session -> show auth
  showAuth();
}

async function handleLogin() {
  const emailEl = document.getElementById('loginEmail');
  const pwEl = document.getElementById('loginPassword');
  const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
  const password = pwEl ? pwEl.value : '';

  if (!email || !password) {
    showToast('Please enter email and password', 'warning');
    return;
  }

  const profiles = getProfiles();
  const user = profiles.find(p => p.email.toLowerCase() === email && p.password === password);
  if (!user) {
    showToast('Invalid credentials (offline). Try signing up or use demo account.', 'error');
    return;
  }

  currentUser = user;
  saveSession(user.id);
  showToast(`Welcome back, ${user.name}!`, 'success');
  showDashboard();
  await loadTasksForCurrentUser();
  startReminderChecker();
}

async function handleSignup() {
  const nameEl = document.getElementById('signupName');
  const emailEl = document.getElementById('signupEmail');
  const pwEl = document.getElementById('signupPassword');

  const name = nameEl ? nameEl.value.trim() : '';
  const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
  const password = pwEl ? pwEl.value : '';

  if (!name || !email || !password) {
    showToast('Please fill all fields to sign up', 'warning');
    return;
  }
  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'warning');
    return;
  }

  const profiles = getProfiles();
  if (profiles.some(p => p.email.toLowerCase() === email)) {
    showToast('Email already registered (offline). Try logging in.', 'error');
    return;
  }

  const id = uuidv4();
  const profile = { id, name, email, password, created_at: new Date().toISOString() };
  profiles.push(profile);
  saveProfiles(profiles);

  currentUser = profile;
  saveSession(id);

  showToast('Account created! Welcome 🌿', 'success');
  showDashboard();
  await loadTasksForCurrentUser();
  startReminderChecker();
}

async function handleForgotPassword() {
  // Offline mode: simply show a helpful message
  const forgotEl = document.getElementById('forgotEmail');
  const email = forgotEl ? forgotEl.value.trim().toLowerCase() : '';
  if (!email) {
    showToast('Enter your email to reset password (offline)', 'warning');
    return;
  }

  const profiles = getProfiles();
  const user = profiles.find(p => p.email.toLowerCase() === email);
  if (!user) {
    showToast('Email not found locally', 'error');
    return;
  }

  showToast(`This is offline mode — password is stored locally. Your password: "${user.password}" (keep it safe)`, 'info');
}

/* LOGOUT */
function handleLogout() {
  clearSession();
  currentUser = null;
  allTasks = [];
  stopReminderChecker();
  showToast('Logged out', 'success');
  showAuth();
}

/* UI: Auth / Dashboard switching */
function showAuth() {
  const authContainer = document.getElementById('authContainer');
  const dashboardContainer = document.getElementById('dashboardContainer');
  if (authContainer) authContainer.classList.remove('hidden');
  if (dashboardContainer) dashboardContainer.classList.add('hidden');
}

function showDashboard() {
  const authContainer = document.getElementById('authContainer');
  const dashboardContainer = document.getElementById('dashboardContainer');
  if (authContainer) authContainer.classList.add('hidden');
  if (dashboardContainer) dashboardContainer.classList.remove('hidden');

  // Update welcome text
  const welcomeEl = document.getElementById('welcomeUser');
  if (welcomeEl && currentUser) welcomeEl.textContent = `Welcome, ${currentUser.name}`;

  // Ensure dev button visible if present
  const devBtn = document.getElementById('devModeBtn');
  if (devBtn) devBtn.classList.remove('hidden');
}

/* TASKS - storage and rendering */

/**
 * Load tasks for current user from localStorage into allTasks
 */
async function loadTasksForCurrentUser() {
  if (!currentUser) return;
  const tasks = getAllTasksFromStorage();
  allTasks = tasks.filter(t => t.user_id === currentUser.id);
  renderTasks();
}

/**
 * Save a task (create or update) for current user
 */
async function saveTaskToStorage(task) {
  const all = getAllTasksFromStorage();
  const existingIndex = all.findIndex(t => t.id === task.id);
  if (existingIndex >= 0) {
    all[existingIndex] = task;
  } else {
    all.push(task);
  }
  saveAllTasksToStorage(all);
  await loadTasksForCurrentUser();
}

/**
 * Delete a task by id
 */
async function deleteTaskFromStorage(taskId) {
  let all = getAllTasksFromStorage();
  all = all.filter(t => t.id !== taskId);
  saveAllTasksToStorage(all);
  await loadTasksForCurrentUser();
}

/* RENDERING */

/**
 * Render tasks: categorize into pending (past & not done), upcoming (future), done
 */
function renderTasks() {
  const now = new Date();

  const pending = [];
  const upcoming = [];
  const done = [];

  allTasks.forEach(task => {
    const t = new Date(task.task_time);
    if (task.status === 'done') done.push(task);
    else if (t < now) pending.push(task);
    else upcoming.push(task);
  });

  // main task: first pending or first upcoming
  const mainCandidate = pending[0] || upcoming[0] || null;
  renderMainTask(mainCandidate);

  // Render lists
  renderTaskList('pendingTasksList', pending);
  renderTaskList('upcomingTasksList', upcoming);
  renderTaskList('doneTasksList', done);
}

function renderMainTask(task) {
  const emptyState = document.getElementById('emptyMainTask');
  const content = document.getElementById('mainTaskContent');

  if (!task) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (content) content.classList.add('hidden');
    return;
  }
  if (emptyState) emptyState.classList.add('hidden');
  if (content) content.classList.remove('hidden');

  const taskTimeEl = document.getElementById('mainTaskTime');
  const taskTitleEl = document.getElementById('mainTaskTitle');
  const taskNotesEl = document.getElementById('mainTaskNotes');

  if (taskTimeEl) taskTimeEl.textContent = formatTimeForDisplay(new Date(task.task_time));
  if (taskTitleEl) taskTitleEl.textContent = task.title;
  if (taskNotesEl) taskNotesEl.textContent = task.notes || 'No additional notes';
}

function renderTaskList(listId, tasks) {
  const container = document.getElementById(listId);
  if (!container) return;

  if (tasks.length === 0) {
    container.innerHTML = '<div class="empty-state-small">No tasks in this category</div>';
    return;
  }

  container.innerHTML = tasks.map(t => createTaskItemHTML(t)).join('');

  // Add event listeners for new DOM nodes
  container.querySelectorAll('.task-item').forEach(item => {
    const id = item.dataset.taskId;
    // clicking whole item toggles done (except clicking edit btn)
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('btn-edit-task')) return;
      toggleTaskDone(id);
    });
    // edit button
    const editBtn = item.querySelector('.btn-edit-task');
    if (editBtn) {
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const task = allTasks.find(x => x.id === id);
        if (task) openTaskModal(task);
      });
    }
    // delete button (if added)
    const delBtn = item.querySelector('.btn-delete-task');
    if (delBtn) {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm('Delete this task?')) deleteTaskFromStorage(id);
      });
    }
  });
}

function createTaskItemHTML(task) {
  const taskTime = new Date(task.task_time);
  const formatted = formatDateTimeFull(taskTime);
  const statusClass = task.status === 'done' ? 'done' : (new Date(task.task_time) < new Date() ? 'pending' : 'upcoming');

  return `
    <div class="task-item ${statusClass}" data-task-id="${task.id}">
      <div class="task-item-content">
        <div class="task-item-title">
          <span class="status-dot ${statusClass}"></span>
          ${escapeHtml(task.title)}
        </div>
        <div class="task-item-time">${formatted}</div>
      </div>
      <div class="task-item-actions">
        <button class="btn-icon btn-edit-task" title="Edit task">✏️</button>
      </div>
    </div>
  `;
}

/* SAFE HTML ESCAPE */
function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* TASK MODAL HANDLING */

let editingTaskId = null;

function openTaskModal(task = null) {
  const modal = document.getElementById('taskModal');
  if (!modal) {
    alert('Task modal not found in HTML.'); // fallback
    return;
  }
  const titleEl = document.getElementById('taskModalTitle');
  if (task) {
    editingTaskId = task.id;
    if (titleEl) titleEl.textContent = 'Edit Task';
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskNotes').value = task.notes || '';
    const dt = new Date(task.task_time);
    document.getElementById('taskDate').value = formatDateInput(dt);
    document.getElementById('taskTime').value = formatTimeInput(dt);
    // compute offset
    const rem = task.reminder_time ? new Date(task.reminder_time) : new Date(task.task_time);
    const offsetMinutes = Math.round((new Date(task.task_time) - rem) / (1000*60));
    document.getElementById('reminderOffset').value = String(offsetMinutes >= 0 ? offsetMinutes : 0);
    document.getElementById('taskStatus').value = task.status;
  } else {
    editingTaskId = null;
    if (titleEl) titleEl.textContent = 'Create New Task';
    // defaults: next hour
    const now = new Date();
    now.setHours(now.getHours() + 1);
    now.setMinutes(0);
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskNotes').value = '';
    document.getElementById('taskDate').value = formatDateInput(now);
    document.getElementById('taskTime').value = formatTimeInput(now);
    document.getElementById('reminderOffset').value = '10';
    if (document.getElementById('taskStatus')) document.getElementById('taskStatus').value = 'pending';
  }
  modal.classList.remove('hidden');
  setTimeout(() => {
    const ttl = document.getElementById('taskTitle');
    if (ttl) ttl.focus();
  }, 150);
}

function closeTaskModal() {
  const modal = document.getElementById('taskModal');
  if (modal) modal.classList.add('hidden');
  editingTaskId = null;
}

async function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const notes = document.getElementById('taskNotes').value.trim();
  const date = document.getElementById('taskDate').value;
  const time = document.getElementById('taskTime').value;
  const offset = parseInt(document.getElementById('reminderOffset').value || '0', 10) || 0;
  const status = document.getElementById('taskStatus') ? document.getElementById('taskStatus').value : 'pending';

  if (!title || !date || !time) {
    showToast('Please fill title, date and time', 'warning');
    return;
  }
  if (!currentUser) {
    showToast('Not signed in', 'error');
    return;
  }

  const taskDateTime = new Date(`${date}T${time}`);
  if (isNaN(taskDateTime.getTime())) {
    showToast('Invalid date/time', 'error');
    return;
  }
  // compute reminder_time
  const reminderTime = new Date(taskDateTime.getTime() - (offset * 60000));

  const taskObj = {
    id: editingTaskId || uuidv4(),
    user_id: currentUser.id,
    title,
    notes,
    task_time: taskDateTime.toISOString(),
    reminder_time: reminderTime.toISOString(),
    status,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  await saveTaskToStorage(taskObj);
  closeTaskModal();
  showToast(editingTaskId ? 'Task updated' : 'Task created', 'success');
}

/* ACTIONS (mark done, toggle) */

async function toggleTaskDone(taskId) {
  const task = allTasks.find(t => t.id === taskId);
  if (!task) return;
  const newStatus = task.status === 'done' ? 'pending' : 'done';
  task.status = newStatus;
  task.updated_at = new Date().toISOString();
  await saveTaskToStorage(task);
}

async function markMainTaskDone() {
  // find main task
  const pending = allTasks.filter(t => t.status !== 'done').sort((a,b) => new Date(a.task_time) - new Date(b.task_time));
  const main = pending[0];
  if (!main) {
    showToast('No current task', 'info');
    return;
  }
  main.status = 'done';
  main.updated_at = new Date().toISOString();
  await saveTaskToStorage(main);
}

/* REMINDER CHECKER */

/**
 * Start periodic reminder checker
 */
function startReminderChecker() {
  stopReminderChecker();
  checkReminders(); // run immediately
  reminderInterval = setInterval(checkReminders, CONFIG.reminderCheckIntervalMs);
}

/**
 * Stop reminder checks
 */
function stopReminderChecker() {
  if (reminderInterval) {
    clearInterval(reminderInterval);
    reminderInterval = null;
  }
}

/**
 * Check reminders and show popup(s)
 */
function checkReminders() {
  if (!currentUser) return;
  // load fresh tasks (in case other changes happened)
  const tasks = getAllTasksFromStorage().filter(t => t.user_id === currentUser.id);
  allTasks = tasks; // sync memory
  // find reminders due (reminder_time <= now) and status not done, where we haven't shown recently
  const now = new Date();
  const due = tasks.filter(t => t.status !== 'done' && new Date(t.reminder_time) <= now);
  if (due.length > 0) {
    // show popup
    showReminderPopup(due);
  }
  renderTasks();
}

/* REMINDER POPUP (dynamically built) */

let activeReminderPopup = null;
function showReminderPopup(tasks) {
  // if a popup already exists, don't spawn another; instead update
  if (activeReminderPopup) {
    updateReminderPopup(tasks);
    return;
  }
  // Build modal
  const modal = document.createElement('div');
  modal.id = 'dr_reminder_popup';
  modal.className = 'modal';
  modal.style.zIndex = 2000;

  const card = document.createElement('div');
  card.className = 'modal-content';
  card.style.maxWidth = '720px';
  card.style.width = '95%';
  card.innerHTML = `
    <div class="modal-header">
      <h2>Reminder${tasks.length>1 ? 's' : ''}</h2>
      <button class="modal-close" id="dr_reminder_close" aria-label="Close">&times;</button>
    </div>
    <div class="modal-body" id="dr_reminder_body" style="max-height:400px; overflow:auto; padding: 1rem;">
      ${tasks.map(t => `
        <div style="padding:.5rem 0; border-bottom:1px solid #eee;">
          <h3 style="margin:.25rem 0">${escapeHtml(t.title)}</h3>
          <div style="font-size:.9rem;color:#666">${formatDateTimeFull(new Date(t.task_time))}</div>
          <p style="margin:.5rem 0;color:#444">${escapeHtml(t.notes || '')}</p>
          <div style="display:flex;gap:.5rem;margin-top:.25rem;">
            <button class="btn-done dr_mark_done" data-id="${t.id}">Mark Done</button>
            <button class="btn-snooze dr_snooze_10" data-id="${t.id}" data-min="10">Snooze 10m</button>
            <button class="btn-snooze dr_snooze_30" data-id="${t.id}" data-min="30">Snooze 30m</button>
            <button class="btn-snooze dr_snooze_60" data-id="${t.id}" data-min="60">Snooze 60m</button>
          </div>
        </div>
      `).join('')}
    </div>
    <div style="padding: .75rem; text-align:right;">
      <button class="btn-secondary" id="dr_dismiss_all">Dismiss</button>
    </div>
  `;
  modal.appendChild(card);
  document.body.appendChild(modal);
  activeReminderPopup = modal;

  // focus trap & keyboard
  document.getElementById('dr_reminder_close').addEventListener('click', () => closeReminderPopup());
  document.getElementById('dr_dismiss_all').addEventListener('click', () => closeReminderPopup());

  // buttons inside
  modal.querySelectorAll('.dr_mark_done').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      await markTaskDoneById(id);
      // remove that task's block visually & refresh
      loadTasksForCurrentUser();
      closeReminderPopup();
    });
  });
  modal.querySelectorAll('.dr_snooze_10, .dr_snooze_30, .dr_snooze_60').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      const minutes = parseInt(e.target.dataset.min, 10) || 10;
      await snoozeTaskById(id, minutes);
      loadTasksForCurrentUser();
      closeReminderPopup();
    });
  });

  // play gentle sound if available (simple beep)
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 520;
    g.gain.value = 0.02;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, 300);
  } catch (e) {
    // ignore audio errors
  }

  // vibrate if mobile
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);

  // make modal dismissible by Escape
  setTimeout(() => {
    document.addEventListener('keydown', handleEscForReminder);
  }, 10);
}

function updateReminderPopup(tasks) {
  const modal = activeReminderPopup;
  if (!modal) return;
  const body = modal.querySelector('#dr_reminder_body');
  if (!body) return;
  body.innerHTML = tasks.map(t => `
    <div style="padding:.5rem 0; border-bottom:1px solid #eee;">
      <h3 style="margin:.25rem 0">${escapeHtml(t.title)}</h3>
      <div style="font-size:.9rem;color:#666">${formatDateTimeFull(new Date(t.task_time))}</div>
      <p style="margin:.5rem 0;color:#444">${escapeHtml(t.notes || '')}</p>
      <div style="display:flex;gap:.5rem;margin-top:.25rem;">
        <button class="btn-done dr_mark_done" data-id="${t.id}">Mark Done</button>
        <button class="btn-snooze dr_snooze_10" data-id="${t.id}" data-min="10">Snooze 10m</button>
        <button class="btn-snooze dr_snooze_30" data-id="${t.id}" data-min="30">Snooze 30m</button>
        <button class="btn-snooze dr_snooze_60" data-id="${t.id}" data-min="60">Snooze 60m</button>
      </div>
    </div>
  `).join('');
  // rebind buttons (quick and dirty)
  modal.querySelectorAll('.dr_mark_done').forEach(btn => {
    btn.onclick = async (e) => {
      const id = e.target.dataset.id;
      await markTaskDoneById(id);
      loadTasksForCurrentUser();
      closeReminderPopup();
    };
  });
  modal.querySelectorAll('.dr_snooze_10, .dr_snooze_30, .dr_snooze_60').forEach(btn => {
    btn.onclick = async (e) => {
      const id = e.target.dataset.id;
      const minutes = parseInt(e.target.dataset.min, 10) || 10;
      await snoozeTaskById(id, minutes);
      loadTasksForCurrentUser();
      closeReminderPopup();
    };
  });
}

function handleEscForReminder(e) {
  if (e.key === 'Escape') closeReminderPopup();
}

function closeReminderPopup() {
  if (!activeReminderPopup) return;
  document.removeEventListener('keydown', handleEscForReminder);
  activeReminderPopup.remove();
  activeReminderPopup = null;
}

/* helper actions used from popup */
async function markTaskDoneById(id) {
  const all = getAllTasksFromStorage();
  const t = all.find(x => x.id === id);
  if (!t) return;
  t.status = 'done';
  t.updated_at = new Date().toISOString();
  saveAllTasksToStorage(all);
}
async function snoozeTaskById(id, minutes) {
  const all = getAllTasksFromStorage();
  const t = all.find(x => x.id === id);
  if (!t) return;
  const newTaskTime = new Date(t.task_time);
  newTaskTime.setMinutes(newTaskTime.getMinutes() + minutes);
  const newReminderTime = new Date(t.reminder_time);
  newReminderTime.setMinutes(newReminderTime.getMinutes() + minutes);
  t.task_time = newTaskTime.toISOString();
  t.reminder_time = newReminderTime.toISOString();
  t.status = 'upcoming';
  t.updated_at = new Date().toISOString();
  saveAllTasksToStorage(all);
}

/* TIME & FORMATTING HELPERS */

function updateDateTime() {
  const el = document.getElementById('currentDateTime');
  if (!el) return;
  const d = new Date();
  const opts = { weekday: 'short', day: '2-digit', month: 'short' };
  el.textContent = `${d.toLocaleDateString(undefined, opts)} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function formatTimeForDisplay(date) {
  try {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return date.toISOString();
  }
}

function formatDateTimeFull(date) {
  try {
    const opts = { weekday: 'short', day: '2-digit', month: 'short' };
    return `${date.toLocaleDateString(undefined, opts)} • ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } catch (e) {
    return date.toISOString();
  }
}

function formatDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function formatTimeInput(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/* TOAST (simple) */
function showToast(message, type = 'info') {
  // Create a tiny toast at top-right
  const existing = document.getElementById('dr_toast_container');
  let container = existing;
  if (!container) {
    container = document.createElement('div');
    container.id = 'dr_toast_container';
    container.style.position = 'fixed';
    container.style.top = '18px';
    container.style.right = '18px';
    container.style.zIndex = 3000;
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `dr_toast dr_toast_${type}`;
  toast.textContent = message;
  toast.style.marginTop = '8px';
  toast.style.padding = '10px 14px';
  toast.style.borderRadius = '8px';
  toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
  toast.style.background = (type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : type === 'warning' ? '#ecc94b' : '#2b6cb0');
  toast.style.color = 'white';
  toast.style.fontWeight = '600';
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

/* DEMO TOOLS */
function insertDemoTasks() {
  if (!currentUser) {
    showToast('Please sign up / login to enable demo tasks', 'warning');
    return;
  }
  const now = new Date();
  const t1 = new Date(now.getTime() - 60*60*1000); // 1h ago -> pending
  const t2 = new Date(now.getTime() + 60*60*1000); // 1h later -> upcoming
  const t3 = new Date(now.getTime() + 2*60*60*1000); // 2h later -> upcoming
  const demoTasks = [
    {
      id: uuidv4(), user_id: currentUser.id,
      title: 'Drink warm water + ajwain + honey (morning)',
      notes: 'Gently sip after waking up.',
      task_time: t2.toISOString(),
      reminder_time: new Date(t2.getTime() - 10*60000).toISOString(),
      status: 'upcoming', created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    },
    {
      id: uuidv4(), user_id: currentUser.id,
      title: 'Take digestive enzyme with breakfast',
      notes: 'Take with food.',
      task_time: t3.toISOString(),
      reminder_time: new Date(t3.getTime() - 10*60000).toISOString(),
      status: 'upcoming', created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    },
    {
      id: uuidv4(), user_id: currentUser.id,
      title: 'Ginger tea after lunch',
      notes: '',
      task_time: t1.toISOString(),
      reminder_time: new Date(t1.getTime() - 10*60000).toISOString(),
      status: 'pending', created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }
  ];
  const all = getAllTasksFromStorage();
  all.push(...demoTasks);
  saveAllTasksToStorage(all);
  loadTasksForCurrentUser();
  showToast('Inserted demo tasks', 'success');
}

/* small helpers */
function markAllReadyAfterLogin() {
  // show welcome
  const welcomeEl = document.getElementById('welcomeUser');
  if (welcomeEl && currentUser) welcomeEl.textContent = `Welcome, ${currentUser.name}`;
}

/* helper: ensure a demo account exists (optional) */
(function ensureDemoProfileExists() {
  const profiles = getProfiles();
  if (!profiles.some(p => p.email === CONFIG.demoProfileEmail)) {
    const id = uuidv4();
    profiles.push({
      id,
      name: 'Demo User',
      email: CONFIG.demoProfileEmail,
      password: CONFIG.demoProfilePassword,
      created_at: new Date().toISOString()
    });
    saveProfiles(profiles);
  }
})();

