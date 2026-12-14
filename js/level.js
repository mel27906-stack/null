// ---------- Level data ----------
// Each character is one 16x16 tile.
//   #  solid block      *  star        P  present
//   ^  spike (ouch)     C  cake (goal) .  empty
// Rows are written in groups of 10 columns (separated by spaces) so
// you can count columns easily. The spaces are removed when loading.
const TILE = 16;

// The text shown when the player touches a present.
// 1st = leftmost present in the level, 2nd = next one, and so on.
const PRESENT_MESSAGES = [
  'my dearest mochen, my heaven, i wish i could pick every single flower in this world and make the biggest bouquet for you.',
  'you have the prettiest eyes did you know that? my litol doe. i just want to pour the world at your feet. (دنیا را به پایت میریزوم) my sweetest, kindest, prettiest, smartest girl.',
  'you will be eaten. beware.',
];


const LEVEL_MAP = [
  '.......... .......... .......... .......... .......... W......... ..........',
  '.......... .......... .......... .......... .......... *......... ..........',
  '.......... .......... .......... .......... .......... .......... ..........',
  '.......... .......... .........P .......... .......... .......... ........P.',
  '.......... ......*... ........## #......... .......... .......... .......###',
  '.......... P....*.... .***.*.... *...***..* .......... .......*.. .....#####',
  '.........# ##..*..... ....###... ........## #.**...### .......... .....#####',
  '.....*.*.. ...*....*. ..^.*.*... ....*^^... T......*.* .......^.. C....#####',
  '########## ####..#### ########.. ########## ##..###### ########## ##########',
  '.......... .......... .......#*# .......... .......... .......... ..........',
  '.......... .......... .......### .......... .......... .......... ..........',
].map(row => row.replace(/ /g, ''));

const LEVEL_ROWS = LEVEL_MAP.length;
const LEVEL_COLS = LEVEL_MAP[0].length;
const SPAWN = { col: 2, row: 7 };   // where the player starts / respawns

// Filled in by loadLevel()
let collectibles = [];   // stars and presents
let hazards = [];        // spikes
let cake = null;         // the goal
let warpPoint = null;    // where the trap spike sends the player

// Is the tile at (col, row) solid? The level's left/right edges act as walls.
// Below the level is NOT solid, so the player can fall into pits.
function isSolid(col, row) {
  if (col < 0 || col >= LEVEL_COLS) return true;
  if (row < 0 || row >= LEVEL_ROWS) return false;
  return LEVEL_MAP[row][col] === '#';
}

// Read the map and build the lists of things in it.
// Hitboxes are slightly smaller than the tile so collisions feel fair.
function loadLevel() {
  collectibles = [];
  hazards = [];
  cake = null;
  for (let r = 0; r < LEVEL_ROWS; r++) {
    for (let c = 0; c < LEVEL_COLS; c++) {
      const ch = LEVEL_MAP[r][c];
      const x = c * TILE, y = r * TILE;
      if (ch === '*') collectibles.push({ type: 'star', x: x + 4, y: y + 4, w: 8, h: 8, taken: false });
      if (ch === 'P') collectibles.push({ type: 'present', x: x + 3, y: y + 3, w: 10, h: 10, taken: false });
      if (ch === '^') hazards.push({ x: x + 3, y: y + 7, w: 10, h: 9 });
      if (ch === 'C') cake = { x: x, y: y, w: TILE, h: TILE };
      if (ch === 'T') hazards.push({ x: x + 3, y: y + 7, w: 10, h: 9, warp: true });
      if (ch === 'W') warpPoint = { x: x, y: y };
    }
  }
    // Give each present its message, ordered from left to right
  collectibles
    .filter(c => c.type === 'present')
    .sort((a, b) => a.x - b.x)
    .forEach((p, i) => { p.message = PRESENT_MESSAGES[i] || 'A present!'; });
}

// Do two rectangles overlap? (used for items, spikes and the cake)
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}
