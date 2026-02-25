// ============================================================
// Main App Controller — Routing, Tabs, Sheets, Timer
// ============================================================

import { initDB, exercises as exDB, settings as settingsDB } from './db.js';
import { EXERCISE_SEED } from './exercises.js';
import { initWorkoutTab, refreshWorkoutTab } from './workout.js';
import { initHistoryTab, refreshHistoryTab } from './history.js';
import { initCoachTab } from './coach.js';
import { initProgressTab, refreshProgressTab } from './progress.js';
import { initSettingsTab } from './settings.js';

// --- State ---
let currentTab = 'workout';
const tabInitialized = {};

// --- Timer (global, shared across tabs) ---
export const timer = {
  remaining: 0,
  total: 90,
  running: false,
  finished: false,
  _interval: null,

  start(seconds) {
    if (seconds != null) {
      this.total = seconds;
      this.remaining = seconds;
    } else if (this.remaining <= 0) {
      this.remaining = this.total;
    }
    this.finished = false;
    this.running = true;
    clearInterval(this._interval);
    this._interval = setInterval(() => this._tick(), 1000);
    updateTimerFloat();
  },

  pause() {
    this.running = false;
    clearInterval(this._interval);
    updateTimerFloat();
  },

  reset() {
    clearInterval(this._interval);
    this.remaining = this.total;
    this.running = false;
    this.finished = false;
    updateTimerFloat();
  },

  stop() {
    clearInterval(this._interval);
    this.remaining = 0;
    this.running = false;
    this.finished = false;
    updateTimerFloat();
  },

  _tick() {
    if (this.remaining <= 0) {
      this.running = false;
      this.finished = true;
      clearInterval(this._interval);
      updateTimerFloat();
      return;
    }
    this.remaining--;
    if (this.remaining <= 0) {
      this.running = false;
      this.finished = true;
      clearInterval(this._interval);
      // Vibrate if supported
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
    updateTimerFloat();
  },

  get formatted() {
    const m = Math.floor(this.remaining / 60);
    const s = this.remaining % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  },

  get isActive() {
    return this.running || this.remaining > 0;
  },
};

// --- Init ---

document.addEventListener('DOMContentLoaded', async () => {
  await initDB();
  await seedExercises();
  registerServiceWorker();
  setupTabBar();
  setupTimerFloat();
  setupSheetOverlay();
  await switchTab('workout');
});

async function seedExercises() {
  const count = await exDB.count();
  if (count === 0) {
    await exDB.addMany(EXERCISE_SEED);
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

// --- Tab Bar ---

function setupTabBar() {
  const tabBar = document.getElementById('tab-bar');
  tabBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-item');
    if (!btn) return;
    const tab = btn.dataset.tab;
    if (tab && tab !== currentTab) {
      switchTab(tab);
    }
  });
}

async function switchTab(tab) {
  // Update tab bar active state
  document.querySelectorAll('.tab-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // Update pane visibility
  document.querySelectorAll('.tab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `pane-${tab}`);
  });

  // Update nav title
  const titles = {
    workout: 'Workout',
    history: 'History',
    coach: 'AI Coach',
    progress: 'Progress',
    settings: 'Settings',
  };
  setNavTitle(titles[tab] || tab);
  setNavActions('');

  currentTab = tab;

  // Initialize tab if first visit
  if (!tabInitialized[tab]) {
    tabInitialized[tab] = true;
    const pane = document.getElementById(`pane-${tab}`);
    switch (tab) {
      case 'workout': await initWorkoutTab(pane); break;
      case 'history': await initHistoryTab(pane); break;
      case 'coach': await initCoachTab(pane); break;
      case 'progress': await initProgressTab(pane); break;
      case 'settings': await initSettingsTab(pane); break;
    }
  } else {
    // Refresh data on revisit
    switch (tab) {
      case 'workout': await refreshWorkoutTab(); break;
      case 'history': await refreshHistoryTab(); break;
      case 'progress': await refreshProgressTab(); break;
    }
  }
}

// --- Navigation Bar ---

export function setNavTitle(title) {
  document.getElementById('nav-title').textContent = title;
}

export function setNavActions(html) {
  document.getElementById('nav-actions').innerHTML = html;
}

export function setNavBack(label, callback) {
  const btn = document.getElementById('nav-back-btn');
  const lbl = document.getElementById('nav-back-label');
  if (callback) {
    btn.classList.remove('hidden');
    lbl.textContent = label || 'Back';
    btn.onclick = callback;
  } else {
    btn.classList.add('hidden');
    btn.onclick = null;
  }
}

// --- Sheet / Bottom Modal ---

let _sheetCloseCallback = null;

export function showSheet(contentHTML, onClose) {
  const overlay = document.getElementById('sheet-overlay');
  const sheet = document.getElementById('sheet');
  const content = document.getElementById('sheet-content');

  content.innerHTML = contentHTML;
  _sheetCloseCallback = onClose || null;

  // Show with animation
  overlay.classList.remove('hidden');
  sheet.classList.remove('hidden');
  requestAnimationFrame(() => {
    overlay.classList.add('visible');
    sheet.classList.add('visible');
  });
}

export function closeSheet() {
  const overlay = document.getElementById('sheet-overlay');
  const sheet = document.getElementById('sheet');

  overlay.classList.remove('visible');
  sheet.classList.remove('visible');

  setTimeout(() => {
    overlay.classList.add('hidden');
    sheet.classList.add('hidden');
    document.getElementById('sheet-content').innerHTML = '';
    if (_sheetCloseCallback) {
      _sheetCloseCallback();
      _sheetCloseCallback = null;
    }
  }, 350);
}

function setupSheetOverlay() {
  document.getElementById('sheet-overlay').addEventListener('click', closeSheet);
}

// --- Timer Floating Bar ---

function setupTimerFloat() {
  const bar = document.getElementById('timer-float');
  bar.addEventListener('click', () => {
    showTimerSheet();
  });
}

function updateTimerFloat() {
  const bar = document.getElementById('timer-float');
  const timeEl = document.getElementById('timer-float-time');

  if (timer.isActive || timer.finished) {
    bar.classList.remove('hidden');
    timeEl.textContent = timer.formatted;
    timeEl.classList.toggle('done', timer.finished);
  } else {
    bar.classList.add('hidden');
  }
}

export function showTimerSheet() {
  const circumference = 2 * Math.PI * 80;
  const progress = timer.total > 0 ? (timer.total - timer.remaining) / timer.total : 0;
  const offset = circumference - progress * circumference;

  const html = `
    <div class="sheet-nav">
      <button class="sheet-nav-btn" onclick="window._closeSheet()">Cancel</button>
      <span class="sheet-nav-title">Rest Timer</span>
      <button class="sheet-nav-btn" onclick="window._stopTimer()">Done</button>
    </div>
    <div class="timer-display">
      <div class="timer-ring">
        <svg viewBox="0 0 200 200">
          <circle class="timer-ring-bg" cx="100" cy="100" r="80"/>
          <circle class="timer-ring-progress ${timer.finished ? 'done' : ''}" cx="100" cy="100" r="80"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${offset}"
            id="timer-ring-arc"/>
        </svg>
        <div class="timer-ring-text">
          <span class="timer-ring-time" id="timer-sheet-time">${timer.formatted}</span>
          <span class="timer-ring-label" id="timer-sheet-label">${timer.finished ? 'Rest Complete' : timer.running ? 'Resting...' : ''}</span>
        </div>
      </div>
      <div class="timer-controls">
        <button class="timer-ctrl-btn" onclick="window._resetTimer()">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M1 4v6h6M23 20v-6h-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="timer-ctrl-btn timer-ctrl-play" id="timer-sheet-play" onclick="window._toggleTimer()">
          ${timer.running
            ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
            : '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
          }
        </button>
        <button class="timer-ctrl-btn" onclick="window._stopTimer()">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="timer-presets" id="timer-presets">
        ${[30, 60, 90, 120, 180, 300].map((s) => `
          <button class="timer-preset ${timer.total === s ? 'active' : ''}" onclick="window._setTimerPreset(${s})">
            ${s < 60 ? s + 's' : (s / 60) + 'm'}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  showSheet(html, () => {
    clearInterval(window._timerSheetInterval);
  });

  // Update sheet timer display periodically
  window._timerSheetInterval = setInterval(() => {
    const timeEl = document.getElementById('timer-sheet-time');
    const labelEl = document.getElementById('timer-sheet-label');
    const arc = document.getElementById('timer-ring-arc');
    if (!timeEl) { clearInterval(window._timerSheetInterval); return; }

    timeEl.textContent = timer.formatted;
    labelEl.textContent = timer.finished ? 'Rest Complete' : timer.running ? 'Resting...' : '';

    const p = timer.total > 0 ? (timer.total - timer.remaining) / timer.total : 0;
    arc.setAttribute('stroke-dashoffset', circumference - p * circumference);
    arc.classList.toggle('done', timer.finished);
  }, 250);
}

// Expose timer controls to inline onclick handlers
window._closeSheet = closeSheet;
window._toggleTimer = () => {
  if (timer.running) timer.pause();
  else timer.start();
  // Refresh play button
  const btn = document.getElementById('timer-sheet-play');
  if (btn) {
    btn.innerHTML = timer.running
      ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
      : '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  }
};
window._resetTimer = () => { timer.reset(); };
window._stopTimer = () => { timer.stop(); closeSheet(); };
window._setTimerPreset = (s) => { timer.start(s); };

// --- Utility: generate UUID ---

export function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  );
}

// --- Utility: date formatting ---

export function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const dayMs = 86400000;

  if (diff < dayMs && d.getDate() === now.getDate()) return 'Today';
  if (diff < 2 * dayMs) return 'Yesterday';
  if (diff < 7 * dayMs) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

export function formatDuration(startTime, endTime) {
  const start = new Date(startTime);
  const end = endTime ? new Date(endTime) : new Date();
  const minutes = Math.floor((end - start) / 60000);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function formatTimestamp(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// --- Settings helpers ---

export async function getSetting(key, fallback) {
  return settingsDB.get(key, fallback);
}

export async function setSetting(key, value) {
  return settingsDB.set(key, value);
}
