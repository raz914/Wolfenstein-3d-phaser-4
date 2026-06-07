import Phaser from 'phaser';

export const weaponTextureIds = Object.freeze({
  knife: 30,
  pistol: 35,
  rifle: 40,
});

const weaponSettings = Object.freeze({
  knife: {
    ammoCost: 0,
    feedback: 'Knife swing',
    damage: 8,
    maxDistance: 2,
    missProbability: 0.3,
  },
  pistol: {
    ammoCost: 1,
    feedback: 'Pistol shot',
    damage: 20,
    maxDistance: 10,
    missProbability: 0.1,
  },
  rifle: {
    ammoCost: 2,
    feedback: 'Rifle shot',
    damage: 41,
    maxDistance: 30,
    missProbability: 0.045,
  },
});

export const createWeaponState = () => ({
  attackTimer: 0,
  attackDuration: 260,
  frameCount: 5,
});

export const addAttackControls = (scene, keys) => {
  keys.attackSpace = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  keys.attackEnter = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
};

export const updateWeaponState = (weaponState, delta) => {
  weaponState.attackTimer = Math.max(0, weaponState.attackTimer - delta);
};

export const tryAttack = (keys, inventory, weaponState, resolveAttack = null) => {
  if (!Phaser.Input.Keyboard.JustDown(keys.attackSpace) && !Phaser.Input.Keyboard.JustDown(keys.attackEnter)) {
    return null;
  }

  if (weaponState.attackTimer > 0) {
    return null;
  }

  const settings = weaponSettings[inventory.weapon];

  if (settings.ammoCost > 0 && inventory.ammo < settings.ammoCost) {
    inventory.weapon = 'knife';
    return 'No ammo - knife equipped';
  }

  inventory.ammo -= settings.ammoCost;
  const weaponUsed = inventory.weapon;
  weaponState.attackTimer = weaponState.attackDuration;
  const attackMessage = resolveAttack?.({ weapon: weaponUsed, ...settings }) ?? settings.feedback;

  if (settings.ammoCost > 0 && inventory.ammo === 0) {
    inventory.weapon = 'knife';
    return `${attackMessage} - knife equipped`;
  }

  return attackMessage;
};
