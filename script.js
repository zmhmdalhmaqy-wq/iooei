// ============================================
// DOCTOR CODE - FRONTEND GLOBAL SCRIPT
// ============================================

const API_BASE = '';
let socket = null;
let currentUser = null;

// Helper: get cookie
function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

// Show toast notification
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast-notification ${type}`;
  toast.innerText = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.right = '20px';
  toast.style.padding = '12px 24px';
  toast.style.borderRadius = '12px';
  toast.style.backgroundColor = type === 'error' ? '#ff3366' : type === 'success' ? '#00cc66' : '#3399ff';
  toast.style.color = 'white';
  toast.style.zIndex = '9999';
  toast.style.fontWeight = 'bold';
  toast.style.boxShadow = '0 0 20px rgba(0,0,0,0.3)';
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Auth check
async function checkAuth() {
  try {
    const res = await fetch(`${API_BASE}/api/me`);
    if (res.ok) {
      currentUser = await res.json();
      return true;
    }
  } catch(e) {}
  return false;
}

// Logout
async function logout() {
  await fetch(`${API_BASE}/api/logout`, { method: 'POST' });
  window.location.href = '/login';
}

// Init socket connection (for console)
function initSocket(botId, onMessage) {
  const token = getCookie('accessToken');
  if (!token) return null;
  const sock = io(API_BASE || window.location.origin, {
    auth: { token }
  });
  sock.on('connect', () => {
    sock.emit('join_bot', botId);
  });
  sock.on('console_output', (data) => {
    if (onMessage) onMessage(data);
  });
  return sock;
}

// Format date
function formatDate(iso) {
  if (!iso) return 'N/A';
  return new Date(iso).toLocaleString();
}

// Load user data on dashboard
async function loadDashboard() {
  if (!await checkAuth()) {
    window.location.href = '/login';
    return;
  }
  document.getElementById('username-display').innerText = currentUser.username;
  document.getElementById('user-role').innerText = currentUser.role;
  document.getElementById('user-plan').innerText = currentUser.plan;
  document.getElementById('bots-count').innerText = currentUser.bots.length;
  const limit = currentUser.plan === 'free' ? 3 : '∞';
  document.getElementById('bots-limit').innerText = limit;
}

// Upload bot
async function uploadBot(formData) {
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData
  });
  if (res.ok) {
    showToast('Bot uploaded successfully!', 'success');
    setTimeout(() => window.location.href = '/bots', 1500);
  } else {
    const err = await res.json();
    showToast(err.error || 'Upload failed', 'error');
  }
}

// Fetch bots list
async function fetchBots() {
  const res = await fetch(`${API_BASE}/api/bots`);
  if (res.ok) return await res.json();
  return { bots: [] };
}

// Start bot
async function startBot(botId) {
  const res = await fetch(`${API_BASE}/api/bot/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId })
  });
  if (res.ok) {
    showToast('Bot started', 'success');
    setTimeout(() => location.reload(), 1000);
  } else {
    const err = await res.json();
    showToast(err.error, 'error');
  }
}

// Stop bot
async function stopBot(botId) {
  await fetch(`${API_BASE}/api/bot/stop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId })
  });
  showToast('Bot stopped', 'info');
  setTimeout(() => location.reload(), 1000);
}

// Restart bot
async function restartBot(botId) {
  await fetch(`${API_BASE}/api/bot/restart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId })
  });
  showToast('Restarting...', 'info');
  setTimeout(() => location.reload(), 2000);
}

// Delete bot
async function deleteBot(botId) {
  if (!confirm('Are you sure? This will delete all bot files.')) return;
  await fetch(`${API_BASE}/api/bot/delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId })
  });
  showToast('Bot deleted', 'success');
  setTimeout(() => location.reload(), 1000);
}

// Admin functions
async function fetchAdminUsers() {
  const res = await fetch(`${API_BASE}/api/admin/users`);
  if (res.ok) return await res.json();
  return { users: [] };
}

async function banUser(userId, hours = 0) {
  const res = await fetch(`${API_BASE}/api/admin/ban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, durationHours: hours })
  });
  if (res.ok) showToast('User banned', 'success');
  else showToast('Failed', 'error');
}

async function unbanUser(userId) {
  const res = await fetch(`${API_BASE}/api/admin/unban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  if (res.ok) showToast('User unbanned', 'success');
}

async function setRole(userId, role) {
  const res = await fetch(`${API_BASE}/api/admin/set-role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, role })
  });
  if (res.ok) showToast(`Role changed to ${role}`, 'success');
}

async function createUser(username, password, plan) {
  const res = await fetch(`${API_BASE}/api/admin/create-user`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, plan })
  });
  if (res.ok) showToast('User created', 'success');
  else showToast('Failed', 'error');
}

// Load admin logs
async function loadAdminLogs() {
  const res = await fetch(`${API_BASE}/api/admin/logs`);
  if (res.ok) {
    const data = await res.json();
    const container = document.getElementById('logs-container');
    if (container) {
      container.innerHTML = data.logs.map(log => `<div class="console-line system">[${new Date(log.timestamp).toLocaleString()}] ${log.username} - ${log.action} ${log.details}</div>`).join('');
    }
  }
}

// Auto refresh every 5 sec for admin
if (document.getElementById('admin-table-body')) {
  setInterval(() => {
    if (window.location.pathname.includes('admin')) location.reload();
  }, 10000);
}