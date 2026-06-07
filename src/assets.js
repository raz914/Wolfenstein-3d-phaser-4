export const LEVEL_0_KEY = 'level-0-tmx';
export const LEVEL_1_KEY = 'level-1-tmx';
export const SPRITE_SHEET_KEY = 'sprite-sheet';

export const TEXTURE_COUNT = 79;

export const texturePath = (textureId) => `resources/assets/textures/${textureId}.png`;

export const levelAssets = Object.freeze({
  level0: {
    key: LEVEL_0_KEY,
    name: 'level_0',
    path: 'resources/assets/levels/level_0.tmx',
  },
  level1: {
    key: LEVEL_1_KEY,
    name: 'level_1',
    path: 'resources/assets/levels/level_1.tmx',
  },
  spriteSheet: {
    key: SPRITE_SHEET_KEY,
    path: 'resources/assets/levels/sprite_sheet.png',
    frameWidth: 256,
    frameHeight: 256,
  },
});

export const playableLevelAssets = Object.freeze([
  levelAssets.level0,
  levelAssets.level1,
]);

export const soundAssets = Object.freeze([
  { key: 'sound-theme', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/theme.ogg' },
  { key: 'sound-knife', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/w_knife.ogg' },
  { key: 'sound-pistol', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/w_pistol.wav' },
  { key: 'sound-rifle', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/w_rifle.ogg' },
  { key: 'sound-open-door', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_open_door.wav' },
  { key: 'sound-med-kit', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_med_kit.mp3' },
  { key: 'sound-ammo', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_ammo.ogg' },
  { key: 'sound-key', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_key.wav' },
  { key: 'sound-player-hurt', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_hurt.ogg' },
  { key: 'sound-player-death', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/p_death.ogg' },
  { key: 'sound-enemy-attack', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/n_soldier_attack.mp3' },
  { key: 'sound-rat-attack', path: 'Wolfenstein-3D-Clone-main-python/assets/sounds/n_rat_attack.ogg' },
]);
