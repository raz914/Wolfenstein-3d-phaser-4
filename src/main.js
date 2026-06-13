import Phaser from 'phaser';
import './styles.css';
import { TEXTURE_COUNT, levelAssets, playableLevelAssets, soundAssets } from './assets.js';
import { textureKey } from './textureIds.js';
import { parseLevelTmx } from './tmxParser.js';
import { createMiniMap } from './game/minimap.js';
import { createHud } from './game/hud.js';
import {
  createEnemies,
  createEnemyBillboards,
  damageEnemyWithAttack,
  updateEnemies,
} from './game/enemies.js';
import { collectPickups, createPickupBillboards, createPlayerInventory } from './game/pickups.js';
import { createClosedDoorMap, createPlayer, createPlayerControls, interactWithDoor, updatePlayer } from './game/player.js';
import { createRaycastRenderer } from './game/raycastRenderer.js';
import { addAttackControls, createWeaponState, switchWeapon, tryAttack, updateWeaponState } from './game/weapons.js';
import { createWeaponView } from './game/weaponView.js';

const ENEMIES_ENABLED = true;
const MINIMAP_ENABLED = false;
const GOD_MODE_ENABLED = false;

const registerSpriteSheetTextureFrames = (textureManager, spriteSheetAsset) => {
  const sourceImage = textureManager.get(spriteSheetAsset.key).getSourceImage();
  const columns = Math.floor(sourceImage.width / spriteSheetAsset.frameWidth);

  for (let textureId = 0; textureId < TEXTURE_COUNT; textureId += 1) {
    const key = textureKey(textureId);
    if (textureManager.exists(key)) {
      textureManager.remove(key);
    }

    const frameX = (textureId % columns) * spriteSheetAsset.frameWidth;
    const frameY = Math.floor(textureId / columns) * spriteSheetAsset.frameHeight;
    const canvas = document.createElement('canvas');
    canvas.width = spriteSheetAsset.frameWidth;
    canvas.height = spriteSheetAsset.frameHeight;

    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(
      sourceImage,
      frameX,
      frameY,
      spriteSheetAsset.frameWidth,
      spriteSheetAsset.frameHeight,
      0,
      0,
      spriteSheetAsset.frameWidth,
      spriteSheetAsset.frameHeight,
    );

    textureManager.addCanvas(key, canvas);
  }
};

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#08090b');
    const statusText = this.add.text(width / 2, height / 2, 'Loading assets...', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '24px',
      color: '#f2f2f2',
    }).setOrigin(0.5);

    this.load.on('progress', (progress) => {
      statusText.setText(`Loading assets... ${Math.round(progress * 100)}%`);
    });
    this.load.on('loaderror', (file) => {
      statusText.setText(`Asset failed: ${file.key}`);
    });

    this.load.spritesheet(levelAssets.spriteSheet.key, levelAssets.spriteSheet.path, {
      frameWidth: levelAssets.spriteSheet.frameWidth,
      frameHeight: levelAssets.spriteSheet.frameHeight,
    });
    for (const levelAsset of playableLevelAssets) {
      this.load.text(levelAsset.key, levelAsset.path);
    }

    this.registry.set('soundManifest', soundAssets);
  }

  create() {
    registerSpriteSheetTextureFrames(this.textures, levelAssets.spriteSheet);

    const levels = playableLevelAssets.map((levelAsset, index) => ({
      ...parseLevelTmx(this.cache.text.get(levelAsset.key)),
      index,
      name: levelAsset.name,
      assetKey: levelAsset.key,
    }));

    this.registry.set('levels', levels);
    this.registry.set('currentLevelIndex', 0);
    this.scene.start('StartScene');
  }
}

class StartScene extends Phaser.Scene {
  constructor() {
    super('StartScene');
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#111014');

    this.add.text(width / 2, height * 0.34, 'Wolfenstein FPS', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '42px',
      color: '#f2f2f2',
    }).setOrigin(0.5);

    const startText = this.add.text(width / 2, height * 0.54, 'Start', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '52px',
      color: '#ffffff',
      padding: { x: 24, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startText.on('pointerover', () => startText.setColor('#ffdd66'));
    startText.on('pointerout', () => startText.setColor('#ffffff'));
    startText.on('pointerdown', () => this.startGame());

    this.input.keyboard.once('keydown-ENTER', () => this.startGame());

    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      this.startGame();
    }
  }

  startGame() {
    this.registry.set('currentLevelIndex', 0);
    this.scene.start('GameScene');
  }
}

class CompletionScene extends Phaser.Scene {
  constructor() {
    super('CompletionScene');
  }

  init(data) {
    this.completedLevelIndex = data.completedLevelIndex ?? 0;
    this.nextLevelIndex = data.nextLevelIndex ?? 0;
    this.hasNextLevel = Boolean(data.hasNextLevel);
  }

  create() {
    const { width, height } = this.scale;
    const completedLevelNumber = this.completedLevelIndex + 1;
    const nextLevelNumber = this.nextLevelIndex + 1;

    this.cameras.main.setBackgroundColor('#10141a');

    this.add.text(width / 2, height * 0.32, this.hasNextLevel ? `Level ${completedLevelNumber} Complete` : 'Game Complete', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '44px',
      color: '#ffdd66',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.48, this.hasNextLevel ? `You found the exit. Continue to level ${nextLevelNumber}.` : 'You found every exit and cleared the mission.', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      color: '#f2f2f2',
      align: 'center',
    }).setOrigin(0.5);

    const restartText = this.add.text(width / 2, height * 0.66, this.hasNextLevel ? 'Next Level' : 'Restart', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '42px',
      color: '#ffffff',
      padding: { x: 22, y: 8 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    restartText.on('pointerover', () => restartText.setColor('#ffdd66'));
    restartText.on('pointerout', () => restartText.setColor('#ffffff'));
    restartText.on('pointerdown', () => this.continue());

    this.input.keyboard.once('keydown-ENTER', () => this.continue());
  }

  continue() {
    if (this.hasNextLevel) {
      this.registry.set('currentLevelIndex', this.nextLevelIndex);
      this.scene.start('GameScene');
      return;
    }

    this.registry.set('currentLevelIndex', 0);
    this.scene.start('StartScene');
  }
}

class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    const { width, height } = this.scale;
    this.levels = this.registry.get('levels');
    this.currentLevelIndex = this.registry.get('currentLevelIndex') ?? 0;
    this.levelData = structuredClone(this.levels[this.currentLevelIndex]);
    this.closedDoorTiles = createClosedDoorMap(this.levelData);
    this.player = createPlayer(this.levelData);
    this.inventory = createPlayerInventory();
    this.enemies = ENEMIES_ENABLED ? createEnemies(this.levelData) : [];
    this.isLevelComplete = false;
    this.weaponState = createWeaponState();
    this.renderer = createRaycastRenderer(this);
    this.minimap = MINIMAP_ENABLED ? createMiniMap(this) : null;
    this.keys = createPlayerControls(this, this.player);
    addAttackControls(this, this.keys);
    this.weaponView = createWeaponView(this);
    this.hud = createHud(this);

    this.cameras.main.setBackgroundColor('#08090b');

    this.add.text(width / 2, 18, `${this.levelData.name}: key door exit${ENEMIES_ENABLED ? '' : ' | enemies disabled'}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      color: '#f2f2f2',
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      padding: { x: 10, y: 5 },
    }).setOrigin(0.5).setDepth(20);

    const levelLoaded = this.cache.text.exists(this.levelData.assetKey);
    const registeredTextureCount = Array.from({ length: TEXTURE_COUNT }, (_, id) => id)
      .filter((id) => this.textures.exists(textureKey(id))).length;

    const warningCount = this.levelData.warnings.length;

    this.add.text(width / 2, 52, `${this.levelData.name}.tmx: ${levelLoaded ? 'loaded' : 'missing'} | sprite textures: ${registeredTextureCount}/${TEXTURE_COUNT} | walls: ${this.levelData.wallTextureIds.join(',')} | ceilings: ${this.levelData.ceilingTextureIds.join(',')} | map warnings: ${warningCount}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#c8d0dc',
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setDepth(20);

    if (warningCount > 0) {
      console.warn('TMX map warnings:', this.levelData.warnings);
    }

    this.feedbackText = this.add.text(width / 2, height - 98, '', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      padding: { x: 10, y: 5 },
    }).setOrigin(0.5).setDepth(20).setVisible(false);

    this.renderGameView();
  }

  update(_time, delta) {
    if (this.isLevelComplete) return;

    updateWeaponState(this.weaponState, delta);
    updatePlayer(this.player, this.keys, this.levelData, this.closedDoorTiles, delta / 1000);

    if (Phaser.Input.Keyboard.JustDown(this.keys.interact)) {
      const result = interactWithDoor(this.player, this.levelData, this.closedDoorTiles, this.inventory);
      this.setFeedback(result.message);

      if (result.status === 'completed') {
        this.completeLevel();
        return;
      }
    }

    const collected = collectPickups(this.player, this.inventory, this.levelData.items);
    if (collected.length > 0) {
      this.setFeedback(collected[collected.length - 1]);
    }

    const switchMessage = switchWeapon(this.keys, this.inventory);
    if (switchMessage) {
      this.setFeedback(switchMessage);
    }

    const attackMessage = tryAttack(this.keys, this.inventory, this.weaponState, (attack) => (
      ENEMIES_ENABLED ? damageEnemyWithAttack(
        this.player,
        this.enemies,
        this.levelData,
        this.closedDoorTiles,
        attack,
      ) ?? attack.feedback : attack.feedback
    ));
    if (attackMessage) {
      this.setFeedback(attackMessage);
    }

    if (ENEMIES_ENABLED) {
      const enemyMessages = updateEnemies(
        this.enemies,
        this.player,
        this.inventory,
        this.levelData,
        this.closedDoorTiles,
        delta,
        GOD_MODE_ENABLED,
      );
      if (enemyMessages.length > 0) {
        this.setFeedback(enemyMessages[enemyMessages.length - 1]);
      }
    }

    if (this.inventory.health <= 0) {
      this.scene.start('StartScene');
      return;
    }

    this.renderGameView();
  }

  renderGameView() {
    this.renderer.render(
      this.player,
      this.levelData,
      this.closedDoorTiles,
      [
        ...createPickupBillboards(this.levelData.items),
        ...(ENEMIES_ENABLED ? createEnemyBillboards(this.enemies) : []),
      ],
    );
    if (MINIMAP_ENABLED) {
      this.minimap.render(this.player, this.levelData, ENEMIES_ENABLED ? this.enemies : []);
    }
    this.weaponView.render(this.inventory, this.weaponState);
    this.hud.render(this.inventory);
  }

  setFeedback(message) {
    this.feedbackText.setText(message);
    this.feedbackText.setVisible(Boolean(message));

    if (!message) return;

    this.time.delayedCall(900, () => {
      if (this.feedbackText.text === message) {
        this.feedbackText.setText('');
        this.feedbackText.setVisible(false);
      }
    });
  }

  completeLevel() {
    if (this.isLevelComplete) return;

    this.isLevelComplete = true;

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    this.time.delayedCall(450, () => {
      const nextLevelIndex = this.currentLevelIndex + 1;
      this.scene.start('CompletionScene', {
        completedLevelIndex: this.currentLevelIndex,
        nextLevelIndex,
        hasNextLevel: nextLevelIndex < this.levels.length,
      });
    });
  }
}

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#111014',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, StartScene, GameScene, CompletionScene],
};

new Phaser.Game(config);
