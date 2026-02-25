// ============================================================
// IndexedDB Persistence Layer
// ============================================================

const DB_NAME = 'WorkoutDB';
const DB_VERSION = 1;

let db = null;

export async function initDB() {
  if (db) return db;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const database = e.target.result;

      // Exercises catalog
      if (!database.objectStoreNames.contains('exercises')) {
        const store = database.createObjectStore('exercises', { keyPath: 'id' });
        store.createIndex('name', 'name', { unique: false });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('muscleGroup', 'muscleGroup', { unique: false });
      }

      // Workout sessions
      if (!database.objectStoreNames.contains('sessions')) {
        const store = database.createObjectStore('sessions', { keyPath: 'id' });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('isCompleted', 'isCompleted', { unique: false });
      }

      // Exercise entries within a session
      if (!database.objectStoreNames.contains('entries')) {
        const store = database.createObjectStore('entries', { keyPath: 'id' });
        store.createIndex('sessionId', 'sessionId', { unique: false });
      }

      // Individual sets within an entry
      if (!database.objectStoreNames.contains('sets')) {
        const store = database.createObjectStore('sets', { keyPath: 'id' });
        store.createIndex('entryId', 'entryId', { unique: false });
      }

      // Key-value settings
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'key' });
      }
    };

    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };

    request.onerror = (e) => {
      reject(e.target.error);
    };
  });
}

// --- Generic helpers ---

function tx(storeName, mode = 'readonly') {
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
}

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// --- Exercises ---

export const exercises = {
  async getAll() {
    return promisify(tx('exercises').getAll());
  },

  async getByCategory(category) {
    return promisify(tx('exercises').index('category').getAll(category));
  },

  async getByMuscleGroup(muscleGroup) {
    return promisify(tx('exercises').index('muscleGroup').getAll(muscleGroup));
  },

  async add(exercise) {
    return promisify(tx('exercises', 'readwrite').put(exercise));
  },

  async addMany(exerciseList) {
    const store = tx('exercises', 'readwrite');
    for (const ex of exerciseList) {
      store.put(ex);
    }
    return new Promise((resolve, reject) => {
      store.transaction.oncomplete = () => resolve();
      store.transaction.onerror = (e) => reject(e.target.error);
    });
  },

  async remove(id) {
    return promisify(tx('exercises', 'readwrite').delete(id));
  },

  async count() {
    return promisify(tx('exercises').count());
  },
};

// --- Sessions ---

export const sessions = {
  async getAll() {
    const all = await promisify(tx('sessions').getAll());
    return all.sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  async get(id) {
    return promisify(tx('sessions').get(id));
  },

  async getCompleted() {
    const all = await promisify(tx('sessions').getAll());
    return all
      .filter((s) => s.isCompleted)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  async getActive() {
    const all = await promisify(tx('sessions').getAll());
    return all.find((s) => !s.isCompleted) || null;
  },

  async add(session) {
    return promisify(tx('sessions', 'readwrite').put(session));
  },

  async update(session) {
    return promisify(tx('sessions', 'readwrite').put(session));
  },

  async remove(id) {
    // Also remove all entries and sets for this session
    const entryList = await entries.getBySession(id);
    for (const entry of entryList) {
      await sets.removeByEntry(entry.id);
    }
    await entries.removeBySession(id);
    return promisify(tx('sessions', 'readwrite').delete(id));
  },
};

// --- Entries ---

export const entries = {
  async getBySession(sessionId) {
    const all = await promisify(tx('entries').index('sessionId').getAll(sessionId));
    return all.sort((a, b) => a.order - b.order);
  },

  async get(id) {
    return promisify(tx('entries').get(id));
  },

  async add(entry) {
    return promisify(tx('entries', 'readwrite').put(entry));
  },

  async update(entry) {
    return promisify(tx('entries', 'readwrite').put(entry));
  },

  async remove(id) {
    await sets.removeByEntry(id);
    return promisify(tx('entries', 'readwrite').delete(id));
  },

  async removeBySession(sessionId) {
    const list = await this.getBySession(sessionId);
    const store = tx('entries', 'readwrite');
    for (const entry of list) {
      store.delete(entry.id);
    }
    return new Promise((resolve, reject) => {
      store.transaction.oncomplete = () => resolve();
      store.transaction.onerror = (e) => reject(e.target.error);
    });
  },
};

// --- Sets ---

export const sets = {
  async getByEntry(entryId) {
    const all = await promisify(tx('sets').index('entryId').getAll(entryId));
    return all.sort((a, b) => a.setNumber - b.setNumber);
  },

  async get(id) {
    return promisify(tx('sets').get(id));
  },

  async add(set) {
    return promisify(tx('sets', 'readwrite').put(set));
  },

  async update(set) {
    return promisify(tx('sets', 'readwrite').put(set));
  },

  async remove(id) {
    return promisify(tx('sets', 'readwrite').delete(id));
  },

  async removeByEntry(entryId) {
    const list = await this.getByEntry(entryId);
    if (list.length === 0) return;
    const store = tx('sets', 'readwrite');
    for (const s of list) {
      store.delete(s.id);
    }
    return new Promise((resolve, reject) => {
      store.transaction.oncomplete = () => resolve();
      store.transaction.onerror = (e) => reject(e.target.error);
    });
  },
};

// --- Settings ---

export const settings = {
  async get(key, fallback = null) {
    const result = await promisify(tx('settings').get(key));
    return result ? result.value : fallback;
  },

  async set(key, value) {
    return promisify(tx('settings', 'readwrite').put({ key, value }));
  },

  async remove(key) {
    return promisify(tx('settings', 'readwrite').delete(key));
  },
};

// --- Full session hydration (session + entries + sets) ---

export async function getFullSession(sessionId) {
  const session = await sessions.get(sessionId);
  if (!session) return null;

  session.entries = await entries.getBySession(sessionId);
  for (const entry of session.entries) {
    entry.sets = await sets.getByEntry(entry.id);
  }
  return session;
}

export async function getAllCompletedFull() {
  const completed = await sessions.getCompleted();
  const full = [];
  for (const session of completed) {
    session.entries = await entries.getBySession(session.id);
    for (const entry of session.entries) {
      entry.sets = await sets.getByEntry(entry.id);
    }
    full.push(session);
  }
  return full;
}
