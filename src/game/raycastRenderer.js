import { textureKey } from '../textureIds.js';

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const FIELD_OF_VIEW = Math.PI / 3;
const RAY_COUNT = 320;
const MAX_RAY_DISTANCE = 20;
const RAY_STEP = 0.015;
const TEXTURE_SIZE = 256;
const RAYCAST_VIEW_KEY = 'raycast-view';

const normalizeAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

const createTextureSampler = (scene) => {
  const cache = new Map();
  const scratch = document.createElement('canvas');
  scratch.width = TEXTURE_SIZE;
  scratch.height = TEXTURE_SIZE;
  const scratchContext = scratch.getContext('2d', { willReadFrequently: true });

  return (textureId) => {
    if (cache.has(textureId)) return cache.get(textureId);

    const sourceImage = scene.textures.get(textureKey(textureId)).getSourceImage();
    scratchContext.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    scratchContext.drawImage(sourceImage, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    const sample = scratchContext.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE).data;
    cache.set(textureId, sample);
    return sample;
  };
};

const createBillboardTextureProvider = (scene) => {
  const transparentCache = new Map();
  const shadedCache = new Map();

  const createTransparentCanvas = (textureId) => {
    const sourceImage = scene.textures.get(textureKey(textureId)).getSourceImage();
    const canvas = document.createElement('canvas');
    canvas.width = TEXTURE_SIZE;
    canvas.height = TEXTURE_SIZE;
    const canvasContext = canvas.getContext('2d', { willReadFrequently: true });

    canvasContext.drawImage(sourceImage, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

    const imageData = canvasContext.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    const pixels = imageData.data;

    for (let index = 0; index < pixels.length; index += 4) {
      const isTransparent = pixels[index + 3] === 0;
      const isBlackBackground = pixels[index] < 8 && pixels[index + 1] < 8 && pixels[index + 2] < 8;

      if (isTransparent || isBlackBackground) {
        pixels[index + 3] = 0;
      }
    }

    canvasContext.putImageData(imageData, 0, 0);
    return canvas;
  };

  return (textureId, distanceShade) => {
    if (!transparentCache.has(textureId)) {
      transparentCache.set(textureId, createTransparentCanvas(textureId));
    }

    const shadeBucket = Math.round(distanceShade * 20) / 20;
    if (shadeBucket <= 0) return transparentCache.get(textureId);

    const cacheKey = `${textureId}:${shadeBucket}`;
    if (shadedCache.has(cacheKey)) return shadedCache.get(cacheKey);

    const sourceCanvas = transparentCache.get(textureId);
    const shadedCanvas = document.createElement('canvas');
    shadedCanvas.width = TEXTURE_SIZE;
    shadedCanvas.height = TEXTURE_SIZE;
    const shadedContext = shadedCanvas.getContext('2d', { willReadFrequently: true });

    shadedContext.drawImage(sourceCanvas, 0, 0);

    const imageData = shadedContext.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    const pixels = imageData.data;
    const shade = Math.max(0, 1 - shadeBucket);

    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] === 0) continue;

      pixels[index] *= shade;
      pixels[index + 1] *= shade;
      pixels[index + 2] *= shade;
    }

    shadedContext.putImageData(imageData, 0, 0);
    shadedCache.set(cacheKey, shadedCanvas);
    return shadedCanvas;
  };
};

const writeTexturePixel = (target, targetIndex, sample, sourceIndex, shade) => {
  target[targetIndex] = sample[sourceIndex] * shade;
  target[targetIndex + 1] = sample[sourceIndex + 1] * shade;
  target[targetIndex + 2] = sample[sourceIndex + 2] * shade;
  target[targetIndex + 3] = 255;
};

const renderTexturedPlanes = (context, player, levelData, getTextureSample) => {
  const imageData = context.createImageData(VIEW_WIDTH, VIEW_HEIGHT);
  const target = imageData.data;
  const halfHeight = VIEW_HEIGHT / 2;
  const projectionPlane = (VIEW_WIDTH / 2) / Math.tan(FIELD_OF_VIEW / 2);
  const forwardX = Math.cos(player.angle);
  const forwardY = Math.sin(player.angle);
  const planeLength = Math.tan(FIELD_OF_VIEW / 2);
  const planeX = -forwardY * planeLength;
  const planeY = forwardX * planeLength;

  for (let screenY = 0; screenY < VIEW_HEIGHT; screenY += 1) {
    const rowOffset = screenY - halfHeight;

    if (rowOffset === 0) continue;

    const isFloor = rowOffset > 0;
    const rowDistance = (projectionPlane * 0.5) / Math.abs(rowOffset);
    const shade = Math.max(0.28, Math.min(isFloor ? 0.82 : 0.64, 1.08 - rowDistance * 0.08));

    for (let screenX = 0; screenX < VIEW_WIDTH; screenX += 1) {
      const cameraX = (2 * screenX) / VIEW_WIDTH - 1;
      const rayX = forwardX + planeX * cameraX;
      const rayY = forwardY + planeY * cameraX;
      const worldX = player.x + rayX * rowDistance;
      const worldY = player.y + rayY * rowDistance;
      const tileX = Math.floor(worldX);
      const tileY = Math.floor(worldY);

      if (
        tileX < 0 ||
        tileY < 0 ||
        tileX >= levelData.width ||
        tileY >= levelData.height
      ) {
        continue;
      }

      const layer = isFloor ? levelData.floors : levelData.ceilings;
      const gid = layer[tileY][tileX];
      if (gid <= 0) continue;

      const textureId = gid - 1;
      const sample = getTextureSample(textureId);
      const texX = Math.floor((worldX - tileX) * TEXTURE_SIZE) & (TEXTURE_SIZE - 1);
      const texY = Math.floor((worldY - tileY) * TEXTURE_SIZE) & (TEXTURE_SIZE - 1);
      const sourceIndex = (texY * TEXTURE_SIZE + texX) * 4;
      const targetIndex = (screenY * VIEW_WIDTH + screenX) * 4;
      writeTexturePixel(target, targetIndex, sample, sourceIndex, shade);
    }
  }

  context.putImageData(imageData, 0, 0);
};

const castRay = (player, levelData, closedDoorTiles, rayAngle) => {
  const rayDirX = Math.cos(rayAngle);
  const rayDirY = Math.sin(rayAngle);
  let distance = 0;
  let previousTileX = Math.floor(player.x);
  let previousTileY = Math.floor(player.y);

  while (distance < MAX_RAY_DISTANCE) {
    distance += RAY_STEP;
    const hitX = player.x + rayDirX * distance;
    const hitY = player.y + rayDirY * distance;
    const tileX = Math.floor(hitX);
    const tileY = Math.floor(hitY);

    if (
      tileX < 0 ||
      tileY < 0 ||
      tileX >= levelData.width ||
      tileY >= levelData.height
    ) {
      return null;
    }

    const wallGid = levelData.walls[tileY][tileX];
    const door = closedDoorTiles.get(`${tileX},${tileY}`);

    if (wallGid > 0 || door) {
      const hitVerticalSide = tileX !== previousTileX;
      const texturePosition = hitVerticalSide ? hitY - Math.floor(hitY) : hitX - Math.floor(hitX);

      return {
        distance,
        textureId: door ? door.textureId : wallGid - 1,
        texturePosition,
        sideShade: hitVerticalSide ? 0 : 0.16,
      };
    }

    previousTileX = tileX;
    previousTileY = tileY;
  }

  return null;
};

export const createRaycastRenderer = (scene) => {
  if (scene.textures.exists(RAYCAST_VIEW_KEY)) {
    scene.textures.remove(RAYCAST_VIEW_KEY);
  }

  const canvasTexture = scene.textures.createCanvas(RAYCAST_VIEW_KEY, VIEW_WIDTH, VIEW_HEIGHT);
  const context = canvasTexture.getContext();
  const getTextureSample = createTextureSampler(scene);
  const getBillboardTexture = createBillboardTextureProvider(scene);

  scene.add.image(0, 0, RAYCAST_VIEW_KEY).setOrigin(0);

  return {
    render(player, levelData, closedDoorTiles, billboards = []) {
      const columnWidth = VIEW_WIDTH / RAY_COUNT;
      const projectionPlane = (VIEW_WIDTH / 2) / Math.tan(FIELD_OF_VIEW / 2);
      const depthBuffer = new Array(RAY_COUNT).fill(MAX_RAY_DISTANCE);

      context.imageSmoothingEnabled = false;
      renderTexturedPlanes(context, player, levelData, getTextureSample);

      for (let rayIndex = 0; rayIndex < RAY_COUNT; rayIndex += 1) {
        const rayPercent = rayIndex / RAY_COUNT;
        const rayAngle = player.angle - FIELD_OF_VIEW / 2 + rayPercent * FIELD_OF_VIEW;
        const hit = castRay(player, levelData, closedDoorTiles, rayAngle);

        if (!hit) continue;

        const correctedDistance = Math.max(0.05, hit.distance * Math.cos(rayAngle - player.angle));
        depthBuffer[rayIndex] = correctedDistance;
        const wallHeight = projectionPlane / correctedDistance;
        const wallTop = (VIEW_HEIGHT - wallHeight) / 2;
        const visibleTop = Math.max(0, wallTop);
        const visibleBottom = Math.min(VIEW_HEIGHT, wallTop + wallHeight);
        const visibleHeight = visibleBottom - visibleTop;
        const screenX = Math.floor(rayIndex * columnWidth);
        const drawWidth = Math.ceil(columnWidth) + 1;
        const sourceImage = scene.textures.get(textureKey(hit.textureId)).getSourceImage();
        const sourceX = Math.max(0, Math.min(TEXTURE_SIZE - 1, Math.floor(hit.texturePosition * TEXTURE_SIZE)));
        const sourceY = Math.max(0, ((visibleTop - wallTop) / wallHeight) * TEXTURE_SIZE);
        const sourceHeight = Math.min(TEXTURE_SIZE - sourceY, (visibleHeight / wallHeight) * TEXTURE_SIZE);

        context.drawImage(
          sourceImage,
          sourceX,
          sourceY,
          1,
          sourceHeight,
          screenX,
          visibleTop,
          drawWidth,
          visibleHeight,
        );

        const distanceShade = Math.min(0.68, correctedDistance / MAX_RAY_DISTANCE + hit.sideShade);
        context.fillStyle = `rgba(0, 0, 0, ${distanceShade})`;
        context.fillRect(screenX, visibleTop, drawWidth, visibleHeight);
      }

      const sortedBillboards = [...billboards].sort((a, b) => {
        const distA = Math.hypot(a.x - player.x, a.y - player.y);
        const distB = Math.hypot(b.x - player.x, b.y - player.y);
        return distB - distA;
      });

      for (const billboard of sortedBillboards) {
        const dx = billboard.x - player.x;
        const dy = billboard.y - player.y;
        const rawDistance = Math.hypot(dx, dy);
        const relativeAngle = normalizeAngle(Math.atan2(dy, dx) - player.angle);

        if (Math.abs(relativeAngle) > FIELD_OF_VIEW * 0.58 || rawDistance < 0.05) continue;

        const correctedDistance = rawDistance * Math.cos(relativeAngle);
        const centerRay = Math.floor(((relativeAngle + FIELD_OF_VIEW / 2) / FIELD_OF_VIEW) * RAY_COUNT);

        if (
          centerRay < 0 ||
          centerRay >= RAY_COUNT ||
          correctedDistance > depthBuffer[centerRay] + 0.12
        ) {
          continue;
        }

        const spriteHeight = (projectionPlane / correctedDistance) * billboard.scale;
        const spriteWidth = spriteHeight;
        const centerX = (0.5 + relativeAngle / FIELD_OF_VIEW) * VIEW_WIDTH;
        const bottomY = VIEW_HEIGHT / 2 + spriteHeight * 0.5;
        const drawX = centerX - spriteWidth / 2;
        const drawY = bottomY - spriteHeight;
        const distanceShade = Math.min(0.55, correctedDistance / MAX_RAY_DISTANCE);
        const sourceImage = getBillboardTexture(billboard.textureId, distanceShade);

        context.drawImage(sourceImage, drawX, drawY, spriteWidth, spriteHeight);
      }

      canvasTexture.refresh();
    },
  };
};
