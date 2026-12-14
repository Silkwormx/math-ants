const KEY = "colonies-math-v1";

function blank() {
  return { levels: {}, voice: true };
}

export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || typeof raw !== "object") return blank();
    if (!raw.levels || typeof raw.levels !== "object") raw.levels = {};
    if (typeof raw.voice !== "boolean") raw.voice = true;
    return raw;
  } catch {
    return blank();
  }
}

export function saveProgress(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function isDone(state, code) {
  return Boolean(state.levels[code] && state.levels[code].done);
}

export function markDone(state, code, result) {
  state.levels[code] = {
    done: true,
    at: Date.now(),
    helped: result.helped,
    firstTry: result.firstTry,
    stars: result.stars,
  };
  saveProgress(state);
  return state;
}

export function setVoice(state, voice) {
  state.voice = voice;
  saveProgress(state);
  return state;
}

export function clearProgress() {
  const voice = loadProgress().voice;
  const state = blank();
  state.voice = voice;
  saveProgress(state);
  return state;
}

export function doneCodes(state, levels) {
  return levels.filter((level) => level.playable && isDone(state, level.code)).map((level) => level.code);
}
