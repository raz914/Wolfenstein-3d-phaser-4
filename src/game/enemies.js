import { TextureId } from '../textureIds.js';

const enemySettings = Object.freeze({
  'brown-soldier': {
    baseTextureId: TextureId.SOLDIER_BROWN_0,
    walkFrames: 4,
    attackFrameOffsets: [4, 5],
    attackFrames: 2,
    hurtFrames: 1,
    deathFrames: 4,
    attackOffset: 4,
    hurtOffset: 5,
    deathOffset: 7,
    health: 100,
    speed: 1.15,
    attackDistance: 3,
    attackCooldown: 950,
    damage: 5,
    scale: 0.9,
  },
  'blue-soldier': {
    baseTextureId: TextureId.SOLDIER_BLUE_0,
    walkFrames: 4,
    attackFrames: 2,
    hurtFrames: 1,
    deathFrames: 4,
    attackOffset: 4,
    hurtOffset: 6,
    deathOffset: 7,
    health: 300,
    speed: 1.25,
    attackDistance: 4,
    attackCooldown: 900,
    damage: 7,
    scale: 0.86,
  },
  rat: {
    baseTextureId: TextureId.RAT_0,
    walkFrames: 4,
    attackFrames: 3,
    hurtFrames: 1,
    deathFrames: 5,
    attackOffset: 4,
    hurtOffset: 7,
    deathOffset: 7,
    health: 30,
    speed: 1.35,
    attackDistance: 0.72,
    attackCooldown: 700,
    damage: 2,
    scale: 0.58,
  },
});

const ATTACK_ANGLE_TOLERANCE = 0.14;
const PLAYER_HIT_RADIUS = 0.28;
const RAY_STEP = 0.04;

const normalizeAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

const getTileKey = (x, y) => `${Math.floor(x)},${Math.floor(y)}`;

const isSolidTile = (levelData, closedDoorTiles, x, y) => {
  const tileX = Math.floor(x);
  const tileY = Math.floor(y);

  if (
    tileX < 0 ||
    tileY < 0 ||
    tileX >= levelData.width ||
    tileY >= levelData.height
  ) {
    return true;
  }

  return levelData.walls[tileY][tileX] > 0 || closedDoorTiles.has(`${tileX},${tileY}`);
};

const hasLineOfSight = (fromX, fromY, toX, toY, levelData, closedDoorTiles) => {
  const distance = Math.hypot(toX - fromX, toY - fromY);
  const steps = Math.max(1, Math.ceil(distance / RAY_STEP));

  for (let step = 1; step < steps; step += 1) {
    const progress = step / steps;
    const x = fromX + (toX - fromX) * progress;
    const y = fromY + (toY - fromY) * progress;

    if (isSolidTile(levelData, closedDoorTiles, x, y)) {
      return false;
    }
  }

  return true;
};

const canMoveTo = (enemy, enemies, levelData, closedDoorTiles, x, y, player) => {
  if (isSolidTile(levelData, closedDoorTiles, x, y)) return false;
  if (Math.hypot(player.x - x, player.y - y) < PLAYER_HIT_RADIUS + 0.18) return false;

  return !enemies.some((other) => (
    other !== enemy &&
    other.alive &&
    Math.hypot(other.x - x, other.y - y) < 0.42
  ));
};

const setEnemyState = (enemy, state) => {
  if (enemy.state === state) return;

  enemy.state = state;
  enemy.frame = 0;
  enemy.frameTimer = 0;
};

const getFrameCount = (enemy) => {
  const settings = enemySettings[enemy.type];
  if (enemy.state === 'attack' && settings.attackFrameOffsets) {
    return settings.attackFrameOffsets.length;
  }
  if (enemy.state === 'attack') return settings.attackFrames;
  if (enemy.state === 'hurt') return settings.hurtFrames;
  if (enemy.state === 'death') return settings.deathFrames;
  return settings.walkFrames;
};

const getStateOffset = (enemy) => {
  const settings = enemySettings[enemy.type];
  if (enemy.state === 'attack' && settings.attackFrameOffsets) {
    return settings.attackFrameOffsets[Math.min(enemy.frame, settings.attackFrameOffsets.length - 1)];
  }
  if (enemy.state === 'attack') return settings.attackOffset;
  if (enemy.state === 'hurt') return settings.hurtOffset;
  if (enemy.state === 'death') return settings.deathOffset;
  return 0;
};

const updateEnemyAnimation = (enemy, delta) => {
  if (enemy.state === 'death' && !enemy.alive) return;

  enemy.frameTimer += delta;

  if (enemy.frameTimer < 120) return;

  enemy.frameTimer = 0;
  enemy.frame = (enemy.frame + 1) % getFrameCount(enemy);

  if (enemy.state === 'hurt') {
    setEnemyState(enemy, 'walk');
  } else if (enemy.state === 'death' && enemy.frame === getFrameCount(enemy) - 1) {
    enemy.alive = false;
  }
};

const getAttackTarget = (player, enemies, levelData, closedDoorTiles, maxDistance) => {
  let target = null;
  let targetDistance = maxDistance;

  for (const enemy of enemies) {
    if (!enemy.alive || enemy.health <= 0) continue;

    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > targetDistance) continue;

    const angleToEnemy = Math.atan2(dy, dx);
    const angleDelta = Math.abs(normalizeAngle(angleToEnemy - player.angle));
    const tolerance = Math.max(ATTACK_ANGLE_TOLERANCE, 0.32 / Math.max(distance, 0.4));
    if (angleDelta > tolerance) continue;

    if (!hasLineOfSight(player.x, player.y, enemy.x, enemy.y, levelData, closedDoorTiles)) continue;

    target = enemy;
    targetDistance = distance;
  }

  return target;
};

export const createEnemies = (levelData) => (
  levelData.enemies.map((enemy) => {
    const settings = enemySettings[enemy.type] ?? enemySettings['brown-soldier'];

    return {
      ...enemy,
      x: enemy.x + 0.5,
      y: enemy.y + 0.5,
      health: settings.health,
      maxHealth: settings.health,
      alive: true,
      spotted: false,
      state: 'walk',
      frame: 0,
      frameTimer: 0,
      attackTimer: 0,
    };
  })
);

export const createEnemyBillboards = (enemies) => (
  enemies
    .filter((enemy) => enemy.alive || enemy.state === 'death')
    .map((enemy) => {
      const settings = enemySettings[enemy.type] ?? enemySettings['brown-soldier'];
      const frame = Math.min(enemy.frame, getFrameCount(enemy) - 1);

      return {
        x: enemy.x,
        y: enemy.y,
        textureId: settings.baseTextureId + getStateOffset(enemy) + frame,
        scale: settings.scale,
      };
    })
);

export const damageEnemyWithAttack = (
  player,
  enemies,
  levelData,
  closedDoorTiles,
  attack,
) => {
  if (Math.random() < attack.missProbability) {
    return null;
  }

  const target = getAttackTarget(player, enemies, levelData, closedDoorTiles, attack.maxDistance);
  if (!target) return null;

  target.health -= attack.damage;
  target.spotted = true;

  if (target.health <= 0) {
    target.health = 0;
    setEnemyState(target, 'death');
    return 'Enemy down';
  }

  setEnemyState(target, 'hurt');
  return 'Enemy hit';
};

export const updateEnemies = (enemies, player, inventory, levelData, closedDoorTiles, delta, godModeEnabled = false) => {
  const messages = [];

  for (const enemy of enemies) {
    enemy.attackTimer = Math.max(0, enemy.attackTimer - delta);

    if (enemy.state === 'death') {
      updateEnemyAnimation(enemy, delta);
      continue;
    }

    if (!enemy.alive || enemy.health <= 0) continue;

    const settings = enemySettings[enemy.type] ?? enemySettings['brown-soldier'];
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    const seesPlayer = hasLineOfSight(enemy.x, enemy.y, player.x, player.y, levelData, closedDoorTiles);

    if (seesPlayer && distance < 8) {
      enemy.spotted = true;
    }

    if (enemy.spotted && seesPlayer && distance <= settings.attackDistance) {
      setEnemyState(enemy, 'attack');

      if (enemy.attackTimer === 0) {
        if (!godModeEnabled) {
          inventory.health = Math.max(0, inventory.health - settings.damage);
        }
        enemy.attackTimer = settings.attackCooldown;
        messages.push(enemy.type === 'rat' ? 'Rat bite' : 'Enemy shot you');
      }
    } else if (enemy.spotted && distance > settings.attackDistance * 0.82) {
      setEnemyState(enemy, 'walk');

      if (distance > 0.001) {
        const step = settings.speed * (delta / 1000);
        const nextX = enemy.x + (dx / distance) * step;
        const nextY = enemy.y + (dy / distance) * step;

        if (canMoveTo(enemy, enemies, levelData, closedDoorTiles, nextX, enemy.y, player)) {
          enemy.x = nextX;
        }
        if (canMoveTo(enemy, enemies, levelData, closedDoorTiles, enemy.x, nextY, player)) {
          enemy.y = nextY;
        }
      }
    }

    enemy.x = Math.max(0.5, Math.min(levelData.width - 0.5, enemy.x));
    enemy.y = Math.max(0.5, Math.min(levelData.height - 0.5, enemy.y));
    enemy.tileKey = getTileKey(enemy.x, enemy.y);
    updateEnemyAnimation(enemy, delta);
  }

  return messages;
};
