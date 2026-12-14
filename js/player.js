// ---------- Player: movement, gravity, jumping, collision ----------
// Tuning numbers (pixels and seconds). Change these to alter the feel!
const MOVE_SPEED = 90;    // walking speed (pixels per second)
const GRAVITY = 900;      // downward pull (pixels per second, per second)
const JUMP_SPEED = 310;   // upward speed at the start of a jump
const MAX_FALL = 360;     // terminal velocity (keeps us from tunneling through floors)

const player = { x: 0, y: 0, w: 12, h: 14, vx: 0, vy: 0, onGround: false, facing: 1 };

// Put the player back at the start
function resetPlayer() {
  player.x = SPAWN.col * TILE + (TILE - player.w) / 2;
  player.y = (SPAWN.row + 1) * TILE - player.h;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
}

// Would the player's box at (x, y) overlap any solid tile?
function hitsSolid(x, y) {
  const left = Math.floor(x / TILE);
  const right = Math.floor((x + player.w - 0.01) / TILE);
  const top = Math.floor(y / TILE);
  const bottom = Math.floor((y + player.h - 0.01) / TILE);
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      if (isSolid(c, r)) return true;
    }
  }
  return false;
}

function updatePlayer(dt) {
  // 1. Horizontal speed from input
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;
  if (dir !== 0) player.facing = dir;   // remember the last direction; stays when standing still

  player.vx = dir * MOVE_SPEED;

  // 2. Jump (only from the ground), then gravity
    if (input.jumpPressed && player.onGround) {
    player.vy = -JUMP_SPEED;
    playSound('jump');
  }
  player.vy += GRAVITY * dt;
  // Let go of jump early = shorter hop (extra gravity while rising)
  if (!input.jump && player.vy < 0) player.vy += GRAVITY * dt;
  player.vy = Math.min(player.vy, MAX_FALL);
  input.jumpPressed = false;

  // 3. Move on X, then fix any overlap by snapping to the tile edge.
  //    X and Y are handled separately so sliding along walls works.
  const nx = player.x + player.vx * dt;
  if (!hitsSolid(nx, player.y)) {
    player.x = nx;
  } else if (player.vx > 0) {
    player.x = Math.floor((nx + player.w) / TILE) * TILE - player.w;
  } else if (player.vx < 0) {
    player.x = Math.floor(nx / TILE) * TILE + TILE;
  }

  // 4. Move on Y the same way
  const ny = player.y + player.vy * dt;
  player.onGround = false;
  if (!hitsSolid(player.x, ny)) {
    player.y = ny;
  } else {
    if (player.vy > 0) {            // landed on something
      player.y = Math.floor((ny + player.h) / TILE) * TILE - player.h;
      player.onGround = true;
    } else {                        // bonked our head
      player.y = Math.floor(ny / TILE) * TILE + TILE;
    }
    player.vy = 0;
  }
}
