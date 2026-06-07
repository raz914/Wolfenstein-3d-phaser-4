const layerNames = ['floors', 'ceilings', 'walls'];

const parseCsvLayer = (layerNode, width, height) => {
  const dataNode = layerNode.querySelector('data');
  const values = dataNode.textContent
    .split(',')
    .map((value) => Number.parseInt(value.trim(), 10))
    .filter((value) => Number.isFinite(value));

  return Array.from({ length: height }, (_, y) => {
    const start = y * width;
    return values.slice(start, start + width);
  });
};

const getLayerNode = (mapNode, name) => (
  Array.from(mapNode.querySelectorAll('layer'))
    .find((layer) => layer.getAttribute('name') === name)
);

const getObjectGroup = (mapNode, name) => (
  Array.from(mapNode.querySelectorAll('objectgroup'))
    .find((group) => group.getAttribute('name') === name)
);

const parseObject = (objectNode, tileSize) => {
  const gid = Number.parseInt(objectNode.getAttribute('gid') ?? '0', 10);
  const rawX = Number.parseFloat(objectNode.getAttribute('x'));
  const rawY = Number.parseFloat(objectNode.getAttribute('y'));
  const isTileObject = Number.isFinite(gid) && gid > 0;

  return {
    id: Number.parseInt(objectNode.getAttribute('id'), 10),
    name: objectNode.getAttribute('name') ?? '',
    textureId: isTileObject ? gid - 1 : null,
    x: Math.floor(rawX / tileSize),
    y: Math.floor((isTileObject ? rawY - 1 : rawY) / tileSize),
  };
};

const createMapWarnings = (levelData) => {
  const warnings = [];
  const wallTextureIds = new Set();
  const floorTextureIds = new Set();
  const ceilingTextureIds = new Set();

  for (let y = 0; y < levelData.height; y += 1) {
    for (let x = 0; x < levelData.width; x += 1) {
      const gid = levelData.walls[y][x];
      if (gid > 0) {
        wallTextureIds.add(gid - 1);
      }

      const floorGid = levelData.floors[y][x];
      if (floorGid > 0) {
        floorTextureIds.add(floorGid - 1);
      }

      const ceilingGid = levelData.ceilings[y][x];
      if (ceilingGid > 0) {
        ceilingTextureIds.add(ceilingGid - 1);
      }
    }
  }

  const objects = [
    ...levelData.items.map((item) => ['item', item]),
    ...levelData.enemies.map((enemy) => ['enemy', enemy]),
    ...levelData.doors.map((door) => ['door', door]),
  ];

  for (const [type, object] of objects) {
    if (levelData.walls[object.y]?.[object.x] > 0) {
      warnings.push(`${type} ${object.id} is inside wall tile ${object.x},${object.y}`);
    }
  }

  return {
    warnings,
    wallTextureIds: Array.from(wallTextureIds).sort((a, b) => a - b),
    floorTextureIds: Array.from(floorTextureIds).sort((a, b) => a - b),
    ceilingTextureIds: Array.from(ceilingTextureIds).sort((a, b) => a - b),
  };
};

const classifyItem = (textureId) => {
  if (textureId === 12) return 'health';
  if (textureId === 13) return 'ammo';
  if (textureId === 14 || textureId === 15) return 'weapon';
  if (textureId === 16) return 'key';
  return 'item';
};

const classifyEnemy = (textureId) => {
  if (textureId >= 67) return 'rat';
  if (textureId >= 56) return 'blue-soldier';
  return 'brown-soldier';
};

export const parseLevelTmx = (tmxText) => {
  const xml = new DOMParser().parseFromString(tmxText, 'application/xml');
  const parserError = xml.querySelector('parsererror');

  if (parserError) {
    throw new Error('Unable to parse TMX level file.');
  }

  const mapNode = xml.querySelector('map');
  const width = Number.parseInt(mapNode.getAttribute('width'), 10);
  const height = Number.parseInt(mapNode.getAttribute('height'), 10);
  const tileSize = Number.parseInt(mapNode.getAttribute('tilewidth'), 10);

  const layers = {};

  for (const name of layerNames) {
    const layerNode = getLayerNode(mapNode, name);

    if (!layerNode) {
      if (name === 'ceilings') {
        continue;
      }

      throw new Error(`TMX level is missing required "${name}" layer.`);
    }

    layers[name] = parseCsvLayer(layerNode, width, height);
  }

  layers.ceilings ??= layers.floors.map((row) => [...row]);

  const playerObject = getObjectGroup(mapNode, 'player').querySelector('object');
  const playerSpawn = parseObject(playerObject, tileSize);

  const items = Array.from(getObjectGroup(mapNode, 'items').querySelectorAll('object'))
    .map((objectNode) => {
      const item = parseObject(objectNode, tileSize);
      return { ...item, type: classifyItem(item.textureId) };
    });

  const enemies = Array.from(getObjectGroup(mapNode, 'npc').querySelectorAll('object'))
    .map((objectNode) => {
      const enemy = parseObject(objectNode, tileSize);
      return { ...enemy, type: classifyEnemy(enemy.textureId), health: 100 };
    });

  const doors = Array.from(getObjectGroup(mapNode, 'doors').querySelectorAll('object'))
    .map((objectNode) => {
      const door = parseObject(objectNode, tileSize);
      return { ...door, locked: door.textureId === 8, open: false };
    });

  const levelData = {
    width,
    height,
    tileSize,
    floors: layers.floors,
    ceilings: layers.ceilings,
    walls: layers.walls,
    playerSpawn,
    items,
    enemies,
    doors,
  };

  return {
    ...levelData,
    ...createMapWarnings(levelData),
  };
};
