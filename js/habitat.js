// The Mars habitat. The pod is always there. Everything else is earned.

const LAYERS = [
  { at: 1, id: "lights", label: "Path lights" },
  { at: 5, id: "crate", label: "Supply crate" },
  { at: 10, id: "tank", label: "Water tank" },
  { at: 16, id: "frame", label: "Shelter frame" },
  { at: 19, id: "garden", label: "Garden stakes" },
  { at: 25, id: "dome", label: "Dome" },
  { at: 33, id: "workshop", label: "Workshop" },
  { at: 38, id: "solar", label: "Solar row" },
  { at: 42, id: "tower", label: "Number tower" },
  { at: 46, id: "clock", label: "Habitat clock" },
  { at: "end", id: "tree", label: "Glass sprout" },
];

function doneCount(levels, state) {
  return levels.filter((level) => level.playable && state.levels[level.code] && state.levels[level.code].done).length;
}

function layerOn(id, count, total) {
  const layer = LAYERS.find((item) => item.id === id);
  if (!layer) return false;
  const need = layer.at === "end" ? total : layer.at;
  return count >= need;
}

export function scenicMarkup(count, total) {
  const on = (id) => (layerOn(id, count, total) ? "on" : "off");
  return `
  <svg class="scenic" viewBox="0 0 640 360" role="img" aria-label="Mars habitat, ${count} pieces built">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e7a06a"/>
        <stop offset=".55" stop-color="#c56a3c"/>
        <stop offset="1" stop-color="#8a4124"/>
      </linearGradient>
      <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a85a32"/>
        <stop offset="1" stop-color="#4a2414"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#sky)"/>
    <circle cx="520" cy="78" r="28" fill="#f6d7a8" opacity=".9"/>
    <path d="M0 168 L70 150 L120 162 L190 132 L250 156 L340 140 L420 158 L500 136 L580 154 L640 146 L640 230 L0 230Z" fill="#9a4e2c" opacity=".85"/>
    <path d="M40 188 L90 168 L130 184 L40 196Z" fill="#7a3820"/>
    <rect y="210" width="640" height="150" fill="url(#ground)"/>
    <g class="pod">
      <ellipse cx="118" cy="248" rx="46" ry="10" fill="#3a1c10" opacity=".35"/>
      <path d="M78 236 Q118 188 158 236 Z" fill="#c9b8a4" stroke="#5c4636" stroke-width="3"/>
      <path d="M96 220 Q118 200 140 220" fill="none" stroke="#7eb8c9" stroke-width="3" opacity=".8"/>
      <rect x="108" y="228" width="16" height="12" rx="2" fill="#3a2218"/>
    </g>
    <g class="layer ${on("lights")}">
      <g fill="#f6e2b8" stroke="#a85a32" stroke-width="2">
        <circle cx="188" cy="246" r="5"/><circle cx="214" cy="250" r="5"/><circle cx="240" cy="244" r="5"/><circle cx="266" cy="250" r="5"/>
      </g>
    </g>
    <g class="layer ${on("crate")}">
      <rect x="200" y="214" width="36" height="28" rx="3" fill="#8a5a32" stroke="#f0d2a8" stroke-width="2"/>
      <path d="M200 228 H236 M218 214 V242" stroke="#f0d2a8" stroke-width="2"/>
    </g>
    <g class="layer ${on("tank")}">
      <rect x="300" y="188" width="28" height="52" rx="10" fill="#c5e4ee" stroke="#2c4a56" stroke-width="2"/>
      <path d="M306 210 H322 M306 222 H322" stroke="#2c4a56" stroke-width="1.5" opacity=".5"/>
    </g>
    <g class="layer ${on("frame")}">
      <path d="M250 230 L286 198 L322 230" fill="none" stroke="#f6eadc" stroke-width="3"/>
      <path d="M258 230 V248 H314 V230" fill="none" stroke="#f6eadc" stroke-width="3"/>
    </g>
    <g class="layer ${on("garden")}">
      <g stroke="#6f8f52" stroke-width="2" fill="#8fbf6a">
        <path d="M360 236 q4 -12 0 -16 q4 4 8 0"/><path d="M380 240 q4 -14 0 -18 q5 5 9 0"/><path d="M400 234 q4 -12 0 -16 q4 4 8 0"/>
      </g>
    </g>
    <g class="layer ${on("dome")}">
      <path d="M150 248 Q230 150 330 248" fill="rgba(198,230,238,.28)" stroke="#f6eadc" stroke-width="3"/>
      <path d="M190 196 Q210 176 236 170" fill="none" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>
    </g>
    <g class="layer ${on("workshop")}">
      <rect x="430" y="200" width="52" height="40" rx="3" fill="#6a4030" stroke="#e8c9a4" stroke-width="2"/>
      <rect x="440" y="210" width="14" height="12" fill="#7eb8c9" opacity=".8"/>
      <rect x="460" y="214" width="12" height="26" fill="#3a2218"/>
    </g>
    <g class="layer ${on("tower")}">
      <rect x="500" y="176" width="22" height="64" fill="#d7c4a4" stroke="#5c4030" stroke-width="2"/>
      <path d="M500 196 H522 M500 214 H522 M500 232 H522" stroke="#5c4030" stroke-width="1.4"/>
    </g>
    <g class="layer ${on("clock")}">
      <circle cx="548" cy="168" r="16" fill="#f6eadc" stroke="#5c4030" stroke-width="2"/>
      <path d="M548 168 L548 158 M548 168 L556 172" stroke="#5c4030" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="layer ${on("solar")}">
      <path d="M360 210 L372 186 L430 186 L418 210Z" fill="#24344a" stroke="#9eb4c8" stroke-width="2"/>
      <path d="M390 186 V210 M408 186 V210" stroke="#9eb4c8" stroke-width="1"/>
    </g>
    <g class="layer ${on("silo")}">
      <rect x="560" y="188" width="34" height="52" rx="8" fill="#e8d7c0" stroke="#6a4a34" stroke-width="2"/>
      <path d="M560 206 H594" stroke="#6a4a34" stroke-width="2"/>
    </g>
    <g class="layer ${on("chest")}">
      <rect x="70" y="214" width="32" height="22" rx="3" fill="#c9a15a" stroke="#5c4018" stroke-width="2"/>
      <path d="M70 222 H102" stroke="#5c4018" stroke-width="2"/>
    </g>
    <g class="layer ${on("tree")}">
      <path d="M230 230 q-2 -28 8 -40 q10 12 18 0 q2 16 4 40" fill="#7fae6a"/>
      <path d="M246 190 q8 -16 2 -24" stroke="#5c4030" stroke-width="2" fill="none"/>
    </g>
  </svg>`;
}

function icon(glyph) {
  const alias = {
    rope: "path", shelf: "crate", hatch: "gate", bench: "bed", shelter: "dome",
    beam: "ruler", brace: "gate", frame: "window", bay: "crate", bundle: "rod",
    rack: "rod", ladder: "path", tile: "window", array: "chart", silo: "tank",
    plate: "coin", tower: "rod", hall: "dome", pad: "brick", stake: "flag",
    wall: "brick", bridge: "path"
  };
  const kind = alias[glyph] || glyph || "brick";
  const common = `viewBox="0 0 48 48" aria-hidden="true"`;
  const paths = {
    light: `<circle cx="24" cy="24" r="8" fill="#f6e2b8"/><path d="M24 8 V14 M24 34 V40 M8 24 H14 M34 24 H40 M12 12 L16 16 M32 32 L36 36 M36 12 L32 16 M16 32 L12 36" stroke="#f6e2b8" stroke-width="2"/>`,
    stone: `<ellipse cx="24" cy="28" rx="14" ry="10" fill="#c4784a"/>`,
    flag: `<path d="M16 40 V8 H34 L28 16 L34 24 H16" fill="#e8a05a" stroke="#f6eadc" stroke-width="2"/>`,
    crate: `<rect x="10" y="14" width="28" height="22" rx="2" fill="#8a5a32" stroke="#f0d2a8" stroke-width="2"/><path d="M10 24 H38 M24 14 V36" stroke="#f0d2a8" stroke-width="2"/>`,
    brick: `<rect x="8" y="18" width="32" height="14" rx="2" fill="#c4784a"/>`,
    tank: `<rect x="16" y="8" width="16" height="32" rx="6" fill="#c5e4ee" stroke="#2c4a56" stroke-width="2"/>`,
    dome: `<path d="M8 36 Q24 8 40 36" fill="rgba(198,230,238,.45)" stroke="#f6eadc" stroke-width="2"/>`,
    panel: `<path d="M8 34 L14 12 H40 L34 34Z" fill="#24344a" stroke="#9eb4c8" stroke-width="2"/>`,
    clock: `<circle cx="24" cy="24" r="14" fill="#f6eadc"/><path d="M24 24 V14 M24 24 L30 28" stroke="#3a2218" stroke-width="2"/>`,
    bell: `<path d="M24 8 V12 M14 32 H34 L30 16 A6 6 0 0 0 18 16Z" fill="#e8c56b"/>`,
    coin: `<circle cx="24" cy="24" r="12" fill="#e0b85a" stroke="#6a4a18" stroke-width="2"/>`,
    bed: `<path d="M8 28 H40 V34 H8Z M10 28 V18 H22 V28" fill="#c9a88a"/>`,
    ruler: `<rect x="6" y="20" width="36" height="8" fill="#f6eadc"/><path d="M12 20 V25 M18 20 V27 M24 20 V25 M30 20 V27 M36 20 V25" stroke="#3a2218"/>`,
    chart: `<path d="M10 36 V22 H18 V36 M20 36 V14 H28 V36 M30 36 V26 H38 V36" fill="#e8a05a"/>`,
    path: `<path d="M8 32 H40" stroke="#f6e2b8" stroke-width="3"/><circle cx="14" cy="32" r="3" fill="#f6e2b8"/><circle cx="24" cy="32" r="3" fill="#f6e2b8"/><circle cx="34" cy="32" r="3" fill="#f6e2b8"/>`,
    rod: `<rect x="20" y="8" width="8" height="32" rx="2" fill="#d7c4a4" stroke="#5c4030"/>`,
    window: `<rect x="12" y="10" width="24" height="24" rx="2" fill="#7eb8c9" stroke="#f6eadc" stroke-width="2"/><path d="M24 10 V34 M12 22 H36" stroke="#f6eadc"/>`,
    gate: `<path d="M10 38 V14 H38 V38 M18 38 V22 H30 V38" fill="none" stroke="#f6eadc" stroke-width="3"/>`,
    default: `<rect x="12" y="16" width="24" height="18" rx="3" fill="#e8a05a"/>`,
  };
  const body = paths[kind] || paths.default;
  return `<svg ${common}>${body}</svg>`;
}

export function renderHabitat(root, levels, state) {
  const playable = levels.filter((level) => level.playable);
  const count = doneCount(playable, state);
  const latest = playable
    .filter((level) => state.levels[level.code] && state.levels[level.code].done)
    .sort((a, b) => state.levels[b.code].at - state.levels[a.code].at)[0];
  const banners = domainBanners(playable, state);
  root.innerHTML = `
    <div class="scenic-wrap">${scenicMarkup(count, playable.length)}</div>
    <p class="habitat-count"><strong>${count}</strong> of ${playable.length} pieces</p>
    ${banners.length ? `<ul class="banners">${banners.map((text) => `<li>${text}</li>`).join("")}</ul>` : ""}
    <ul class="pieces">
      ${playable
        .map((level) => {
          const done = Boolean(state.levels[level.code] && state.levels[level.code].done);
          const fresh = latest && latest.code === level.code;
          return `<li class="${done ? "got" : "wait"}${fresh ? " fresh" : ""}">
            <span class="mark">${done ? icon(level.glyph) : ""}</span>
            <span class="piece-name">${done ? level.piece : "·"}</span>
            <span class="piece-code">${level.code}</span>
          </li>`;
        })
        .join("")}
    </ul>`;
}

function domainBanners(levels, state) {
  const groups = [];
  levels.forEach((level) => {
    const key = level.gradeLabel + "|" + level.domain;
    let group = groups.find((item) => item.key === key);
    if (!group) {
      group = { key, label: level.gradeLabel + " " + level.domain.toLowerCase(), codes: [] };
      groups.push(group);
    }
    group.codes.push(level.code);
  });
  return groups
    .filter((group) => group.codes.every((code) => state.levels[code] && state.levels[code].done))
    .map((group) => group.label + " is up.");
}

export { doneCount, LAYERS };
