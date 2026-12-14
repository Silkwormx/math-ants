function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function thing(kind) {
  if (kind === "ice") {
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8 L44 28 L38 56 L26 56 L20 28 Z" fill="#c5e7f0" stroke="#2c4a56" stroke-width="2"/></svg>`;
  }
  if (kind === "seed") {
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="40" rx="12" ry="16" fill="#d7b15a"/><path d="M32 28 C32 16 40 14 42 8" fill="none" stroke="#6f8f52" stroke-width="3"/></svg>`;
  }
  if (kind === "panel") {
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 46 L20 16 H54 L44 46Z" fill="#24344a" stroke="#9eb4c8" stroke-width="2"/><path d="M24 16 L18 46 M36 16 L32 46 M48 16 L44 46" stroke="#9eb4c8"/></svg>`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="36" rx="26" ry="20" fill="#c4784a"/><ellipse cx="24" cy="28" rx="10" ry="7" fill="#e7b08a"/></svg>`;
}

function dots(n, glyph) {
  if (!n) return `<div class="empty-set" role="img" aria-label="Empty"></div>`;
  return `<div class="dots">${Array.from({ length: n }, () => `<span class="thing">${thing(glyph)}</span>`).join("")}</div>`;
}

function iconSVG(name) {
  const common = `viewBox="0 0 48 48" aria-hidden="true"`;
  if (name === "ruler") return `<svg ${common}><rect x="4" y="18" width="40" height="10" fill="#f6eadc"/><path d="M10 18 V24 M16 18 V28 M22 18 V24 M28 18 V28 M34 18 V24 M40 18 V28" stroke="#3a2218" stroke-width="2"/></svg>`;
  if (name === "scale") return `<svg ${common}><path d="M8 36 H40 M24 36 V16 M12 16 H36 L30 26 H18 Z" fill="none" stroke="#f6eadc" stroke-width="3"/></svg>`;
  if (name === "above") return `<svg ${common}><path d="M24 40 V14 M12 24 L24 10 L36 24" fill="none" stroke="#f6eadc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if (name === "below") return `<svg ${common}><path d="M24 8 V34 M12 24 L24 38 L36 24" fill="none" stroke="#f6eadc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if (name === "beside") return `<svg ${common}><path d="M8 24 H34 M24 12 L38 24 L24 36" fill="none" stroke="#f6eadc" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if (name === "sun") return `<svg ${common}><circle cx="24" cy="24" r="8" fill="#f6d7a8"/><path d="M24 6 V12 M24 36 V42 M6 24 H12 M36 24 H42 M10 10 L14 14 M34 34 L38 38 M38 10 L34 14 M14 34 L10 38" stroke="#f6d7a8" stroke-width="3"/></svg>`;
  if (name === "moon") return `<svg ${common}><path d="M28 8 A16 16 0 1 0 28 40 A12 12 0 1 1 28 8Z" fill="#f6eadc"/></svg>`;
  return "";
}

function shapeSVG(name) {
  const box = 100;
  const poly = (sides, rot = -Math.PI / 2) => {
    const c = 50;
    const r = 34;
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * 2 * Math.PI) / sides;
      pts.push(`${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(" ")}" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3"/>`;
  };
  let body = poly(4);
  if (name === "circle") body = `<circle cx="50" cy="50" r="32" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3"/>`;
  else if (name === "triangle") body = poly(3);
  else if (name === "square") body = `<rect x="22" y="22" width="56" height="56" rx="2" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3" transform="rotate(-8 50 50)"/>`;
  else if (name === "rectangle") body = `<rect x="12" y="30" width="76" height="40" rx="2" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3"/>`;
  else if (name === "pentagon") body = poly(5);
  else if (name === "hexagon") body = poly(6, 0);
  else if (name === "cube") {
    body = `<path d="M50 18 L78 32 V62 L50 76 L22 62 V32 Z" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3"/><path d="M50 18 L50 48 L22 62 M50 48 L78 62" fill="none" stroke="#1a0f0a" stroke-width="3"/>`;
  } else if (name === "sphere") {
    body = `<circle cx="50" cy="50" r="32" fill="#f0c48a" stroke="#1a0f0a" stroke-width="3"/><ellipse cx="40" cy="40" rx="10" ry="6" fill="#fff" opacity=".45"/>`;
  } else if (name === "cylinder") {
    body = `<ellipse cx="50" cy="28" rx="26" ry="10" fill="#f0c48a" stroke="#1a0f0a" stroke-width="3"/><path d="M24 28 V68 C24 78 76 78 76 68 V28" fill="#e8a05a" stroke="#1a0f0a" stroke-width="3"/>`;
  } else if (name === "open") {
    body = `<path d="M24 70 L50 24 L78 66" fill="none" stroke="#e8a05a" stroke-width="6" stroke-linecap="round"/>`;
  } else if (String(name).startsWith("partition-")) {
    const parts = Number(String(name).split("-")[1]);
    body = partitionSVG("circle", parts, 100);
  }
  return `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
}

function partitionSVG(kind, parts) {
  const slices = [];
  for (let i = 0; i < parts; i++) {
    const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / parts;
    const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / parts;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const x0 = 50 + 32 * Math.cos(a0);
    const y0 = 50 + 32 * Math.sin(a0);
    const x1 = 50 + 32 * Math.cos(a1);
    const y1 = 50 + 32 * Math.sin(a1);
    const fill = i === 0 ? "#f6eadc" : "#e8a05a";
    slices.push(`<path d="M50 50 L${x0.toFixed(1)} ${y0.toFixed(1)} A32 32 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="#1a0f0a" stroke-width="2"/>`);
  }
  if (kind === "rect") {
    const cells = [];
    for (let i = 0; i < parts; i++) {
      const w = 64 / parts;
      cells.push(`<rect x="${18 + i * w}" y="30" width="${w}" height="40" fill="${i === 0 ? "#f6eadc" : "#e8a05a"}" stroke="#1a0f0a" stroke-width="2"/>`);
    }
    return cells.join("");
  }
  return slices.join("");
}

function placeBlocks(hundreds, tens, ones) {
  const bits = [];
  for (let i = 0; i < hundreds; i++) bits.push(`<span class="flat" aria-hidden="true">100</span>`);
  for (let i = 0; i < tens; i++) bits.push(`<span class="rod" aria-hidden="true"></span>`);
  for (let i = 0; i < ones; i++) bits.push(`<span class="one" aria-hidden="true"></span>`);
  return `<div class="place">${bits.join("") || `<span class="empty-set">0</span>`}</div>`;
}

function bars(items, tappable) {
  const max = Math.max(...items.map((item) => item.length));
  return `<div class="bar-row">${items
    .map((item) => {
      const width = Math.max(12, Math.round((item.length / max) * 100));
      const tag = tappable ? "button" : "div";
      const attrs = tappable ? ` type="button" class="side bar" data-side="${esc(item.id)}" aria-label="Bar of ${item.length}"` : ` class="bar static"`;
      return `<${tag}${attrs}><span style="width:${width}%"></span></${tag}>`;
    })
    .join("")}</div>`;
}

function frame(parts, glyph, op) {
  const shown = parts
    .map((n, i) => {
      const body = n > 12 ? `<strong class="numeral">${n}</strong>` : dots(n, glyph);
      const sign = i === 0 ? "" : op === "sub" ? `<span class="sign">−</span>` : `<span class="sign">+</span>`;
      return `${sign}<div class="frame">${body}</div>`;
    })
    .join("");
  return `<div class="frames">${shown}</div>`;
}

function clockSVG(hour, minute) {
  const hand = (length, angle) => {
    const a = ((angle - 90) * Math.PI) / 180;
    return [100 + length * Math.cos(a), 100 + length * Math.sin(a)];
  };
  const [mx, my] = hand(58, minute * 6);
  const [hx, hy] = hand(40, (hour % 12) * 30 + minute * 0.5);
  const ticks = [12, 3, 6, 9]
    .map((n) => {
      const [x, y] = hand(78, n * 30);
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="16" fill="#f6eadc" font-family="Source Sans 3, sans-serif">${n}</text>`;
    })
    .join("");
  return `<svg class="clock" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="90" fill="#2a1810" stroke="#f6eadc" stroke-width="4"/>
    ${ticks}
    <line x1="100" y1="100" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#f6eadc" stroke-width="6" stroke-linecap="round"/>
    <line x1="100" y1="100" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#e8a05a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="100" cy="100" r="4" fill="#e8a05a"/>
  </svg>`;
}

function sceneHTML(problem) {
  const scene = problem.scene;
  const response = problem.response;
  switch (scene.type) {
    case "objects": {
      if (!scene.count) return `<div class="empty-set" role="img" aria-label="Empty. No rocks"></div>`;
      const interactive = response.type === "tapEach";
      if (scene.arrangement === "array") {
        return `<div class="grid" style="grid-template-columns:repeat(${scene.cols},1fr)" role="img" aria-label="${scene.count} ${scene.glyph}s">${Array.from({ length: scene.count }, () => `<span class="thing">${thing(scene.glyph)}</span>`).join("")}</div>`;
      }
      if (scene.arrangement === "circle") {
        const n = scene.count;
        const r = 48 + n * 7;
        const box = r * 2 + 72;
        const items = Array.from({ length: n }, (_, i) => {
          const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
          const x = box / 2 + r * Math.cos(angle);
          const y = box / 2 + r * Math.sin(angle);
          return `<span class="thing abs" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${thing(scene.glyph)}</span>`;
        }).join("");
        return `<div class="stage" style="width:${box}px;height:${box}px" role="img" aria-label="${n}">${items}</div>`;
      }
      if (scene.arrangement === "scatter") {
        const bits = Array.from({ length: scene.count }, (_, i) => {
          const turn = (i * 17) % 28 - 14;
          return `<span class="thing" style="transform:rotate(${turn}deg)">${thing(scene.glyph)}</span>`;
        }).join("");
        return `<div class="dots scatter" role="img" aria-label="${scene.count}">${bits}</div>`;
      }
      const bits = Array.from({ length: scene.count }, (_, i) => {
        if (!interactive) return `<span class="thing">${thing(scene.glyph)}</span>`;
        return `<button type="button" class="thing obj" data-index="${i}" aria-label="Rock ${i + 1}">${thing(scene.glyph)}</button>`;
      }).join("");
      return `<div class="dots ${interactive ? "tappable" : ""}">${bits}</div>`;
    }
    case "countOut":
      return `<div class="dots tappable">${Array.from({ length: scene.pool }, (_, i) => `<button type="button" class="thing obj" data-index="${i}" aria-pressed="false" aria-label="Rock">${thing("rock")}</button>`).join("")}</div>`;
    case "twoGroups": {
      const tappable = response.type === "sides";
      const group = (count, side) => {
        const inner = dots(count, scene.glyph);
        if (!tappable) return `<div class="group">${inner}</div>`;
        return `<button type="button" class="group side" data-side="${side}" aria-label="${side === "left" ? "First" : "Second"} group, ${count}">${inner}</button>`;
      };
      return `<div class="split">${group(scene.left, "left")}${group(scene.right, "right")}</div>`;
    }
    case "oneMore":
      return `<div class="split one-more"><div class="group">${dots(scene.before, scene.glyph)}</div><div class="plus-one" aria-hidden="true">+1</div><div class="group">${thing(scene.glyph)}</div></div>`;
    case "tenframe":
    case "makeTen": {
      const filled = scene.filled;
      const cells = Array.from({ length: 10 }, (_, i) => `<span class="cell ${i < filled ? "on" : ""}"></span>`).join("");
      const extra = scene.extra ? `<div class="extra">${dots(Math.min(scene.extra, 12), "rock")}${scene.extra > 12 ? `<strong class="numeral">+${scene.extra}</strong>` : ""}</div>` : "";
      return `<div class="ten-wrap"><div class="tenframe" role="img" aria-label="${filled} in the ten-frame">${cells}</div>${extra}</div>`;
    }
    case "numerals": {
      if (response.type === "sides") {
        return `<div class="split nums"><button type="button" class="big-num side" data-side="left" aria-label="${scene.a}">${scene.a}</button><button type="button" class="big-num side" data-side="right" aria-label="${scene.b}">${scene.b}</button></div>`;
      }
      return `<div class="split nums static" aria-hidden="true"><div class="big-num">${scene.a}</div><div class="blank">□</div><div class="big-num">${scene.b}</div></div>`;
    }
    case "story": {
      if (scene.op === "sub" && scene.parts[0] <= 12) {
        const whole = scene.parts[0];
        const take = scene.parts[1];
        const bits = Array.from({ length: whole }, (_, i) => `<span class="thing ${i >= whole - take ? "gone" : ""}">${thing(scene.glyph)}</span>`).join("");
        return `<div class="dots">${bits}</div>`;
      }
      if (scene.op === "sub") return frame(scene.parts, scene.glyph, "sub");
      if (scene.op === "compare") {
        return `<div class="split"><div class="group">${scene.parts[0] > 12 ? `<strong class="numeral">${scene.parts[0]}</strong>` : dots(scene.parts[0], scene.glyph)}</div><div class="group">${scene.parts[1] > 12 ? `<strong class="numeral">${scene.parts[1]}</strong>` : dots(scene.parts[1], scene.glyph)}</div></div>`;
      }
      if (scene.op === "twoStep") {
        return `<div class="frames"><div class="frame">${scene.parts[0] > 12 ? `<strong class="numeral">${scene.parts[0]}</strong>` : dots(scene.parts[0], scene.glyph)}</div><span class="sign">+</span><div class="frame">${dots(scene.parts[1], scene.glyph)}</div><span class="sign">−</span><div class="frame">${dots(scene.parts[2], scene.glyph)}</div></div>`;
      }
      return frame(scene.parts, scene.glyph || "rock", "add");
    }
    case "lengthStory":
      return `<div class="bar-col">${scene.parts
        .map((n, i) => `<div class="measure"><span class="bar static"><span style="width:${n * 7}%"></span></span><b>${n}</b>${i === 0 && scene.op === "add" ? "" : ""}</div>`)
        .join(scene.op === "add" ? `<span class="sign">+</span>` : `<span class="sign">−</span>`)}</div>`;
    case "decompose":
      return `<div class="total-bubble" aria-hidden="true">${scene.total}</div>`;
    case "attribute":
      if (scene.measuring === "weight") {
        return `<div class="tool" role="img" aria-label="A rock on a scale"><svg viewBox="0 0 200 120"><path d="M40 90 H160" stroke="#f6eadc" stroke-width="4"/><path d="M100 90 V50" stroke="#f6eadc" stroke-width="4"/><path d="M60 50 H140 L120 70 H80 Z" fill="#c9a88a" stroke="#f6eadc" stroke-width="3"/><ellipse cx="100" cy="42" rx="16" ry="12" fill="#c4784a"/></svg></div>`;
      }
      return `<div class="tool" role="img" aria-label="A bar and a ruler"><svg viewBox="0 0 220 120"><rect x="30" y="36" width="150" height="18" rx="4" fill="#e8a05a"/><rect x="30" y="70" width="160" height="16" fill="#f6eadc"/><path d="M46 70 V80 M62 70 V86 M78 70 V80 M94 70 V86 M110 70 V80 M126 70 V86 M142 70 V80 M158 70 V86" stroke="#3a2218" stroke-width="2"/></svg></div>`;
    case "lengths":
      if (problem.response.type === "order") {
        return `<div class="bar-col">${scene.bars
          .map((bar) => {
            const width = Math.max(18, bar.length * 10);
            return `<button type="button" class="order" data-id="${esc(bar.id)}" aria-label="Bar"><span class="order-bar" style="width:${width}%"></span><em class="badge"></em></button>`;
          })
          .join("")}</div>`;
      }
      if (problem.response.type === "sides") {
        return bars(
          scene.bars.map((bar, i) => ({ ...bar, id: i === 0 ? "left" : "right" })),
          true
        );
      }
      return bars(scene.bars, false);
    case "units":
      return `<div class="unit-row" role="img" aria-label="${scene.count} units">${Array.from({ length: scene.count }, () => `<span class="unit"></span>`).join("")}</div>`;
    case "unitRows":
      return `<div class="unit-stack">${scene.rows
        .map((row) => `<div class="unit-line ${row.size}">${Array.from({ length: row.count }, () => `<span></span>`).join("")}</div>`)
        .join("")}</div>`;
    case "estimate":
      return `<div class="estimate" role="img" aria-label="A bar and one unit"><span class="est-bar" style="width:${scene.count * 28}px"></span><span class="est-unit">1</span></div>`;
    case "ruler": {
      const ticks = Array.from({ length: 11 }, (_, i) => `<span style="left:${i * 10}%"><b>${i}</b></span>`).join("");
      const left = scene.start * 10;
      const width = (scene.end - scene.start) * 10;
      return `<div class="ruler" role="img" aria-label="Ruler from ${scene.start} to ${scene.end}"><i class="ruler-bar" style="left:${left}%;width:${width}%"></i>${ticks}</div>`;
    }
    case "sort":
      return `<div class="sort">${scene.groups
        .map((group) => `<div class="group"><div class="mini-shapes">${Array.from({ length: group.count }, () => shapeSVG(group.shape)).join("")}</div></div>`)
        .join("")}</div>`;
    case "position":
      return `<div class="pos pos-${scene.relation}" role="img" aria-label="Rock ${scene.relation} the pod"><span class="podlet"></span><span class="rocklet"></span></div>`;
    case "shapeAsk":
      if (scene.ask === "parts") return `<div class="solo-shape">${shapeSVG(scene.shape)}</div>`;
      if (scene.ask === "compose") {
        const pair = scene.pair === "squares" ? `${shapeSVG("square")}${shapeSVG("square")}` : `${shapeSVG("triangle")}${shapeSVG("triangle")}`;
        return `<div class="pair-shapes">${pair}</div>`;
      }
      if (scene.ask === "partition") return `<div class="solo-shape"><svg viewBox="0 0 100 100">${partitionSVG("circle", scene.parts)}</svg></div>`;
      return `<div class="look">Tap one</div>`;
    case "tile": {
      const cells = Array.from({ length: scene.rows * scene.cols }, () => `<span></span>`).join("");
      return `<div class="tile" style="grid-template-columns:repeat(${scene.cols},1fr)" role="img" aria-label="${scene.rows} by ${scene.cols}">${cells}</div>`;
    }
    case "partition":
      return `<div class="solo-shape"><svg viewBox="0 0 100 100">${partitionSVG(scene.shape, scene.parts)}</svg></div>`;
    case "equation": {
      const dotRow = (n) => (scene.dots ? `<div class="mini-dots">${Array.from({ length: n }, () => `<i></i>`).join("")}</div>` : "");
      return `<div class="eq"><div>${dotRow(scene.a)}<b>${scene.a}</b></div><span>${esc(scene.op)}</span><div>${dotRow(scene.b)}<b>${scene.b}</b></div></div>`;
    }
    case "twoEquations":
      return `<div class="eq pair-eq"><div><b>${scene.left.a} + ${scene.left.b}</b></div><span>=?</span><div><b>${scene.right.a} + ${scene.right.b}</b></div></div>`;
    case "missing": {
      const box = `<span class="blank">□</span>`;
      const text = scene.op === "−" ? `${scene.a} − ${box} = ${scene.result}` : scene.blankFirst ? `${box} + ${scene.a} = ${scene.result}` : `${scene.a} + ${box} = ${scene.result}`;
      return `<div class="eq missing"><b>${text}</b></div>`;
    }
    case "truth":
      return `<div class="eq"><b>${esc(scene.text)}</b></div>`;
    case "numberline": {
      const span = Math.max(1, scene.max - scene.min);
      const pct = (n) => ((n - scene.min) / span) * 100;
      const ticks = [];
      for (let n = scene.min; n <= scene.max; n++) ticks.push(`<span style="left:${pct(n)}%"><b>${n}</b></span>`);
      const hopLeft = Math.min(pct(scene.start), pct(scene.land));
      const hopWidth = Math.abs(pct(scene.land) - pct(scene.start));
      return `<div class="nline" role="img" aria-label="Number line starting at ${scene.start}"><i class="hop" style="left:${hopLeft}%;width:${hopWidth}%"></i>${ticks.join("")}</div>`;
    }
    case "sequence":
      return `<div class="seq" aria-label="Number sequence">${scene.values.map((n) => `<span>${n}</span>`).join("")}<span class="q">?</span></div>`;
    case "place":
      return placeBlocks(scene.hundreds, scene.tens, scene.ones);
    case "bundle":
      return `<div class="bundle">${placeBlocks(scene.hundred ? 0 : 0, scene.tens, 0)}<span class="sign">${scene.hundred ? "100" : "and"}</span>${scene.ones ? dots(Math.min(scene.ones, 10), "rock") : ""}</div>`;
    case "placeAdd":
      return `<div class="eq"><b>${scene.a}</b><span>${esc(scene.op)}</span><b>${scene.b}</b></div>${placeBlocks(0, Math.min(9, Math.floor(scene.a / 10)), scene.a % 10)}`;
    case "tenMore":
      return `<div class="eq"><b>${scene.n}</b><span>${scene.more ? "+" : "−"}${scene.step}</span></div>`;
    case "why":
      return `<div class="eq"><b>${scene.n} + ${scene.add}</b></div>${placeBlocks(0, Math.floor(scene.n / 10), scene.n % 10)}`;
    case "clock":
      return `<div class="clock-wrap">${clockSVG(scene.hour, scene.minute)}${scene.day ? `<div class="day ${scene.day}" aria-label="${scene.day === "am" ? "morning" : "night"}">${iconSVG(scene.day === "am" ? "sun" : "moon")}</div>` : ""}</div>`;
    case "bars": {
      const max = Math.max(...scene.bars.map((bar) => bar.count));
      return `<div class="graph" role="img">${scene.bars
        .map((bar) => `<div class="g-col ${scene.target === bar.glyph ? "ask" : ""}"><span style="height:${(bar.count / max) * 100}%"></span>${thing(bar.glyph)}</div>`)
        .join("")}</div>`;
    }
    case "lineplot":
      return `<div class="plot" role="img" aria-label="Line plot">${scene.counts
        .map((n, i) => `<div class="plot-col"><span class="xs">${Array.from({ length: n }, () => "×").join("")}</span><b>${i + 1}</b></div>`)
        .join("")}</div>`;
    case "array":
      return `<div class="grid array" style="grid-template-columns:repeat(${scene.cols},1fr)" role="img" aria-label="${scene.rows} rows of ${scene.cols}">${Array.from({ length: scene.rows * scene.cols }, () => `<span class="thing">${thing(scene.glyph)}</span>`).join("")}</div>`;
    case "pairs": {
      const pairs = Math.floor(scene.count / 2);
      const odd = scene.count % 2;
      const row = Array.from({ length: pairs }, () => `<span class="pair">${thing("rock")}${thing("rock")}</span>`).join("");
      return `<div class="pairs">${row}${odd ? `<span class="pair lone">${thing("rock")}</span>` : ""}</div>`;
    }
    case "coins":
      return `<div class="coins">${scene.coins
        .map((coin) => `<span class="coin ${coin.name}" aria-label="${coin.name}">${coin.cents}</span>`)
        .join("")}</div>`;
    default:
      return "";
  }
}

function choiceHTML(problem) {
  const response = problem.response;
  if (response.type === "countOut") {
    return `<button type="button" class="choice wide" id="count-done">Done</button>`;
  }
  if (response.type === "sides") {
    return `<button type="button" class="choice wide side" data-side="same">Same</button>`;
  }
  if (response.type !== "choices") return "";
  return response.options
    .map((option, index) => {
      const pic = option.shape ? `<span class="pic-shape">${shapeSVG(option.shape)}</span>` : "";
      const day = option.day ? `<span class="day-ico">${iconSVG(option.day === "am" ? "sun" : "moon")}</span>` : "";
      const icon = option.icon ? iconSVG(option.icon) : "";
      const shapeOnly = option.shape && ["triangle", "square", "rectangle", "circle", "pentagon", "hexagon", "cube", "sphere", "cylinder", "open"].includes(option.shape);
      const word = shapeOnly ? "" : `<span>${esc(option.label)}</span>`;
      return `<button type="button" class="choice ${option.shape ? "pic" : ""} ${option.day ? "with-day" : ""}" data-index="${index}" aria-label="${esc(option.speak || option.label)}">${pic}${icon ? `<span class="ico">${icon}</span>` : ""}${day}${word}</button>`;
    })
    .join("");
}

export function renderProblem(sceneEl, choiceEl, problem) {
  sceneEl.innerHTML = sceneHTML(problem);
  choiceEl.innerHTML = choiceHTML(problem);
  choiceEl.className = "choices";
  if (problem.response.type === "choices") {
    const options = problem.response.options;
    if (options.every((option) => option.shape)) choiceEl.classList.add("pics");
    else if (options.length === 3 && options.every((option) => [">", "<", "="].includes(option.label))) choiceEl.classList.add("symbols");
    else if (options.some((option) => String(option.label).length > 10)) choiceEl.classList.add("stack");
    else if (options.length === 2 && String(options[0].label).length > 8) choiceEl.classList.add("stack");
  }
}

export { shapeSVG };
