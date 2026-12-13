// ---------- Canvas setup ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Internal resolution: everything is drawn in these tiny coordinates
const GAME_WIDTH = 256;   // 16 tiles wide
const GAME_HEIGHT = 144;  // 9 tiles tall
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

// Scale the canvas up by a whole number so pixels stay crisp
function resizeCanvas() {
  const scale = Math.max(1, Math.floor(Math.min(
    window.innerWidth / GAME_WIDTH,
    window.innerHeight / GAME_HEIGHT
  )));
  canvas.style.width = GAME_WIDTH * scale + 'px';
  canvas.style.height = GAME_HEIGHT * scale + 'px';
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ---------- Placeholder colors (swap for real art later) ----------
const COLORS = {
  sky: '#bde0fe', ground: '#74c69d', player: '#ff6b9d',
  star: '#ffd60a', present: '#fb8500', spike: '#e63946',
  cake: '#ffffff', text: '#1d3557',
};

// ---------- Game state ----------
let state = 'play';            // 'play' or 'won'
let stars = 0, presents = 0;
let totalStars = 0, totalPresents = 0;
let cameraX = 0;
let cameraLimit = 0;          // how far right the camera is allowed to go right now
let areaUnlocked = false;     // becomes true once the player gets behind the cake
const CAKE_VIEW_MARGIN = 32;  // how much of the map behind the cake is visible before unlocking

// Camera limit while the area is still locked: the cake stays near the screen's right edge
function lockedCameraLimit() {
  return Math.max(0, cake.x + cake.w + CAKE_VIEW_MARGIN - GAME_WIDTH);
}

const endScreen = document.getElementById('end-screen');
const endScore = document.getElementById('end-score');
const endFull = document.getElementById('end-full');
const endRetry = document.getElementById('end-retry');
const presentPopup = document.getElementById('present-popup');
const presentText = document.getElementById('present-text');
const btnNext = document.getElementById('btn-next');

function startGame() {
  loadLevel();
  areaUnlocked = false;
  cameraLimit = lockedCameraLimit();
  resetPlayer();
  stars = 0;
  presents = 0;
  totalStars = collectibles.filter(c => c.type === 'star').length;
  totalPresents = collectibles.filter(c => c.type === 'present').length;
  state = 'play';
  endScreen.classList.add('hidden');
}

function winGame() {
  state = 'won';

  // Did the player collect every star and every present?
  const gotEverything = stars === totalStars && presents === totalPresents;
  endFull.classList.toggle('hidden', !gotEverything);   // show the real message
  endRetry.classList.toggle('hidden', gotEverything);   // otherwise show "try again"
  btnNext.classList.toggle('hidden', !gotEverything);   // link only on the real ending

  if (gotEverything) {
    restartMusic(endingMusic);   // full ending: the background song stops, the ending song starts
  } else {
    playSound('win');            // "try again": the background song keeps playing
  }

  endScore.textContent =
    `Boojs: ${stars}/${totalStars}   Presents: ${presents}/${totalPresents}`;
  endScreen.classList.remove('hidden');
  function replay() {
  // Only coming back from the full ending resets the background song
  if (currentMusic === endingMusic) restartMusic(music);
  startGame();
}
document.getElementById('btn-replay').addEventListener('click', replay);
}




// Teleport the player to the warp point (used by the trap spike)
function warpPlayer() {
  if (!warpPoint) return;
  playSound('trap');
  player.x = warpPoint.x + (TILE - player.w) / 2;
  player.y = warpPoint.y;
  player.vx = 0;
  player.vy = 0;
}


// Open the popup and freeze the game while it is shown
function showPresentMessage(text) {
  state = 'reading';   // update() only runs in the 'play' state, so everything freezes
  input.left = input.right = input.jump = input.jumpPressed = false; // avoid a stuck button
  presentText.textContent = text;
  presentPopup.classList.remove('hidden');
}

function closePresentMessage() {
  presentPopup.classList.add('hidden');
  state = 'play';
}
document.getElementById('btn-close').addEventListener('click', closePresentMessage);



// ---------- Update ----------
function update(dt) {
  if (state !== 'play') return;

  updatePlayer(dt);

  // Collect stars and presents
    // Collect stars and presents
  for (const item of collectibles) {
    if (!item.taken && overlaps(player, item)) {
      item.taken = true;
      if (item.type === 'star') {
        stars++;
        playSound('star');
      } else {
        presents++;
        playSound('present');
        showPresentMessage(item.message);
      }
    }
  }
  if (state === 'reading') return;   // a present was just opened: stop the rest of this frame

  // Spikes and falling into a pit send you back to the start
 const fell = player.y > GAME_HEIGHT + 32;
  const hit = hazards.find(h => overlaps(player, h));
  if (hit && hit.warp) {
    warpPlayer();               // trap spike: teleport instead of dying
  } else if (fell || hit) {
    playSound('lose');
    startGame();
  }
  

  // Reaching the cake wins
  if (overlaps(player, cake)) winGame();

  // Camera follows the player, but stays inside the level
  // The camera stops at the cake until the player gets behind it
  if (!areaUnlocked && player.x > cake.x + cake.w) {
    areaUnlocked = true;
    playSound('unlock');
  }
  const goal = areaUnlocked ? LEVEL_COLS * TILE - GAME_WIDTH : lockedCameraLimit();
  cameraLimit += (goal - cameraLimit) * Math.min(1, 5 * dt);   // slide the limit smoothly

  const target = player.x + player.w / 2 - GAME_WIDTH / 2;
  cameraX = Math.round(Math.max(0, Math.min(target, cameraLimit)));
}   

// ---------- Draw ----------
function draw() {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  ctx.translate(-cameraX, 0);   // everything below is drawn in level coordinates

  // Solid tiles (only the columns on screen)
  ctx.fillStyle = COLORS.ground;
  const firstCol = Math.floor(cameraX / TILE);
  const lastCol = Math.min(LEVEL_COLS - 1, firstCol + GAME_WIDTH / TILE + 1);
  for (let r = 0; r < LEVEL_ROWS; r++) {
    for (let c = firstCol; c <= lastCol; c++) {
      if (isSolid(c, r)) ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
    }
  }

  // Spikes, items, cake, player: all plain squares for now
  ctx.fillStyle = COLORS.spike;
  for (const h of hazards) ctx.fillRect(h.x, h.y, h.w, h.h);

  for (const item of collectibles) {
    if (item.taken) continue;
    ctx.fillStyle = item.type === 'star' ? COLORS.star : COLORS.present;
    ctx.fillRect(item.x, item.y, item.w, item.h);
  }

  ctx.fillStyle = COLORS.cake;
  ctx.fillRect(cake.x, cake.y, cake.w, cake.h);

  ctx.fillStyle = COLORS.player;
  ctx.fillRect(Math.round(player.x), Math.round(player.y), player.w, player.h);

  ctx.restore();

  // HUD (drawn on top, not affected by the camera)
  ctx.fillStyle = COLORS.text;
  ctx.font = '10px monospace';
  ctx.fillText(`Boojs ${stars}/${totalStars}  PRESENTS ${presents}/${totalPresents}`, 4, 10);
}

// ---------- Game loop ----------
let lastTime = 0;
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.033); // cap keeps physics safe
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

startGame();
requestAnimationFrame(loop);
