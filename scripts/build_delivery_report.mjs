import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const root = path.resolve('.');
const buildDir = path.join(root, '.docx-build', 'fps-delivery-report');
const outFile = path.join(root, 'docs', 'FPS_Game_Delivery_Report.docx');

const xmlEscape = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
const writeFile = (file, content) => {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content);
};

const rPr = ({ bold = false, italic = false, color = null, size = null, font = null } = {}) => [
  font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` : '',
  bold ? '<w:b/>' : '',
  italic ? '<w:i/>' : '',
  color ? `<w:color w:val="${color}"/>` : '',
  size ? `<w:sz w:val="${size * 2}"/>` : '',
].join('');

const run = (text, options = {}) => (
  `<w:r>${rPr(options) ? `<w:rPr>${rPr(options)}</w:rPr>` : ''}<w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`
);

const codeRun = (text) => run(text, { font: 'Courier New', color: '1F4D78' });

const pPr = ({ style = null, numId = null, level = 0, before = null, after = null, line = null, keepNext = false } = {}) => [
  style ? `<w:pStyle w:val="${style}"/>` : '',
  numId ? `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${numId}"/></w:numPr>` : '',
  (before !== null || after !== null || line !== null)
    ? `<w:spacing${before !== null ? ` w:before="${before}"` : ''}${after !== null ? ` w:after="${after}"` : ''}${line !== null ? ` w:line="${line}" w:lineRule="auto"` : ''}/>`
    : '',
  keepNext ? '<w:keepNext/>' : '',
].join('');

const paragraph = (content = '', options = {}) => {
  const runs = Array.isArray(content) ? content.join('') : run(content);
  const props = pPr(options);
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ''}${runs}</w:p>`;
};

const heading = (text, level = 1) => paragraph(text, { style: `Heading${level}`, keepNext: true });
const bullet = (content) => paragraph(Array.isArray(content) ? content : [run(content)], { numId: 1, level: 0, after: 80, line: 300 });
const numberItem = (content) => paragraph(Array.isArray(content) ? content : [run(content)], { numId: 2, level: 0, after: 80, line: 300 });

const tableCell = (content, width, isHeader = false) => {
  const body = Array.isArray(content)
    ? content.map((item) => (typeof item === 'string' ? paragraph(item, { after: 40 }) : item)).join('')
    : paragraph(content, { after: 40 });

  return [
    '<w:tc>',
    '<w:tcPr>',
    `<w:tcW w:w="${width}" w:type="dxa"/>`,
    isHeader ? '<w:shd w:fill="E8EEF5"/>' : '',
    '<w:vAlign w:val="center"/>',
    '<w:tcMar><w:top w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:start w:w="120" w:type="dxa"/><w:end w:w="120" w:type="dxa"/></w:tcMar>',
    '</w:tcPr>',
    body,
    '</w:tc>',
  ].join('');
};

const table = (rows, widths, headerRows = 1) => [
  '<w:tbl>',
  '<w:tblPr>',
  '<w:tblW w:w="9360" w:type="dxa"/>',
  '<w:tblInd w:w="120" w:type="dxa"/>',
  '<w:tblLayout w:type="fixed"/>',
  '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="B8C2CC"/><w:left w:val="single" w:sz="6" w:color="B8C2CC"/><w:bottom w:val="single" w:sz="6" w:color="B8C2CC"/><w:right w:val="single" w:sz="6" w:color="B8C2CC"/><w:insideH w:val="single" w:sz="4" w:color="D3D8DE"/><w:insideV w:val="single" w:sz="4" w:color="D3D8DE"/></w:tblBorders>',
  '<w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:start w:w="120" w:type="dxa"/><w:end w:w="120" w:type="dxa"/></w:tblCellMar>',
  '</w:tblPr>',
  `<w:tblGrid>${widths.map((width) => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>`,
  rows.map((row, rowIndex) => [
    '<w:tr>',
    row.map((cell, cellIndex) => tableCell(cell, widths[cellIndex], rowIndex < headerRows)).join(''),
    '</w:tr>',
  ].join('')).join(''),
  '</w:tbl>',
  paragraph('', { after: 120 }),
].join('');

const twoCol = [2700, 6660];
const threeCol = [2100, 3760, 3500];
const requirementCol = [1900, 1200, 6260];
const fourCol = [1850, 2100, 2910, 2500];

const content = [
  paragraph('Phaser FPS Game Delivery Report', { style: 'Title' }),
  paragraph('Client handoff summary - June 8, 2026', { style: 'Subtitle' }),
  paragraph('This report summarizes the delivered Phaser 4 browser FPS, the major code systems, editable Tiled level workflow, requirements coverage, and the global configuration variables available for tuning.'),

  heading('1. Project Summary'),
  paragraph('The project is a browser-playable Wolfenstein 3D style fake-3D FPS built with Phaser 4, Vite, and Tiled TMX maps. It uses a custom raycasting renderer for first-person wall rendering while keeping the level data editable in Tiled.'),
  table([
    ['Item', 'Delivered implementation'],
    ['Runtime', 'Phaser 4 application bundled with Vite and served from index.html.'],
    ['Level source', 'Tiled .tmx files under resources/assets/levels are parsed at boot time.'],
    ['Rendering approach', 'Fake 3D raycasting renders walls, floors, ceilings, doors, pickups, enemies, and weapon view.'],
    ['Gameplay loop', 'Start screen, gameplay, completion or death, then next level or restart.'],
    ['Verification', 'npm run build completed successfully. Vite reported only the expected large bundle size warning.'],
  ], twoCol),

  heading('2. Initial Requirement Coverage'),
  table([
    ['Requirement area', 'Status', 'Implementation notes'],
    ['Start screen', 'Delivered', 'The game opens to a single Start menu. The player can start with Enter or mouse click. Autostart is also available through ?autostart=1 for testing.'],
    ['Player controls', 'Delivered', 'W/S move forward/back, A/D strafe, mouse look turns the view, F interacts with doors, Spacebar/Enter attacks.'],
    ['Health system', 'Delivered', 'Player starts with 100 health. Enemy attacks reduce health unless god mode is enabled. At 0 health the scene returns to the Start screen. Health pickups restore health up to 100.'],
    ['Weapons', 'Delivered', 'Player starts with knife. Weapon pickups equip pistol or rifle. Ammo pickups refill bullets. Spacebar/Enter attacks and can damage/kill enemies.'],
    ['Enemies', 'Delivered', 'Brown soldiers, blue soldiers, and rats are loaded from the TMX npc object layer. Enemies detect the player, move forward when in range, attack, animate, take damage, and die.'],
    ['Pickups', 'Delivered', 'Health, ammo, weapon, and key pickups are loaded from Tiled objects and update the player inventory.'],
    ['Door/key system', 'Delivered', 'Normal doors open with F. Locked key doors require the key pickup and complete the level when opened.'],
    ['Tiled level editing', 'Delivered', 'Walls, floors, ceilings, doors, items, NPCs, and player spawn points are editable through Tiled. Wall collision and bullet line-of-sight use the wall and door data.'],
    ['Multiple levels', 'Delivered', 'level_0.tmx and level_1.tmx are included in the playable level list. The completion screen advances to the next level.'],
  ], requirementCol),

  heading('3. Code Structure'),
  table([
    ['File/module', 'Responsibility'],
    ['src/main.js', 'Defines Phaser scenes, top-level feature flags, asset boot, start screen, game loop, completion flow, and Phaser config.'],
    ['src/assets.js', 'Central asset manifest for TMX maps, sprite sheet, textures, and audio files.'],
    ['src/tmxParser.js', 'Parses TMX XML into grids and object arrays for floors, ceilings, walls, player, items, NPCs, and doors. Also creates map warnings.'],
    ['src/textureIds.js', 'Names texture IDs so gameplay code can refer to assets semantically.'],
    ['src/game/player.js', 'Player spawn, keyboard/mouse controls, movement collision, door interaction, and closed-door map.'],
    ['src/game/raycastRenderer.js', 'Ray casting, wall/door hit detection, perspective projection, floor/ceiling drawing, and billboard sorting/rendering.'],
    ['src/game/enemies.js', 'Enemy definitions, animation states, line-of-sight checks, movement, attacks, damage, and death behavior.'],
    ['src/game/pickups.js', 'Inventory defaults and pickup collection effects for health, ammo, weapons, and keys.'],
    ['src/game/weapons.js', 'Weapon definitions, ammo cost, attack timing, attack input, damage, range, and miss probability.'],
    ['src/game/hud.js', 'Health, ammo, and key UI.'],
    ['src/game/minimap.js', 'Optional top-down debug/minimap view of walls, doors, enemies, pickups, and player.'],
    ['src/game/weaponView.js', 'Bottom weapon sprite rendering and attack animation frame selection.'],
  ], twoCol),

  heading('4. Runtime Flow'),
  numberItem('BootScene preloads the sprite sheet, TMX level text, individual texture images, and sound manifest.'),
  numberItem('BootScene parses each TMX file into LevelData and stores the result in the Phaser registry.'),
  numberItem('StartScene displays only the Start action and waits for Enter or mouse click.'),
  numberItem('GameScene clones the current level, creates doors, player, inventory, enemies, renderer, minimap, weapon view, and HUD.'),
  numberItem('Each update frame processes player movement, door interaction, pickups, attacks, enemy AI, death checks, rendering, weapon view, minimap, and HUD.'),
  numberItem('Opening a locked key door completes the level and moves to the next playable level or the final completion screen.'),

  heading('5. Level Editing in Tiled'),
  paragraph('The active game maps are loaded from resources/assets/levels. These are the files the client should edit for gameplay changes. Similar copies exist elsewhere in the project, but they are not the active browser game source.'),
  table([
    ['Layer/object group', 'How it is used by the game'],
    ['floors', 'Tile layer. Controls floor texture IDs used by the raycast floor renderer.'],
    ['ceilings', 'Tile layer. Controls ceiling texture IDs. If missing, the parser can fall back to floor data.'],
    ['walls', 'Tile layer. Any non-zero tile is a solid wall and blocks player movement, enemies, bullets/line-of-sight, and raycasts.'],
    ['player', 'Object group. First object defines the player spawn tile.'],
    ['items', 'Object group. Tile objects become health, ammo, weapon, and key pickups based on texture ID.'],
    ['npc', 'Object group. Tile objects become brown soldiers, blue soldiers, or rats based on texture ID.'],
    ['doors', 'Object group. Door tile objects block movement while closed. Key-door texture ID is treated as locked and level-completing.'],
  ], twoCol),
  paragraph('To change walls: open the Layers tab in Tiled, select the walls tile layer, select a wall tile from the Tilesets tab, and paint with the Stamp Brush. Use the Eraser on the walls layer to create walkable space. Doors are separate objects, so a doorway normally requires erasing the wall tile and then placing a door object on the doors layer.'),

  heading('6. Global Variables and Main Tuning Constants'),
  paragraph('The following values are the main variables/constants currently exposed or centralized for tuning. The new god-mode variable is included in src/main.js with the other feature flags.'),
  table([
    ['Variable/constant', 'Location', 'Purpose'],
    ['ENEMIES_ENABLED', 'src/main.js', 'Turns enemy creation, enemy updates, and enemy billboards on or off.'],
    ['MINIMAP_ENABLED', 'src/main.js', 'Turns the debug/minimap overlay on or off.'],
    ['GOD_MODE_ENABLED', 'src/main.js', 'When true, enemy attacks still occur but do not reduce player health. Default is false.'],
    ['config.width / config.height', 'src/main.js', 'Sets the Phaser game canvas size to 960 x 540.'],
    ['config.pixelArt', 'src/main.js', 'Keeps retro pixel textures crisp.'],
    ['LEVEL_0_KEY / LEVEL_1_KEY', 'src/assets.js', 'Cache keys used for loading TMX level text.'],
    ['TEXTURE_COUNT', 'src/assets.js', 'Number of individual texture images loaded from resources/assets/textures.'],
    ['levelAssets', 'src/assets.js', 'Manifest for TMX map paths and the sprite sheet.'],
    ['playableLevelAssets', 'src/assets.js', 'Ordered list of levels used by the game progression.'],
    ['soundAssets', 'src/assets.js', 'Audio manifest retained for sound loading/use.'],
    ['TextureId', 'src/textureIds.js', 'Named IDs for walls, doors, pickups, HUD digits, weapons, soldiers, and rats.'],
    ['VIEW_WIDTH / VIEW_HEIGHT', 'src/game/raycastRenderer.js', 'Internal raycast render texture size.'],
    ['FIELD_OF_VIEW', 'src/game/raycastRenderer.js', 'Player camera field of view.'],
    ['RAY_COUNT', 'src/game/raycastRenderer.js', 'Number of rays cast per frame. Higher values improve detail but cost performance.'],
    ['MAX_RAY_DISTANCE', 'src/game/raycastRenderer.js', 'Maximum ray travel distance through the map.'],
    ['enemySettings', 'src/game/enemies.js', 'Per-enemy health, speed, attack distance, cooldown, damage, frames, and scale.'],
    ['weaponSettings', 'src/game/weapons.js', 'Per-weapon ammo cost, feedback, damage, range, and miss probability.'],
    ['weaponTextureIds', 'src/game/weapons.js', 'Weapon view texture IDs for knife, pistol, and rifle.'],
    ['createPlayerInventory()', 'src/game/pickups.js', 'Initial health, ammo, weapon, and key state.'],
  ], threeCol),

  heading('7. God Mode'),
  paragraph([
    run('God mode has been added as '),
    codeRun('const GOD_MODE_ENABLED = false;'),
    run(' in '),
    codeRun('src/main.js'),
    run('. To enable it for testing or demo builds, set it to '),
    codeRun('true'),
    run('.'),
  ]),
  bullet('Enemy AI remains active while god mode is enabled. Enemies still spot, move, animate, and attack.'),
  bullet('The player feedback message still appears when an enemy attacks.'),
  bullet('Player health is not reduced by enemy damage while god mode is enabled.'),
  bullet('Pickups, weapons, doors, keys, level completion, and collisions continue to work normally.'),

  heading('8. Asset and Map Paths'),
  table([
    ['Path', 'Use'],
    ['resources/assets/levels/level_0.tmx', 'First playable Tiled level.'],
    ['resources/assets/levels/level_1.tmx', 'Second playable Tiled level.'],
    ['resources/assets/levels/textures.tsx', 'Tiled tileset definition pointing at sprite_sheet.png.'],
    ['resources/assets/levels/sprite_sheet.png', 'Tileset image used by Tiled objects and visual editing.'],
    ['resources/assets/textures/*.png', 'Individual texture files used by the raycast renderer and HUD.'],
    ['Wolfenstein-3D-Clone-main-python', 'Reference Python project/assets retained in the repository.'],
  ], twoCol),

  heading('9. Build and Run'),
  table([
    ['Command', 'Purpose'],
    ['npm run dev', 'Starts the local Vite development server on 127.0.0.1.'],
    ['npm run build', 'Creates a production build in dist/. This was run successfully after the god-mode change.'],
    ['npm run preview', 'Serves the production build locally for final review.'],
  ], twoCol),

  heading('10. Notes for Client Handoff'),
  bullet('Use Tiled for level changes and keep edits in resources/assets/levels.'),
  bullet('Walls are tile-layer data, not objects. NPCs, pickups, doors, and the player spawn are object-layer data.'),
  bullet('If a Tiled change does not appear in-game, confirm the edited file is the active resources/assets/levels copy.'),
  bullet('Keep map object positions aligned to the 256 x 256 tile grid where possible to avoid collision warnings.'),
  bullet('The project builds successfully with npm run build. The Vite bundle-size warning is informational and caused by the Phaser bundle size.'),
];

const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:cx="http://schemas.microsoft.com/office/drawing/2014/chartex" xmlns:cx1="http://schemas.microsoft.com/office/drawing/2015/9/8/chartex" xmlns:cx2="http://schemas.microsoft.com/office/drawing/2015/10/21/chartex" xmlns:cx3="http://schemas.microsoft.com/office/drawing/2016/5/9/chartex" xmlns:cx4="http://schemas.microsoft.com/office/drawing/2016/5/10/chartex" xmlns:cx5="http://schemas.microsoft.com/office/drawing/2016/5/11/chartex" xmlns:cx6="http://schemas.microsoft.com/office/drawing/2016/5/12/chartex" xmlns:cx7="http://schemas.microsoft.com/office/drawing/2016/5/13/chartex" xmlns:cx8="http://schemas.microsoft.com/office/drawing/2016/5/14/chartex" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:aink="http://schemas.microsoft.com/office/drawing/2016/ink" xmlns:am3d="http://schemas.microsoft.com/office/drawing/2017/model3d" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:oel="http://schemas.microsoft.com/office/2019/extlst" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:w16cex="http://schemas.microsoft.com/office/word/2018/wordml/cex" xmlns:w16cid="http://schemas.microsoft.com/office/word/2016/wordml/cid" xmlns:w16="http://schemas.microsoft.com/office/word/2018/wordml" xmlns:w16du="http://schemas.microsoft.com/office/word/2023/wordml/word16du" xmlns:w16sdtdh="http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash" xmlns:w16se="http://schemas.microsoft.com/office/word/2015/wordml/symex" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14 w15 w16se w16cid w16 w16cex w16sdtdh w16du wp14">
  <w:body>
    ${content.join('')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>
      <w:cols w:space="708"/>
      <w:docGrid w:linePitch="360"/>
    </w:sectPr>
  </w:body>
</w:document>`;

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:color w:val="111111"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Subtitle"/><w:qFormat/><w:pPr><w:spacing w:before="0" w:after="120"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="0B2545"/><w:sz w:val="56"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:color w:val="555555"/><w:sz w:val="24"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/><w:spacing w:before="360" w:after="200"/></w:pPr><w:rPr><w:b/><w:color w:val="2E74B5"/><w:sz w:val="32"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/><w:spacing w:before="280" w:after="140"/></w:pPr><w:rPr><w:b/><w:color w:val="2E74B5"/><w:sz w:val="26"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="2"/><w:spacing w:before="200" w:after="100"/></w:pPr><w:rPr><w:b/><w:color w:val="1F4D78"/><w:sz w:val="24"/></w:rPr></w:style>
</w:styles>`;

const numberingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="-"/><w:lvlJc w:val="left"/><w:pPr><w:tabs><w:tab w:val="num" w:pos="540"/></w:tabs><w:ind w:left="540" w:hanging="270"/></w:pPr></w:lvl></w:abstractNum>
  <w:abstractNum w:abstractNumId="2"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:tabs><w:tab w:val="num" w:pos="540"/></w:tabs><w:ind w:left="540" w:hanging="270"/></w:pPr></w:lvl></w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>
</w:numbering>`;

const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
  <Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

const packageRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>
</Relationships>`;

const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/></w:settings>`;

const fontTableXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:font w:name="Calibri"/><w:font w:name="Courier New"/></w:fonts>`;

const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Phaser FPS Game Delivery Report</dc:title><dc:creator>Codex</dc:creator><cp:lastModifiedBy>Codex</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">2026-06-08T00:00:00Z</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">2026-06-08T00:00:00Z</dcterms:modified></cp:coreProperties>`;

const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Codex</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><Company></Company><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0000</AppVersion></Properties>`;

fs.rmSync(buildDir, { recursive: true, force: true });
ensureDir(buildDir);
writeFile(path.join(buildDir, '[Content_Types].xml'), contentTypes);
writeFile(path.join(buildDir, '_rels', '.rels'), packageRels);
writeFile(path.join(buildDir, 'word', 'document.xml'), documentXml);
writeFile(path.join(buildDir, 'word', 'styles.xml'), stylesXml);
writeFile(path.join(buildDir, 'word', 'numbering.xml'), numberingXml);
writeFile(path.join(buildDir, 'word', 'settings.xml'), settingsXml);
writeFile(path.join(buildDir, 'word', 'fontTable.xml'), fontTableXml);
writeFile(path.join(buildDir, 'word', '_rels', 'document.xml.rels'), documentRels);
writeFile(path.join(buildDir, 'docProps', 'core.xml'), coreXml);
writeFile(path.join(buildDir, 'docProps', 'app.xml'), appXml);

fs.rmSync(outFile, { force: true });
execFileSync('zip', ['-qr', outFile, '.'], { cwd: buildDir });
console.log(outFile);
