import { LEVELS, GRID_SLOTS } from './levels.js';
import { GameSimulation } from './physics.js';
import { renderGame } from './renderer.js';
import { SoundEngine } from './audio.js';
import { loadSaveData, saveGameData, recordLevelCompletion, getTotalStars } from './storage.js';

const FIXED_DT = 1 / 60;

// Application state
let saveData = loadSaveData();
const sound = new SoundEngine(saveData.settings.sfx, saveData.settings.bgm);

let currentScreen = 'title'; // 'title' | 'levels' | 'playing' | 'paused' | 'complete' | 'gameover'
let currentLevelIndex = 0;
let sim = null;
let rafId = null;
let lastFrameTime = 0;
let accumulator = 0;
let toastTimeout = null;

// Input state synced between keyboard and touch buttons
const input = {
  left: false,
  right: false,
  jump: false,
};

// DOM Elements
const screens = {
  title: document.getElementById('screen-title'),
  levels: document.getElementById('screen-levels'),
  gameplay: document.getElementById('screen-gameplay'),
};

const modalBackdrop = document.getElementById('modal-backdrop');
const modals = {
  pause: document.getElementById('modal-pause'),
  complete: document.getElementById('modal-complete'),
  gameover: document.getElementById('modal-gameover'),
};

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Formatters
function formatScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatTime(ms) {
  const totalSec = Math.max(0, ms / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(Math.floor(totalSec % 60)).padStart(2, '0');
  const hnds = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
  return `${mins}:${secs}.${hnds}`;
}

// =========================================================
// SCREEN & MODAL NAVIGATION
// =========================================================
function showScreen(target) {
  currentScreen = target;
  screens.title.classList.toggle('hidden', target !== 'title');
  screens.levels.classList.toggle('hidden', target !== 'levels');
  screens.gameplay.classList.toggle('hidden', !['playing', 'paused', 'complete', 'gameover'].includes(target));

  modalBackdrop.classList.add('hidden');
  modals.pause.classList.add('hidden');
  modals.complete.classList.add('hidden');
  modals.gameover.classList.add('hidden');

  const statusEl = document.getElementById('telemetry-status');
  if (target === 'title') {
    statusEl.textContent = 'ENGINE READY';
    refreshTitleUI();
    stopLoop();
  } else if (target === 'levels') {
    statusEl.textContent = 'STAGE SELECT';
    renderLevelGrid();
    stopLoop();
  } else if (target === 'playing') {
    statusEl.textContent = 'SIMULATION ACTIVE';
    startLoop();
  }
}

function showModal(type) {
  currentScreen = type;
  modalBackdrop.classList.remove('hidden');
  modals.pause.classList.toggle('hidden', type !== 'pause');
  modals.complete.classList.toggle('hidden', type !== 'complete');
  modals.gameover.classList.toggle('hidden', type !== 'gameover');

  const statusEl = document.getElementById('telemetry-status');
  statusEl.textContent = type === 'pause' ? 'PAUSED' : type === 'complete' ? 'STAGE CLEARED' : 'GAME OVER';
}

// =========================================================
// AUDIO UI SYNC
// =========================================================
function syncAudioUI() {
  const sfxOn = saveData.settings.sfx;
  const bgmOn = saveData.settings.bgm;

  // Header buttons
  const hdrSfxIcon = document.getElementById('hdr-sfx-icon');
  const hdrSfxDot = document.getElementById('hdr-sfx-dot');
  hdrSfxIcon.textContent = sfxOn ? 'volume_up' : 'volume_off';
  hdrSfxDot.style.opacity = sfxOn ? '1' : '0.2';

  const hdrBgmIcon = document.getElementById('hdr-bgm-icon');
  const hdrBgmDot = document.getElementById('hdr-bgm-dot');
  hdrBgmIcon.textContent = bgmOn ? 'music_note' : 'music_off';
  hdrBgmDot.style.opacity = bgmOn ? '1' : '0.2';

  // Title buttons
  const titleSfxBtn = document.getElementById('title-toggle-sfx');
  const titleBgmBtn = document.getElementById('title-toggle-bgm');
  titleSfxBtn.style.opacity = sfxOn ? '1' : '0.55';
  titleSfxBtn.querySelector('.audio-dot').style.opacity = sfxOn ? '1' : '0.2';
  titleBgmBtn.style.opacity = bgmOn ? '1' : '0.55';
  titleBgmBtn.querySelector('.audio-dot').style.opacity = bgmOn ? '1' : '0.2';

  // HUD audio quick toggle
  const hudAudioIcon = document.getElementById('hud-audio-icon');
  hudAudioIcon.textContent = sfxOn ? 'volume_up' : 'volume_off';
  hudAudioIcon.classList.toggle('text-primary', sfxOn);
  hudAudioIcon.classList.toggle('text-outline', !sfxOn);
}

function toggleSfx() {
  sound.ensureContext();
  saveData.settings.sfx = !saveData.settings.sfx;
  sound.setSfxEnabled(saveData.settings.sfx);
  saveGameData(saveData);
  syncAudioUI();
  sound.playClick();
}

function toggleBgm() {
  sound.ensureContext();
  saveData.settings.bgm = !saveData.settings.bgm;
  sound.setBgmEnabled(saveData.settings.bgm);
  saveGameData(saveData);
  syncAudioUI();
  sound.playClick();
}

// =========================================================
// TITLE & LEVEL SELECT UI
// =========================================================
function refreshTitleUI() {
  document.getElementById('title-high-score').textContent = formatScore(saveData.allTimeBestScore);
  const totalStars = getTotalStars(saveData);
  document.getElementById('title-stars-badge').textContent = `${totalStars}/${LEVELS.length * 3} ★`;
}

function renderLevelGrid() {
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';

  const totalStars = getTotalStars(saveData);
  document.getElementById('levels-total-stars').textContent = String(totalStars);

  for (const slot of GRID_SLOTS) {
    const levelRecord = saveData.levels[slot.id];
    const isCompleted = Boolean(levelRecord?.completed);
    const isUnlocked = slot.playable && slot.id <= saveData.unlockedLevel;
    const isCurrentTarget = slot.playable && slot.id === saveData.unlockedLevel && !isCompleted;

    const card = document.createElement('div');
    const numStr = String(slot.id).padStart(2, '0');

    if (isCompleted) {
      // Completed Card (Crimson Gradient + 3-Star Rating + High Score)
      const stars = levelRecord.stars || 1;
      const starIcons = [1, 2, 3]
        .map(
          (i) =>
            `<span class="material-symbols-outlined ${i <= stars ? 'text-tertiary' : 'text-surface-variant'} text-[16px] sm:text-[18px]" style="font-variation-settings: 'FILL' ${i <= stars ? 1 : 0};">star</span>`
        )
        .join('');

      card.className =
        'group relative flex flex-col justify-between p-3 sm:p-4 rounded-xl bg-gradient-to-b from-secondary-container via-secondary-container/90 to-surface-container-high shadow-[0_4px_0_#410000,0_10px_24px_rgba(230,0,0,0.25)] hover:scale-[1.02] active:translate-y-1 transition-all cursor-pointer';
      card.innerHTML = `
        <div class="flex items-start justify-between">
          <span class="font-display-hero-mobile text-2xl sm:text-3xl font-bold text-on-secondary-container tracking-tighter drop-shadow-md">${numStr}</span>
          <span class="px-2 py-0.5 rounded-full bg-surface-container-lowest/80 text-primary font-hud-counter text-[10px] uppercase tracking-wide">Clear</span>
        </div>
        <div class="my-1.5 flex flex-col gap-1">
          <div class="flex items-center gap-0.5">${starIcons}</div>
          <div class="flex items-center justify-between text-on-secondary-container/90">
            <span class="font-label-caps text-[9px] sm:text-[10px] uppercase opacity-75">High Score</span>
            <span class="font-hud-counter text-[11px] sm:text-[12px] font-bold text-tertiary-fixed tabular-nums">${formatScore(levelRecord.bestScore)}</span>
          </div>
        </div>
        <div class="w-full flex items-center justify-between bg-surface-container-lowest/40 px-2 py-1 rounded">
          <span class="font-hud-counter text-[10px] text-on-surface-variant flex items-center gap-1 tabular-nums">
            <span class="material-symbols-outlined text-[12px] text-primary">timer</span> ${formatTime(levelRecord.bestTimeMs)}
          </span>
          <span class="material-symbols-outlined text-primary text-[15px]">check_circle</span>
        </div>
      `;
      card.addEventListener('click', () => {
        sound.ensureContext();
        sound.playClick();
        startLevel(slot.id - 1);
      });
    } else if (isUnlocked || isCurrentTarget) {
      // Unlocked / Current Target Card (Emerald Pulse)
      card.className =
        'relative flex flex-col justify-between p-3 sm:p-4 rounded-xl bg-surface-container-highest shadow-[0_0_24px_rgba(78,222,163,0.35),0_4px_0_#005236] animate-pulse transition-all cursor-pointer';
      card.innerHTML = `
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-1.5">
            <span class="font-display-hero-mobile text-2xl sm:text-3xl font-bold text-primary tracking-tighter">${numStr}</span>
            <div class="w-4 h-4 rounded-full bg-secondary-container shadow-[0_0_10px_rgba(230,0,0,0.8)] relative">
              <span class="w-1.5 h-1.5 rounded-full bg-secondary-fixed absolute top-0.5 left-1"></span>
            </div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label-caps text-[10px] font-bold uppercase tracking-wider">Target</span>
        </div>
        <div class="my-1.5 flex flex-col gap-0.5">
          <span class="font-headline-sm text-xs sm:text-sm font-bold text-on-surface truncate">${slot.name}</span>
          <span class="font-hud-counter text-[10px] text-primary">READY TO DEPLOY</span>
        </div>
        <div class="w-full py-1.5 px-2 rounded-full bg-primary-container text-on-primary-container font-button-text text-xs font-bold flex items-center justify-center gap-1 shadow-[0_3px_0_#005236]">
          <span>PLAY NOW</span>
          <span class="material-symbols-outlined text-[15px]">play_arrow</span>
        </div>
      `;
      card.addEventListener('click', () => {
        sound.ensureContext();
        sound.playClick();
        startLevel(slot.id - 1);
      });
    } else {
      // Locked Card
      card.className =
        'relative flex flex-col justify-between p-3 sm:p-4 rounded-xl bg-surface-container-low opacity-50 shadow-[0_4px_0_#060e20]';
      card.innerHTML = `
        <div class="flex items-start justify-between text-on-surface-variant">
          <span class="font-display-hero-mobile text-2xl sm:text-3xl font-bold tracking-tighter opacity-35">${numStr}</span>
          <span class="material-symbols-outlined text-outline text-[18px]">${slot.isBoss ? 'skull' : 'lock'}</span>
        </div>
        <div class="my-1 flex flex-col items-center justify-center text-center">
          <span class="font-label-caps text-[10px] font-bold ${slot.isBoss ? 'text-error' : 'text-outline'} uppercase tracking-wider">${slot.playable ? 'Locked' : slot.name}</span>
          <span class="font-hud-counter text-[10px] text-outline mt-0.5">${slot.playable ? `Pass Level ${String(slot.id - 1).padStart(2, '0')}` : `${slot.sector} Preview`}</span>
        </div>
        <div class="w-full text-center py-1 rounded bg-surface-container-lowest/50 text-outline font-label-caps text-[9px] uppercase">
          ${slot.playable ? 'Locked Stage' : 'Coming Soon'}
        </div>
      `;
    }

    grid.appendChild(card);
  }
}

// =========================================================
// GAMEPLAY LIFECYCLE
// =========================================================
function startLevel(index) {
  currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  const level = LEVELS[currentLevelIndex];

  input.left = false;
  input.right = false;
  input.jump = false;

  sim = new GameSimulation(level, sound, {
    onHudUpdate: updateGameplayHud,
    onToast: showToast,
    onLevelComplete: handleLevelComplete,
    onGameOver: handleGameOver,
  });

  document.getElementById('hud-level-name').textContent = `LEVEL ${String(level.id).padStart(2, '0')} — ${level.name}`;
  updateGameplayHud();
  showScreen('playing');

  if (saveData.settings.bgm) {
    sound.startBgm();
  }
}

function updateGameplayHud() {
  if (!sim) return;
  document.getElementById('hud-score').textContent = formatScore(sim.score);
  document.getElementById('hud-rings-collected').textContent = String(sim.ringsCollected).padStart(2, '0');
  document.getElementById('hud-rings-total').textContent = String(sim.totalRings).padStart(2, '0');

  const gateDot = document.getElementById('hud-gate-dot');
  gateDot.className = sim.gateOpen
    ? 'w-2 h-2 rounded-full bg-primary animate-ping'
    : 'w-2 h-2 rounded-full bg-tertiary animate-pulse';

  const livesContainer = document.getElementById('hud-lives');
  livesContainer.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const slot = document.createElement('div');
    if (i < sim.lives) {
      slot.className =
        'relative w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-secondary-container shadow-[0_0_8px_rgba(230,0,0,0.6)] flex items-center justify-center';
      slot.innerHTML =
        '<span class="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-secondary-fixed opacity-90"></span>';
    } else {
      slot.className = 'w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-surface-variant/80 flex items-center justify-center opacity-40';
      slot.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-on-surface-variant"></span>';
    }
    livesContainer.appendChild(slot);
  }
}

function showToast(message) {
  const toast = document.getElementById('gameplay-toast');
  document.getElementById('gameplay-toast-text').textContent = message;
  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100', 'translate-y-1');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-1');
    toast.classList.add('opacity-0');
  }, 1600);
}

function handleLevelComplete(stats) {
  const level = LEVELS[currentLevelIndex];
  const elapsedSec = stats.elapsedMs / 1000;
  const timeBonus = Math.max(0, Math.round((level.parTimeSec - elapsedSec) * 50));
  const livesBonus = stats.livesRemaining * 1000;
  const totalScore = stats.ringScore + timeBonus + livesBonus;

  let stars = 1;
  if (stats.ringsCollected >= stats.totalRings) stars += 1;
  if (elapsedSec <= level.parTimeSec) stars += 1;

  const { isNewRecord } = recordLevelCompletion(
    saveData,
    level.id,
    totalScore,
    stars,
    stats.elapsedMs,
    LEVELS.length
  );

  // Populate Level Complete Modal
  document.getElementById('complete-title').textContent = `LEVEL ${String(level.id).padStart(2, '0')} CLEARED!`;
  document.getElementById('complete-subtitle').textContent = `${level.world} • ${level.name}`;
  document.getElementById('complete-badge').textContent = stars === 3 ? 'PERFECT RUN' : 'STAGE CLEAR';

  const starLabels = ['CLEARED', 'ALL RINGS', 'SPEED RUN'];
  const starsEl = document.getElementById('complete-stars');
  starsEl.innerHTML = starLabels
    .map((label, idx) => {
      const earned = idx < stars;
      const isCenter = idx === 1;
      return `
        <div class="relative flex flex-col items-center ${isCenter ? '-mt-3' : ''}">
          <div class="${isCenter ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-14 h-14 sm:w-16 sm:h-16'} rounded-2xl bg-surface-container-high shadow-[inset_0_2px_4px_rgba(255,255,255,0.1),0_6px_0_#131b2e] flex items-center justify-center">
            <span class="material-symbols-outlined ${earned ? 'text-tertiary drop-shadow-[0_0_16px_rgba(255,186,39,0.7)]' : 'text-outline-variant'} ${isCenter ? 'text-[44px] sm:text-[56px]' : 'text-[34px] sm:text-[42px]'}" style="font-variation-settings: 'FILL' ${earned ? 1 : 0};">star</span>
          </div>
          <span class="mt-1.5 font-label-caps text-[9px] sm:text-[10px] ${earned ? 'text-tertiary' : 'text-outline'} font-bold tracking-wider uppercase">${label}</span>
        </div>
      `;
    })
    .join('');

  document.getElementById('complete-rings-ratio').textContent =
    `${String(stats.ringsCollected).padStart(2, '0')} / ${String(stats.totalRings).padStart(2, '0')}`;
  document.getElementById('complete-rings-pts').textContent = `+${stats.ringScore.toLocaleString()} PTS`;
  document.getElementById('complete-time').textContent = formatTime(stats.elapsedMs);
  document.getElementById('complete-time-pts').textContent = `+${timeBonus.toLocaleString()} PTS`;
  document.getElementById('complete-lives-count').textContent = `${stats.livesRemaining} × 1,000`;
  document.getElementById('complete-lives-pts').textContent = `+${livesBonus.toLocaleString()} PTS`;
  document.getElementById('complete-total-score').textContent = formatScore(totalScore);
  document.getElementById('complete-new-record').classList.toggle('hidden', !isNewRecord);

  const hasNext = currentLevelIndex + 1 < LEVELS.length;
  document.getElementById('btn-complete-next-label').textContent = hasNext ? 'NEXT LEVEL' : 'PLAY AGAIN';

  showModal('complete');
}

function handleGameOver() {
  showModal('gameover');
}

function pauseGame() {
  if (currentScreen !== 'playing') return;
  const level = LEVELS[currentLevelIndex];
  document.getElementById('pause-subtitle').textContent = `LEVEL ${String(level.id).padStart(2, '0')} • SUSPENDED`;
  showModal('pause');
}

function resumeGame() {
  if (currentScreen !== 'pause') return;
  modalBackdrop.classList.add('hidden');
  modals.pause.classList.add('hidden');
  currentScreen = 'playing';
  document.getElementById('telemetry-status').textContent = 'SIMULATION ACTIVE';
  lastFrameTime = performance.now();
}

// =========================================================
// 60 FPS GAME LOOP
// =========================================================
function loop(now) {
  rafId = requestAnimationFrame(loop);
  const rawDt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (currentScreen === 'playing' && sim) {
    accumulator += rawDt;
    while (accumulator >= FIXED_DT) {
      sim.step(FIXED_DT, input);
      accumulator -= FIXED_DT;
    }
    renderGame(ctx, sim);
  } else if (sim) {
    // Keep rendering frozen background frame behind modal
    renderGame(ctx, sim);
  }
}

function startLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  lastFrameTime = performance.now();
  accumulator = 0;
  rafId = requestAnimationFrame(loop);
}

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

// =========================================================
// INPUT BINDINGS (KEYBOARD + TOUCH)
// =========================================================
window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    input.left = true;
    document.getElementById('ctrl-left').classList.add('is-pressed');
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    input.right = true;
    document.getElementById('ctrl-right').classList.add('is-pressed');
  } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    if (currentScreen === 'playing') e.preventDefault();
    input.jump = true;
    document.getElementById('ctrl-jump').classList.add('is-pressed');
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (currentScreen === 'playing') pauseGame();
    else if (currentScreen === 'pause') resumeGame();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    input.left = false;
    document.getElementById('ctrl-left').classList.remove('is-pressed');
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    input.right = false;
    document.getElementById('ctrl-right').classList.remove('is-pressed');
  } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    input.jump = false;
    document.getElementById('ctrl-jump').classList.remove('is-pressed');
  }
});

function bindTouchButton(el, key) {
  const press = (e) => {
    e.preventDefault();
    sound.ensureContext();
    input[key] = true;
    el.classList.add('is-pressed');
  };
  const release = (e) => {
    e.preventDefault();
    input[key] = false;
    el.classList.remove('is-pressed');
  };
  el.addEventListener('pointerdown', press);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}

bindTouchButton(document.getElementById('ctrl-left'), 'left');
bindTouchButton(document.getElementById('ctrl-right'), 'right');
bindTouchButton(document.getElementById('ctrl-jump'), 'jump');

// =========================================================
// UI BUTTON WIRING
// =========================================================
document.getElementById('header-home-btn').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('hdr-levels-btn').addEventListener('click', () => {
  sound.playClick();
  showScreen('levels');
});

document.getElementById('hdr-toggle-sfx').addEventListener('click', toggleSfx);
document.getElementById('hdr-toggle-bgm').addEventListener('click', toggleBgm);
document.getElementById('title-toggle-sfx').addEventListener('click', toggleSfx);
document.getElementById('title-toggle-bgm').addEventListener('click', toggleBgm);
document.getElementById('btn-hud-audio').addEventListener('click', toggleSfx);

document.getElementById('title-hero-ball').addEventListener('click', () => {
  sound.ensureContext();
  sound.playBounce(0.9);
  const el = document.getElementById('title-hero-ball');
  el.classList.add('scale-125', '-translate-y-4');
  setTimeout(() => el.classList.remove('scale-125', '-translate-y-4'), 220);
});

document.getElementById('btn-title-play').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  const targetIdx = Math.min(LEVELS.length - 1, Math.max(0, saveData.unlockedLevel - 1));
  startLevel(targetIdx);
});

document.getElementById('btn-title-levels').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  showScreen('levels');
});

document.getElementById('btn-levels-back').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('btn-hud-pause').addEventListener('click', () => {
  sound.playClick();
  pauseGame();
});

document.getElementById('btn-pause-resume').addEventListener('click', () => {
  sound.playClick();
  resumeGame();
});

document.getElementById('btn-pause-replay').addEventListener('click', () => {
  sound.playClick();
  startLevel(currentLevelIndex);
});

document.getElementById('btn-pause-levels').addEventListener('click', () => {
  sound.playClick();
  showScreen('levels');
});

document.getElementById('btn-pause-menu').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('btn-complete-replay').addEventListener('click', () => {
  sound.playClick();
  startLevel(currentLevelIndex);
});

document.getElementById('btn-complete-next').addEventListener('click', () => {
  sound.playClick();
  const nextIdx = currentLevelIndex + 1 < LEVELS.length ? currentLevelIndex + 1 : 0;
  startLevel(nextIdx);
});

document.getElementById('btn-complete-menu').addEventListener('click', () => {
  sound.playClick();
  showScreen('levels');
});

document.getElementById('btn-gameover-retry').addEventListener('click', () => {
  sound.playClick();
  startLevel(currentLevelIndex);
});

document.getElementById('btn-gameover-levels').addEventListener('click', () => {
  sound.playClick();
  showScreen('levels');
});

// Initialize UI
syncAudioUI();
showScreen('title');
