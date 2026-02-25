// ============================================================
// History Tab — Completed Workout Sessions
// ============================================================

import { sessions, entries, sets, getAllCompletedFull } from './db.js';
import { formatDate, formatDuration, setNavTitle, setNavBack, setNavActions, getSetting } from './app.js';

let paneEl = null;
let cachedSessions = [];

// --- Public API ---

export async function initHistoryTab(pane) {
  paneEl = pane;
  pane.innerHTML = '<div class="tab-pane-inner" id="history-list"></div>';
  setupDelegation(pane);
  await loadSessions();
}

export async function refreshHistoryTab() {
  await loadSessions();
}

// --- Data Loading ---

async function loadSessions() {
  cachedSessions = await getAllCompletedFull();
  const useMetric = await getSetting('useMetric', false);
  renderList(cachedSessions, useMetric);
}

// --- List View ---

function renderList(sessionList, useMetric) {
  const container = document.getElementById('history-list');
  if (!container) return;

  // Restore nav to default history state
  setNavTitle('History');
  setNavBack(null, null);
  setNavActions('');

  if (sessionList.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        </div>
        <div class="empty-state-title">No Workouts Yet</div>
        <div class="empty-state-desc">
          Complete your first workout and it will appear here.
        </div>
      </div>
    `;
    return;
  }

  const unit = useMetric ? 'kg' : 'lbs';
  const grouped = groupByDate(sessionList);
  let html = '';

  for (const [label, items] of grouped) {
    html += `<div class="history-day-header">${label}</div>`;
    for (const session of items) {
      const duration = session.startTime
        ? formatDuration(session.startTime, session.endTime)
        : '--';
      const exerciseCount = session.entries ? session.entries.length : 0;
      const totalVolume = computeVolume(session);
      const volumeStr = totalVolume > 0
        ? `${formatVolume(totalVolume)} ${unit}`
        : '0 ' + unit;

      html += `
        <div class="history-card ios-card" data-session-id="${session.id}">
          <div class="history-card-title">${escapeHTML(session.name || 'Workout')}</div>
          <div class="history-card-meta">
            <span>${duration}</span>
            <span>${exerciseCount} exercise${exerciseCount !== 1 ? 's' : ''}</span>
            <span>${volumeStr}</span>
          </div>
        </div>
      `;
    }
  }

  container.innerHTML = html;
}

// --- Detail View ---

async function showDetail(sessionId) {
  const session = cachedSessions.find((s) => s.id === sessionId);
  if (!session) return;

  const useMetric = await getSetting('useMetric', false);
  const unit = useMetric ? 'kg' : 'lbs';
  const container = document.getElementById('history-list');
  if (!container) return;

  // Update nav
  setNavTitle(session.name || 'Workout');
  setNavBack('History', () => {
    renderListFromCache();
  });
  setNavActions('');

  // Build date / time / duration line
  const dateObj = new Date(session.date);
  const dateStr = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = session.startTime
    ? new Date(session.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : '';
  const duration = session.startTime
    ? formatDuration(session.startTime, session.endTime)
    : '--';

  let html = `
    <div class="ios-section-header">${dateStr}</div>
    <div class="history-card-meta" style="padding:0 16px 12px">
      ${timeStr ? `<span>${timeStr}</span>` : ''}
      <span>${duration}</span>
    </div>
  `;

  // Exercises
  if (session.entries && session.entries.length > 0) {
    html += '<div class="ios-section-header">Exercises</div>';

    for (const entry of session.entries) {
      html += `<div class="history-detail-exercise ios-card">`;
      html += `<div class="history-card-title">${escapeHTML(entry.exerciseName)}</div>`;

      if (entry.sets && entry.sets.length > 0) {
        const completedSets = entry.sets.filter((s) => s.isCompleted);
        for (const s of completedSets) {
          const setLine = formatSetLine(s, entry.isCardio, unit);
          html += `<div class="history-card-meta">${setLine}</div>`;
        }
        if (completedSets.length === 0) {
          html += `<div class="history-card-meta">No completed sets</div>`;
        }
      } else {
        html += `<div class="history-card-meta">No sets recorded</div>`;
      }

      html += `</div>`;
    }
  }

  // Notes
  if (session.notes) {
    html += `
      <div class="ios-section-header">Notes</div>
      <div class="ios-card" style="padding:12px 16px">
        <div>${escapeHTML(session.notes)}</div>
      </div>
    `;
  }

  container.innerHTML = html;
}

async function renderListFromCache() {
  const useMetric = await getSetting('useMetric', false);
  setNavBack(null, null);
  renderList(cachedSessions, useMetric);
}

// --- Event Delegation ---

function setupDelegation(pane) {
  pane.addEventListener('click', (e) => {
    const card = e.target.closest('.history-card[data-session-id]');
    if (card) {
      const sessionId = card.dataset.sessionId;
      showDetail(sessionId);
    }
  });
}

// --- Helpers ---

function groupByDate(sessionList) {
  const groups = new Map();

  for (const session of sessionList) {
    const label = formatDate(session.date);
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(session);
  }

  return groups;
}

function computeVolume(session) {
  let total = 0;
  if (!session.entries) return total;

  for (const entry of session.entries) {
    if (!entry.sets) continue;
    for (const s of entry.sets) {
      if (!s.isCompleted) continue;
      const weight = Number(s.weight) || 0;
      const reps = Number(s.reps) || 0;
      total += weight * reps;
    }
  }

  return total;
}

function formatVolume(vol) {
  if (vol >= 1000) {
    const k = vol / 1000;
    return k % 1 === 0 ? `${k.toFixed(0)}k` : `${k.toFixed(1)}k`;
  }
  return vol.toLocaleString();
}

function formatSetLine(set, isCardio, unit) {
  if (isCardio) {
    if (set.duration) {
      const mins = Math.floor(set.duration / 60);
      const secs = set.duration % 60;
      const timeStr = mins > 0
        ? `${mins}m ${secs > 0 ? secs + 's' : ''}`
        : `${secs}s`;
      return `Set ${set.setNumber}: ${timeStr}`;
    }
    return `Set ${set.setNumber}: completed`;
  }

  const weight = Number(set.weight) || 0;
  const reps = Number(set.reps) || 0;

  if (weight > 0 && reps > 0) {
    return `Set ${set.setNumber}: ${weight} ${unit} &times; ${reps}`;
  }
  if (weight > 0) {
    return `Set ${set.setNumber}: ${weight} ${unit}`;
  }
  if (reps > 0) {
    return `Set ${set.setNumber}: ${reps} reps`;
  }
  return `Set ${set.setNumber}: completed`;
}

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
