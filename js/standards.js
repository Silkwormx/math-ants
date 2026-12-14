let cache;

export async function getStandards() {
  if (!cache) {
    const url = new URL("../data/standards.json", import.meta.url);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load standards");
    cache = await response.json();
  }
  return cache;
}

export function playableLevels(data) {
  return data.levels.filter((level) => level.playable);
}

export function nextUp(data, state) {
  return playableLevels(data).find((level) => !(state.levels[level.code] && state.levels[level.code].done)) || null;
}

export function levelByCode(data, code) {
  return data.levels.find((level) => level.code === code) || null;
}

export function nextAfter(data, state, code) {
  const levels = playableLevels(data);
  const index = levels.findIndex((level) => level.code === code);
  for (let i = index + 1; i < levels.length; i++) {
    if (!(state.levels[levels[i].code] && state.levels[levels[i].code].done)) return levels[i];
  }
  return nextUp(data, state);
}
