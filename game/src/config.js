// Void Harvest tuning: arena geometry, ship and enemy tables, wave plans and the upgrade draft pool.
export const FIELD = { width: 1280, height: 720, wall: 24, hudTop: 62 };
export const STEP = 1 / 120;
export const PLAYER = { radius: 16, speed: 330, maxHp: 100, lives: 3, fireRate: 5, bulletSpeed: 720, bulletDamage: 12, dashTime: 0.16, dashCooldown: 1.6, dashSpeed: 900 };
export const TOTAL_WAVES = 10;
export const SCORE = { chaser: 100, dart: 150, spitter: 200, splitter: 250, tank: 350, boss: 2500, gem: 25, waveBonus: 400 };

export const ENEMIES = {
  chaser: { hp: 24, speed: 118, radius: 19, damage: 12, colour: '#ff5470', score: SCORE.chaser },
  dart: { hp: 14, speed: 215, radius: 15, damage: 9, colour: '#ffb347', score: SCORE.dart },
  spitter: { hp: 30, speed: 82, radius: 20, damage: 10, colour: '#b06bff', score: SCORE.spitter, shootEvery: 2.4, bulletSpeed: 260 },
  splitter: { hp: 46, speed: 96, radius: 24, damage: 14, colour: '#ff8bd1', score: SCORE.splitter },
  tank: { hp: 130, speed: 52, radius: 32, damage: 22, colour: '#5ee88a', score: SCORE.tank },
  boss: { hp: 950, speed: 44, radius: 60, damage: 30, colour: '#e879ff', score: SCORE.boss, shootEvery: 1.5, bulletSpeed: 240 },
};

// Each wave: counts per enemy kind. Wave 5 and 10 carry a boss.
export const WAVES = [
  { chaser: 6, dart: 0, spitter: 0, splitter: 0, tank: 0, boss: 0 },
  { chaser: 8, dart: 3, spitter: 0, splitter: 0, tank: 0, boss: 0 },
  { chaser: 8, dart: 4, spitter: 2, splitter: 1, tank: 0, boss: 0 },
  { chaser: 10, dart: 5, spitter: 3, splitter: 2, tank: 1, boss: 0 },
  { chaser: 6, dart: 4, spitter: 2, splitter: 2, tank: 1, boss: 1 },
  { chaser: 12, dart: 7, spitter: 4, splitter: 3, tank: 2, boss: 0 },
  { chaser: 13, dart: 8, spitter: 5, splitter: 4, tank: 2, boss: 0 },
  { chaser: 14, dart: 9, spitter: 6, splitter: 5, tank: 3, boss: 0 },
  { chaser: 16, dart: 10, spitter: 7, splitter: 6, tank: 4, boss: 0 },
  { chaser: 10, dart: 8, spitter: 5, splitter: 4, tank: 3, boss: 1 },
];

// Draft pool: after each cleared wave the player picks one of three.
export const UPGRADES = [
  { id: 'damage', name: 'Heavy Bolts', text: '+35% bullet damage', colour: '#ff5470' },
  { id: 'rate', name: 'Rapid Cycler', text: '+30% fire rate', colour: '#ffb347' },
  { id: 'twin', name: 'Twin Cannon', text: '+1 projectile per shot', colour: '#4dc9ff' },
  { id: 'pierce', name: 'Lance Rounds', text: 'Bullets pierce +1 enemy', colour: '#e879ff' },
  { id: 'speed', name: 'Ion Thrusters', text: '+18% move speed', colour: '#5ee88a' },
  { id: 'hull', name: 'Reinforced Hull', text: '+25 max HP and heal 40', colour: '#ffe45e' },
  { id: 'dash', name: 'Phase Coil', text: 'Dash recharges 35% faster', colour: '#7ef0e0' },
  { id: 'magnet', name: 'Gem Magnet', text: 'Gems fly to you from farther', colour: '#b06bff' },
];
