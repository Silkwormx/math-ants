// Problem generators. Pure data: no DOM. A level's activity.engine picks one.
// Each problem is one short, visual question. `answer` is the canonical
// value; the response object is what the player taps.

const GLYPHS = ["rock", "ice", "seed", "panel"];

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  let s = a >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function irand(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function glyphWord(glyph, n) {
  const names = { rock: "rock", ice: "ice piece", seed: "seed", panel: "panel" };
  const base = names[glyph] || "thing";
  if (n === 1) return base;
  if (glyph === "ice") return "ice pieces";
  return base + "s";
}

function numberOptions(rng, answer, extras) {
  const used = new Set([answer]);
  const distractors = [];
  const add = (n) => {
    if (typeof n !== "number" || !Number.isFinite(n) || used.has(n) || n < 0 || n > 2000) return;
    used.add(n);
    distractors.push(n);
  };
  (extras || []).forEach(add);
  let k = 1;
  while (distractors.length < 3 && k < 40) {
    add(answer + k);
    add(answer - k);
    k++;
  }
  const values = shuffle(rng, [answer, ...shuffle(rng, distractors).slice(0, 3)]);
  return values.map((v) => ({
    label: String(v),
    speak: String(v),
    value: v,
    correct: v === answer,
  }));
}

function textOptions(rng, items) {
  return shuffle(rng, items).map((item) => ({
    label: item.label,
    speak: item.speak || item.label,
    value: item.value,
    correct: Boolean(item.correct),
    shape: item.shape || null,
    day: item.day || null,
    icon: item.icon || null,
  }));
}

function finish(partial) {
  const problem = {
    prompt: partial.prompt,
    speak: partial.speak || partial.prompt,
    hint: partial.hint || "Look at the picture and try once more.",
    reveal: partial.reveal,
    scene: partial.scene,
    answer: partial.answer,
    response: partial.response,
  };
  assertProblem(problem);
  return problem;
}

function choices(partial) {
  return finish({
    ...partial,
    response: { type: "choices", options: partial.options },
  });
}

function assertProblem(p) {
  if (!p.prompt || !p.speak || !p.hint || !p.reveal || !p.scene || !p.response) {
    throw new Error("incomplete problem: " + (p.prompt || ""));
  }
  if (p.answer === undefined || p.answer === null || p.answer === "") {
    if (p.answer !== 0) throw new Error("missing answer: " + p.prompt);
  }
  const r = p.response;
  if (r.type === "choices") {
    const ok = r.options.filter((o) => o.correct);
    if (ok.length !== 1) throw new Error("need one correct option: " + p.prompt);
    if (ok[0].value !== p.answer) throw new Error("answer mismatch: " + p.prompt);
    const values = r.options.map((o) => String(o.value) + "|" + String(o.day || "") + "|" + String(o.shape || ""));
    if (new Set(values).size !== values.length) throw new Error("duplicate options: " + p.prompt);
    if (r.options.length < 2) throw new Error("too few options: " + p.prompt);
  } else if (r.type === "countOut") {
    if (r.target !== p.answer || r.pool < r.target || r.target < 1) throw new Error("bad count-out");
  } else if (r.type === "tapEach") {
    if (r.count !== p.answer || p.scene.count !== p.answer || r.count < 1) throw new Error("bad tap-each");
  } else if (r.type === "sides") {
    if (!["left", "right", "same"].includes(p.answer)) throw new Error("bad sides");
    if (r.correct !== p.answer) throw new Error("sides mismatch");
  } else if (r.type === "order") {
    if (r.correctOrder.join(",") !== [].concat(p.answer).join(",")) throw new Error("order mismatch");
    if (new Set(r.correctOrder).size !== r.correctOrder.length) throw new Error("order dupes");
  } else {
    throw new Error("unknown response " + r.type);
  }
}

function countProblem(act, rng, arrangement) {
  const glyph = pick(rng, GLYPHS);
  let n;
  let rows = 0;
  let cols = 0;
  const max = act.max || 10;
  const min = act.min ?? 1;
  if (arrangement === "array") {
    const options = [];
    for (let r = 1; r <= 4; r++) {
      for (let c = 1; c <= 5; c++) {
        const total = r * c;
        if (total >= Math.max(min, 2) && total <= max) options.push([r, c, total]);
      }
    }
    const picked = pick(rng, options);
    rows = picked[0];
    cols = picked[1];
    n = picked[2];
  } else if (arrangement === "circle") {
    n = irand(rng, Math.max(min, 3), Math.min(max, 12));
  } else if (arrangement === "scatter") {
    n = irand(rng, min, Math.min(max, act.scatterMax || 10));
  } else {
    arrangement = "line";
    n = irand(rng, min, Math.min(max, 12));
  }
  const word = glyphWord(glyph, n);
  return choices({
    prompt: "How many?",
    speak: `How many ${word}?`,
    hint: "Count each one time.",
    reveal: `${n} ${word}.`,
    scene: { type: "objects", glyph, count: n, arrangement, rows, cols },
    answer: n,
    options: numberOptions(rng, n, [n + 1, n - 1, n + 2, n - 2]),
  });
}

function count(act, rng) {
  const arrangements = act.arrangements || ["line"];
  return countProblem(act, rng, pick(rng, arrangements));
}

function countOut(act, rng) {
  const target = irand(rng, Math.max(1, act.min || 1), Math.min(10, act.max || 10));
  const pool = Math.max(target + 2, Math.min(12, Math.max(8, target)));
  return finish({
    prompt: `Make ${target}`,
    speak: `Tap rocks until there are ${target}.`,
    hint: `You need ${target}. Count the ones that are lit.`,
    reveal: `${target} rocks.`,
    scene: { type: "countOut", glyph: "rock", pool },
    answer: target,
    response: { type: "countOut", target, pool },
  });
}

function howMany(act, rng) {
  if (rng() < 0.4) return countOut({ ...act, max: Math.min(act.max || 10, 10) }, rng);
  const arrangements = ["line", "array", "circle", "scatter"];
  return countProblem(act, rng, pick(rng, arrangements));
}

function tapEach(act, rng) {
  const n = irand(rng, act.min || 3, act.max || 8);
  return finish({
    prompt: "Tap each one time",
    speak: "Tap each rock one time.",
    hint: "Skip none. Tap none twice.",
    reveal: `You counted ${n}.`,
    scene: { type: "objects", glyph: "rock", count: n, arrangement: "line", rows: 0, cols: 0 },
    answer: n,
    response: { type: "tapEach", count: n },
  });
}

function sameCount(act, rng) {
  const glyph = pick(rng, GLYPHS);
  const left = irand(rng, act.min || 1, act.max || 8);
  let right = left;
  const same = rng() < 0.5;
  if (!same) {
    const delta = rng() < 0.5 ? 1 : 2;
    right = left + (rng() < 0.5 ? delta : -delta);
    if (right < 1) right = left + 1;
  }
  const answer = left === right ? "same" : "different";
  return choices({
    prompt: "Same number?",
    speak: "Do the two groups have the same number?",
    hint: "Count each group.",
    reveal: left === right ? `Same. ${left} and ${left}.` : `Not the same. ${left} and ${right}.`,
    scene: { type: "twoGroups", glyph, left, right },
    answer,
    options: textOptions(rng, [
      { label: "Same", value: "same", correct: answer === "same" },
      { label: "Not the same", value: "different", correct: answer === "different" },
    ]),
  });
}

function oneMore(act, rng) {
  const glyph = pick(rng, GLYPHS);
  const before = irand(rng, act.min || 1, act.max || 9);
  const answer = before + 1;
  return choices({
    prompt: "One more. How many now?",
    speak: `There are ${before}. One more lands. How many now?`,
    hint: "The next number is one larger.",
    reveal: `${answer}. One more than ${before}.`,
    scene: { type: "oneMore", glyph, before },
    answer,
    options: numberOptions(rng, answer, [before, answer + 1, before - 1]),
  });
}

function compareGroups(act, rng) {
  const glyph = pick(rng, GLYPHS);
  const left = irand(rng, act.min || 1, act.max || 10);
  let right = irand(rng, act.min || 1, act.max || 10);
  const roll = rng();
  if (roll < 0.25) right = left;
  else if (right === left) right = Math.min((act.max || 10), left + 1);
  let answer = "same";
  if (left > right) answer = "left";
  else if (right > left) answer = "right";
  const reveal =
    answer === "same" ? `Same. ${left} and ${right}.` : answer === "left" ? `The first group has more. ${left}.` : `The second group has more. ${right}.`;
  return finish({
    prompt: "Which has more?",
    speak: "Which group has more? Tap it. Tap Same if they match.",
    hint: "Match them one to one, or count.",
    reveal,
    scene: { type: "twoGroups", glyph, left, right },
    answer,
    response: { type: "sides", correct: answer, allowSame: true },
  });
}

function compareNumbers(act, rng) {
  const a = irand(rng, act.lo, act.hi);
  let b = irand(rng, act.lo, act.hi);
  if (rng() < 0.72 && a === b) {
    b = Math.min(act.hi, a + irand(rng, 1, Math.min(5, Math.max(1, act.hi - a)))) ;
    if (b === a) b = Math.max(act.lo, a - 1);
  } else if (rng() < 0.28) {
    b = a;
  }
  if (act.symbols) {
    const answer = a > b ? ">" : a < b ? "<" : "=";
    const speak =
      answer === ">"
        ? `${a} is greater than ${b}`
        : answer === "<"
          ? `${a} is less than ${b}`
          : `${a} equals ${b}`;
    return choices({
      prompt: "Which sign?",
      speak: `Compare ${a} and ${b}. Greater, less, or equal?`,
      hint: "Look at the tens first. Then the ones.",
      reveal: speak,
      scene: { type: "numerals", a, b, symbols: true },
      answer,
      options: textOptions(rng, [
        { label: ">", speak: "greater than", value: ">", correct: answer === ">" },
        { label: "=", speak: "equal to", value: "=", correct: answer === "=" },
        { label: "<", speak: "less than", value: "<", correct: answer === "<" },
      ]),
    });
  }
  const answer = a > b ? "left" : a < b ? "right" : "same";
  return finish({
    prompt: "Which is bigger?",
    speak: a === b ? `Compare ${a} and ${b}. Are they the same?` : `Which number is bigger, ${a} or ${b}?`,
    hint: "The bigger number is more.",
    reveal: a === b ? `Same. Both are ${a}.` : `${Math.max(a, b)} is bigger.`,
    scene: { type: "numerals", a, b, symbols: false },
    answer,
    response: { type: "sides", correct: answer, allowSame: true },
  });
}

function numeral(act, rng) {
  const n = irand(rng, act.min ?? 0, act.max ?? 20);
  const glyph = "rock";
  let scene;
  if (n <= 10) {
    scene = { type: "objects", glyph, count: n, arrangement: n === 0 ? "empty" : "line", rows: 0, cols: 0 };
  } else {
    scene = { type: "tenframe", filled: 10, extra: n - 10, ask: "number" };
  }
  return choices({
    prompt: n === 0 ? "How many? None is a number." : "Which number?",
    speak: n === 0 ? "How many rocks? None." : `Which number matches the picture?`,
    hint: "Count, then find that numeral.",
    reveal: `The number is ${n}.`,
    scene,
    answer: n,
    options: numberOptions(rng, n, [n + 1, n - 1, n + 2, n === 10 ? 20 : n + 10]),
  });
}

function story(act, rng) {
  const kind = pick(rng, act.kinds);
  const glyph = pick(rng, GLYPHS);
  const max = act.max || 10;
  const min = act.min || 1;
  if (kind === "three") {
    let parts = [1, 1, 1];
    for (let guard = 0; guard < 30; guard++) {
      parts = [irand(rng, 1, 6), irand(rng, 1, 6), irand(rng, 1, 6)];
      if (parts[0] + parts[1] + parts[2] <= 20) break;
    }
    const answer = parts[0] + parts[1] + parts[2];
    return choices({
      prompt: "How many altogether?",
      speak: `${parts[0]}, ${parts[1]}, and ${parts[2]}. How many altogether?`,
      hint: "Add one group, then the next.",
      reveal: `${answer} altogether.`,
      scene: { type: "story", glyph, op: "three", parts },
      answer,
      options: numberOptions(rng, answer, [answer + 1, answer - 1, parts[0] + parts[1]]),
    });
  }
  if (kind === "twoStep") {
    const start = irand(rng, 4, 16);
    const add = irand(rng, 1, 9);
    const sub = irand(rng, 1, Math.min(8, start + add - 1));
    const answer = start + add - sub;
    return choices({
      prompt: "How many are left?",
      speak: `Start with ${start}. Add ${add}. Then take away ${sub}. How many are left?`,
      hint: "Do the first step. Then the next.",
      reveal: `${start} plus ${add} is ${start + add}. Minus ${sub} is ${answer}.`,
      scene: { type: "story", glyph, op: "twoStep", parts: [start, add, sub] },
      answer,
      options: numberOptions(rng, answer, [start + add, start - sub, answer + 1, answer - 1]),
    });
  }
  if (kind === "compare") {
    let a = irand(rng, min, max);
    let b = irand(rng, min, max);
    if (a === b) b = a === max ? a - 1 : a + 1;
    const answer = Math.abs(a - b);
    const bigger = Math.max(a, b);
    const smaller = Math.min(a, b);
    return choices({
      prompt: "How many more?",
      speak: `One group has ${bigger}. The other has ${smaller}. How many more in the bigger group?`,
      hint: "Compare. Count the extras.",
      reveal: `${answer} more.`,
      scene: { type: "story", glyph, op: "compare", parts: [bigger, smaller] },
      answer,
      options: numberOptions(rng, answer, [bigger, smaller, answer + 1]),
    });
  }
  if (kind === "length") {
    const a = irand(rng, 3, 12);
    const b = irand(rng, 2, 10);
    if (rng() < 0.5) {
      const answer = a + b;
      return choices({
        prompt: "How long now?",
        speak: `The path is ${a} units. They add ${b} more units. How long is it now?`,
        hint: "Add the two lengths.",
        reveal: `${a} plus ${b} is ${answer} units.`,
        scene: { type: "lengthStory", op: "add", parts: [a, b] },
        answer,
        options: numberOptions(rng, answer, [a, b, answer + 1, Math.abs(a - b)]),
      });
    }
    const longer = Math.max(a, b);
    const shorter = Math.min(a, b === longer ? b - 1 : b);
    const safeShort = shorter === longer ? longer - 1 : shorter;
    const answer = longer - safeShort;
    return choices({
      prompt: "How much longer?",
      speak: `One board is ${longer} units. The other is ${safeShort}. How much longer is the first?`,
      hint: "Subtract the shorter length.",
      reveal: `${answer} units longer.`,
      scene: { type: "lengthStory", op: "sub", parts: [longer, safeShort] },
      answer,
      options: numberOptions(rng, answer, [longer, safeShort, answer + 1]),
    });
  }
  if (kind === "sub") {
    const whole = irand(rng, Math.max(min + 1, 2), max);
    const take = irand(rng, 1, whole - 1);
    const answer = whole - take;
    return choices({
      prompt: "How many are left?",
      speak: `${whole} ${glyphWord(glyph, whole)}. Take away ${take}. How many are left?`,
      hint: "Start with the whole group. Take some away.",
      reveal: `${answer} left.`,
      scene: { type: "story", glyph, op: "sub", parts: [whole, take] },
      answer,
      options: numberOptions(rng, answer, [whole, take, answer + 1]),
    });
  }
  const a = irand(rng, min, Math.max(min, max - 1));
  const b = irand(rng, 1, Math.max(1, max - a));
  const answer = a + b;
  return choices({
    prompt: "How many altogether?",
    speak: `${a} ${glyphWord(glyph, a)}. ${b} more. How many altogether?`,
    hint: "Put the groups together and count.",
    reveal: `${answer} altogether.`,
    scene: { type: "story", glyph, op: "add", parts: [a, b] },
    answer,
    options: numberOptions(rng, answer, [a, b, answer + 1, Math.abs(a - b)]),
  });
}

function decompose(act, rng) {
  const total = irand(rng, act.min || 3, act.max || 10);
  const a = irand(rng, 0, total);
  const b = total - a;
  const answer = `${a}+${b}`;
  const pair = (x, y) => ({ label: `${x} + ${y}`, speak: `${x} plus ${y}`, value: `${x}+${y}`, correct: x + y === total && `${x}+${y}` === answer });
  const wrong = [];
  let guard = 0;
  while (wrong.length < 3 && guard++ < 40) {
    const x = irand(rng, 0, total);
    const y = irand(rng, 0, total);
    const key = `${x}+${y}`;
    if (x + y === total || wrong.some((w) => w.value === key) || key === answer) continue;
    wrong.push({ label: `${x} + ${y}`, speak: `${x} plus ${y}`, value: key, correct: false });
  }
  return choices({
    prompt: `Which pair makes ${total}?`,
    speak: `Which pair makes ${total}?`,
    hint: `The two numbers must add to ${total}.`,
    reveal: `${total} = ${a} + ${b}.`,
    scene: { type: "decompose", total, glyph: "rock" },
    answer,
    options: textOptions(rng, [pair(a, b), ...wrong]),
  });
}

function makeTen(act, rng) {
  const filled = irand(rng, 1, 9);
  const answer = 10 - filled;
  return choices({
    prompt: "How many more to make 10?",
    speak: `The ten-frame has ${filled}. How many more to make 10?`,
    hint: "Count the empty boxes.",
    reveal: `${answer} more. ${filled} plus ${answer} is 10.`,
    scene: { type: "tenframe", filled, extra: 0, ask: "more" },
    answer,
    options: numberOptions(rng, answer, [filled, 10, answer + 1]),
  });
}

function teen(act, rng) {
  const n = irand(rng, act.min || 11, act.max || 19);
  const ones = n - 10;
  const askOnes = rng() < 0.35;
  if (askOnes) {
    return choices({
      prompt: "How many ones besides the ten?",
      speak: "There is one ten. How many extra ones?",
      hint: "The full frame is the ten. Count the extras.",
      reveal: `${ones} ones. 10 + ${ones} = ${n}.`,
      scene: { type: "tenframe", filled: 10, extra: ones, ask: "ones" },
      answer: ones,
      options: numberOptions(rng, ones, [n, 10, ones + 1]),
    });
  }
  return choices({
    prompt: "What number?",
    speak: "A full ten and some more. What number is it?",
    hint: "Ten plus the extra ones.",
    reveal: `${n}. That is 10 + ${ones}.`,
    scene: { type: "tenframe", filled: 10, extra: ones, ask: "number" },
    answer: n,
    options: numberOptions(rng, n, [ones, n + 1, n - 1, 10]),
  });
}

function attribute(act, rng) {
  const measuring = rng() < 0.5 ? "length" : "weight";
  return choices({
    prompt: "What are we measuring?",
    speak: measuring === "length" ? "The ruler is out. What are we measuring?" : "The scale is out. What are we measuring?",
    hint: "A ruler is for length. A scale is for weight.",
    reveal: measuring === "length" ? "Length." : "Weight.",
    scene: { type: "attribute", measuring },
    answer: measuring,
    options: textOptions(rng, [
      { label: "Length", value: "length", icon: "ruler", correct: measuring === "length" },
      { label: "Weight", value: "weight", icon: "scale", correct: measuring === "weight" },
    ]),
  });
}

function length(act, rng) {
  const mode = act.mode;
  if (mode === "compare2") {
    const left = irand(rng, 2, 8);
    let right = irand(rng, 2, 8);
    if (rng() < 0.22) right = left;
    else if (right === left) right = left === 8 ? 5 : left + 1;
    const answer = left > right ? "left" : right > left ? "right" : "same";
    return finish({
      prompt: "Which is longer?",
      speak: "Which bar is longer? Tap Same if they match.",
      hint: "Look at which bar stretches farther.",
      reveal: answer === "same" ? "They are the same length." : answer === "left" ? "The first bar is longer." : "The second bar is longer.",
      scene: { type: "lengths", bars: [{ id: "left", length: left }, { id: "right", length: right }] },
      answer,
      response: { type: "sides", correct: answer, allowSame: true },
    });
  }
  if (mode === "order3") {
    const lens = [];
    while (lens.length < 3) {
      const n = irand(rng, 2, 9);
      if (!lens.includes(n)) lens.push(n);
    }
    const items = lens.map((length, i) => ({ id: "b" + i, length }));
    const correctOrder = items.slice().sort((a, b) => a.length - b.length).map((item) => item.id);
    return finish({
      prompt: "Shortest to longest",
      speak: "Tap the bars from shortest to longest.",
      hint: "Start with the shortest bar.",
      reveal: "Shortest, then middle, then longest.",
      scene: { type: "lengths", bars: items, ordered: true },
      answer: correctOrder,
      response: { type: "order", correctOrder },
    });
  }
  if (mode === "units") {
    const n = irand(rng, 2, 8);
    return choices({
      prompt: "How many units long?",
      speak: "How many units long is the bar?",
      hint: "Count the units from end to end. No gaps.",
      reveal: `${n} units.`,
      scene: { type: "units", count: n },
      answer: n,
      options: numberOptions(rng, n, [n + 1, n - 1, n + 2]),
    });
  }
  if (mode === "whichUnit") {
    const big = irand(rng, 2, 4);
    const small = big * 2;
    return choices({
      prompt: "Which row uses more units?",
      speak: "The same bar is measured two ways. Which row uses more units?",
      hint: "A smaller unit fits more times.",
      reveal: `The smaller units. ${small} is more than ${big}.`,
      scene: { type: "unitRows", rows: [{ id: "small", count: small, size: "small" }, { id: "big", count: big, size: "big" }] },
      answer: "small",
      options: textOptions(rng, [
        { label: "Small units", value: "small", correct: true },
        { label: "Big units", value: "big", correct: false },
      ]),
    });
  }
  if (mode === "estimate") {
    const n = irand(rng, 3, 8);
    return choices({
      prompt: "About how many units?",
      speak: "About how many units long is the bar?",
      hint: "Picture the unit hopping along the bar.",
      reveal: `About ${n} units.`,
      scene: { type: "estimate", count: n },
      answer: n,
      options: numberOptions(rng, n, [n + 4, Math.max(1, n - 3), n + 2]),
    });
  }
  if (mode === "difference") {
    const longer = irand(rng, 4, 10);
    const shorter = irand(rng, 1, longer - 1);
    const answer = longer - shorter;
    return choices({
      prompt: "How much longer?",
      speak: `The long bar is ${longer} units. The short bar is ${shorter}. How much longer is the long one?`,
      hint: "Subtract the two lengths.",
      reveal: `${answer} units longer.`,
      scene: { type: "lengths", bars: [{ id: "long", length: longer }, { id: "short", length: shorter }], ask: "difference" },
      answer,
      options: numberOptions(rng, answer, [longer, shorter, answer + 1]),
    });
  }
  // ruler
  const fromZero = rng() < 0.55;
  const span = irand(rng, 2, 7);
  const start = fromZero ? 0 : irand(rng, 1, 10 - span);
  const end = start + span;
  return choices({
    prompt: "How long is the bar?",
    speak: fromZero ? "The bar starts at 0. How long is it?" : "How many units long is the bar? Don't just read the end number.",
    hint: fromZero ? "Read the number at the end of the bar." : "Length is end minus start.",
    reveal: `${span} units. From ${start} to ${end}.`,
    scene: { type: "ruler", start, end, max: 10 },
    answer: span,
    options: numberOptions(rng, span, [end, start, span + 1, span - 1]),
  });
}

function sort(act, rng) {
  const shapes = shuffle(rng, ["triangle", "circle", "square"]);
  const counts = [];
  while (counts.length < 3) {
    const n = irand(rng, 1, 6);
    counts.push(n);
  }
  // Force a unique winner sometimes, and always a clear target count.
  const groups = shapes.map((shape, i) => ({ shape, count: counts[i] }));
  if (rng() < 0.45) {
    let max = -1;
    let winners = [];
    groups.forEach((g, i) => {
      if (g.count > max) {
        max = g.count;
        winners = [i];
      } else if (g.count === max) winners.push(i);
    });
    if (winners.length !== 1) {
      groups[0].count = 6;
      groups[1].count = 3;
      groups[2].count = 2;
    }
    const top = groups.slice().sort((a, b) => b.count - a.count)[0];
    return choices({
      prompt: "Which group has the most?",
      speak: "Which shape has the most?",
      hint: "Count each group.",
      reveal: `The ${top.shape}s. There are ${top.count}.`,
      scene: { type: "sort", groups, ask: "most" },
      answer: top.shape,
      options: textOptions(rng, groups.map((g) => ({
        label: g.shape,
        speak: g.shape,
        value: g.shape,
        shape: g.shape,
        correct: g.shape === top.shape,
      }))),
    });
  }
  const target = pick(rng, groups);
  return choices({
    prompt: `How many ${target.shape}s?`,
    speak: `How many ${target.shape}s?`,
    hint: "Count only that shape.",
    reveal: `${target.count} ${target.shape}s.`,
    scene: { type: "sort", groups, ask: "count", target: target.shape },
    answer: target.count,
    options: numberOptions(rng, target.count, [target.count + 1, target.count - 1, groups.find((g) => g.shape !== target.shape).count]),
  });
}

function position(act, rng) {
  const relation = pick(rng, ["above", "below", "beside"]);
  const words = { above: "Above", below: "Below", beside: "Beside" };
  return choices({
    prompt: "Where is the rock?",
    speak: "Where is the rock, compared with the pod?",
    hint: "Above is over it. Below is under it. Beside is next to it.",
    reveal: `${words[relation]} the pod.`,
    scene: { type: "position", relation },
    answer: relation,
    options: textOptions(rng, ["above", "below", "beside"].map((value) => ({
      label: words[value],
      value,
      icon: value,
      correct: value === relation,
    }))),
  });
}

const SHAPE_SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };

function shape(act, rng) {
  const mode = act.mode;
  if (mode === "name") {
    const names = ["circle", "triangle", "square", "rectangle"];
    const answer = pick(rng, names);
    return choices({
      prompt: `Tap the ${answer}`,
      speak: `Tap the ${answer}.`,
      hint: "Size and turn do not change the name.",
      reveal: `That is a ${answer}.`,
      scene: { type: "shapeAsk", ask: "pick", answer },
      answer,
      options: textOptions(rng, names.map((name) => ({
        label: name,
        value: name,
        shape: name,
        correct: name === answer,
      }))),
    });
  }
  if (mode === "flatSolid") {
    const wantSolid = rng() < 0.5;
    const flats = ["square", "circle", "triangle"];
    const solids = ["cube", "sphere", "cylinder"];
    const answer = pick(rng, wantSolid ? solids : flats);
    const other = shuffle(rng, wantSolid ? flats : solids).slice(0, 2);
    const opts = shuffle(rng, [answer, ...other]);
    return choices({
      prompt: wantSolid ? "Tap the solid" : "Tap the flat shape",
      speak: wantSolid ? "Tap the solid shape. The one that is not flat." : "Tap the flat shape.",
      hint: "Flat shapes lie on the page. Solids look like they can be held.",
      reveal: wantSolid ? `${answer} is solid.` : `${answer} is flat.`,
      scene: { type: "shapeAsk", ask: "flatSolid", want: wantSolid ? "solid" : "flat" },
      answer,
      options: textOptions(rng, opts.map((name) => ({
        label: name,
        value: name,
        shape: name,
        correct: name === answer,
      }))),
    });
  }
  if (mode === "parts") {
    const name = pick(rng, ["triangle", "square", "rectangle", "pentagon", "hexagon"]);
    const answer = SHAPE_SIDES[name];
    const askCorners = rng() < 0.5;
    return choices({
      prompt: askCorners ? "How many corners?" : "How many sides?",
      speak: askCorners ? `How many corners on this ${name}?` : `How many sides on this ${name}?`,
      hint: "Count around the shape. Touch each side or corner once.",
      reveal: `${answer} ${askCorners ? "corners" : "sides"}.`,
      scene: { type: "shapeAsk", ask: "parts", shape: name, part: askCorners ? "corners" : "sides" },
      answer,
      options: numberOptions(rng, answer, [answer + 1, answer - 1, answer + 2]),
    });
  }
  if (mode === "build") {
    const answer = pick(rng, ["triangle", "square"]);
    return choices({
      prompt: `Which sticks make a ${answer}?`,
      speak: `Which picture is a ${answer} built from sticks?`,
      hint: "Count the sticks and see if it is closed.",
      reveal: `The closed ${answer}.`,
      scene: { type: "shapeAsk", ask: "build", answer },
      answer,
      options: textOptions(rng, [
        { label: "triangle", value: "triangle", shape: "triangle", correct: answer === "triangle" },
        { label: "square", value: "square", shape: "square", correct: answer === "square" },
        { label: "open", speak: "not closed", value: "open", shape: "open", correct: false },
      ]),
    });
  }
  if (mode === "compose" || mode === "join") {
    const pair = mode === "join" && rng() < 0.5 ? "squares" : "triangles";
    return choices({
      prompt: "What can they make?",
      speak: pair === "triangles" ? "Two triangles join along a full side. What shape can they make?" : "Two squares join along a full side. What shape can they make?",
      hint: "Put the matching sides together.",
      reveal: "A rectangle.",
      scene: { type: "shapeAsk", ask: "compose", pair },
      answer: "rectangle",
      options: textOptions(rng, [
        { label: "rectangle", value: "rectangle", shape: "rectangle", correct: true },
        { label: "circle", value: "circle", shape: "circle", correct: false },
        { label: "triangle", value: "triangle", shape: "triangle", correct: false },
      ]),
    });
  }
  if (mode === "define") {
    return choices({
      prompt: "Tap the triangle",
      speak: "Tap the triangle. Color and size do not matter. It must be closed and have 3 sides.",
      hint: "A triangle is closed and has 3 sides.",
      reveal: "The closed shape with 3 sides.",
      scene: { type: "shapeAsk", ask: "define" },
      answer: "triangle",
      options: textOptions(rng, [
        { label: "triangle", value: "triangle", shape: "triangle", correct: true },
        { label: "square", value: "square", shape: "square", correct: false },
        { label: "open", speak: "open shape", value: "open", shape: "open", correct: false },
      ]),
    });
  }
  if (mode === "sides") {
    const jobs = [
      { prompt: "Tap the shape with 5 sides", speak: "Tap the shape with 5 sides.", answer: "pentagon", pool: ["pentagon", "hexagon", "triangle", "square"] },
      { prompt: "Tap the shape with 6 sides", speak: "Tap the shape with 6 sides.", answer: "hexagon", pool: ["hexagon", "pentagon", "rectangle", "triangle"] },
      { prompt: "Tap the shape with 3 sides", speak: "Tap the shape with 3 sides.", answer: "triangle", pool: ["triangle", "square", "pentagon", "hexagon"] },
      { prompt: "Tap the cube", speak: "Tap the cube.", answer: "cube", pool: ["cube", "square", "rectangle", "circle"] },
    ];
    const job = pick(rng, jobs);
    return choices({
      prompt: job.prompt,
      speak: job.speak,
      hint: "Count the sides, or look for the solid cube.",
      reveal: `The ${job.answer}.`,
      scene: { type: "shapeAsk", ask: "sides" },
      answer: job.answer,
      options: textOptions(rng, job.pool.map((name) => ({
        label: name,
        value: name,
        shape: name,
        correct: name === job.answer,
      }))),
    });
  }
  if (mode === "tile") {
    const rows = irand(rng, 1, 5);
    const cols = irand(rng, rows === 1 ? 2 : 1, 5);
    const answer = rows * cols;
    return choices({
      prompt: "How many squares?",
      speak: `The rectangle is split into rows and columns. How many squares?`,
      hint: "Count every square, or multiply rows by columns.",
      reveal: `${rows} rows of ${cols} is ${answer}.`,
      scene: { type: "tile", rows, cols },
      answer,
      options: numberOptions(rng, answer, [rows, cols, answer + cols, answer - 1]),
    });
  }
  // partition
  const shares = act.shares || [2, 4];
  const names = { 2: "halves", 3: "thirds", 4: "fourths" };
  if (rng() < 0.5) {
    const parts = pick(rng, shares);
    return choices({
      prompt: "How many equal shares?",
      speak: "How many equal shares is this shape split into?",
      hint: "Count the equal pieces.",
      reveal: `${parts} equal shares. Those are ${names[parts]}.`,
      scene: { type: "partition", parts, equal: true, shape: rng() < 0.5 ? "circle" : "rect" },
      answer: parts,
      options: numberOptions(rng, parts, shares.filter((n) => n !== parts).concat([parts + 1, 1])),
    });
  }
  const parts = pick(rng, shares);
  const pool = Array.from(new Set(shares.concat([2, 4]))).slice(0, 4);
  const options = pool.map((n) => ({
    label: names[n] || String(n),
    speak: names[n] || String(n),
    value: String(n),
    shape: "partition-" + n,
    correct: n === parts,
  }));
  if (!options.some((o) => o.correct)) options[0].correct = true;
  return choices({
    prompt: `Tap the ${names[parts]}`,
    speak: `Tap the picture split into ${names[parts]}.`,
    hint: "Equal shares are the same size.",
    reveal: `${names[parts]} means ${parts} equal shares.`,
    scene: { type: "shapeAsk", ask: "partition", parts },
    answer: String(parts),
    options: textOptions(rng, options),
  });
}

function equation(act, rng) {
  const mode = act.mode;
  if (mode === "fluency") {
    const max = act.max || 5;
    const oneDigit = max > 5;
    const subtract = rng() < 0.42;
    let a;
    let b;
    let answer;
    let op;
    if (subtract) {
      a = oneDigit ? irand(rng, 1, 18) : irand(rng, 0, max);
      b = irand(rng, 0, Math.min(a, oneDigit ? 9 : a));
      if (oneDigit && a > 9 && b > 9) b = irand(rng, 0, 9);
      answer = a - b;
      op = "−";
    } else if (oneDigit) {
      a = irand(rng, 0, 9);
      b = irand(rng, 0, 9);
      answer = a + b;
      op = "+";
    } else {
      a = irand(rng, 0, max);
      b = irand(rng, 0, max - a);
      answer = a + b;
      op = "+";
    }
    return choices({
      prompt: `${a} ${op} ${b}`,
      speak: op === "+" ? `${a} plus ${b}` : `${a} minus ${b}`,
      hint: act.dots ? "Count the dots." : "Use a fact you know, or count on.",
      reveal: `${a} ${op} ${b} = ${answer}.`,
      scene: { type: "equation", a, b, op, dots: Boolean(act.dots), text: `${a} ${op} ${b}` },
      answer,
      options: numberOptions(rng, answer, [a, b, answer + 1, answer + 2]),
    });
  }
  if (mode === "commutative") {
    const a = irand(rng, 2, 9);
    let b = irand(rng, 1, 9);
    if (b === a) b = a === 9 ? 2 : a + 1;
    const same = rng() < 0.62;
    let c = b;
    let d = a;
    if (!same) {
      c = a;
      d = b > 1 ? b - 1 : b + 2;
      if (c + d === a + b) d += 1;
    }
    const answer = a + b === c + d ? "yes" : "no";
    return choices({
      prompt: "Same total?",
      speak: `Is ${a} plus ${b} the same total as ${c} plus ${d}?`,
      hint: "You can turn the addends around. The total stays the same.",
      reveal: answer === "yes" ? `Yes. ${a} + ${b} = ${c} + ${d}.` : `No. ${a + b} and ${c + d} are different.`,
      scene: { type: "twoEquations", left: { a, b }, right: { a: c, b: d } },
      answer,
      options: textOptions(rng, [
        { label: "Yes", value: "yes", correct: answer === "yes" },
        { label: "No", value: "no", correct: answer === "no" },
      ]),
    });
  }
  if (mode === "missing") {
    if (act.style === "unknownAddend") {
      const whole = irand(rng, 6, 16);
      const known = irand(rng, 1, whole - 1);
      const answer = whole - known;
      return choices({
        prompt: `${known} + □ = ${whole}`,
        speak: `${whole} minus ${known}. What do you add to ${known} to make ${whole}?`,
        hint: "Subtracting is finding the missing part.",
        reveal: `${known} + ${answer} = ${whole}.`,
        scene: { type: "missing", a: known, b: null, result: whole, op: "+" },
        answer,
        options: numberOptions(rng, answer, [known, whole, answer + 1]),
      });
    }
    const sum = irand(rng, 5, act.max || 20);
    const a = irand(rng, 0, sum);
    const b = sum - a;
    const form = pick(rng, ["addLeft", "addRight", "sub"]);
    if (form === "sub") {
      return choices({
        prompt: `${sum} − □ = ${a}`,
        speak: `${sum} minus what equals ${a}?`,
        hint: "What was taken away?",
        reveal: `${sum} − ${b} = ${a}.`,
        scene: { type: "missing", a: sum, b: null, result: a, op: "−" },
        answer: b,
        options: numberOptions(rng, b, [a, sum, b + 1]),
      });
    }
    const known = form === "addLeft" ? a : b;
    const answer = form === "addLeft" ? b : a;
    const text = form === "addLeft" ? `${known} + □ = ${sum}` : `□ + ${known} = ${sum}`;
    return choices({
      prompt: text,
      speak: form === "addLeft" ? `${known} plus what equals ${sum}?` : `What plus ${known} equals ${sum}?`,
      hint: "Find the missing part.",
      reveal: `${a} + ${b} = ${sum}.`,
      scene: { type: "missing", a: known, b: null, result: sum, op: "+", blankFirst: form === "addRight" },
      answer,
      options: numberOptions(rng, answer, [known, sum, answer + 1]),
    });
  }
  if (mode === "makeTen") {
    const a = irand(rng, 5, 9);
    const extra = irand(rng, 2, 7);
    const b = 10 - a + extra;
    const answer = a + b;
    return choices({
      prompt: `${a} + ${b}`,
      speak: `${a} plus ${b}. How many?`,
      hint: `Move ${10 - a} to fill a ten. Then add what is left.`,
      reveal: `${a} + ${b} = 10 + ${extra} = ${answer}.`,
      scene: { type: "makeTen", filled: a, extra: b, need: 10 - a, leftover: extra },
      answer,
      options: numberOptions(rng, answer, [a + 10, 10 + extra, answer + 1, answer - 1]),
    });
  }
  // true or false
  const roll = rng();
  let text;
  let speak;
  let truth;
  let a;
  let b;
  let c;
  if (roll < 0.25) {
    a = irand(rng, 2, 12);
    text = `${a} = ${a}`;
    speak = `Is ${a} equal to ${a}?`;
    truth = true;
  } else if (roll < 0.5) {
    a = irand(rng, 1, 9);
    b = irand(rng, 1, 9);
    text = `${a} + ${b} = ${b} + ${a}`;
    speak = `Is ${a} plus ${b} equal to ${b} plus ${a}?`;
    truth = true;
  } else if (roll < 0.75) {
    a = irand(rng, 2, 9);
    b = irand(rng, 1, 8);
    c = a + b;
    const lie = rng() < 0.5;
    const right = lie ? c + 1 : c;
    text = `${a} + ${b} = ${right}`;
    speak = `Is ${a} plus ${b} equal to ${right}?`;
    truth = !lie;
  } else {
    a = irand(rng, 3, 12);
    b = irand(rng, 1, a - 1);
    const lie = rng() < 0.5;
    const right = lie ? a - b + 1 : a - b;
    text = `${a} − ${b} = ${right}`;
    speak = `Is ${a} minus ${b} equal to ${right}?`;
    truth = a - b === right;
  }
  const answer = truth ? "true" : "false";
  return choices({
    prompt: "True or false?",
    speak,
    hint: "Check both sides of the equal sign.",
    reveal: truth ? `True. ${text}.` : `False. ${text} is not true.`,
    scene: { type: "truth", text, truth },
    answer,
    options: textOptions(rng, [
      { label: "True", value: "true", correct: truth },
      { label: "False", value: "false", correct: !truth },
    ]),
  });
}

function numberLine(act, rng) {
  const hi = act.hi ?? 20;
  const lo = act.lo ?? 0;
  const subtract = rng() < 0.35 && hi <= 30;
  let start;
  let jump;
  if (subtract) {
    start = irand(rng, Math.max(lo + 2, 3), Math.min(hi, lo + 18));
    jump = -irand(rng, 1, Math.min(4, start - lo));
  } else {
    const room = Math.max(3, hi - lo);
    start = irand(rng, lo, Math.max(lo, hi - 3));
    jump = irand(rng, 1, Math.min(5, Math.max(1, hi - start)));
    if (start + jump > hi) jump = Math.max(1, hi - start);
    if (room < 1) jump = 1;
  }
  const answer = start + jump;
  const min = Math.max(0, Math.min(start, answer) - 1);
  let max = Math.max(start, answer) + 1;
  if (max - min > 10) max = min + 10;
  if (answer > max) max = answer;
  const dir = jump > 0 ? "on" : "back";
  return choices({
    prompt: jump > 0 ? `Start at ${start}. Count on ${jump}.` : `Start at ${start}. Count back ${-jump}.`,
    speak: jump > 0 ? `Start at ${start}. Count on ${jump}. Where do you land?` : `Start at ${start}. Count back ${-jump}. Where do you land?`,
    hint: "Hop along the line, one number at a time.",
    reveal: `You land on ${answer}.`,
    scene: { type: "numberline", min, max, start, jump, land: answer },
    answer,
    options: numberOptions(rng, answer, [start, answer + 1, answer - 1, start + (jump > 0 ? jump - 1 : jump + 1)]),
  });
}

function sequence(act, rng) {
  const mode = pick(rng, act.modes || ["ones"]);
  let start = 1;
  let step = 1;
  if (mode === "tens") {
    step = 10;
    start = irand(rng, 1, 7) * 10;
  } else if (mode === "fives") {
    step = 5;
    const maxStart = Math.max(0, act.hi - 3 * step);
    start = irand(rng, 0, Math.floor(maxStart / step)) * step;
  } else if (mode === "hundreds") {
    step = 100;
    const maxStart = Math.max(0, (act.hi || 1000) - 3 * step);
    start = irand(rng, 0, Math.floor(maxStart / step)) * step;
  } else if (mode === "from" || mode === "ones") {
    step = 1;
    const hi = act.hi || 100;
    const lo = mode === "ones" ? 1 : act.lo || 1;
    if (hi >= 100 && rng() < 0.34) start = irand(rng, Math.min(98, hi - 3), hi - 3);
    else start = irand(rng, lo, Math.max(lo, hi - 3));
  }
  const seq = [start, start + step, start + 2 * step];
  const answer = start + 3 * step;
  const speakMode = step === 1 ? "Count on." : `Count by ${step}s.`;
  return choices({
    prompt: "What comes next?",
    speak: `${speakMode} ${seq.join(", ")}, what comes next?`,
    hint: step === 1 ? "Say the next number in order." : `Keep jumping by ${step}.`,
    reveal: `${answer}.`,
    scene: { type: "sequence", values: seq, step, next: answer },
    answer,
    options: numberOptions(rng, answer, [answer + step, answer - step, seq[2], answer + 1]),
  });
}

function place(act, rng) {
  const mode = act.mode;
  if (mode === "blocks") {
    const digits = act.digits || 2;
    const hundreds = digits === 3 ? irand(rng, 1, 9) : 0;
    let tens = irand(rng, digits === 3 ? 0 : 1, 9);
    let ones = irand(rng, 0, 9);
    if (digits === 3 && rng() < 0.3) {
      if (rng() < 0.5) tens = 0;
      else ones = 0;
    }
    const answer = hundreds * 100 + tens * 10 + ones;
    return choices({
      prompt: "What number?",
      speak: digits === 3 ? "Hundreds, tens, and ones. What number?" : "Tens and ones. What number?",
      hint: "Each ten-rod is 10. Each little cube is 1. Each big square is 100.",
      reveal: `${answer}.`,
      scene: { type: "place", hundreds, tens, ones },
      answer,
      options: numberOptions(rng, answer, [tens * 10 + ones, hundreds * 100 + ones, answer + 10, answer + 1]),
    });
  }
  if (mode === "bundle") {
    const askCount = rng() < 0.55;
    if (askCount) {
      return choices({
        prompt: "How many ones in a ten?",
        speak: "A ten is a bundle of how many ones?",
        hint: "Count the ones inside one ten.",
        reveal: "10 ones.",
        scene: { type: "bundle", tens: 1, ones: 10, same: true },
        answer: 10,
        options: numberOptions(rng, 10, [1, 9, 100, 5]),
      });
    }
    const same = rng() < 0.6;
    const tens = same ? 1 : 2;
    return choices({
      prompt: "Same amount?",
      speak: same ? "Ten loose ones, and one ten-rod. Same amount?" : "Ten loose ones, and two ten-rods. Same amount?",
      hint: "One ten matches ten ones.",
      reveal: same ? "Yes. 10 ones and 1 ten." : "No. 2 tens is 20.",
      scene: { type: "bundle", tens, ones: 10, same },
      answer: same ? "yes" : "no",
      options: textOptions(rng, [
        { label: "Yes", value: "yes", correct: same },
        { label: "No", value: "no", correct: !same },
      ]),
    });
  }
  if (mode === "teens") {
    const ones = irand(rng, 1, 9);
    const answer = 10 + ones;
    return choices({
      prompt: "What number?",
      speak: `One ten and ${ones} ones. What number?`,
      hint: "A teen number is one ten plus ones.",
      reveal: `${answer}.`,
      scene: { type: "place", hundreds: 0, tens: 1, ones },
      answer,
      options: numberOptions(rng, answer, [ones, answer + 1, 10]),
    });
  }
  if (mode === "tens") {
    const tens = irand(rng, 1, 9);
    const answer = tens * 10;
    return choices({
      prompt: "What number?",
      speak: `${tens} tens. What number?`,
      hint: "Count by tens.",
      reveal: `${answer}.`,
      scene: { type: "place", hundreds: 0, tens, ones: 0 },
      answer,
      options: numberOptions(rng, answer, [tens, answer + 10, answer + 1]),
    });
  }
  if (mode === "hundreds") {
    const hundreds = irand(rng, 1, 9);
    const answer = hundreds * 100;
    return choices({
      prompt: "What number?",
      speak: `${hundreds} hundreds. What number?`,
      hint: "Each big square is 100.",
      reveal: `${answer}.`,
      scene: { type: "place", hundreds, tens: 0, ones: 0 },
      answer,
      options: numberOptions(rng, answer, [hundreds, hundreds * 10, answer + 100]),
    });
  }
  if (mode === "hundredBundle") {
    return choices({
      prompt: "How many tens make 100?",
      speak: "A hundred is a bundle of how many tens?",
      hint: "10 tens is 100.",
      reveal: "10 tens.",
      scene: { type: "bundle", tens: 10, ones: 0, same: true, hundred: true },
      answer: 10,
      options: numberOptions(rng, 10, [100, 1, 9, 20]),
    });
  }
  if (mode === "expanded") {
    const hundreds = irand(rng, 1, 9);
    const tens = rng() < 0.25 ? 0 : irand(rng, 1, 9);
    const ones = rng() < 0.25 ? 0 : irand(rng, 1, 9);
    const answer = `${hundreds * 100}+${tens * 10}+${ones}`;
    const n = hundreds * 100 + tens * 10 + ones;
    const forms = [
      { label: `${hundreds * 100} + ${tens * 10} + ${ones}`, value: answer, correct: true },
      { label: `${hundreds} + ${tens} + ${ones}`, value: `digits-${hundreds}${tens}${ones}`, correct: false },
      { label: `${hundreds * 100} + ${tens + ones}`, value: `partial-${hundreds}-${tens + ones}`, correct: false },
      { label: `${n}`, value: `standard-${n}`, correct: false },
    ];
    return choices({
      prompt: "Which is expanded form?",
      speak: `Which is the expanded form of ${n}?`,
      hint: "Hundreds, then tens, then ones.",
      reveal: `${n} = ${hundreds * 100} + ${tens * 10} + ${ones}.`,
      scene: { type: "place", hundreds, tens, ones, expanded: true },
      answer,
      options: textOptions(rng, forms.map((f) => ({ ...f, speak: f.label }))),
    });
  }
  if (mode === "add") {
    const kind = pick(rng, ["ones", "tens", "compose"]);
    let a;
    let b;
    if (kind === "ones") {
      const tens = irand(rng, 1, 7);
      const ones = irand(rng, 0, 6);
      a = tens * 10 + ones;
      b = irand(rng, 1, 9 - ones);
    } else if (kind === "tens") {
      a = irand(rng, 1, 6) * 10 + irand(rng, 0, 9);
      b = irand(rng, 1, Math.floor((90 - (a - (a % 10))) / 10)) * 10;
      if (b === 0) b = 10;
    } else {
      const ones = irand(rng, 5, 9);
      a = irand(rng, 1, 6) * 10 + ones;
      b = irand(rng, 10 - ones + 1, 9);
    }
    const answer = a + b;
    return choices({
      prompt: `${a} + ${b}`,
      speak: `${a} plus ${b}. How many?`,
      hint: kind === "compose" ? "Make a ten with the ones, then count the tens." : "Add tens to tens and ones to ones.",
      reveal: `${a} + ${b} = ${answer}.`,
      scene: { type: "placeAdd", a, b, op: "+" },
      answer,
      options: numberOptions(rng, answer, [a + (b % 10), a + b - 10, answer + 10, answer + 1]),
    });
  }
  if (mode === "subTens") {
    const tensA = irand(rng, 2, 9);
    const tensB = irand(rng, 1, tensA);
    const a = tensA * 10;
    const b = tensB * 10;
    const answer = a - b;
    return choices({
      prompt: `${a} − ${b}`,
      speak: `${a} minus ${b}. How many?`,
      hint: "Take away bundles of ten.",
      reveal: `${a} − ${b} = ${answer}.`,
      scene: { type: "placeAdd", a, b, op: "−" },
      answer,
      options: numberOptions(rng, answer, [tensA - tensB, a, answer + 10]),
    });
  }
  if (mode === "tenMore") {
    const step = act.step === 0 ? pick(rng, [10, 100]) : 10;
    const lo = step === 100 || act.step === 0 ? 100 : 11;
    const hi = step === 100 || act.step === 0 ? 900 : 89;
    let n = step === 10 && act.step === 10 ? irand(rng, 11, 89) : irand(rng, lo, hi);
    if (act.step === 0 && step === 10) n = irand(rng, 110, 890);
    const more = rng() < 0.5;
    if (!more && n - step < (step === 100 ? 100 : 1)) n = Math.min(hi, n + step);
    const answer = more ? n + step : n - step;
    const word = more ? "more" : "less";
    return choices({
      prompt: `${step} ${word} than ${n}`,
      speak: `What is ${step} ${word} than ${n}?`,
      hint: step === 100 ? "The hundreds digit changes." : "The tens digit changes. The ones stay.",
      reveal: `${answer}.`,
      scene: { type: "tenMore", n, step, more },
      answer,
      options: numberOptions(rng, answer, [n + 1, n - 1, more ? n + step * 2 : n - step * 2, n + (step === 10 ? 100 : 10)]),
    });
  }
  if (mode === "four") {
    const parts = [];
    for (let i = 0; i < 4; i++) parts.push(irand(rng, 1, 3) * 10 + irand(rng, 0, 4));
    const answer = parts[0] + parts[1] + parts[2] + parts[3];
    return choices({
      prompt: "Add all four",
      speak: `${parts.join(", ")}. What is the total?`,
      hint: "Add tens first, then ones.",
      reveal: `${answer}.`,
      scene: { type: "story", glyph: "panel", op: "four", parts },
      answer,
      options: numberOptions(rng, answer, [answer + 10, answer - 10, parts[0] + parts[1]]),
    });
  }
  if (mode === "within100") {
    const subtract = rng() < 0.45;
    let a;
    let b;
    let answer;
    let op;
    if (subtract) {
      a = irand(rng, 20, 99);
      const takeTens = rng() < 0.5;
      if (takeTens) b = irand(rng, 1, Math.floor(a / 10)) * 10;
      else b = irand(rng, 1, Math.min(9, a % 10 || 9));
      if (b === 0) b = 10;
      if (a - b < 0) b = 10;
      answer = a - b;
      op = "−";
    } else {
      a = irand(rng, 10, 70);
      b = irand(rng, 1, 99 - a);
      answer = a + b;
      op = "+";
    }
    return choices({
      prompt: `${a} ${op} ${b}`,
      speak: op === "+" ? `${a} plus ${b}` : `${a} minus ${b}`,
      hint: "Use tens and ones.",
      reveal: `${a} ${op} ${b} = ${answer}.`,
      scene: { type: "placeAdd", a, b, op },
      answer,
      options: numberOptions(rng, answer, [answer + 10, answer - 1, a, b]),
    });
  }
  if (mode === "within1000") {
    const kind = pick(rng, ["h", "t", "mix"]);
    let a;
    let b;
    let op = "+";
    if (kind === "h") {
      const ha = irand(rng, 1, 7);
      const hb = irand(rng, 1, 9 - ha);
      a = ha * 100;
      b = hb * 100;
      if (rng() < 0.4) {
        op = "−";
        a = irand(rng, 2, 9) * 100;
        b = irand(rng, 1, a / 100) * 100;
      }
    } else if (kind === "t") {
      a = irand(rng, 1, 8) * 100 + irand(rng, 1, 6) * 10;
      b = irand(rng, 1, 3) * 10;
    } else {
      a = irand(rng, 1, 6) * 100 + irand(rng, 0, 8) * 10 + irand(rng, 0, 8);
      b = irand(rng, 1, 9) * 10 + irand(rng, 0, 9 - (a % 10 === 9 ? 0 : 0));
      if (a + b > 999) b = 10;
    }
    const answer = op === "+" ? a + b : a - b;
    return choices({
      prompt: `${a} ${op} ${b}`,
      speak: op === "+" ? `${a} plus ${b}` : `${a} minus ${b}`,
      hint: "Add or subtract hundreds, tens, and ones.",
      reveal: `${a} ${op} ${b} = ${answer}.`,
      scene: { type: "placeAdd", a, b, op },
      answer,
      options: numberOptions(rng, answer, [answer + 100, answer + 10, answer - 10, a]),
    });
  }
  // why
  const kind = pick(rng, ["tens", "ones", "newTen", "noTen"]);
  if (kind === "tens") {
    const n = irand(rng, 1, 6) * 10 + irand(rng, 0, 9);
    const add = irand(rng, 1, 3) * 10;
    return choices({
      prompt: "Which place changes?",
      speak: `${n} plus ${add}. Which place changes?`,
      hint: "Adding tens changes the tens.",
      reveal: `The tens. ${n} + ${add} = ${n + add}.`,
      scene: { type: "why", n, add, place: "tens" },
      answer: "tens",
      options: textOptions(rng, [
        { label: "Tens", value: "tens", correct: true },
        { label: "Ones", value: "ones", correct: false },
      ]),
    });
  }
  if (kind === "ones") {
    const tens = irand(rng, 1, 8);
    const ones = irand(rng, 0, 5);
    const n = tens * 10 + ones;
    const add = irand(rng, 1, 9 - ones);
    return choices({
      prompt: "Which place changes?",
      speak: `${n} plus ${add}. Which place changes?`,
      hint: "These ones do not make a new ten.",
      reveal: `The ones. ${n} + ${add} = ${n + add}.`,
      scene: { type: "why", n, add, place: "ones" },
      answer: "ones",
      options: textOptions(rng, [
        { label: "Tens", value: "tens", correct: false },
        { label: "Ones", value: "ones", correct: true },
      ]),
    });
  }
  const ones = kind === "newTen" ? irand(rng, 5, 9) : irand(rng, 0, 4);
  const n = irand(rng, 1, 7) * 10 + ones;
  const add = kind === "newTen" ? irand(rng, 10 - ones, 9) : irand(rng, 1, Math.max(1, 9 - ones));
  const need = kind === "newTen";
  return choices({
    prompt: "Do you make a new ten?",
    speak: `${n} plus ${add}. Do the ones make a new ten?`,
    hint: "If the ones add to 10 or more, you make a new ten.",
    reveal: need ? `Yes. ${n} + ${add} = ${n + add}.` : `No. ${n} + ${add} = ${n + add}.`,
    scene: { type: "why", n, add, place: need ? "both" : "ones" },
    answer: need ? "yes" : "no",
    options: textOptions(rng, [
      { label: "Yes", value: "yes", correct: need },
      { label: "No", value: "no", correct: !need },
    ]),
  });
}

function clock(act, rng) {
  const hour = irand(rng, 1, 12);
  if (act.mode === "half") {
    const minute = rng() < 0.5 ? 0 : 30;
    const answer = hour + ":" + (minute === 0 ? "00" : "30");
    const otherHour = hour === 12 ? 1 : hour + 1;
    const labels = [
      answer,
      otherHour + ":" + (minute === 0 ? "00" : "30"),
      hour + ":" + (minute === 0 ? "30" : "00"),
      (hour === 1 ? 12 : hour - 1) + ":" + (minute === 0 ? "00" : "30"),
    ];
    const uniq = [];
    labels.forEach((label) => {
      if (!uniq.includes(label)) uniq.push(label);
    });
    return choices({
      prompt: "What time?",
      speak: "What time does the clock show?",
      hint: minute === 0 ? "The long hand is on 12. Read the short hand." : "The long hand is on 6. That is half past.",
      reveal: answer + ".",
      scene: { type: "clock", hour, minute, day: null },
      answer,
      options: textOptions(rng, uniq.slice(0, 4).map((label) => ({
        label,
        value: label,
        correct: label === answer,
      }))),
    });
  }
  const minute = irand(rng, 0, 11) * 5;
  const day = rng() < 0.5 ? "am" : "pm";
  const answer = `${hour}:${String(minute).padStart(2, "0")}|${day}`;
  const otherDay = day === "am" ? "pm" : "am";
  const otherHour = hour === 12 ? 1 : hour + 1;
  const otherMin = (minute + 5) % 60;
  const mk = (h, m, d) => ({
    label: `${h}:${String(m).padStart(2, "0")}`,
    speak: `${h}:${String(m).padStart(2, "0")} ${d === "am" ? "in the morning" : "at night"}`,
    value: `${h}:${String(m).padStart(2, "0")}|${d}`,
    day: d,
    correct: h === hour && m === minute && d === day,
  });
  return choices({
    prompt: "What time?",
    speak: "What time is it? Look at the clock and the sun or moon.",
    hint: "Count the long hand by fives. Sun is morning. Moon is night.",
    reveal: `${hour}:${String(minute).padStart(2, "0")} ${day === "am" ? "in the morning" : "at night"}.`,
    scene: { type: "clock", hour, minute, day },
    answer,
    options: textOptions(rng, [mk(hour, minute, day), mk(hour, minute, otherDay), mk(otherHour, minute, day), mk(hour, otherMin, day)]),
  });
}

function graph(act, rng) {
  if (act.mode === "line") {
    const counts = [];
    for (let i = 0; i < 6; i++) counts.push(irand(rng, 0, 5));
    let max = Math.max(...counts);
    let winners = counts.map((n, i) => (n === max ? i : -1)).filter((i) => i >= 0);
    if (winners.length !== 1 || max === 0) {
      counts[3] = 5;
      counts[1] = 2;
      counts[4] = 1;
      max = 5;
      winners = [3];
    }
    const answer = winners[0] + 1;
    return choices({
      prompt: "Which length has the most?",
      speak: "On the line plot, which length has the most marks?",
      hint: "Find the tallest stack of marks.",
      reveal: `${answer} has the most.`,
      scene: { type: "lineplot", counts },
      answer,
      options: numberOptions(rng, answer, [1, 2, 3, 4, 5, 6].filter((n) => n !== answer)),
    });
  }
  const glyphs = ["rock", "seed", "ice", "panel"].slice(0, act.cats || 3);
  const bars = glyphs.map((glyph) => ({ glyph, count: irand(rng, 1, 8) }));
  if (rng() < 0.4 && bars.length >= 2) {
    const i = 0;
    const j = 1;
    if (bars[i].count === bars[j].count) bars[i].count = Math.min(8, bars[i].count + 2);
    const answer = Math.abs(bars[i].count - bars[j].count);
    const more = bars[i].count > bars[j].count ? bars[i] : bars[j];
    const less = more === bars[i] ? bars[j] : bars[i];
    return choices({
      prompt: "How many more?",
      speak: `How many more ${glyphWord(more.glyph, 2)} than ${glyphWord(less.glyph, 2)}?`,
      hint: "Compare the two bars.",
      reveal: `${answer} more.`,
      scene: { type: "bars", bars, ask: "more", a: more.glyph, b: less.glyph },
      answer,
      options: numberOptions(rng, answer, [more.count, less.count, answer + 1]),
    });
  }
  const bar = pick(rng, bars);
  return choices({
    prompt: `How many ${glyphWord(bar.glyph, 2)}?`,
    speak: `How many ${glyphWord(bar.glyph, 2)} on the graph?`,
    hint: "Read the height of that bar.",
    reveal: `${bar.count}.`,
    scene: { type: "bars", bars, ask: "count", target: bar.glyph },
    answer: bar.count,
    options: numberOptions(rng, bar.count, [bar.count + 1, bar.count - 1, bars.find((item) => item.glyph !== bar.glyph).count]),
  });
}

function array(act, rng) {
  const rows = irand(rng, 2, act.maxRows || 5);
  const cols = irand(rng, 2, act.maxCols || 5);
  const answer = rows * cols;
  if (rng() < 0.45) {
    const eq = Array.from({ length: rows }, () => String(cols)).join(" + ");
    const wrongs = [
      Array.from({ length: rows }, () => String(cols + 1)).join(" + "),
      Array.from({ length: Math.max(1, rows - 1) }, () => String(cols)).join(" + "),
      Array.from({ length: rows }, () => String(Math.max(1, cols - 1))).join(" + "),
    ];
    const items = [{ label: eq, value: eq, correct: true }].concat(
      wrongs.map((label) => ({ label, value: label, correct: false }))
    );
    return choices({
      prompt: "Which equation matches the rows?",
      speak: `There are ${rows} rows of ${cols}. Which addition equation matches?`,
      hint: "Each row is an equal addend.",
      reveal: `${eq} = ${answer}.`,
      scene: { type: "array", rows, cols, glyph: "rock" },
      answer: eq,
      options: textOptions(rng, items.map((item) => ({ ...item, speak: item.label }))),
    });
  }
  return choices({
    prompt: "How many?",
    speak: `${rows} rows of ${cols}. How many altogether?`,
    hint: "Count by rows, or add the row again and again.",
    reveal: `${answer}. ${rows} rows of ${cols}.`,
    scene: { type: "array", rows, cols, glyph: "rock" },
    answer,
    options: numberOptions(rng, answer, [rows, cols, answer + cols, rows + cols]),
  });
}

function oddEven(act, rng) {
  const n = irand(rng, 1, act.max || 20);
  const answer = n % 2 === 0 ? "even" : "odd";
  return choices({
    prompt: "Odd or even?",
    speak: "Pair them up. Is there one left over?",
    hint: "Even means every one has a partner.",
    reveal: answer === "even" ? `${n} is even. All paired.` : `${n} is odd. One is left over.`,
    scene: { type: "pairs", count: n },
    answer,
    options: textOptions(rng, [
      { label: "Even", value: "even", correct: answer === "even" },
      { label: "Odd", value: "odd", correct: answer === "odd" },
    ]),
  });
}

function coins(act, rng) {
  const kinds = [
    { name: "penny", cents: 1 },
    { name: "nickel", cents: 5 },
    { name: "dime", cents: 10 },
    { name: "quarter", cents: 25 },
  ];
  const bag = [];
  const plan = rng();
  if (plan < 0.4) {
    const dimes = irand(rng, 1, 3);
    const pennies = irand(rng, 0, 4);
    for (let i = 0; i < dimes; i++) bag.push(kinds[2]);
    for (let i = 0; i < pennies; i++) bag.push(kinds[0]);
  } else if (plan < 0.7) {
    bag.push(kinds[3]);
    const extra = irand(rng, 0, 3);
    for (let i = 0; i < extra; i++) bag.push(pick(rng, kinds.slice(0, 3)));
  } else {
    const n = irand(rng, 2, 5);
    for (let i = 0; i < n; i++) bag.push(pick(rng, kinds));
  }
  const answer = bag.reduce((sum, coin) => sum + coin.cents, 0);
  const counts = {};
  bag.forEach((coin) => {
    counts[coin.name] = (counts[coin.name] || 0) + 1;
  });
  const speakParts = Object.keys(counts).map((name) => {
    const n = counts[name];
    return `${n} ${name}${n === 1 ? "" : "s"}`;
  });
  return choices({
    prompt: "How many cents?",
    speak: `${speakParts.join(" and ")}. How many cents?`,
    hint: "Penny 1, nickel 5, dime 10, quarter 25.",
    reveal: `${answer} cents.`,
    scene: { type: "coins", coins: bag.map((coin) => ({ name: coin.name, cents: coin.cents })) },
    answer,
    options: numberOptions(rng, answer, [answer + 1, answer - 1, answer + 5, answer + 10]),
  });
}

const ENGINES = {
  sequence,
  count,
  countOut,
  howMany,
  tapEach,
  sameCount,
  oneMore,
  compareGroups,
  compareNumbers,
  numeral,
  story,
  decompose,
  makeTen,
  teen,
  attribute,
  length,
  sort,
  position,
  shape,
  equation,
  numberLine,
  place,
  clock,
  graph,
  array,
  oddEven,
  coins,
};

export function makeProblem(level, seed) {
  const engine = ENGINES[level.activity && level.activity.engine];
  if (!engine) throw new Error("No engine for " + (level && level.code));
  const rng = mulberry32(hashSeed(String(seed)) || 1);
  const problem = engine(level.activity, rng, level);
  problem.code = level.code;
  return problem;
}

export { hashSeed, ENGINES };
