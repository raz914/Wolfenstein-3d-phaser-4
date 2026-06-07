import { textureKey } from '../textureIds.js';
import { weaponTextureIds } from './weapons.js';

export const createWeaponView = (scene) => {
  const weaponImage = scene.add.image(scene.scale.width / 2, scene.scale.height, textureKey(weaponTextureIds.knife))
    .setOrigin(0.5, 1)
    .setDepth(18)
    .setScale(1.45);

  return {
    render(inventory, weaponState) {
      const attackProgress = weaponState.attackTimer / weaponState.attackDuration;
      const frame = attackProgress > 0
        ? Math.min(weaponState.frameCount - 1, Math.floor((1 - attackProgress) * weaponState.frameCount) + 1)
        : 0;
      const textureId = weaponTextureIds[inventory.weapon] + frame;
      weaponImage.setTexture(textureKey(textureId));

      const scale = inventory.weapon === 'knife' ? 1.45 : 1.55;

      weaponImage.setPosition(scene.scale.width / 2, scene.scale.height);
      weaponImage.setScale(scale);
    },
  };
};
