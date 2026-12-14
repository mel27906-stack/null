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

// On iPhone, make sound play even when the silent switch is on
// (so music and effects behave the same way)
if (navigator.audioSession) navigator.audioSession.type = 'playback';

// ----- Sound effects: Web Audio (instant, and many can overlap) -----
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const sfxGain = audioCtx.createGain();
sfxGain.gain.value = 0.8;                 // effects volume
sfxGain.connect(audioCtx.destination);

const sfxBuffers = {};    // decoded sounds, ready to play
const sfxFallback = {};   // plain Audio objects, used if decoding fails (e.g. opened from disk)

async function loadSfx(name, url) {
  try {
    const response = await fetch(url);
    const data = await response.arrayBuffer();
    sfxBuffers[name] = await audioCtx.decodeAudioData(data);
  } catch (e) {
    sfxFallback[name] = new Audio(url);
  }
}
for (const name in SFX_FILES) loadSfx(name, SFX_FILES[name]);

// Play a sound effect (the mute button does not affect these)
function playSound(name) {
  const buffer = sfxBuffers[name];
  if (buffer && audioCtx.state === 'running') {
    const src = audioCtx.createBufferSource();   // every play is a new "voice",
    src.buffer = buffer;                         // so several can sound at once
    src.connect(sfxGain);
    src.start();
  } else if (sfxFallback[name]) {
    sfxFallback[name].currentTime = 0;
    sfxFallback[name].play().catch(() => {});
  }
}

// ----- Music: normal Audio (streams, so it uses little memory) -----
// Note: iPhone ignores .volume, so set the loudness inside the audio files
const music = new Audio('audio/ending.mp3');
music.loop = true;
music.volume = 0.4;

const endingMusic = new Audio('audio/music.mp3');
endingMusic.loop = true;
endingMusic.volume = 0.5;

let currentMusic = music;   // the song that should be playing right now
let musicReady = false;     // true only after the browser really allowed playback
let musicOff = false;       // true when the player pressed the mute button (music only)

// Switch to a song (the previous one stops, but keeps its position)
function playMusic(track) {
  if (currentMusic !== track) currentMusic.pause();
  currentMusic = track;
  if (musicReady && !musicOff) track.play().catch(() => {});
}

// Same, but from the very beginning of the song
function restartMusic(track) {
  track.currentTime = 0;
  playMusic(track);
}

// Called on taps and key presses until it succeeds once
function startAudio() {
  audioCtx.resume();                       // unlock the sound effects
  if (musicReady) return;

  const track = currentMusic;
  track.play().then(() => {
    if (musicReady) return;                // another tap already did this
    musicReady = true;                     // only set AFTER playback really started
    if (musicOff) track.pause();
    // iPhone precaution: unlock the ending song too, so it can start later without a tap
    if (track !== endingMusic) {
      endingMusic.muted = true;
      endingMusic.play()
        .then(() => { endingMusic.pause(); endingMusic.currentTime = 0; endingMusic.muted = false; })
        .catch(() => { endingMusic.muted = false; });
    }
  }).catch(() => {});                      // not allowed yet: the next tap tries again
}
['touchend', 'click', 'keydown', 'pointerup'].forEach(t => window.addEventListener(t, startAudio));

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
  if (document.hidden) {
    currentMusic.pause();
  } else {
    audioCtx.resume();
    if (musicReady && !musicOff) currentMusic.play().catch(() => {});
  }
});

// Song switch button: swaps between the background song and the ending song
const songBtn = document.getElementById('btn-song');
songBtn.addEventListener('click', () => {
  restartMusic(currentMusic === music ? endingMusic : music);
});
