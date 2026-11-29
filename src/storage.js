const STORAGE_KEY = 'bounce_remastered_save_v1';

const DEFAULT_STATE = {
  unlockedLevel: 1,
  allTimeBestScore: 0,
  settings: {
    sfx: true,
    bgm: true,
  },
  levels: {}, // { [levelId]: { completed: boolean, stars: number, bestScore: number, bestTimeMs: number } }
};

/**
 * Loads persisted game progress and settings from localStorage.
 */
export function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Number(parsed.unlockedLevel) || 1,
      allTimeBestScore: Number(parsed.allTimeBestScore) || 0,
      settings: {
        sfx: parsed.settings?.sfx ?? true,
        bgm: parsed.settings?.bgm ?? true,
      },
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

/**
 * Persists game progress and settings to localStorage.
 */
export function saveGameData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

/**
 * Records a completed level run, updating stars, high scores, and unlocked progression.
 * Returns { isNewRecord, totalStars }.
 */
export function recordLevelCompletion(data, levelId, score, stars, timeMs, totalPlayableLevels) {
  const prev = data.levels[levelId] || {
    completed: false,
    stars: 0,
    bestScore: 0,
    bestTimeMs: Infinity,
  };

  const isNewRecord = score > prev.bestScore;
  data.levels[levelId] = {
    completed: true,
    stars: Math.max(prev.stars, stars),
    bestScore: Math.max(prev.bestScore, score),
    bestTimeMs: Math.min(prev.bestTimeMs || Infinity, timeMs),
  };

  if (levelId >= data.unlockedLevel && levelId < totalPlayableLevels) {
    data.unlockedLevel = levelId + 1;
  }

  // Recompute total best score across all levels for All-Time Record
  const sumBest = Object.values(data.levels).reduce((acc, lvl) => acc + (lvl.bestScore || 0), 0);
  data.allTimeBestScore = Math.max(data.allTimeBestScore, sumBest);

  saveGameData(data);
  return { isNewRecord };
}

/**
 * Returns total stars earned across all levels.
 */
export function getTotalStars(data) {
  return Object.values(data.levels).reduce((acc, lvl) => acc + (lvl.stars || 0), 0);
}
