import { TextureId, textureKey } from '../textureIds.js';

const HUD_DEPTH = 21;

const createDigitSlots = (scene, count, x, y, scale, options = {}) => {
  const {
    align = 'left',
    step = 30,
    originX = align === 'right' ? 1 : 0,
    originY = 0,
  } = options;

  const slots = Array.from({ length: count }, (_, index) => (
    scene.add.image(x + index * step, y, textureKey(TextureId.DIGIT_0))
      .setOrigin(originX, originY)
      .setScale(scale)
      .setDepth(HUD_DEPTH)
      .setVisible(false)
  ));

  return { slots, x, y, scale, align, step };
};

const setNumber = (digitGroup, value, minDigits = 0) => {
  const numberText = Math.max(0, Math.floor(value))
    .toString()
    .padStart(minDigits, '0');
  const startX = digitGroup.align === 'right'
    ? digitGroup.x - (numberText.length - 1) * digitGroup.step
    : digitGroup.x;

  for (let index = 0; index < digitGroup.slots.length; index += 1) {
    const slot = digitGroup.slots[index];
    const digit = numberText[index];

    if (digit === undefined) {
      slot.setVisible(false);
      continue;
    }

    slot
      .setTexture(textureKey(TextureId.DIGIT_0 + Number.parseInt(digit, 10)))
      .setPosition(startX + index * digitGroup.step, digitGroup.y)
      .setVisible(true);
  }
};

export const createHud = (scene) => {
  const { width, height } = scene.scale;

  scene.add.image(12, 12, textureKey(TextureId.FPS))
    .setOrigin(0, 0)
    .setScale(0.17)
    .setDepth(HUD_DEPTH);

  scene.add.image(48, height - 48, textureKey(TextureId.AMMO))
    .setOrigin(0.5, 1)
    .setScale(0.25)
    .setDepth(HUD_DEPTH);

  scene.add.image(width - 48, height - 48, textureKey(TextureId.MED_KIT))
    .setOrigin(0.5, 1)
    .setScale(0.25)
    .setDepth(HUD_DEPTH);

  const keyIcon = scene.add.image(width - 118, height - 13, textureKey(TextureId.KEY))
    .setOrigin(0.5, 1)
    .setScale(0.16)
    .setDepth(HUD_DEPTH)
    .setVisible(false);

  const fpsDigits = createDigitSlots(scene, 3, 58, 16, 0.13);
  const ammoDigits = createDigitSlots(scene, 3, 24, height - 13, 0.1, {
    step: 24,
    originX: 0.5,
    originY: 1,
  });
  const healthDigits = createDigitSlots(scene, 3, width - 24, height - 13, 0.1, {
    align: 'right',
    step: 24,
    originX: 0.5,
    originY: 1,
  });

  return {
    render(inventory) {
      setNumber(fpsDigits, scene.game.loop.actualFps, 0);
      setNumber(ammoDigits, inventory.ammo, 3);
      setNumber(healthDigits, inventory.health, 3);
      keyIcon.setVisible(inventory.hasKey);
    },
  };
};
