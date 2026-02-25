// ============================================================
// AI Coach Tab — Multi-step workout generation via Claude API
// ============================================================

import { getAllCompletedFull, sessions, entries, sets } from './db.js';
import { getSetting, showSheet, closeSheet, uuid } from './app.js';

// ---- Module state ----

let paneEl = null;
let selectedGoal = null;
let selectedExperience = null;
let selectedMuscles = new Set();
let generatedWorkout = null;

// ---- Goal definitions ----

const GOALS = [
  {
    id: 'strength',
    title: 'Build Strength',
    desc: 'Heavy weights, low reps, long rest periods',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5h-3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/><path d="M6.5 4v16"/><path d="M17.5 6.5h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3"/><path d="M17.5 4v16"/><line x1="6.5" y1="12" x2="17.5" y2="12"/></svg>',
  },
  {
    id: 'muscle',
    title: 'Build Muscle',
    desc: 'Moderate weights, 8-12 reps per set',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>',
  },
  {
    id: 'endurance',
    title: 'Improve Endurance',
    desc: 'Light weights, high reps, minimal rest',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  },
  {
    id: 'weight-loss',
    title: 'Lose Weight',
    desc: 'Circuit-style, compound movements',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 6v6l4 2"/></svg>',
  },
  {
    id: 'general',
    title: 'General Fitness',
    desc: 'Balanced mix of strength and conditioning',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
  },
  {
    id: 'athletic',
    title: 'Athletic Performance',
    desc: 'Explosive, plyometric movements',
    icon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  },
];

const EXPERIENCE_LEVELS = [
  {
    id: 'beginner',
    title: 'Beginner',
    desc: 'New to training or less than 6 months experience',
  },
  {
    id: 'intermediate',
    title: 'Intermediate',
    desc: '6 months to 2 years of consistent training',
  },
  {
    id: 'advanced',
    title: 'Advanced',
    desc: '2+ years of structured training experience',
  },
];

const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Core',
];

// ============================================================
// Public API
// ============================================================

export async function initCoachTab(pane) {
  paneEl = pane;
  resetState();
  renderStep1();
}

// ============================================================
// State management
// ============================================================

function resetState() {
  selectedGoal = null;
  selectedExperience = null;
  selectedMuscles = new Set();
  generatedWorkout = null;
}

// ============================================================
// Step 1: Select Goal
// ============================================================

function renderStep1() {
  selectedGoal = null;

  const cardsHTML = GOALS.map(
    (goal) => `
    <div class="coach-option-card" data-action="select-goal" data-goal-id="${goal.id}">
      <div class="coach-option-icon">${goal.icon}</div>
      <div class="coach-option-text">
        <div class="coach-option-title">${escapeHTML(goal.title)}</div>
        <div class="coach-option-desc">${escapeHTML(goal.desc)}</div>
      </div>
    </div>`
  ).join('');

  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <div class="ios-section-header">What is your goal?</div>
      ${cardsHTML}
    </div>`;

  attachStep1Events();
}

function attachStep1Events() {
  paneEl.addEventListener('click', handleStep1Click);
}

function handleStep1Click(e) {
  const card = e.target.closest('[data-action="select-goal"]');
  if (!card) return;

  selectedGoal = GOALS.find((g) => g.id === card.dataset.goalId);
  if (!selectedGoal) return;

  paneEl.removeEventListener('click', handleStep1Click);
  renderStep2();
}

// ============================================================
// Step 2: Select Experience
// ============================================================

function renderStep2() {
  selectedExperience = null;

  const cardsHTML = EXPERIENCE_LEVELS.map(
    (level) => `
    <div class="coach-option-card" data-action="select-experience" data-exp-id="${level.id}">
      <div class="coach-option-text">
        <div class="coach-option-title">${escapeHTML(level.title)}</div>
        <div class="coach-option-desc">${escapeHTML(level.desc)}</div>
      </div>
    </div>`
  ).join('');

  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <div class="ios-section-header">Experience Level</div>
      ${cardsHTML}
      <button class="btn-secondary" data-action="back-to-step1" style="margin-top:12px">Back</button>
    </div>`;

  attachStep2Events();
}

function attachStep2Events() {
  paneEl.addEventListener('click', handleStep2Click);
}

function handleStep2Click(e) {
  const backBtn = e.target.closest('[data-action="back-to-step1"]');
  if (backBtn) {
    paneEl.removeEventListener('click', handleStep2Click);
    renderStep1();
    return;
  }

  const card = e.target.closest('[data-action="select-experience"]');
  if (!card) return;

  selectedExperience = EXPERIENCE_LEVELS.find(
    (l) => l.id === card.dataset.expId
  );
  if (!selectedExperience) return;

  paneEl.removeEventListener('click', handleStep2Click);
  renderStep3();
}

// ============================================================
// Step 3: Select Muscle Groups
// ============================================================

function renderStep3() {
  selectedMuscles = new Set();

  const chipsHTML = MUSCLE_GROUPS.map(
    (mg) => `
    <button class="multi-chip" data-action="toggle-muscle" data-muscle="${escapeAttr(mg)}">${escapeHTML(mg)}</button>`
  ).join('');

  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <div class="ios-section-header">Target Muscle Groups</div>
      <p class="text-subheadline text-secondary" style="margin:0 16px 12px">Select at least one muscle group to focus on.</p>
      <div class="multi-chip-grid">
        ${chipsHTML}
      </div>
      <div id="coach-muscle-error" class="alert-banner error" style="display:none">
        Please select at least one muscle group.
      </div>
      <div style="display:flex;gap:10px;margin-top:20px">
        <button class="btn-secondary" data-action="back-to-step2" style="flex:1">Back</button>
        <button class="btn-primary" data-action="go-to-step4" style="flex:2">Continue</button>
      </div>
    </div>`;

  attachStep3Events();
}

function attachStep3Events() {
  paneEl.addEventListener('click', handleStep3Click);
}

function handleStep3Click(e) {
  const backBtn = e.target.closest('[data-action="back-to-step2"]');
  if (backBtn) {
    paneEl.removeEventListener('click', handleStep3Click);
    renderStep2();
    return;
  }

  const chip = e.target.closest('[data-action="toggle-muscle"]');
  if (chip) {
    const muscle = chip.dataset.muscle;
    if (selectedMuscles.has(muscle)) {
      selectedMuscles.delete(muscle);
      chip.classList.remove('active');
    } else {
      selectedMuscles.add(muscle);
      chip.classList.add('active');
    }
    // Hide error when user selects something
    const errorEl = document.getElementById('coach-muscle-error');
    if (errorEl && selectedMuscles.size > 0) {
      errorEl.style.display = 'none';
    }
    return;
  }

  const continueBtn = e.target.closest('[data-action="go-to-step4"]');
  if (continueBtn) {
    if (selectedMuscles.size === 0) {
      const errorEl = document.getElementById('coach-muscle-error');
      if (errorEl) errorEl.style.display = '';
      return;
    }
    paneEl.removeEventListener('click', handleStep3Click);
    renderStep4();
  }
}

// ============================================================
// Step 4: Generate
// ============================================================

function renderStep4() {
  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <div class="ios-section-header">Generate Workout</div>
      <div class="coach-generated-card" style="text-align:center;padding:24px 16px">
        <p class="text-subheadline" style="margin:0 0 4px"><strong>${escapeHTML(selectedGoal.title)}</strong></p>
        <p class="text-subheadline text-secondary" style="margin:0 0 4px">${escapeHTML(selectedExperience.title)}</p>
        <p class="text-subheadline text-secondary" style="margin:0">${[...selectedMuscles].join(', ')}</p>
      </div>
      <div id="coach-generate-error"></div>
      <button class="btn-primary" data-action="generate-workout" id="coach-generate-btn" style="margin-top:16px">
        Generate Workout
      </button>
      <button class="btn-secondary" data-action="back-to-step3" style="margin-top:10px">Back</button>
    </div>`;

  attachStep4Events();
}

function attachStep4Events() {
  paneEl.addEventListener('click', handleStep4Click);
}

function handleStep4Click(e) {
  const backBtn = e.target.closest('[data-action="back-to-step3"]');
  if (backBtn) {
    paneEl.removeEventListener('click', handleStep4Click);
    renderStep3();
    return;
  }

  const genBtn = e.target.closest('[data-action="generate-workout"]');
  if (genBtn) {
    paneEl.removeEventListener('click', handleStep4Click);
    generateWorkout();
  }
}

// ============================================================
// Claude API call
// ============================================================

async function generateWorkout() {
  // Show loading state
  const btn = document.getElementById('coach-generate-btn');
  const errorContainer = document.getElementById('coach-generate-error');

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `
      <div class="loading-spinner" style="display:inline-flex;align-items:center;gap:8px">
        <div class="spinner"></div>
        Generating...
      </div>`;
  }

  if (errorContainer) {
    errorContainer.innerHTML = '';
  }

  // Check for API key
  const apiKey = await getSetting('apiKey', '');
  if (!apiKey) {
    showError('API key not found. Please add your Anthropic API key in the Settings tab.');
    renderStep4WithError('API key not found. Please add your Anthropic API key in the Settings tab.');
    return;
  }

  // Build workout history summary
  let historySummary = 'No previous workout history available.';
  try {
    const completedSessions = await getAllCompletedFull();
    if (completedSessions.length > 0) {
      const recent = completedSessions.slice(0, 5);
      historySummary = recent.map((session) => {
        const exerciseLines = (session.entries || []).map((entry) => {
          const completedSets = (entry.sets || []).filter((s) => s.isCompleted);
          if (completedSets.length === 0) return `  - ${entry.exerciseName}: no completed sets`;
          const best = completedSets.reduce((a, b) => {
            const volA = (Number(a.weight) || 0) * (Number(a.reps) || 0);
            const volB = (Number(b.weight) || 0) * (Number(b.reps) || 0);
            return volB > volA ? b : a;
          }, completedSets[0]);
          const w = Number(best.weight) || 0;
          const r = Number(best.reps) || 0;
          return `  - ${entry.exerciseName}: ${completedSets.length} sets, best ${w} x ${r}`;
        });
        return `Session "${session.name || 'Workout'}" (${session.date}):\n${exerciseLines.join('\n')}`;
      }).join('\n\n');
    }
  } catch {
    historySummary = 'Unable to retrieve workout history.';
  }

  const muscleGroupList = [...selectedMuscles].join(', ');

  const systemPrompt = `You are an expert fitness coach and personal trainer. You create highly effective, safe workout programs tailored to the individual. You MUST respond with valid JSON only — no markdown, no explanation, no text outside the JSON object. Apply progressive overload principles based on the user's workout history when available.`;

  const userPrompt = `Create a workout plan with the following parameters:

Goal: ${selectedGoal.title} — ${selectedGoal.desc}
Experience Level: ${selectedExperience.title}
Target Muscle Groups: ${muscleGroupList}

Recent Workout History (last 5 sessions):
${historySummary}

Respond with a JSON object matching this exact schema:
{
  "name": "string — short descriptive workout name",
  "focus": "string — primary focus area",
  "exercises": [
    {
      "name": "string — exercise name",
      "category": "string — e.g. Barbell, Dumbbell, Machine, Bodyweight, Cable, Cardio",
      "muscleGroup": "string — primary muscle group targeted",
      "sets": "number — number of sets",
      "reps": "string — rep count or range, e.g. '8' or '8-12'",
      "weight": "string — suggested weight or 'Bodyweight', e.g. '135' or 'Bodyweight'",
      "restSeconds": "number — rest time between sets in seconds",
      "notes": "string — form cues or tips"
    }
  ],
  "notes": "string — overall workout notes and tips",
  "estimatedDuration": "string — e.g. '45 minutes'"
}

Include 5-8 exercises appropriate for the goal, experience level, and target muscles. If workout history is available, apply progressive overload by suggesting slightly heavier weights or more reps than previous sessions where appropriate.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: userPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage = `API request failed (${response.status})`;
      try {
        const errorJson = JSON.parse(errorBody);
        if (errorJson.error && errorJson.error.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Use the generic message
      }
      renderStep4WithError(errorMessage);
      return;
    }

    const data = await response.json();

    // Extract the text content from the response
    const textBlock = data.content && data.content.find((b) => b.type === 'text');
    if (!textBlock || !textBlock.text) {
      renderStep4WithError('Unexpected API response format. No text content returned.');
      return;
    }

    // Parse JSON — strip markdown code fences if present
    let jsonStr = textBlock.text.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    let workout;
    try {
      workout = JSON.parse(jsonStr);
    } catch (parseErr) {
      renderStep4WithError(`Failed to parse workout data: ${parseErr.message}`);
      return;
    }

    // Validate required fields
    if (!workout.name || !Array.isArray(workout.exercises) || workout.exercises.length === 0) {
      renderStep4WithError('Invalid workout format received. Please try again.');
      return;
    }

    generatedWorkout = workout;
    renderStep5();
  } catch (err) {
    const message =
      err.name === 'TypeError' && err.message.includes('fetch')
        ? 'Network error. Please check your internet connection and try again.'
        : `Error generating workout: ${err.message}`;
    renderStep4WithError(message);
  }
}

function renderStep4WithError(message) {
  renderStep4();
  const errorContainer = document.getElementById('coach-generate-error');
  if (errorContainer) {
    errorContainer.innerHTML = `<div class="alert-banner error">${escapeHTML(message)}</div>`;
  }
}

function showError(message) {
  const errorContainer = document.getElementById('coach-generate-error');
  if (errorContainer) {
    errorContainer.innerHTML = `<div class="alert-banner error">${escapeHTML(message)}</div>`;
  }
}

// ============================================================
// Step 5: Results
// ============================================================

function renderStep5() {
  if (!generatedWorkout) return;

  const workout = generatedWorkout;

  const exerciseRowsHTML = workout.exercises
    .map((ex, index) => {
      const weightDisplay = ex.weight || '--';
      const restDisplay = ex.restSeconds
        ? `${ex.restSeconds}s rest`
        : '';

      return `
      <div class="coach-exercise-row">
        <div class="coach-exercise-detail">
          <span class="coach-exercise-num">${index + 1}</span>
          <div class="coach-exercise-info">
            <div class="coach-exercise-name">${escapeHTML(ex.name)}</div>
            <div class="coach-exercise-meta">
              ${escapeHTML(String(ex.sets))} sets &times; ${escapeHTML(String(ex.reps))} reps
              ${weightDisplay !== '--' ? ` &middot; ${escapeHTML(String(weightDisplay))}` : ''}
              ${restDisplay ? ` &middot; ${escapeHTML(restDisplay)}` : ''}
            </div>
            ${ex.notes ? `<div class="coach-exercise-meta text-secondary">${escapeHTML(ex.notes)}</div>` : ''}
          </div>
        </div>
      </div>`;
    })
    .join('');

  paneEl.innerHTML = `
    <div class="tab-pane-inner">
      <div class="coach-generated-card">
        <div class="coach-workout-header">
          <div class="coach-option-title" style="font-size:18px;margin-bottom:4px">${escapeHTML(workout.name)}</div>
          ${workout.estimatedDuration ? `<div class="coach-exercise-meta">${escapeHTML(workout.estimatedDuration)}</div>` : ''}
        </div>
      </div>

      <div class="ios-section-header">Exercises</div>
      ${exerciseRowsHTML}

      ${workout.notes ? `
        <div class="ios-section-header">Notes</div>
        <div class="coach-generated-card">
          <div class="text-subheadline">${escapeHTML(workout.notes)}</div>
        </div>
      ` : ''}

      <div id="coach-start-banner"></div>

      <button class="btn-primary" data-action="start-this-workout" style="margin-top:16px">
        Start This Workout
      </button>
      <button class="btn-secondary" data-action="generate-again" style="margin-top:10px">
        Generate Again
      </button>
    </div>`;

  attachStep5Events();
}

function attachStep5Events() {
  paneEl.addEventListener('click', handleStep5Click);
}

function handleStep5Click(e) {
  const startBtn = e.target.closest('[data-action="start-this-workout"]');
  if (startBtn) {
    paneEl.removeEventListener('click', handleStep5Click);
    createWorkoutSession();
    return;
  }

  const againBtn = e.target.closest('[data-action="generate-again"]');
  if (againBtn) {
    paneEl.removeEventListener('click', handleStep5Click);
    resetState();
    renderStep1();
  }
}

// ============================================================
// Create workout session from generated plan
// ============================================================

async function createWorkoutSession() {
  if (!generatedWorkout) return;

  const workout = generatedWorkout;
  const startBtn = paneEl.querySelector('[data-action="start-this-workout"]');
  if (startBtn) {
    startBtn.disabled = true;
    startBtn.textContent = 'Creating...';
  }

  try {
    const now = new Date().toISOString();
    const sessionId = uuid();

    // Create the session
    const session = {
      id: sessionId,
      date: now,
      name: workout.name,
      notes: workout.notes || '',
      isCompleted: false,
      startTime: now,
      endTime: null,
    };
    await sessions.add(session);

    // Create entries and sets for each exercise
    for (let index = 0; index < workout.exercises.length; index++) {
      const ex = workout.exercises[index];
      const entryId = uuid();

      const entry = {
        id: entryId,
        sessionId,
        exerciseName: ex.name,
        category: ex.category || '',
        muscleGroup: ex.muscleGroup || '',
        isCardio: (ex.category || '').toLowerCase() === 'cardio',
        order: index,
      };
      await entries.add(entry);

      const setCount = parseInt(ex.sets, 10) || 3;
      for (let i = 0; i < setCount; i++) {
        const set = {
          id: uuid(),
          entryId,
          setNumber: i + 1,
          reps: parseInt(ex.reps, 10) || 0,
          weight: parseFloat(ex.weight) || 0,
          duration: 0,
          isCompleted: false,
        };
        await sets.add(set);
      }
    }

    // Show success banner
    const bannerEl = document.getElementById('coach-start-banner');
    if (bannerEl) {
      bannerEl.innerHTML = `<div class="alert-banner success">Workout created! Switch to the Workout tab to begin.</div>`;
    }

    if (startBtn) {
      startBtn.disabled = true;
      startBtn.textContent = 'Workout Created';
    }
  } catch (err) {
    const bannerEl = document.getElementById('coach-start-banner');
    if (bannerEl) {
      bannerEl.innerHTML = `<div class="alert-banner error">Failed to create workout: ${escapeHTML(err.message)}</div>`;
    }
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.textContent = 'Start This Workout';
    }
  }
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
