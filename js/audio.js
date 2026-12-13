// ---------- Audio ----------
// File names. If a file has a different name or format, change it here.
const SFX_FILES = {
  jump:    'audio/jump.wav',
  star:    'audio/star.wav',
  present: 'audio/present.wav',
  lose:    'audio/lose.wav',
  trap:    'audio/trap.wav',
  unlock:  'audio/unlock.wav',
  win:     'audio/win.wav',      // used by the "try again" ending
};

// Short sound effects, one Audio object per sound
const sfx = {};
for (const name in SFX_FILES) {
  sfx[name] = new Audio(SFX_FILES[name]);
  sfx[name].volume = 0.8;
}

// The two songs (both loop)
const music = new Audio('audio/music.mp3');
music.loop = true;
music.volume = 0.4;

const endingMusic = new Audio('audio/ending.mp3');
endingMusic.loop = true;
endingMusic.volume = 0.5;

let currentMusic = music;   // the song that should be playing right now
let audioStarted = false;   // browsers only allow sound after a tap or key press
let musicOff = false;       // true when the player pressed the mute button (music only)

// Play a sound effect from the start (the mute button does not affect these)
function playSound(name) {
  const s = sfx[name];
  if (!audioStarted || !s) return;   // not started yet, or no such sound
  s.currentTime = 0;
  s.play().catch(() => {});          // ignore errors (e.g. a missing file)
}

// Switch to a song (the previous one stops, but keeps its position)
function playMusic(track) {
  if (currentMusic !== track) currentMusic.pause();
  currentMusic = track;
  if (audioStarted && !musicOff) track.play().catch(() => {});
}

// Same, but from the very beginning of the song
function restartMusic(track) {
  track.currentTime = 0;
  playMusic(track);
}

// Called on the first tap or key press
function startAudio() {
  if (audioStarted) return;
  audioStarted = true;
  // iPhone precaution: "unlock" every sound by playing it silently once during this tap,
  // so it can start later without a tap (for example the ending song)
  [...Object.values(sfx), endingMusic].forEach(s => {
    s.muted = true;
    s.play()
      .then(() => { s.pause(); s.currentTime = 0; s.muted = false; })
      .catch(() => { s.muted = false; });
  });
  if (!musicOff) currentMusic.play().catch(() => {});
}
['pointerup', 'touchend', 'click', 'keydown'].forEach(t => window.addEventListener(t, startAudio));

// Mute button (music only)
const muteBtn = document.getElementById('btn-mute');
muteBtn.addEventListener('click', () => {
  startAudio();
  musicOff = !musicOff;
  muteBtn.textContent = musicOff ? '🔇' : '🔊';
  if (musicOff) currentMusic.pause();
  else currentMusic.play().catch(() => {});
});

// Pause the music when the tab or app goes to the background
document.addEventListener('visibilitychange', () => {
  if (document.hidden) currentMusic.pause();
  else if (audioStarted && !musicOff) currentMusic.play().catch(() => {});
});