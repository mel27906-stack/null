// ---------- Canvas setup ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Internal resolution: everything is drawn in these tiny coordinates
const GAME_WIDTH = 256;   // 16 tiles wide
const GAME_HEIGHT = 144;  // 9 tiles tall
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;
ctx.imageSmoothingEnabled = !PIXEL_ART;

// Scale the canvas up by a whole number so pixels stay crisp
// Scale the canvas up as much as possible. We count in real DEVICE pixels, so every
// game pixel is a whole number of screen pixels (sharp), but the picture can still be
// much bigger than with whole CSS pixels (important on phones).
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const deviceScale = Math.max(1, Math.floor(Math.min(
    window.innerWidth * dpr / GAME_WIDTH,
    window.innerHeight * dpr / GAME_HEIGHT
  )));
  const cssScale = deviceScale / dpr;
  canvas.style.width = GAME_WIDTH * cssScale + 'px';
  canvas.style.height = GAME_HEIGHT * cssScale + 'px';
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
let checkpoint = null;   // saved progress, set when the player reaches the cake with items missing
let cameraLimit = 0;          // how far right the camera is allowed to go right now
let areaUnlocked = false;     // becomes true once the player gets behind the cake
let songSwitchUnlocked = false;   // true once the player has seen the full ending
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

function startGame(fromCheckpoint = false) {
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

  // After the first visit to the cake, dying brings you back beside it with what you had then
  if (fromCheckpoint && checkpoint) {
    collectibles.forEach((item, i) => { item.taken = checkpoint.taken[i]; });
    stars = checkpoint.stars;
    presents = checkpoint.presents;
    placeBesideCake();
  }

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
    songSwitchUnlocked = true;   // from now on the player can switch songs
    restartMusic(endingMusic);   // full ending: the background song stops, the ending song starts
  } else {
    playSound('win');            // "try again": the background song keeps playing
    saveCheckpoint();            // remember the progress (the "Keep exploring" button continues later)
  }

  endScore.textContent =
    `Boojs: ${stars}/${totalStars}   Presents: ${presents}/${totalPresents}`;
  endScreen.classList.remove('hidden');
}

  
function replay() {
    checkpoint = null;  // starting over also forgets the saved progress
    // Only coming back from the full ending resets the background song
    if (currentMusic === endingMusic) restartMusic(music);
    if (songSwitchUnlocked) songBtn.classList.remove('hidden');   // show the song button
    startGame();
  }




document.getElementById('btn-replay').addEventListener('click', replay);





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


// Remember what the player has collected so far
function saveCheckpoint() {
  checkpoint = {
    stars: stars,
    presents: presents,
    taken: collectibles.map(item => item.taken),
  };
}

// Put the player on the tile just left of the cake, standing on the ground
function placeBesideCake() {
  player.x = cake.x - TILE + (TILE - player.w) / 2;
  player.y = cake.y + cake.h - player.h;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
}

// "Keep exploring" button
function continueGame() {
  input.left = input.right = input.jump = input.jumpPressed = false;  // avoid a stuck button
  placeBesideCake();
  endScreen.classList.add('hidden');
  state = 'play';
}
document.getElementById('btn-continue').addEventListener('click', continueGame);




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
    startGame(true);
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

  drawBackground();

  ctx.save();
  ctx.translate(-cameraX, 0);   // everything below is drawn in level coordinates

  // Solid tiles (only the columns on screen)
  // Solid tiles (only the columns on screen)
  const firstCol = Math.floor(cameraX / TILE);
  const lastCol = Math.min(LEVEL_COLS - 1, firstCol + GAME_WIDTH / TILE + 1);
  for (let r = 0; r < LEVEL_ROWS; r++) {
    for (let c = firstCol; c <= lastCol; c++) {
      if (!isSolid(c, r)) continue;
      if (!drawSprite('platform', c * TILE, r * TILE, TILE, TILE, true)) {
        ctx.fillStyle = COLORS.ground;
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }
  }

  // Spikes (the image covers the whole tile; the hitbox is smaller)
  for (const h of hazards) {
    if (!drawSprite('spike', h.x - 3, h.y - 7, TILE, TILE)) {
      ctx.fillStyle = COLORS.spike;
      ctx.fillRect(h.x, h.y, h.w, h.h);
    }
  }

  // Stars and presents (a tile-sized image centered on the hitbox)
  for (const item of collectibles) {
    if (item.taken) continue;
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    if (!drawSprite(item.type, cx - TILE / 2, cy - TILE / 2, TILE, TILE)) {
      ctx.fillStyle = item.type === 'star' ? COLORS.star : COLORS.present;
      ctx.fillRect(item.x, item.y, item.w, item.h);
    }
  }

  // Cake
  // Cake: drawn at the picture's own size, centered on its tile and sitting on the ground
  const cakeImg = sprites.cake;
  if (cakeImg) {
    ctx.drawImage(cakeImg,
      Math.round(cake.x + cake.w / 2 - cakeImg.width / 2),
      cake.y + cake.h - cakeImg.height);
  } else {
    ctx.fillStyle = COLORS.cake;
    ctx.fillRect(cake.x, cake.y, cake.w, cake.h);
  }

  // Player (mirrored when walking left)
  if (!drawPlayer()) {
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(Math.round(player.x), Math.round(player.y), player.w, player.h);
  }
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
