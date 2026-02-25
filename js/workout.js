// ============================================================
// Workout Tab — Active session management, exercise picker,
// progressive overload engine
// ============================================================

import {
  sessions,
  entries,
  sets,
  exercises as exDB,
  getFullSession,
  getAllCompletedFull,
} from './db.js';

import {
  uuid,
  timer,
  showSheet,
  closeSheet,
  setNavTitle,
  setNavActions,
  showTimerSheet,
  formatDuration,
  getSetting,
} from './app.js';

// ---- Module state ----

let paneEl = null;
let activeSession = null;   // hydrated session object (with .entries[].sets[])
let completedFull = [];      // cached completed sessions for overload lookups
let durationInterval = null; // live clock interval
let weightUnit = 'lbs';     // resolved from settings

// ============================================================
// Public API
// ============================================================

export async function initWorkoutTab(pane) {
  paneEl = pane;
  attachDelegatedEvents();
  await refresh();
}

export async function refreshWorkoutTab() {
  await refresh();
}

// ============================================================
// Core render pipeline
// ============================================================

async function refresh() {
  clearDurationTimer();
  weightUnit = (await getSetting('useMetric', false)) ? 'kg' : 'lbs';

  const active = await sessions.getActive();
  if (active) {
    activeSession = await getFullSession(active.id);
    completedFull = await getAllCompletedFull();
    renderActiveWorkout();
    startDurationTimer();
    setupNavActions();
  } else {
    activeSession = null;
    renderHero();
    setNavActions('');
  }
}

// ============================================================
// Hero (empty) state
// ============================================================

function renderHero() {
  paneEl.innerHTML = `
    <div class="workout-hero">
      <div class="workout-hero-icon">
        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"
             style="color:var(--accent);opacity:0.7">
          <path d="M6.5 6.5h-3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>
          <path d="M6.5 4v16"/>
          <path d="M17.5 6.5h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3"/>
          <path d="M17.5 4v16"/>
          <line x1="6.5" y1="12" x2="17.5" y2="12"/>
        </svg>
      </div>
      <div>
        <div class="text-title2" style="margin-bottom:4px">Ready to Train?</div>
        <div class="text-subheadline text-secondary">
          Start a new workout to begin tracking your exercises, sets and progress.
        </div>
      </div>
      <button class="btn-primary" data-action="start-workout" style="max-width:280px;margin-top:8px">
        Start Workout
      </button>
    </div>`;
}

// ============================================================
// Active workout view
// ============================================================

function renderActiveWorkout() {
  if (!activeSession) return;

  const exerciseCount = activeSession.entries.length;
  const completedSets = countCompletedSets();
  const totalSets = countTotalSets();
  const duration = formatDuration(activeSession.startTime);

  let exerciseCardsHTML = '';
  for (const entry of activeSession.entries) {
    exerciseCardsHTML += renderExerciseCard(entry);
  }

  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <!-- Header card -->
      <div class="workout-header" data-id="${activeSession.id}">
        <div class="workout-header-name">
          <input type="text"
                 value="${escapeAttr(activeSession.name)}"
                 placeholder="Workout Name"
                 data-action="rename-session"
                 autocomplete="off"
                 spellcheck="false"/>
        </div>
        <div class="workout-stats">
          <div class="workout-stat" data-role="duration-stat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span data-role="duration-label">${duration}</span>
          </div>
          <div class="workout-stat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span>${exerciseCount} exercise${exerciseCount !== 1 ? 's' : ''}</span>
          </div>
          <div class="workout-stat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
            <span data-role="sets-label">${completedSets}/${totalSets} sets</span>
          </div>
        </div>
      </div>

      <!-- Exercise cards -->
      <div data-role="exercise-list">
        ${exerciseCardsHTML}
      </div>

      <!-- Add exercise button -->
      <button class="btn-primary" data-action="open-exercise-picker" style="margin-top:4px">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add Exercise
      </button>
    </div>`;
}

function renderExerciseCard(entry) {
  const overload = getOverloadSuggestion(entry.exerciseName, completedFull);
  const overloadHTML = overload
    ? `<span class="overload-badge">
         <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
         ${escapeHTML(overload.label)}
       </span>`
    : '';

  const setsHTML = entry.sets.map((s) => renderSetRow(entry, s)).join('');
  const isCardio = entry.isCardio;

  const headerCols = isCardio
    ? `<span class="set-col-num">SET</span>
       <span class="set-col-dur">DURATION</span>
       <span class="set-col-check"></span>`
    : `<span class="set-col-num">SET</span>
       <span class="set-col-weight">${weightUnit.toUpperCase()}</span>
       <span class="set-col-reps">REPS</span>
       <span class="set-col-check"></span>`;

  return `
    <div class="exercise-card" data-entry-id="${entry.id}">
      <div class="exercise-card-header">
        <div class="exercise-card-info">
          <div class="exercise-card-name">${escapeHTML(entry.exerciseName)}</div>
          <div class="exercise-card-muscle">${escapeHTML(entry.muscleGroup || '')}</div>
        </div>
        ${overloadHTML}
        <button class="exercise-card-remove" data-action="remove-entry" data-entry-id="${entry.id}" aria-label="Remove exercise">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="set-table">
        <div class="set-header">${headerCols}</div>
        <div data-role="set-rows" data-entry-id="${entry.id}">
          ${setsHTML}
        </div>
      </div>
      <button class="add-set-btn" data-action="add-set" data-entry-id="${entry.id}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add Set
      </button>
    </div>`;
}

function renderSetRow(entry, s) {
  const checked = s.isCompleted ? 'checked' : '';

  if (entry.isCardio) {
    const durVal = s.duration != null ? s.duration : '';
    return `
      <div class="set-row" data-set-id="${s.id}">
        <div class="set-num set-col-num">${s.setNumber}</div>
        <div class="set-col-dur">
          <input class="ios-input-inline" type="text"
                 inputmode="numeric" placeholder="0:00"
                 value="${escapeAttr(durVal)}"
                 data-action="update-set" data-set-id="${s.id}" data-field="duration"/>
        </div>
        <div class="set-check set-col-check">
          <button class="set-check-btn ${checked}" data-action="toggle-set" data-set-id="${s.id}" data-entry-id="${entry.id}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
        </div>
      </div>`;
  }

  const weightVal = s.weight != null ? s.weight : '';
  const repsVal = s.reps != null ? s.reps : '';

  return `
    <div class="set-row" data-set-id="${s.id}">
      <div class="set-num set-col-num">${s.setNumber}</div>
      <div class="set-col-weight">
        <input class="ios-input-inline" type="text"
               inputmode="decimal" placeholder="0"
               value="${escapeAttr(weightVal)}"
               data-action="update-set" data-set-id="${s.id}" data-field="weight"/>
      </div>
      <div class="set-col-reps">
        <input class="ios-input-inline" type="text"
               inputmode="numeric" placeholder="0"
               value="${escapeAttr(repsVal)}"
               data-action="update-set" data-set-id="${s.id}" data-field="reps"/>
      </div>
      <div class="set-check set-col-check">
        <button class="set-check-btn ${checked}" data-action="toggle-set" data-set-id="${s.id}" data-entry-id="${entry.id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
      </div>
    </div>`;
}

// ============================================================
// Nav actions (... menu)
// ============================================================

function setupNavActions() {
  setNavActions(`
    <button class="nav-action-btn" data-action="show-workout-menu" aria-label="Workout menu">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
      </svg>
    </button>
  `);

  // Re-attach the nav-actions click via document since it's outside the pane
  document.getElementById('nav-actions').onclick = (e) => {
    const btn = e.target.closest('[data-action="show-workout-menu"]');
    if (btn) showWorkoutMenu();
  };
}

function showWorkoutMenu() {
  const html = `
    <div class="sheet-nav">
      <button class="sheet-nav-btn" data-action="close-sheet">Cancel</button>
      <span class="sheet-nav-title">Workout</span>
      <span class="sheet-nav-btn"></span>
    </div>
    <div style="padding:16px;display:flex;flex-direction:column;gap:10px">
      <button class="btn-primary btn-green" data-action="finish-workout">Finish Workout</button>
      <button class="btn-primary btn-red" data-action="discard-workout">Discard Workout</button>
    </div>`;
  showSheet(html);

  // Handle sheet clicks
  const sheetContent = document.getElementById('sheet-content');
  sheetContent.onclick = async (e) => {
    const action = e.target.closest('[data-action]')?.dataset?.action;
    if (action === 'close-sheet') {
      closeSheet();
    } else if (action === 'finish-workout') {
      closeSheet();
      await finishWorkout();
    } else if (action === 'discard-workout') {
      closeSheet();
      await discardWorkout();
    }
  };
}

// ============================================================
// Workout lifecycle
// ============================================================

async function startWorkout() {
  const now = new Date().toISOString();
  const session = {
    id: uuid(),
    date: now,
    name: 'New Workout',
    notes: '',
    isCompleted: false,
    startTime: now,
    endTime: null,
  };
  await sessions.add(session);
  await refresh();
}

async function finishWorkout() {
  if (!activeSession) return;

  activeSession.isCompleted = true;
  activeSession.endTime = new Date().toISOString();
  await sessions.update({
    id: activeSession.id,
    date: activeSession.date,
    name: activeSession.name,
    notes: activeSession.notes,
    isCompleted: true,
    startTime: activeSession.startTime,
    endTime: activeSession.endTime,
  });

  clearDurationTimer();
  activeSession = null;
  await refresh();
}

async function discardWorkout() {
  if (!activeSession) return;
  await sessions.remove(activeSession.id);
  clearDurationTimer();
  activeSession = null;
  await refresh();
}

// ============================================================
// Exercise picker sheet
// ============================================================

async function openExercisePicker() {
  const allExercises = await exDB.getAll();
  const categories = [...new Set(allExercises.map((e) => e.category))].sort();

  // Group by muscle group
  const grouped = groupBy(allExercises, 'muscleGroup');
  const muscleGroups = Object.keys(grouped).sort();

  const html = buildPickerHTML(categories, muscleGroups, grouped, '', null);
  showSheet(html);
  attachPickerEvents(allExercises, categories);
}

function buildPickerHTML(categories, muscleGroups, grouped, searchText, activeCategory) {
  const filteredGrouped = {};
  const lowerSearch = searchText.toLowerCase();

  for (const mg of Object.keys(grouped)) {
    const filtered = grouped[mg].filter((ex) => {
      const matchSearch = !searchText || ex.name.toLowerCase().includes(lowerSearch);
      const matchCat = !activeCategory || ex.category === activeCategory;
      return matchSearch && matchCat;
    });
    if (filtered.length > 0) {
      filteredGrouped[mg] = filtered;
    }
  }

  const sortedGroups = Object.keys(filteredGrouped).sort();

  const chipsHTML = categories.map((cat) =>
    `<button class="chip ${activeCategory === cat ? 'active' : ''}" data-picker-cat="${cat}">${cat}</button>`
  ).join('');

  let listHTML = '';
  for (const mg of sortedGroups) {
    listHTML += `<div class="ios-section-header">${escapeHTML(mg)}</div>`;
    listHTML += `<div class="ios-card">`;
    for (const ex of filteredGrouped[mg]) {
      listHTML += `
        <div class="ios-row ios-row-tap" data-action="pick-exercise" data-exercise-name="${escapeAttr(ex.name)}" data-category="${escapeAttr(ex.category)}" data-muscle="${escapeAttr(ex.muscleGroup)}" data-is-cardio="${ex.isCardio}">
          <span class="ios-row-label">${escapeHTML(ex.name)}</span>
          <span class="ios-row-detail">${escapeHTML(ex.category)}</span>
        </div>`;
    }
    listHTML += `</div>`;
  }

  if (sortedGroups.length === 0) {
    listHTML = `
      <div class="empty-state" style="padding:40px 20px">
        <div class="empty-state-title">No exercises found</div>
        <div class="empty-state-desc">Try a different search term or category.</div>
      </div>`;
  }

  return `
    <div class="sheet-nav">
      <button class="sheet-nav-btn" data-action="close-sheet">Cancel</button>
      <span class="sheet-nav-title">Add Exercise</span>
      <span class="sheet-nav-btn"></span>
    </div>
    <div class="search-bar">
      <div class="search-bar-inner">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" placeholder="Search exercises" data-role="picker-search" value="${escapeAttr(searchText)}" autocomplete="off"/>
      </div>
    </div>
    <div class="chip-scroll">
      <button class="chip ${!activeCategory ? 'active' : ''}" data-picker-cat="">All</button>
      ${chipsHTML}
    </div>
    <div data-role="picker-list" style="padding-bottom:20px">
      ${listHTML}
    </div>`;
}

function attachPickerEvents(allExercises, categories) {
  const sheetContent = document.getElementById('sheet-content');
  if (!sheetContent) return;

  const grouped = groupBy(allExercises, 'muscleGroup');
  const muscleGroups = Object.keys(grouped).sort();
  let currentSearch = '';
  let currentCategory = null;

  function rerenderList() {
    const html = buildPickerHTML(categories, muscleGroups, grouped, currentSearch, currentCategory);
    sheetContent.innerHTML = html;

    // Restore focus in search field
    const searchInput = sheetContent.querySelector('[data-role="picker-search"]');
    if (searchInput && currentSearch) {
      searchInput.focus();
      searchInput.selectionStart = searchInput.selectionEnd = searchInput.value.length;
    }
  }

  sheetContent.addEventListener('click', async (e) => {
    // Close
    const closeBtn = e.target.closest('[data-action="close-sheet"]');
    if (closeBtn) { closeSheet(); return; }

    // Category chip
    const chip = e.target.closest('[data-picker-cat]');
    if (chip) {
      const cat = chip.dataset.pickerCat;
      currentCategory = cat || null;
      rerenderList();
      return;
    }

    // Pick exercise
    const row = e.target.closest('[data-action="pick-exercise"]');
    if (row) {
      const exerciseName = row.dataset.exerciseName;
      const category = row.dataset.category;
      const muscleGroup = row.dataset.muscle;
      const isCardio = row.dataset.isCardio === 'true';
      closeSheet();
      await addExerciseToWorkout(exerciseName, category, muscleGroup, isCardio);
    }
  });

  sheetContent.addEventListener('input', (e) => {
    const searchInput = e.target.closest('[data-role="picker-search"]');
    if (searchInput) {
      currentSearch = searchInput.value;
      rerenderList();
    }
  });
}

// ============================================================
// Adding exercises & sets
// ============================================================

async function addExerciseToWorkout(exerciseName, category, muscleGroup, isCardio) {
  if (!activeSession) return;

  const entryId = uuid();
  const order = activeSession.entries.length;

  const entry = {
    id: entryId,
    sessionId: activeSession.id,
    exerciseName,
    category,
    muscleGroup,
    isCardio,
    order,
  };
  await entries.add(entry);

  // Get overload suggestion to prefill sets
  const overload = getOverloadSuggestion(exerciseName, completedFull);
  const suggestedWeight = overload ? overload.suggestedWeight : '';
  const suggestedReps = overload ? overload.suggestedReps : '';

  // Auto-create 3 sets
  const newSets = [];
  for (let i = 1; i <= 3; i++) {
    const s = {
      id: uuid(),
      entryId,
      setNumber: i,
      reps: isCardio ? null : (suggestedReps || null),
      weight: isCardio ? null : (suggestedWeight || null),
      duration: isCardio ? '' : null,
      isCompleted: false,
    };
    await sets.add(s);
    newSets.push(s);
  }

  // Update in-memory model
  entry.sets = newSets;
  activeSession.entries.push(entry);

  // Re-render fully (keeps everything in sync)
  renderActiveWorkout();
  startDurationTimer();
}

async function addSet(entryId) {
  const entry = activeSession.entries.find((e) => e.id === entryId);
  if (!entry) return;

  const setNumber = entry.sets.length + 1;

  // Use last set values as defaults for convenience
  const lastSet = entry.sets[entry.sets.length - 1];

  const s = {
    id: uuid(),
    entryId,
    setNumber,
    reps: entry.isCardio ? null : (lastSet?.reps ?? null),
    weight: entry.isCardio ? null : (lastSet?.weight ?? null),
    duration: entry.isCardio ? (lastSet?.duration ?? '') : null,
    isCompleted: false,
  };
  await sets.add(s);
  entry.sets.push(s);

  // Render just the new row for performance
  const container = paneEl.querySelector(`[data-role="set-rows"][data-entry-id="${entryId}"]`);
  if (container) {
    container.insertAdjacentHTML('beforeend', renderSetRow(entry, s));
  }
  updateStatsDisplay();
}

async function removeEntry(entryId) {
  await entries.remove(entryId);
  activeSession.entries = activeSession.entries.filter((e) => e.id !== entryId);

  // Reorder remaining entries
  for (let i = 0; i < activeSession.entries.length; i++) {
    if (activeSession.entries[i].order !== i) {
      activeSession.entries[i].order = i;
      await entries.update(activeSession.entries[i]);
    }
  }

  // Remove the card from DOM
  const card = paneEl.querySelector(`.exercise-card[data-entry-id="${entryId}"]`);
  if (card) card.remove();
  updateStatsDisplay();
}

// ============================================================
// Set updates and toggling
// ============================================================

async function updateSetField(setId, field, rawValue) {
  // Find the set in our model
  let targetSet = null;
  for (const entry of activeSession.entries) {
    targetSet = entry.sets.find((s) => s.id === setId);
    if (targetSet) break;
  }
  if (!targetSet) return;

  if (field === 'weight') {
    const parsed = parseFloat(rawValue);
    targetSet.weight = isNaN(parsed) ? null : parsed;
  } else if (field === 'reps') {
    const parsed = parseInt(rawValue, 10);
    targetSet.reps = isNaN(parsed) ? null : parsed;
  } else if (field === 'duration') {
    targetSet.duration = rawValue;
  }

  await sets.update(targetSet);
}

async function toggleSetCompleted(setId, entryId) {
  let targetSet = null;
  let entry = null;
  for (const e of activeSession.entries) {
    const s = e.sets.find((s) => s.id === setId);
    if (s) {
      targetSet = s;
      entry = e;
      break;
    }
  }
  if (!targetSet) return;

  targetSet.isCompleted = !targetSet.isCompleted;
  await sets.update(targetSet);

  // Update the check button visually
  const btn = paneEl.querySelector(`.set-check-btn[data-set-id="${setId}"]`);
  if (btn) {
    btn.classList.toggle('checked', targetSet.isCompleted);
  }

  updateStatsDisplay();

  // Auto-start rest timer when completing a set
  if (targetSet.isCompleted) {
    const restSeconds = await getSetting('restTimer', 90);
    timer.start(restSeconds);
  }
}

// ============================================================
// Session name update
// ============================================================

async function renameSession(newName) {
  if (!activeSession) return;
  activeSession.name = newName || 'New Workout';
  await sessions.update({
    id: activeSession.id,
    date: activeSession.date,
    name: activeSession.name,
    notes: activeSession.notes,
    isCompleted: activeSession.isCompleted,
    startTime: activeSession.startTime,
    endTime: activeSession.endTime,
  });
}

// ============================================================
// Live duration counter
// ============================================================

function startDurationTimer() {
  clearDurationTimer();
  if (!activeSession) return;

  durationInterval = setInterval(() => {
    const label = paneEl.querySelector('[data-role="duration-label"]');
    if (label) {
      label.textContent = formatDuration(activeSession.startTime);
    }
  }, 1000);
}

function clearDurationTimer() {
  if (durationInterval) {
    clearInterval(durationInterval);
    durationInterval = null;
  }
}

// ============================================================
// Stats helpers
// ============================================================

function countCompletedSets() {
  if (!activeSession) return 0;
  let count = 0;
  for (const entry of activeSession.entries) {
    for (const s of entry.sets) {
      if (s.isCompleted) count++;
    }
  }
  return count;
}

function countTotalSets() {
  if (!activeSession) return 0;
  let count = 0;
  for (const entry of activeSession.entries) {
    count += entry.sets.length;
  }
  return count;
}

function updateStatsDisplay() {
  const setsLabel = paneEl.querySelector('[data-role="sets-label"]');
  if (setsLabel) {
    setsLabel.textContent = `${countCompletedSets()}/${countTotalSets()} sets`;
  }
}

// ============================================================
// Progressive Overload Engine
// ============================================================

/**
 * Finds the last completed session containing the given exercise, identifies
 * the best set (highest volume = weight * reps), and suggests either a small
 * weight increase or a rep increase.
 *
 * Returns null if no prior data exists, or:
 * { label: string, suggestedWeight: number, suggestedReps: number }
 */
function getOverloadSuggestion(exerciseName, completedSessions) {
  // Walk sessions from most recent to oldest
  for (const session of completedSessions) {
    const entry = session.entries.find(
      (e) => e.exerciseName === exerciseName
    );
    if (!entry || !entry.sets || entry.sets.length === 0) continue;

    // Find the best completed set by volume (weight * reps)
    let bestSet = null;
    let bestVolume = -1;
    for (const s of entry.sets) {
      if (!s.isCompleted) continue;
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      const vol = w * r;
      if (vol > bestVolume) {
        bestVolume = vol;
        bestSet = s;
      }
    }

    if (!bestSet) continue;

    const prevWeight = Number(bestSet.weight) || 0;
    const prevReps = Number(bestSet.reps) || 0;

    // If cardio, no overload suggestion
    if (entry.isCardio) return null;

    // If reps are below 12, suggest adding a rep at the same weight
    // If reps >= 12, suggest increasing weight and resetting reps
    if (prevReps > 0 && prevReps < 12) {
      return {
        label: `+1 rep`,
        suggestedWeight: prevWeight,
        suggestedReps: prevReps + 1,
      };
    } else if (prevReps >= 12) {
      // Increase weight by smallest increment (2.5 for kg-ish, 5 for lbs-ish)
      const increment = weightUnit === 'kg' ? 2.5 : 5;
      return {
        label: `+${increment} ${weightUnit}`,
        suggestedWeight: prevWeight + increment,
        suggestedReps: prevReps >= 12 ? 8 : prevReps,
      };
    } else if (prevWeight > 0) {
      // Reps were 0 or null but weight exists — just suggest same weight
      return {
        label: 'Match previous',
        suggestedWeight: prevWeight,
        suggestedReps: prevReps || 8,
      };
    }

    // No meaningful data in this set
    return null;
  }

  return null;
}

// ============================================================
// Event delegation
// ============================================================

function attachDelegatedEvents() {
  // Debounce timer for rename input
  let renameTimeout = null;

  paneEl.addEventListener('click', async (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;

    switch (action) {
      case 'start-workout':
        await startWorkout();
        break;

      case 'open-exercise-picker':
        await openExercisePicker();
        break;

      case 'add-set': {
        const entryId = actionEl.dataset.entryId;
        await addSet(entryId);
        break;
      }

      case 'remove-entry': {
        const entryId = actionEl.dataset.entryId;
        await removeEntry(entryId);
        break;
      }

      case 'toggle-set': {
        const setId = actionEl.dataset.setId;
        const entryId = actionEl.dataset.entryId;
        await toggleSetCompleted(setId, entryId);
        break;
      }

      default:
        break;
    }
  });

  // Input changes for inline set fields (weight, reps, duration)
  paneEl.addEventListener('change', async (e) => {
    const input = e.target.closest('[data-action="update-set"]');
    if (input) {
      const setId = input.dataset.setId;
      const field = input.dataset.field;
      await updateSetField(setId, field, input.value);
    }

    // Rename session
    const renameInput = e.target.closest('[data-action="rename-session"]');
    if (renameInput) {
      await renameSession(renameInput.value);
    }
  });

  // Also handle input event for rename (debounced)
  paneEl.addEventListener('input', (e) => {
    const renameInput = e.target.closest('[data-action="rename-session"]');
    if (renameInput) {
      clearTimeout(renameTimeout);
      renameTimeout = setTimeout(() => {
        renameSession(renameInput.value);
      }, 500);
    }
  });
}

// ============================================================
// Utility helpers
// ============================================================

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function groupBy(arr, key) {
  const result = {};
  for (const item of arr) {
    const k = item[key] || 'Other';
    if (!result[k]) result[k] = [];
    result[k].push(item);
  }
  return result;
}
