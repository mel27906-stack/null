// ---------- Sprites ----------
// Put your images in the "art" folder and set their file names here.
const SPRITE_FILES = {
  player:   'art/player.png',
  star:     'art/star.png',
  present:  'art/present.png',
  spike:    'art/spike.gif',
  cake:     'art/cake.png',
  platform: 'art/platform.png',
  clouds:    'art/clouds.png',
  hillsFar:  'art/hills_far.png',
  hillsNear: 'art/hills_near.png',
};

// true  = pixel art (stays sharp and blocky when scaled)
// false = smooth drawings (scaled smoothly)
const PIXEL_ART = true;


const sprites = {};   // loaded images, by name
for (const name in SPRITE_FILES) {
  const img = new Image();
  img.onload = () => { sprites[name] = img; };   // only available once it has loaded
  img.src = SPRITE_FILES[name];
}

// Draw a sprite inside the box (x, y, w, h).
// Normal: keeps the image's proportions, centered, sitting on the bottom of the box.
// fill = true: stretches the image over the whole box.
// Returns false if the image isn't available, so the caller can draw a plain square.
function drawSprite(name, x, y, w, h, fill = false) {
  const img = sprites[name];
  if (!img) return false;
  if (fill) {
    ctx.drawImage(img, x, y, w, h);
    return true;
  }
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, Math.round(x + (w - dw) / 2), Math.round(y + h - dh), dw, dh);
  return true;
}

// Platform tile. The image is 2 tiles wide, so even columns use its left half
// and odd columns use its right half. That way the pattern repeats without seams.
function drawPlatformTile(c, r) {
  const img = sprites.platform;
  if (!img) return false;
  const sx = (c % 2) * TILE;
  ctx.drawImage(img, sx, 0, TILE, TILE, c * TILE, r * TILE, TILE, TILE);
  return true;
}


function drawSpike(h) {
  const img = sprites.spike;
  if (!img) return false;
  const tileX = h.x - 3;                        // the hazard's tile (its hitbox is smaller)
  const tileY = h.y - 7;
  const offset = Math.round(tileX / TILE);      // so neighbouring paws are not in sync
  const frame = (Math.floor(performance.now() / SPIKE_FRAME_MS) + offset) % SPIKE_FRAMES;
  ctx.drawImage(img, frame * SPIKE_W, 0, SPIKE_W, SPIKE_H,
                tileX + (TILE - SPIKE_W) / 2, tileY + TILE - SPIKE_H, SPIKE_W, SPIKE_H);
  return true;
}

// The spike is an animated paw: the image is a strip of 17 frames, each 18x20 pixels.
const SPIKE_FRAMES = 17;
const SPIKE_W = 18;
const SPIKE_H = 20;
const SPIKE_FRAME_MS = 100;   // how long each frame is shown

function drawSpike(h) {
  const img = sprites.spike;
  if (!img) return false;
  const tileX = h.x - 3;                        // the hazard's tile (its hitbox is smaller)
  const tileY = h.y - 7;
  const offset = Math.round(tileX / TILE);      // so neighbouring paws are not in sync
  const frame = (Math.floor(performance.now() / SPIKE_FRAME_MS) + offset) % SPIKE_FRAMES;
  ctx.drawImage(img, frame * SPIKE_W, 0, SPIKE_W, SPIKE_H,
                tileX + (TILE - SPIKE_W) / 2, tileY + TILE - SPIKE_H, SPIKE_W, SPIKE_H);
  return true;
}

// ---------- Background ----------
// The sky: horizontal bands from top to bottom (add or change colors as you like)
const SKY_BANDS = ['#a6d1fa', '#b7daf9', '#c8e0f8', '#d9e4f8', '#ebe6f7', '#f7e6f1'];

// Layers, drawn from the back to the front.
// speed: 0 = stays still, 1 = moves exactly like the ground. Smaller = looks farther away.
const BACKGROUND_LAYERS = [
  { name: 'clouds',    speed: 0.15, align: 'top',    y: 10 },
  { name: 'hillsFar',  speed: 0.30, align: 'bottom' },
  { name: 'hillsNear', speed: 0.50, align: 'bottom' },
];

function drawBackground() {
  // Sky bands
  const bandHeight = Math.ceil(GAME_HEIGHT / SKY_BANDS.length);
  SKY_BANDS.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, i * bandHeight, GAME_WIDTH, bandHeight);
  });

  // Scrolling layers (each picture repeats sideways forever)
  for (const layer of BACKGROUND_LAYERS) {
    const img = sprites[layer.name];
    if (!img) continue;                                   // not loaded: just skip it
    const y = layer.align === 'bottom' ? GAME_HEIGHT - img.height : layer.y;
    const start = -Math.round(cameraX * layer.speed) % img.width;
    for (let x = start; x < GAME_WIDTH; x += img.width) {
      ctx.drawImage(img, x, y);
    }
  }
}

// Which way is the player picture drawn? 1 = facing right, -1 = facing left.
// If your character looks the wrong way, change this number.
const SPRITE_FACES = 1;

// Draw the player's picture, mirrored when the player faces the other way
function drawPlayer() {
  const img = sprites.player;
  if (!img) return false;
  const x = Math.round(player.x) - 2;                    // the picture is wider than the hitbox
  const y = Math.round(player.y) + player.h - img.height;
  ctx.save();
  if (player.facing !== SPRITE_FACES) {
    ctx.translate(x + img.width, y);   // go to the picture's right edge...
    ctx.scale(-1, 1);                  // ...and mirror everything drawn from here
    ctx.drawImage(img, 0, 0);
  } else {
    ctx.drawImage(img, x, y);
  }
  ctx.restore();
  return true;
}