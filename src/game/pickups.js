export const createPlayerInventory = () => ({
  health: 100,
  ammo: 0,
  weapon: 'knife',
  ownedWeapons: ['knife'],
  hasKey: false,
});

const pickupLabels = Object.freeze({
  health: 'Med kit',
  ammo: 'Ammo',
  weapon: 'Weapon picked up',
  key: 'Key picked up',
});

export const collectPickups = (player, inventory, items) => {
  const collected = [];

  for (const item of items) {
    if (item.collected) continue;

    const itemX = item.x + 0.5;
    const itemY = item.y + 0.5;
    const distance = Math.hypot(player.x - itemX, player.y - itemY);

    if (distance > 0.45) continue;

    item.collected = true;

    if (item.type === 'health') {
      inventory.health = Math.min(100, inventory.health + 20);
    } else if (item.type === 'ammo') {
      inventory.ammo += 8;
    } else if (item.type === 'weapon') {
      const weapon = item.textureId === 15 ? 'rifle' : 'pistol';
      inventory.weapon = weapon;
      inventory.ammo += 10;

      if (!inventory.ownedWeapons.includes(weapon)) {
        inventory.ownedWeapons.push(weapon);
      }
    } else if (item.type === 'key') {
      inventory.hasKey = true;
    }

    collected.push(pickupLabels[item.type] ?? 'Pickup');
  }

  return collected;
};

export const createPickupBillboards = (items) => (
  items
    .filter((item) => !item.collected)
    .map((item) => ({
      x: item.x + 0.5,
      y: item.y + 0.5,
      textureId: item.textureId,
      scale: item.type === 'health' ? 0.62 : item.type === 'ammo' ? 0.48 : 0.72,
    }))
);
