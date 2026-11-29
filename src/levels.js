/**
 * Level definitions for BOUNCE: Red Ball Remastered.
 * Coordinate space: height = 900, variable width >= 1600.
 */
export const LEVELS = [
  {
    id: 1,
    name: 'GREEN VALLEY',
    world: 'WORLD 01',
    parTimeSec: 45,
    width: 2800,
    spawn: { x: 140, y: 680 },
    platforms: [
      // Starting ground
      { x: 0, y: 740, w: 820, h: 160 },
      // Raised step
      { x: 340, y: 630, w: 180, h: 110 },
      // Mid ground after spike pit
      { x: 1120, y: 740, w: 680, h: 160 },
      // Elevated bonus platform
      { x: 1320, y: 550, w: 260, h: 48 },
      // Final ground to exit gate
      { x: 1960, y: 740, w: 840, h: 160 },
      // Step before gate
      { x: 2100, y: 630, w: 160, h: 110 },
    ],
    spikes: [
      // Pit 1
      { x: 820, y: 805, w: 300, h: 55 },
      // Pit 2
      { x: 1800, y: 805, w: 160, h: 55 },
    ],
    rings: [
      { x: 430, y: 550 },
      { x: 970, y: 520 },
      { x: 1450, y: 465 },
      { x: 1880, y: 580 },
      { x: 2180, y: 545 },
    ],
    pumps: [],
    bouncePads: [
      { x: 700, y: 722, w: 96, h: 18 },
      { x: 1210, y: 722, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1640, y: 740 },
    ],
    gate: { x: 2540, y: 540, w: 130, h: 200 },
  },

  {
    id: 2,
    name: 'BRICK CAVERN',
    world: 'WORLD 01',
    parTimeSec: 60,
    width: 3400,
    spawn: { x: 130, y: 680 },
    platforms: [
      { x: 0, y: 740, w: 620, h: 160 },
      // Tiered ascent
      { x: 420, y: 620, w: 180, h: 120 },
      { x: 760, y: 560, w: 260, h: 56 },
      { x: 1160, y: 490, w: 280, h: 56 },
      // Lower landing
      { x: 1520, y: 740, w: 680, h: 160 },
      // Mid-air stepping stones
      { x: 2340, y: 640, w: 200, h: 48 },
      { x: 2660, y: 560, w: 200, h: 48 },
      // Exit terrace
      { x: 2960, y: 740, w: 440, h: 160 },
    ],
    spikes: [
      { x: 620, y: 810, w: 900, h: 55 },
      { x: 1800, y: 695, w: 120, h: 45 },
      { x: 2200, y: 810, w: 760, h: 55 },
    ],
    rings: [
      { x: 510, y: 535 },
      { x: 890, y: 475 },
      { x: 1300, y: 405 },
      { x: 1860, y: 580 },
      { x: 2440, y: 555 },
      { x: 2760, y: 475 },
    ],
    pumps: [],
    bouncePads: [
      { x: 1600, y: 722, w: 96, h: 18 },
      { x: 2060, y: 722, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1560, y: 740 },
      { x: 3020, y: 740 },
    ],
    gate: { x: 3200, y: 540, w: 130, h: 200 },
  },

  {
    id: 3,
    name: 'PUMP FACTORY',
    world: 'WORLD 01',
    parTimeSec: 70,
    width: 3600,
    spawn: { x: 120, y: 680 },
    platforms: [
      // Floor 1
      { x: 0, y: 740, w: 1100, h: 160 },
      // High ledge requiring inflated floaty jump + bounce pad
      { x: 860, y: 470, w: 340, h: 56 },
      // Mid floor
      { x: 1260, y: 740, w: 1100, h: 160 },
      // Size-puzzle ceiling block: gap between y=682 and y=740 is 58px!
      // Inflated ball diameter = 72px (blocked), Small ball diameter = 44px (passes!)
      { x: 1840, y: 340, w: 280, h: 342 },
      // Final section
      { x: 2520, y: 740, w: 1080, h: 160 },
      { x: 2780, y: 560, w: 240, h: 48 },
    ],
    spikes: [
      { x: 1100, y: 810, w: 160, h: 55 },
      { x: 2360, y: 810, w: 160, h: 55 },
      { x: 2840, y: 695, w: 120, h: 45 },
    ],
    rings: [
      { x: 460, y: 640 },
      { x: 1030, y: 385 },
      { x: 1460, y: 640 },
      { x: 1980, y: 708 }, // Inside the narrow tunnel!
      { x: 2440, y: 580 },
      { x: 2900, y: 475 },
      { x: 3180, y: 640 },
    ],
    pumps: [
      { x: 540, y: 684, w: 68, h: 56, type: 'inflate' },
      { x: 1640, y: 684, w: 68, h: 56, type: 'deflate' },
    ],
    bouncePads: [
      { x: 720, y: 722, w: 96, h: 18 },
      { x: 2620, y: 722, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1340, y: 740 },
      { x: 2580, y: 740 },
    ],
    gate: { x: 3380, y: 540, w: 130, h: 200 },
  },

  {
    id: 4,
    name: 'SPIKE LABYRINTH',
    world: 'WORLD 01',
    parTimeSec: 80,
    width: 4000,
    spawn: { x: 120, y: 680 },
    platforms: [
      { x: 0, y: 740, w: 500, h: 160 },
      // Spike corridor islands
      { x: 660, y: 680, w: 160, h: 220 },
      { x: 980, y: 620, w: 160, h: 280 },
      { x: 1300, y: 680, w: 160, h: 220 },
      // Mid checkpoint plaza
      { x: 1620, y: 740, w: 720, h: 160 },
      // Size puzzle gate (58px gap)
      { x: 2040, y: 360, w: 200, h: 322 },
      // Upper sky route
      { x: 2500, y: 580, w: 240, h: 48 },
      { x: 2900, y: 490, w: 240, h: 48 },
      { x: 3300, y: 620, w: 220, h: 48 },
      // Exit floor
      { x: 3620, y: 740, w: 380, h: 160 },
    ],
    spikes: [
      { x: 500, y: 810, w: 160, h: 55 },
      { x: 820, y: 810, w: 160, h: 55 },
      { x: 1140, y: 810, w: 160, h: 55 },
      { x: 1460, y: 810, w: 160, h: 55 },
      { x: 2340, y: 810, w: 1280, h: 55 },
    ],
    rings: [
      { x: 580, y: 570 },
      { x: 1060, y: 530 },
      { x: 1380, y: 580 },
      { x: 1840, y: 640 },
      { x: 2140, y: 708 },
      { x: 2620, y: 495 },
      { x: 3020, y: 405 },
      { x: 3410, y: 530 },
    ],
    pumps: [
      { x: 1700, y: 684, w: 68, h: 56, type: 'inflate' },
      { x: 1900, y: 684, w: 68, h: 56, type: 'deflate' },
    ],
    bouncePads: [
      { x: 380, y: 722, w: 96, h: 18 },
      { x: 2260, y: 722, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1660, y: 740 },
      { x: 2980, y: 490 },
    ],
    gate: { x: 3780, y: 540, w: 130, h: 200 },
  },

  {
    id: 5,
    name: 'SKY TERRACES',
    world: 'WORLD 01',
    parTimeSec: 90,
    width: 4200,
    spawn: { x: 120, y: 680 },
    platforms: [
      { x: 0, y: 740, w: 460, h: 160 },
      { x: 560, y: 600, w: 220, h: 48 },
      { x: 880, y: 460, w: 240, h: 48 },
      { x: 1260, y: 360, w: 280, h: 48 },
      // Mid landing
      { x: 1680, y: 680, w: 580, h: 220 },
      // Bounce chain
      { x: 2420, y: 600, w: 180, h: 48 },
      { x: 2740, y: 460, w: 220, h: 48 },
      // Narrow tunnel terrace (58px gap)
      { x: 3120, y: 680, w: 540, h: 220 },
      { x: 3320, y: 320, w: 200, h: 302 },
      // Exit
      { x: 3780, y: 740, w: 420, h: 160 },
    ],
    spikes: [
      { x: 460, y: 810, w: 1220, h: 55 },
      { x: 2260, y: 810, w: 860, h: 55 },
      { x: 3660, y: 810, w: 120, h: 55 },
    ],
    rings: [
      { x: 670, y: 515 },
      { x: 1000, y: 375 },
      { x: 1400, y: 275 },
      { x: 1960, y: 590 },
      { x: 2510, y: 515 },
      { x: 2850, y: 375 },
      { x: 3420, y: 648 },
      { x: 3720, y: 580 },
    ],
    pumps: [
      { x: 1820, y: 624, w: 68, h: 56, type: 'inflate' },
      { x: 3160, y: 624, w: 68, h: 56, type: 'deflate' },
    ],
    bouncePads: [
      { x: 340, y: 722, w: 96, h: 18 },
      { x: 2140, y: 662, w: 96, h: 18 },
      { x: 2460, y: 582, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1730, y: 680 },
      { x: 3200, y: 680 },
    ],
    gate: { x: 3980, y: 540, w: 130, h: 200 },
  },

  {
    id: 6,
    name: 'CITADEL CORE',
    world: 'WORLD 01',
    parTimeSec: 105,
    width: 4600,
    spawn: { x: 120, y: 680 },
    platforms: [
      { x: 0, y: 740, w: 480, h: 160 },
      // Gauntlet 1
      { x: 620, y: 640, w: 170, h: 48 },
      { x: 940, y: 540, w: 170, h: 48 },
      { x: 1260, y: 640, w: 480, h: 260 },
      // Tunnel 1 (58px gap)
      { x: 1480, y: 280, w: 180, h: 302 },
      // Mid plaza
      { x: 1900, y: 740, w: 640, h: 160 },
      // High buoyancy section
      { x: 2680, y: 520, w: 240, h: 48 },
      { x: 3060, y: 420, w: 240, h: 48 },
      // Final descent & tunnel
      { x: 3460, y: 740, w: 620, h: 160 },
      { x: 3740, y: 380, w: 180, h: 302 },
      // Exit citadel
      { x: 4180, y: 740, w: 420, h: 160 },
    ],
    spikes: [
      { x: 480, y: 810, w: 780, h: 55 },
      { x: 1740, y: 810, w: 160, h: 55 },
      { x: 2140, y: 695, w: 120, h: 45 },
      { x: 2540, y: 810, w: 920, h: 55 },
      { x: 4080, y: 810, w: 100, h: 55 },
    ],
    rings: [
      { x: 705, y: 555 },
      { x: 1025, y: 455 },
      { x: 1570, y: 608 },
      { x: 1980, y: 640 },
      { x: 2200, y: 570 },
      { x: 2800, y: 435 },
      { x: 3180, y: 335 },
      { x: 3560, y: 640 },
      { x: 3830, y: 708 },
      { x: 4130, y: 580 },
    ],
    pumps: [
      { x: 1300, y: 584, w: 68, h: 56, type: 'deflate' },
      { x: 2340, y: 684, w: 68, h: 56, type: 'inflate' },
      { x: 3500, y: 684, w: 68, h: 56, type: 'deflate' },
    ],
    bouncePads: [
      { x: 350, y: 722, w: 96, h: 18 },
      { x: 2420, y: 722, w: 96, h: 18 },
    ],
    checkpoints: [
      { x: 1390, y: 640 },
      { x: 2020, y: 740 },
      { x: 3620, y: 740 },
    ],
    gate: { x: 4380, y: 540, w: 130, h: 200 },
  },
];

/** World 1 metadata for the 4x3 level select grid (Levels 7-12 are locked previews) */
export const GRID_SLOTS = [
  { id: 1, name: 'Green Valley', playable: true },
  { id: 2, name: 'Brick Cavern', playable: true },
  { id: 3, name: 'Pump Factory', playable: true },
  { id: 4, name: 'Spike Labyrinth', playable: true },
  { id: 5, name: 'Sky Terraces', playable: true },
  { id: 6, name: 'Citadel Core', playable: true },
  { id: 7, name: 'Cloud Spire', playable: false, sector: 'Sector 2' },
  { id: 8, name: 'Neon Ducts', playable: false, sector: 'Sector 2' },
  { id: 9, name: 'Sky Ruins', playable: false, sector: 'Sector 2' },
  { id: 10, name: 'Magma Forge', playable: false, sector: 'Sector 3' },
  { id: 11, name: 'Obsidian Shaft', playable: false, sector: 'Sector 3' },
  { id: 12, name: 'Apex Citadel', playable: false, sector: 'Boss', isBoss: true },
];
