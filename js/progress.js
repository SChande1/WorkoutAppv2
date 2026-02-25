// ============================================================
// Progress Tab — Charts, Stats, Progressive Overload Suggestions
// ============================================================

import { getAllCompletedFull } from './db.js';
import { getSetting } from './app.js';

// --- Module state ---

let paneEl = null;
let cachedSessions = [];
let selectedExercise = null;
let useMetric = false;

// --- Muscle group classification for weight increments ---

const LOWER_BODY_GROUPS = ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'];
const UPPER_BODY_GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'];

// ============================================================
// Public API
// ============================================================

export async function initProgressTab(pane) {
  paneEl = pane;
  pane.innerHTML = '<div class="tab-pane-inner" id="progress-inner"></div>';
  await loadAndRender();
}

export async function refreshProgressTab() {
  await loadAndRender();
}

// ============================================================
// Data Loading & Rendering Pipeline
// ============================================================

async function loadAndRender() {
  cachedSessions = await getAllCompletedFull();
  useMetric = await getSetting('useMetric', false);

  const exerciseNames = extractExerciseNames(cachedSessions);

  if (exerciseNames.length === 0) {
    renderEmptyState();
    return;
  }

  // Preserve selection if still valid, otherwise default to first
  if (!selectedExercise || !exerciseNames.includes(selectedExercise)) {
    selectedExercise = exerciseNames[0];
  }

  renderProgressView(exerciseNames);
}

function extractExerciseNames(sessionList) {
  const nameSet = new Set();
  for (const session of sessionList) {
    if (!session.entries) continue;
    for (const entry of session.entries) {
      if (entry.exerciseName) {
        nameSet.add(entry.exerciseName);
      }
    }
  }
  const names = Array.from(nameSet);
  names.sort((a, b) => a.localeCompare(b));
  return names;
}

// ============================================================
// Empty State
// ============================================================

function renderEmptyState() {
  const container = document.getElementById('progress-inner');
  if (!container) return;

  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
        </svg>
      </div>
      <div class="empty-state-title">No Progress Data</div>
      <div class="empty-state-desc">
        Complete some workouts to see your progress here.
      </div>
    </div>
  `;
}

// ============================================================
// Main Progress View
// ============================================================

function renderProgressView(exerciseNames) {
  const container = document.getElementById('progress-inner');
  if (!container) return;

  const data = computeExerciseData(selectedExercise);
  const unit = useMetric ? 'kg' : 'lbs';

  let html = '';

  // --- Exercise selector ---
  html += `
    <div class="ios-section-header" style="margin-top:8px">Exercise</div>
    <select class="ios-input" id="progress-exercise-select" style="margin-bottom:16px">
      ${exerciseNames.map((name) =>
        `<option value="${escapeHTML(name)}" ${name === selectedExercise ? 'selected' : ''}>${escapeHTML(name)}</option>`
      ).join('')}
    </select>
  `;

  // --- Stat grid ---
  html += `
    <div class="progress-stat-grid">
      <div class="progress-stat-card">
        <div class="progress-stat-value">${data.bestWeight > 0 ? formatNumber(data.bestWeight) + ' ' + unit : '--'}</div>
        <div class="progress-stat-label">Best Weight</div>
      </div>
      <div class="progress-stat-card">
        <div class="progress-stat-value">${data.bestVolume > 0 ? formatNumber(data.bestVolume) + ' ' + unit : '--'}</div>
        <div class="progress-stat-label">Best Volume</div>
      </div>
      <div class="progress-stat-card">
        <div class="progress-stat-value">${data.totalSessions}</div>
        <div class="progress-stat-label">Total Sessions</div>
      </div>
      <div class="progress-stat-card">
        <div class="progress-stat-value">${data.totalSets}</div>
        <div class="progress-stat-label">Total Sets</div>
      </div>
    </div>
  `;

  // --- Weight Over Time chart ---
  if (data.weightOverTime.length > 0) {
    html += `
      <div class="progress-chart-container">
        <div class="progress-chart-title">Weight Over Time</div>
        <div class="progress-chart">
          ${renderLineChart(data.weightOverTime, 'var(--accent)', unit)}
        </div>
      </div>
    `;
  }

  // --- Volume Over Time chart ---
  if (data.volumeOverTime.length > 0) {
    html += `
      <div class="progress-chart-container">
        <div class="progress-chart-title">Volume Over Time</div>
        <div class="progress-chart">
          ${renderLineChart(data.volumeOverTime, 'var(--green)', unit)}
        </div>
      </div>
    `;
  }

  // --- Progressive Overload Suggestion ---
  const suggestion = computeOverloadSuggestion(data, unit);
  if (suggestion) {
    html += `
      <div class="ios-section-header">Progressive Overload</div>
      <div class="alert-banner ${suggestion.type}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">
          ${suggestion.type === 'success'
            ? '<path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
            : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'}
        </svg>
        <span>${suggestion.text}</span>
      </div>
    `;
  }

  container.innerHTML = html;

  // --- Attach event listener for exercise selector ---
  const select = document.getElementById('progress-exercise-select');
  if (select) {
    select.addEventListener('change', (e) => {
      selectedExercise = e.target.value;
      renderProgressView(exerciseNames);
    });
  }
}

// ============================================================
// Data Computation
// ============================================================

function computeExerciseData(exerciseName) {
  let bestWeight = 0;
  let bestVolume = 0;      // single-set volume
  let totalSessions = 0;
  let totalSets = 0;

  // Collect per-session data points (chronological)
  const weightOverTime = [];  // { date, value: max weight in that session }
  const volumeOverTime = [];  // { date, value: total volume in that session }

  // Sessions are sorted newest-first from DB; reverse for chronological charts
  const chronological = [...cachedSessions].reverse();

  let mostRecentEntry = null;
  let mostRecentSessionDate = null;

  for (const session of chronological) {
    if (!session.entries) continue;

    let sessionHasExercise = false;
    let sessionMaxWeight = 0;
    let sessionTotalVolume = 0;

    for (const entry of session.entries) {
      if (entry.exerciseName !== exerciseName) continue;
      if (!entry.sets || entry.sets.length === 0) continue;

      sessionHasExercise = true;
      const completedSets = entry.sets.filter((s) => s.isCompleted);

      for (const s of completedSets) {
        const weight = Number(s.weight) || 0;
        const reps = Number(s.reps) || 0;
        const setVolume = weight * reps;

        totalSets++;

        if (weight > bestWeight) bestWeight = weight;
        if (setVolume > bestVolume) bestVolume = setVolume;
        if (weight > sessionMaxWeight) sessionMaxWeight = weight;
        sessionTotalVolume += setVolume;
      }

      // Track the most recent entry (chronological order, last = most recent)
      mostRecentEntry = entry;
      mostRecentSessionDate = session.date;
    }

    if (sessionHasExercise) {
      totalSessions++;

      const dateLabel = formatChartDate(session.date);
      weightOverTime.push({ date: dateLabel, value: sessionMaxWeight });
      volumeOverTime.push({ date: dateLabel, value: sessionTotalVolume });
    }
  }

  return {
    bestWeight,
    bestVolume,
    totalSessions,
    totalSets,
    weightOverTime,
    volumeOverTime,
    mostRecentEntry,
    mostRecentSessionDate,
  };
}

// ============================================================
// Progressive Overload Suggestion
// ============================================================

function computeOverloadSuggestion(data, unit) {
  const { mostRecentEntry } = data;
  if (!mostRecentEntry || !mostRecentEntry.sets) return null;

  const completedSets = mostRecentEntry.sets.filter((s) => s.isCompleted);
  const totalPlanned = mostRecentEntry.sets.length;

  if (completedSets.length === 0) return null;

  // Find the best set (highest weight x reps)
  let bestSet = null;
  let bestSetVolume = 0;
  for (const s of completedSets) {
    const vol = (Number(s.weight) || 0) * (Number(s.reps) || 0);
    if (vol > bestSetVolume) {
      bestSetVolume = vol;
      bestSet = s;
    }
  }

  if (!bestSet) return null;

  const bestWeight = Number(bestSet.weight) || 0;
  const bestReps = Number(bestSet.reps) || 0;

  // Calculate average reps across completed sets
  const avgReps = completedSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0) / completedSets.length;

  // Determine if all planned sets were completed
  const allCompleted = completedSets.length >= totalPlanned;

  // Determine weight increment based on muscle group
  const muscleGroup = mostRecentEntry.muscleGroup || '';
  const isLower = LOWER_BODY_GROUPS.includes(muscleGroup);
  const increment = useMetric
    ? (isLower ? 2.5 : 1.25)
    : (isLower ? 5 : 2.5);

  if (allCompleted && avgReps >= 10) {
    // Strong performance: suggest increasing weight
    const newWeight = bestWeight + increment;
    return {
      type: 'success',
      text: `Great progress! Try increasing to ${formatNumber(newWeight)} ${unit} next session. You averaged ${avgReps.toFixed(1)} reps across all sets.`,
    };
  }

  if (allCompleted && avgReps < 10) {
    // Completed but reps are still building: suggest adding a rep
    return {
      type: 'info',
      text: `Keep the weight at ${formatNumber(bestWeight)} ${unit} and aim for 1 more rep per set. You averaged ${avgReps.toFixed(1)} reps — build to 10+ before increasing weight.`,
    };
  }

  // Not all sets completed: repeat
  return {
    type: 'info',
    text: `Repeat ${formatNumber(bestWeight)} ${unit} for ${bestReps} reps next session. Focus on completing all ${totalPlanned} planned sets before progressing.`,
  };
}

// ============================================================
// SVG Line Chart
// ============================================================

function renderLineChart(dataPoints, lineColor, unit) {
  if (dataPoints.length === 0) return '';

  // Chart dimensions within viewBox
  const vbWidth = 400;
  const vbHeight = 180;
  const padLeft = 50;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;

  const chartW = vbWidth - padLeft - padRight;
  const chartH = vbHeight - padTop - padBottom;

  const values = dataPoints.map((d) => d.value);
  let minVal = Math.min(...values);
  let maxVal = Math.max(...values);

  // Handle single value or flat line
  if (minVal === maxVal) {
    const pad = minVal > 0 ? minVal * 0.1 : 10;
    minVal = Math.max(0, minVal - pad);
    maxVal = maxVal + pad;
  }

  // Add slight padding to Y range
  const yRange = maxVal - minVal;
  const yPad = yRange * 0.08;
  const yMin = Math.max(0, minVal - yPad);
  const yMax = maxVal + yPad;

  // Map data points to SVG coordinates
  const points = dataPoints.map((d, i) => {
    const x = dataPoints.length === 1
      ? padLeft + chartW / 2
      : padLeft + (i / (dataPoints.length - 1)) * chartW;
    const y = padTop + chartH - ((d.value - yMin) / (yMax - yMin)) * chartH;
    return { x, y, date: d.date, value: d.value };
  });

  // Build polyline path
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  // Gradient fill area path
  const areaPath = [
    `M ${points[0].x},${padTop + chartH}`,
    `L ${points[0].x},${points[0].y}`,
    ...points.slice(1).map((p) => `L ${p.x},${p.y}`),
    `L ${points[points.length - 1].x},${padTop + chartH}`,
    'Z',
  ].join(' ');

  // Horizontal grid lines (4 lines)
  const gridLines = [];
  const gridCount = 4;
  for (let i = 0; i <= gridCount; i++) {
    const yPos = padTop + (i / gridCount) * chartH;
    const val = yMax - (i / gridCount) * (yMax - yMin);
    gridLines.push({ y: yPos, label: formatNumber(Math.round(val)) });
  }

  // Generate unique ID for gradient
  const gradientId = `grad-${Math.random().toString(36).slice(2, 8)}`;

  let svg = `<svg viewBox="0 0 ${vbWidth} ${vbHeight}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block">`;

  // Defs for gradient fill
  svg += `
    <defs>
      <linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
  `;

  // Grid lines
  for (const line of gridLines) {
    svg += `<line x1="${padLeft}" y1="${line.y}" x2="${vbWidth - padRight}" y2="${line.y}" stroke="var(--separator)" stroke-width="0.5"/>`;
    svg += `<text x="${padLeft - 6}" y="${line.y + 4}" text-anchor="end" font-size="10" fill="var(--secondary-label)" font-family="-apple-system, system-ui, sans-serif">${line.label}</text>`;
  }

  // Area fill
  if (points.length > 1) {
    svg += `<path d="${areaPath}" fill="url(#${gradientId})"/>`;
  }

  // Line
  if (points.length > 1) {
    svg += `<polyline points="${polylinePoints}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // Data point dots
  for (const p of points) {
    svg += `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="${lineColor}" stroke="var(--card)" stroke-width="2"/>`;
  }

  // X-axis date labels: first and last
  if (points.length >= 1) {
    const first = points[0];
    svg += `<text x="${first.x}" y="${vbHeight - 4}" text-anchor="start" font-size="10" fill="var(--secondary-label)" font-family="-apple-system, system-ui, sans-serif">${escapeHTML(first.date)}</text>`;

    if (points.length > 1) {
      const last = points[points.length - 1];
      svg += `<text x="${last.x}" y="${vbHeight - 4}" text-anchor="end" font-size="10" fill="var(--secondary-label)" font-family="-apple-system, system-ui, sans-serif">${escapeHTML(last.date)}</text>`;
    }
  }

  svg += '</svg>';
  return svg;
}

// ============================================================
// Helpers
// ============================================================

function formatChartDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatNumber(num) {
  if (num >= 10000) {
    return num.toLocaleString();
  }
  // Remove trailing .0 for whole numbers
  if (Number.isInteger(num)) return num.toString();
  // Show one decimal for fractional values
  return parseFloat(num.toFixed(1)).toString();
}

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
