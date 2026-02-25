// ============================================================
// Settings Tab
// ============================================================

import { settings as settingsDB, sessions, entries, sets, exercises as exDB } from './db.js';
import { getSetting, setSetting } from './app.js';
import { EXERCISE_SEED } from './exercises.js';

let paneEl = null;

export async function initSettingsTab(pane) {
  paneEl = pane;
  await render();
}

async function render() {
  const apiKey = await getSetting('apiKey', '');
  const useMetric = await getSetting('useMetric', false);
  const restTimer = await getSetting('restTimer', 90);

  paneEl.innerHTML = `
    <div class="tab-pane-inner">

      <!-- API Key -->
      <p class="ios-section-header">Claude API</p>
      <div class="ios-card">
        <div class="ios-row" style="flex-direction:column;align-items:stretch;gap:8px;padding:14px 16px;">
          <label style="font-size:13px;color:var(--secondary-label);">Anthropic API Key</label>
          <input
            type="password"
            class="ios-input-inline"
            style="text-align:left;font-size:15px;"
            id="settings-api-key"
            placeholder="sk-ant-..."
            value="${escapeAttr(apiKey)}"
          />
          <p style="font-size:12px;color:var(--tertiary-label);line-height:1.4;">
            Your key is stored locally on this device and never sent anywhere except Anthropic's API.
          </p>
        </div>
      </div>

      <!-- Units -->
      <p class="ios-section-header">Units</p>
      <div class="ios-card">
        <div class="ios-row">
          <span class="ios-row-label">Use Metric (kg)</span>
          <label class="ios-toggle">
            <input type="checkbox" id="settings-metric" ${useMetric ? 'checked' : ''}>
            <span class="ios-toggle-track"></span>
            <span class="ios-toggle-thumb"></span>
          </label>
        </div>
      </div>

      <!-- Rest Timer -->
      <p class="ios-section-header">Default Rest Timer</p>
      <div class="ios-card">
        <div class="ios-row" style="flex-direction:column;align-items:stretch;gap:8px;padding:14px 16px;">
          <div class="flex-row gap-8">
            <span class="flex-1" style="font-size:15px;">Seconds</span>
            <span id="settings-rest-value" style="font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;">${restTimer}s</span>
          </div>
          <input
            type="range"
            id="settings-rest-timer"
            min="15"
            max="300"
            step="15"
            value="${restTimer}"
            style="width:100%;accent-color:var(--accent);"
          />
          <div class="flex-row" style="justify-content:space-between;">
            <span style="font-size:11px;color:var(--tertiary-label);">15s</span>
            <span style="font-size:11px;color:var(--tertiary-label);">5m</span>
          </div>
        </div>
      </div>

      <!-- Data Management -->
      <p class="ios-section-header">Data</p>
      <div class="ios-card">
        <div class="ios-row ios-row-tap" data-action="export">
          <span class="ios-row-label">Export All Data</span>
          <span class="ios-row-detail">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </span>
        </div>
        <div class="ios-row ios-row-tap" data-action="import">
          <span class="ios-row-label">Import Data</span>
          <span class="ios-row-detail">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </span>
        </div>
        <div class="ios-row ios-row-tap" data-action="reset-exercises">
          <span class="ios-row-label">Reset Exercise Library</span>
          <span class="ios-row-detail text-secondary" style="font-size:13px;">Restore defaults</span>
        </div>
      </div>

      <p class="ios-section-header">Danger Zone</p>
      <div class="ios-card">
        <div class="ios-row ios-row-tap" data-action="clear-history">
          <span class="ios-row-label text-red">Clear Workout History</span>
        </div>
        <div class="ios-row ios-row-tap" data-action="clear-all">
          <span class="ios-row-label text-red">Erase All Data</span>
        </div>
      </div>

      <div id="settings-status" style="padding:16px 0;"></div>

      <!-- About -->
      <p class="ios-section-header">About</p>
      <div class="ios-card">
        <div class="ios-row">
          <span class="ios-row-label">Version</span>
          <span class="ios-row-detail">1.0.0</span>
        </div>
        <div class="ios-row">
          <span class="ios-row-label">Storage</span>
          <span class="ios-row-detail" id="settings-storage">IndexedDB</span>
        </div>
      </div>

      <div style="height:40px;"></div>
    </div>
  `;

  attachListeners();
}

function attachListeners() {
  // API Key
  const apiKeyInput = document.getElementById('settings-api-key');
  apiKeyInput.addEventListener('change', async () => {
    await setSetting('apiKey', apiKeyInput.value.trim());
    showStatus('API key saved.', 'success');
  });

  // Metric toggle
  const metricToggle = document.getElementById('settings-metric');
  metricToggle.addEventListener('change', async () => {
    await setSetting('useMetric', metricToggle.checked);
    showStatus(metricToggle.checked ? 'Switched to metric (kg).' : 'Switched to imperial (lbs).', 'info');
  });

  // Rest timer slider
  const restSlider = document.getElementById('settings-rest-timer');
  const restValue = document.getElementById('settings-rest-value');
  restSlider.addEventListener('input', () => {
    restValue.textContent = restSlider.value + 's';
  });
  restSlider.addEventListener('change', async () => {
    await setSetting('restTimer', parseInt(restSlider.value));
    showStatus(`Default rest timer set to ${restSlider.value}s.`, 'info');
  });

  // Data actions via delegation
  paneEl.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-action]');
    if (!row) return;

    const action = row.dataset.action;

    switch (action) {
      case 'export':
        await exportData();
        break;
      case 'import':
        await importData();
        break;
      case 'reset-exercises':
        if (confirm('Reset exercise library to defaults? Custom exercises will be removed.')) {
          await resetExercises();
        }
        break;
      case 'clear-history':
        if (confirm('Delete all workout history? This cannot be undone.')) {
          await clearHistory();
        }
        break;
      case 'clear-all':
        if (confirm('Erase ALL data including settings and exercise library? This cannot be undone.')) {
          if (confirm('Are you sure? This is permanent.')) {
            await clearAll();
          }
        }
        break;
    }
  });
}

// --- Actions ---

async function exportData() {
  try {
    const allSessions = await sessions.getAll();
    const allEntries = [];
    const allSets = [];

    for (const session of allSessions) {
      const ent = await (await import('./db.js')).entries.getBySession(session.id);
      allEntries.push(...ent);
      for (const entry of ent) {
        const s = await (await import('./db.js')).sets.getByEntry(entry.id);
        allSets.push(...s);
      }
    }

    const allExercises = await exDB.getAll();

    const data = {
      version: 1,
      exportDate: new Date().toISOString(),
      sessions: allSessions,
      entries: allEntries,
      sets: allSets,
      exercises: allExercises.filter((e) => e.isCustom),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workout-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    showStatus('Data exported successfully.', 'success');
  } catch (err) {
    showStatus('Export failed: ' + err.message, 'error');
  }
}

async function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.version || !data.sessions) {
        throw new Error('Invalid export file format.');
      }

      // Import sessions
      for (const s of data.sessions) {
        await sessions.add(s);
      }
      // Import entries
      if (data.entries) {
        for (const ent of data.entries) {
          await entries.add(ent);
        }
      }
      // Import sets
      if (data.sets) {
        for (const s of data.sets) {
          await sets.add(s);
        }
      }
      // Import custom exercises
      if (data.exercises) {
        for (const ex of data.exercises) {
          await exDB.add(ex);
        }
      }

      showStatus(`Imported ${data.sessions.length} sessions.`, 'success');
    } catch (err) {
      showStatus('Import failed: ' + err.message, 'error');
    }
  };
  input.click();
}

async function resetExercises() {
  // Remove all, re-seed
  const all = await exDB.getAll();
  for (const ex of all) {
    await exDB.remove(ex.id);
  }
  await exDB.addMany(EXERCISE_SEED);
  showStatus('Exercise library reset to defaults.', 'success');
}

async function clearHistory() {
  const all = await sessions.getAll();
  for (const s of all) {
    if (s.isCompleted) {
      await sessions.remove(s.id);
    }
  }
  showStatus('Workout history cleared.', 'success');
}

async function clearAll() {
  const all = await sessions.getAll();
  for (const s of all) {
    await sessions.remove(s.id);
  }
  const allEx = await exDB.getAll();
  for (const ex of allEx) {
    await exDB.remove(ex.id);
  }
  await settingsDB.remove('apiKey');
  await settingsDB.remove('useMetric');
  await settingsDB.remove('restTimer');

  // Re-seed exercises
  await exDB.addMany(EXERCISE_SEED);
  showStatus('All data erased. Exercise library reset.', 'success');
  await render();
}

// --- Status banner ---

function showStatus(message, type = 'info') {
  const el = document.getElementById('settings-status');
  if (!el) return;
  el.innerHTML = `<div class="alert-banner ${type}">${escapeHTML(message)}</div>`;
  setTimeout(() => {
    if (el) el.innerHTML = '';
  }, 4000);
}

// --- Helpers ---

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
