export const createMiniMap = (scene) => {
  const graphics = scene.add.graphics().setDepth(20);
  const tile = 9;
  const originX = 14;
  const originY = 82;

  return {
    render(player, levelData, enemies = []) {
      graphics.clear();
      graphics.fillStyle(0x050608, 0.72);
      graphics.fillRect(originX - 6, originY - 6, levelData.width * tile + 12, levelData.height * tile + 12);

      for (let y = 0; y < levelData.height; y += 1) {
        for (let x = 0; x < levelData.width; x += 1) {
          const wallGid = levelData.walls[y][x];
          const wallTextureId = wallGid - 1;
          const wallColors = {
            0: 0x87909b,
            1: 0x213f9f,
            2: 0xb42122,
            9: 0xa8aeb8,
          };
          const isWall = wallGid > 0;
          const ceilingTextureId = levelData.ceilings[y][x] - 1;
          const floorTextureId = levelData.floors[y][x] - 1;
          const flatColors = {
            4: 0x30353c,
            5: 0x8a2422,
            7: 0x69707a,
          };
          const openTileColor = flatColors[ceilingTextureId] ?? flatColors[floorTextureId] ?? 0x242a32;
          graphics.fillStyle(isWall ? wallColors[wallTextureId] ?? 0x87909b : openTileColor, isWall ? 0.95 : 0.82);
          graphics.fillRect(originX + x * tile, originY + y * tile, tile - 1, tile - 1);
        }
      }

      for (const door of levelData.doors) {
        graphics.fillStyle(door.open ? 0x3f6f4b : door.locked ? 0x9f3b2f : 0xc78932, door.open ? 0.85 : 1);
        graphics.fillRect(originX + door.x * tile, originY + door.y * tile, tile - 1, tile - 1);
      }

      for (const item of levelData.items) {
        if (item.collected) continue;

        graphics.fillStyle(item.type === 'key' ? 0xe0b22a : item.type === 'health' ? 0xe7e7e7 : 0xd47a23, 1);
        graphics.fillCircle(originX + (item.x + 0.5) * tile, originY + (item.y + 0.5) * tile, 2.4);
      }

      for (const enemy of enemies) {
        if (!enemy.alive) continue;

        graphics.fillStyle(enemy.spotted ? 0xd64a3f : 0x8e5ad6, 1);
        graphics.fillCircle(originX + enemy.x * tile, originY + enemy.y * tile, 2.8);
      }

      const playerX = originX + player.x * tile;
      const playerY = originY + player.y * tile;
      const facingX = playerX + Math.cos(player.angle) * tile * 1.1;
      const facingY = playerY + Math.sin(player.angle) * tile * 1.1;

      graphics.lineStyle(2, 0xeaf6ff, 1);
      graphics.lineBetween(playerX, playerY, facingX, facingY);
      graphics.fillStyle(0x46d66f, 1);
      graphics.fillCircle(playerX, playerY, 3.2);
    },
  };
};
