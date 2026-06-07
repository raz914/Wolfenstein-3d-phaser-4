import Phaser from 'phaser';

export const createClosedDoorMap = (levelData) => (
  new Map(levelData.doors.map((door) => [`${door.x},${door.y}`, door]))
);

export const createPlayer = (levelData) => ({
  x: levelData.playerSpawn.x + 0.5,
  y: levelData.playerSpawn.y + 0.5,
  angle: 0,
  radius: 0.18,
  moveSpeed: 2.2,
});

export const createPlayerControls = (scene, player) => {
  const keys = scene.input.keyboard.addKeys({
    forward: Phaser.Input.Keyboard.KeyCodes.W,
    back: Phaser.Input.Keyboard.KeyCodes.S,
    strafeLeft: Phaser.Input.Keyboard.KeyCodes.A,
    strafeRight: Phaser.Input.Keyboard.KeyCodes.D,
    interact: Phaser.Input.Keyboard.KeyCodes.F,
  });

  scene.input.on('pointerdown', () => {
    if (
      scene.input.mouse &&
      !scene.input.mouse.locked &&
      typeof scene.input.mouse.requestPointerLock === 'function'
    ) {
      scene.input.mouse.requestPointerLock();
    }
  });

  scene.input.on('pointermove', (pointer) => {
    if (!scene.input.mouse?.locked) return;
    const movementX = pointer.event?.movementX ?? pointer.movementX ?? 0;
    player.angle += movementX * 0.003;
  });

  return keys;
};

const isBlocked = (levelData, closedDoorTiles, player, x, y) => {
  const checks = [
    [x - player.radius, y - player.radius],
    [x + player.radius, y - player.radius],
    [x - player.radius, y + player.radius],
    [x + player.radius, y + player.radius],
  ];

  return checks.some(([checkX, checkY]) => {
    const tileX = Math.floor(checkX);
    const tileY = Math.floor(checkY);

    if (
      tileX < 0 ||
      tileY < 0 ||
      tileX >= levelData.width ||
      tileY >= levelData.height
    ) {
      return true;
    }

    return (
      levelData.walls[tileY][tileX] > 0 ||
      closedDoorTiles.has(`${tileX},${tileY}`)
    );
  });
};

export const updatePlayer = (player, keys, levelData, closedDoorTiles, dt) => {
  let moveX = 0;
  let moveY = 0;
  const forwardX = Math.cos(player.angle);
  const forwardY = Math.sin(player.angle);
  const rightX = Math.cos(player.angle + Math.PI / 2);
  const rightY = Math.sin(player.angle + Math.PI / 2);

  if (keys.forward.isDown) {
    moveX += forwardX;
    moveY += forwardY;
  }
  if (keys.back.isDown) {
    moveX -= forwardX;
    moveY -= forwardY;
  }
  if (keys.strafeLeft.isDown) {
    moveX -= rightX;
    moveY -= rightY;
  }
  if (keys.strafeRight.isDown) {
    moveX += rightX;
    moveY += rightY;
  }

  const moveLength = Math.hypot(moveX, moveY);
  if (moveLength === 0) return;

  const moveStep = player.moveSpeed * dt;
  const nextX = player.x + (moveX / moveLength) * moveStep;
  const nextY = player.y + (moveY / moveLength) * moveStep;

  if (!isBlocked(levelData, closedDoorTiles, player, nextX, player.y)) {
    player.x = nextX;
  }
  if (!isBlocked(levelData, closedDoorTiles, player, player.x, nextY)) {
    player.y = nextY;
  }
};

export const getInteractionTile = (player) => ({
  x: Math.floor(player.x + Math.cos(player.angle) * 0.9),
  y: Math.floor(player.y + Math.sin(player.angle) * 0.9),
});

export const interactWithDoor = (player, levelData, closedDoorTiles, inventory = null) => {
  const tile = getInteractionTile(player);
  const key = `${tile.x},${tile.y}`;
  const door = levelData.doors.find((candidate) => candidate.x === tile.x && candidate.y === tile.y);

  if (!door) {
    return { status: 'none', message: '' };
  }

  if (door.locked && !inventory?.hasKey) {
    return { status: 'locked', message: 'Need key' };
  }

  door.open = !door.open;

  if (door.open) {
    closedDoorTiles.delete(key);
    if (door.locked) {
      return { status: 'completed', message: 'Level complete' };
    }

    return { status: 'opened', message: 'Door opened' };
  }

  closedDoorTiles.set(key, door);
  return { status: 'closed', message: 'Door closed' };
};
