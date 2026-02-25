// ============================================================
// Exercise Seed Data — Full Gym Coverage
// ============================================================

let _id = 0;
function eid() { return `ex_${++_id}`; }

export const EXERCISE_SEED = [
  // --- Chest ---
  { id: eid(), name: 'Barbell Bench Press', category: 'Barbell', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Incline Barbell Press', category: 'Barbell', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dumbbell Bench Press', category: 'Dumbbell', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Incline Dumbbell Press', category: 'Dumbbell', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dumbbell Flyes', category: 'Dumbbell', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Crossover', category: 'Cable', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Chest Press Machine', category: 'Machine', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Push-Up', category: 'Bodyweight', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dips (Chest)', category: 'Bodyweight', muscleGroup: 'Chest', isCardio: false, isCustom: false },
  { id: eid(), name: 'Pec Deck', category: 'Machine', muscleGroup: 'Chest', isCardio: false, isCustom: false },

  // --- Back ---
  { id: eid(), name: 'Barbell Row', category: 'Barbell', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Deadlift', category: 'Barbell', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Pull-Up', category: 'Bodyweight', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Chin-Up', category: 'Bodyweight', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Lat Pulldown', category: 'Cable', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Seated Cable Row', category: 'Cable', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dumbbell Row', category: 'Dumbbell', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'T-Bar Row', category: 'Barbell', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Face Pull', category: 'Cable', muscleGroup: 'Back', isCardio: false, isCustom: false },
  { id: eid(), name: 'Back Extension', category: 'Bodyweight', muscleGroup: 'Back', isCardio: false, isCustom: false },

  // --- Shoulders ---
  { id: eid(), name: 'Overhead Press', category: 'Barbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dumbbell Shoulder Press', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Lateral Raise', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Front Raise', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Rear Delt Fly', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Arnold Press', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Lateral Raise', category: 'Cable', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Shoulder Press Machine', category: 'Machine', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Upright Row', category: 'Barbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },
  { id: eid(), name: 'Shrugs', category: 'Dumbbell', muscleGroup: 'Shoulders', isCardio: false, isCustom: false },

  // --- Biceps ---
  { id: eid(), name: 'Barbell Curl', category: 'Barbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dumbbell Curl', category: 'Dumbbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Hammer Curl', category: 'Dumbbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Preacher Curl', category: 'Dumbbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Curl', category: 'Cable', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Incline Dumbbell Curl', category: 'Dumbbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Concentration Curl', category: 'Dumbbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'EZ-Bar Curl', category: 'Barbell', muscleGroup: 'Biceps', isCardio: false, isCustom: false },

  // --- Triceps ---
  { id: eid(), name: 'Tricep Pushdown', category: 'Cable', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Overhead Tricep Extension', category: 'Dumbbell', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Skull Crusher', category: 'Barbell', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Close-Grip Bench Press', category: 'Barbell', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Tricep Dips', category: 'Bodyweight', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Overhead Extension', category: 'Cable', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Diamond Push-Up', category: 'Bodyweight', muscleGroup: 'Triceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Tricep Kickback', category: 'Dumbbell', muscleGroup: 'Triceps', isCardio: false, isCustom: false },

  // --- Quadriceps ---
  { id: eid(), name: 'Barbell Squat', category: 'Barbell', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Front Squat', category: 'Barbell', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Leg Press', category: 'Machine', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Leg Extension', category: 'Machine', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Bulgarian Split Squat', category: 'Dumbbell', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Goblet Squat', category: 'Dumbbell', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Hack Squat', category: 'Machine', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Lunges', category: 'Dumbbell', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },
  { id: eid(), name: 'Wall Sit', category: 'Bodyweight', muscleGroup: 'Quadriceps', isCardio: false, isCustom: false },

  // --- Hamstrings ---
  { id: eid(), name: 'Romanian Deadlift', category: 'Barbell', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },
  { id: eid(), name: 'Lying Leg Curl', category: 'Machine', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },
  { id: eid(), name: 'Seated Leg Curl', category: 'Machine', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },
  { id: eid(), name: 'Stiff-Leg Deadlift', category: 'Dumbbell', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },
  { id: eid(), name: 'Good Morning', category: 'Barbell', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },
  { id: eid(), name: 'Nordic Hamstring Curl', category: 'Bodyweight', muscleGroup: 'Hamstrings', isCardio: false, isCustom: false },

  // --- Glutes ---
  { id: eid(), name: 'Hip Thrust', category: 'Barbell', muscleGroup: 'Glutes', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Kickback', category: 'Cable', muscleGroup: 'Glutes', isCardio: false, isCustom: false },
  { id: eid(), name: 'Glute Bridge', category: 'Bodyweight', muscleGroup: 'Glutes', isCardio: false, isCustom: false },
  { id: eid(), name: 'Sumo Deadlift', category: 'Barbell', muscleGroup: 'Glutes', isCardio: false, isCustom: false },
  { id: eid(), name: 'Step-Up', category: 'Dumbbell', muscleGroup: 'Glutes', isCardio: false, isCustom: false },

  // --- Calves ---
  { id: eid(), name: 'Standing Calf Raise', category: 'Machine', muscleGroup: 'Calves', isCardio: false, isCustom: false },
  { id: eid(), name: 'Seated Calf Raise', category: 'Machine', muscleGroup: 'Calves', isCardio: false, isCustom: false },
  { id: eid(), name: 'Bodyweight Calf Raise', category: 'Bodyweight', muscleGroup: 'Calves', isCardio: false, isCustom: false },

  // --- Core ---
  { id: eid(), name: 'Plank', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Crunch', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Hanging Leg Raise', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Russian Twist', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Ab Wheel Rollout', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Cable Crunch', category: 'Cable', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Mountain Climber', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dead Bug', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },
  { id: eid(), name: 'Side Plank', category: 'Bodyweight', muscleGroup: 'Core', isCardio: false, isCustom: false },

  // --- Cardio ---
  { id: eid(), name: 'Treadmill Run', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Stationary Bike', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Rowing Machine', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Elliptical', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Stair Climber', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Jump Rope', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Battle Ropes', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Burpees', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },
  { id: eid(), name: 'Kettlebell Swing', category: 'Cardio', muscleGroup: 'Cardio', isCardio: true, isCustom: false },

  // --- Flexibility ---
  { id: eid(), name: 'Foam Rolling', category: 'Flexibility', muscleGroup: 'Full Body', isCardio: false, isCustom: false },
  { id: eid(), name: 'Yoga Flow', category: 'Flexibility', muscleGroup: 'Full Body', isCardio: false, isCustom: false },
  { id: eid(), name: 'Static Stretching', category: 'Flexibility', muscleGroup: 'Full Body', isCardio: false, isCustom: false },
  { id: eid(), name: 'Dynamic Stretching', category: 'Flexibility', muscleGroup: 'Full Body', isCardio: false, isCustom: false },
];

export const CATEGORIES = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Cardio', 'Flexibility'];

export const MUSCLE_GROUPS = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
  'Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Core',
  'Cardio', 'Full Body',
];
