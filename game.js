// Melody file format (see melodies.js):
//
// {
//   "melodies": [
//     {
//       "id": string,            // unique melody id
//       "name": string,          // display name
//       "steps": [
//         {
//           "characterId": string,  // which character (see CHARACTERS below) plays this step
//           "soundFile": string,    // looping audio clip for this instrument's part, relative to this file
//           "delayMs": number,      // target time after the PREVIOUS step's click at which this
//                                   // step should be clicked (ignored for steps[0], the free starting click)
//           "windowMs": number      // acceptance window width, centered on delayMs: a click lands
//                                   // in [delayMs - windowMs/2, delayMs + windowMs/2]. Also doubles as
//                                   // the "took too long" timeout: no click by the window's upper edge fails.
//         }, ...
//       ]
//     }, ...
//   ]
// }
//
// Each melody must start from a distinct characterId (steps[0].characterId) so the first click
// unambiguously selects which melody is being attempted. Once started, correctly-clicked
// instruments keep looping together (layering up the tune) until the melody completes or the
// player misses (wrong character, or mistimed/late click), at which point everything stops.

const CHARACTERS = [
  { id: 'char-0', label: 'Drum' },
  { id: 'char-1', label: 'Bass' },
  { id: 'char-2', label: 'Lead' },
  { id: 'char-3', label: 'Chime' }
];

const ANIMATION_BASE_PATH = 'whiskas/';
const NEEDED_ANIMATIONS = ['sleep', 'sleep_to_sit', 'sit', 'sit_to_sleep'];
const RADIUS = 220;
const SPRITE_SCALE = 3;
const TICK_MS = 1000 / 12;
const INDICATOR_INTERVAL_MS = 100;

const stage = document.getElementById('stage');
const messageEl = document.getElementById('message');
const loadingEl = document.getElementById('loading');

const characters = {}; // id -> Character
const indicatorEls = {}; // id -> element
const audios = {}; // id -> HTMLAudioElement currently looping for that character

let melodies = [];
const state = {
  melody: null,
  stepIndex: -1,
  stepStartTime: 0,
  playing: new Set(),
  finished: false
};

function layoutCharacters() {
  const cx = stage.clientWidth / 2;
  const cy = stage.clientHeight / 2;
  const n = CHARACTERS.length;

  CHARACTERS.forEach((cfg, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const x = cx + RADIUS * Math.cos(angle);
    const y = cy + RADIUS * Math.sin(angle);

    const el = document.createElement('div');
    el.className = 'character';

    const spriteWrap = document.createElement('div');
    spriteWrap.className = 'sprite-wrap';
    spriteWrap.style.left = x + 'px';
    spriteWrap.style.top = y + 'px';
    spriteWrap.style.transform = 'scale(' + SPRITE_SCALE + ')';

    const img = document.createElement('img');
    img.className = 'sprite';
    spriteWrap.appendChild(img);

    const hitArea = document.createElement('div');
    hitArea.className = 'hit-area';
    hitArea.style.left = x + 'px';
    hitArea.style.top = y + 'px';
    hitArea.addEventListener('click', () => onCharacterClick(cfg.id));

    const indicator = document.createElement('div');
    indicator.className = 'indicator';
    indicator.style.left = x + 'px';
    indicator.style.top = y + 100 + 'px';

    const label = document.createElement('div');
    label.className = 'label';
    label.style.left = x + 'px';
    label.style.top = y + 122 + 'px';
    label.textContent = cfg.label;

    el.appendChild(spriteWrap);
    el.appendChild(hitArea);
    el.appendChild(indicator);
    el.appendChild(label);
    stage.appendChild(el);

    indicatorEls[cfg.id] = indicator;
    characters[cfg.id] = new Character(img, ANIMATIONS, ANIMATION_BASE_PATH);
  });
}

function preloadImages(callback) {
  const urls = new Set();
  ANIMATIONS.filter(a => NEEDED_ANIMATIONS.includes(a.name)).forEach(a => {
    a.frames.forEach(f => urls.add(ANIMATION_BASE_PATH + f.url));
  });
  const list = [...urls];
  let loaded = 0;
  if (list.length === 0) { callback(); return; }
  list.forEach(url => {
    const img = new Image();
    img.onload = img.onerror = () => { loaded++; if (loaded === list.length) callback(); };
    img.src = url;
  });
}

function setMessage(text) {
  messageEl.textContent = text;
}

function findStartingMelody(characterId) {
  return melodies.find(m => m.steps[0].characterId === characterId);
}

function getExpectedStep() {
  if (!state.melody || state.finished) return null;
  return state.melody.steps[state.stepIndex + 1] || null;
}

function playStep(characterId, step) {
  characters[characterId].wake();
  const audio = new Audio(step.soundFile);
  audio.loop = true;
  audio.play().catch(() => {});
  audios[characterId] = audio;
  state.playing.add(characterId);
}

function startMelody(melody, characterId) {
  state.melody = melody;
  state.stepIndex = 0;
  state.stepStartTime = performance.now();
  state.finished = false;
  playStep(characterId, melody.steps[0]);
  setMessage(melody.name + ' — keep going!');
}

function advanceMelody(characterId) {
  const nextIndex = state.stepIndex + 1;
  const step = state.melody.steps[nextIndex];
  playStep(characterId, step);
  state.stepIndex = nextIndex;
  state.stepStartTime = performance.now();

  if (nextIndex === state.melody.steps.length - 1) {
    state.finished = true;
    setMessage('Melody complete!');
    setTimeout(resetAll, 1800);
  }
}

function resetAll() {
  for (const id of state.playing) {
    characters[id].sleep();
    const audio = audios[id];
    if (audio) { audio.pause(); audio.currentTime = 0; delete audios[id]; }
  }
  state.melody = null;
  state.stepIndex = -1;
  state.playing.clear();
  state.finished = false;
  setMessage('Click a character to start a round.');
}

function onCharacterClick(characterId) {
  if (!state.melody) {
    const melody = findStartingMelody(characterId);
    if (melody) startMelody(melody, characterId);
    return;
  }
  if (state.finished) return;

  const expected = getExpectedStep();
  if (!expected) return;

  const elapsed = performance.now() - state.stepStartTime;
  const lower = expected.delayMs - expected.windowMs / 2;
  const upper = expected.delayMs + expected.windowMs / 2;

  if (characterId === expected.characterId && elapsed >= lower && elapsed <= upper) {
    advanceMelody(characterId);
  } else {
    setMessage('Missed it — try again.');
    resetAll();
  }
}

function checkTimeout() {
  const expected = getExpectedStep();
  if (!expected) return;
  const elapsed = performance.now() - state.stepStartTime;
  const upper = expected.delayMs + expected.windowMs / 2;
  if (elapsed > upper) {
    setMessage('Too slow — try again.');
    resetAll();
  }
}

function updateIndicators() {
  const expected = getExpectedStep();
  let elapsed = 0, lower = 0, upper = 0;
  if (expected) {
    elapsed = performance.now() - state.stepStartTime;
    lower = expected.delayMs - expected.windowMs / 2;
    upper = expected.delayMs + expected.windowMs / 2;
  }

  CHARACTERS.forEach(cfg => {
    const id = cfg.id;
    let color;
    if (state.playing.has(id)) {
      color = 'blue';
    } else if (!state.melody) {
      color = findStartingMelody(id) ? 'green' : 'red';
    } else if (expected && expected.characterId === id && elapsed >= lower && elapsed <= upper) {
      color = 'green';
    } else {
      color = 'red';
    }
    indicatorEls[id].className = 'indicator indicator-' + color;
  });
}

function start() {
  layoutCharacters();
  resetAll();

  setInterval(() => {
    Object.values(characters).forEach(c => c.tick());
  }, TICK_MS);

  setInterval(() => {
    checkTimeout();
    updateIndicators();
  }, INDICATOR_INTERVAL_MS);
}

loadingEl.textContent = 'Loading...';
melodies = MELODIES_DATA.melodies;
preloadImages(() => {
  loadingEl.style.display = 'none';
  start();
});
