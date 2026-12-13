// ---------- Input ----------
// One shared object that the rest of the game reads.
//   left / right / jump  -> true while the control is held down
//   jumpPressed          -> true for one frame after a fresh press
const input = { left: false, right: false, jump: false, jumpPressed: false };

// Keyboard (for desktop testing)
const KEYMAP = {
  ArrowLeft: 'left',  KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump',    KeyW: 'jump',  Space: 'jump',
};

window.addEventListener('keydown', e => {
  const action = KEYMAP[e.code];
  if (!action) return;
  e.preventDefault();
  if (action === 'jump' && !input.jump) input.jumpPressed = true; // ignore key-repeat
  input[action] = true;
});

window.addEventListener('keyup', e => {
  const action = KEYMAP[e.code];
  if (!action) return;
  e.preventDefault();
  input[action] = false;
});

// Touch buttons. Pointer events work for touch and mouse, and each
// button tracks its own finger, so you can hold right + tap jump.
function bindButton(id, action) {
  const btn = document.getElementById(id);
  const press = e => {
    e.preventDefault();
    if (action === 'jump' && !input.jump) input.jumpPressed = true;
    input[action] = true;
  };
  const release = e => { e.preventDefault(); input[action] = false; };

  btn.addEventListener('pointerdown', press);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => btn.addEventListener(t, release));
  btn.addEventListener('contextmenu', e => e.preventDefault()); // no long-press menu
}
bindButton('btn-left', 'left');
bindButton('btn-right', 'right');
bindButton('btn-jump', 'jump');
