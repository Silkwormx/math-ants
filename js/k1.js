// Mission K1 — Counting the supply crates. One screen, one toy.
// SPARK (set up, power-up, adventure, reflect, kudos) is the session shape, not labels on screen.

const KEY = "math-ants-k1";
const WORDS = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen","twenty"];

const world = document.querySelector("#world");
const words = document.querySelector("#words");
const fallback = document.querySelector("#fallback");
const go = document.querySelector("#go");
const ear = document.querySelector("#ear");
const comet = document.querySelector("#comet");
const grown = document.querySelector("#grown");
const skillsEl = document.querySelector("#skills");

let state = load();
let line = "";
let helpLine = "";
let helped = false;
let token = 0;

function load() {
  const blank = {
    shelves: 0,
    runsDone: [],
    sound: true,
    reduce: false,
    skills: {
      "K.CC.4a": { status: "learning", note: "Not played yet." },
      "K.CC.4b": { status: "learning", note: "Not played yet." },
      "K.CC.4c": { status: "learning", note: "Not played yet." },
      "K.CC.5": { status: "learning", note: "Not played yet." },
    },
    bringBack: [],
    deliveryDays: [],
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved || typeof saved !== "object") return blank;
    saved.skills = Object.assign(blank.skills, saved.skills || {});
    return Object.assign(blank, saved);
  } catch {
    return blank;
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function canSpeak() {
  return typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance === "function";
}

function speak(text) {
  line = text || "";
  const showWords = !state.sound || !canSpeak();
  fallback.hidden = !showWords;
  fallback.textContent = showWords ? line : "";
  if (!state.sound || !canSpeak() || !text) return Promise.resolve();
  try {
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.82;
    utter.pitch = 1.05;
    utter.lang = "en-US";
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((item) => /^en/i.test(item.lang));
    if (voice) utter.voice = voice;
    window.speechSynthesis.cancel();
    const done = new Promise((resolve) => {
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.setTimeout(resolve, 8000);
    });
    window.speechSynthesis.speak(utter);
    return done;
  } catch {
    fallback.hidden = false;
    fallback.textContent = line;
    return Promise.resolve();
  }
}

function say(text) {
  helpLine = text;
  return speak(text);
}

function word(n) {
  return WORDS[n] || String(n);
}

function wait(ms) {
  if (state.reduce || document.body.classList.contains("still")) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function applySettings() {
  document.body.classList.toggle("still", state.reduce || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  document.body.classList.toggle("calm", !document.body.classList.contains("still"));
  document.querySelector("#sound-toggle").textContent = state.sound ? "Sound on" : "Sound off";
  document.querySelector("#sound-toggle").setAttribute("aria-pressed", state.sound ? "true" : "false");
  document.querySelector("#motion-toggle").textContent = state.reduce ? "Motion off" : "Motion on";
  document.querySelector("#motion-toggle").setAttribute("aria-pressed", state.reduce ? "true" : "false");
  go.classList.toggle("glow", false);
}

function setWords(text) {
  words.textContent = text || "";
}

function clearWorld() {
  world.replaceChildren();
}

function stage() {
  const node = document.createElement("div");
  node.className = "stage";
  world.replaceChildren(node);
  return node;
}

function crateButton(index, extra = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "crate " + extra;
  button.dataset.i = String(index);
  button.innerHTML = "<i></i>";
  button.setAttribute("aria-label", "Crate");
  return button;
}

function thump() {
  if (!state.sound) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = thump.ctx || (thump.ctx = new AudioCtx());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 140;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    /* sound is optional */
  }
}

function shelves(highlight) {
  const row = document.createElement("div");
  row.className = "shelf-row";
  for (let i = 1; i <= 5; i++) {
    const shelf = document.createElement("div");
    shelf.className = "shelf" + (i <= state.shelves ? " on" : "") + (i === highlight ? " new" : "");
    shelf.setAttribute("aria-label", i <= state.shelves ? "Shelf filled" : "Empty shelf");
    row.appendChild(shelf);
  }
  return row;
}

function faces(dance) {
  const wrap = document.createElement("div");
  wrap.className = "faces";
  wrap.innerHTML = `<img src="art/kepler_portrait.jpg" alt="Kepler" /><img src="art/comet_portrait.jpg" alt="Comet" />`;
  if (!dance) wrap.querySelectorAll("img").forEach((img) => img.style.animation = "none");
  return wrap;
}

function card(label, kind = "rover") {
  const node = document.createElement("div");
  node.className = "card";
  const rover = document.createElement("div");
  rover.className = kind;
  rover.setAttribute("aria-hidden", "true");
  const text = document.createElement("p");
  text.className = "numeral";
  text.style.fontSize = "2rem";
  text.textContent = label;
  node.append(rover, text);
  return node;
}

function numeral(n) {
  const p = document.createElement("p");
  p.className = "numeral";
  p.textContent = String(n);
  return p;
}

function choices(values, render) {
  const row = document.createElement("div");
  row.className = "row";
  return new Promise((resolve) => {
    values.forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.append(render(value));
      button.addEventListener("click", () => resolve(value));
      row.appendChild(button);
    });
    const box = stage();
    box.appendChild(row);
  });
}

function bindGo(handler) {
  go.onclick = handler;
}

function bindHelp(text) {
  helpLine = text;
  comet.onclick = () => {
    helped = true;
    speak(text);
  };
}

function arm(text, help, onGo) {
  helped = false;
  setWords("");
  say(text);
  bindHelp(help);
  ear.onclick = () => speak(line);
  bindGo(onGo);
  go.disabled = false;
  go.classList.remove("glow");
  go.textContent = "Go";
}

async function jobCard(label, speech, kind = "rover") {
  const box = stage();
  box.appendChild(card(label, kind));
  await new Promise((resolve) => arm(speech, speech, resolve));
}

async function modelLoad(count) {
  const box = stage();
  const row = document.createElement("div");
  row.className = "row";
  const bed = document.createElement("div");
  bed.className = "rover-bed";
  const rover = document.createElement("div");
  rover.className = "rover";
  for (let i = 0; i < count; i++) row.appendChild(crateButton(i));
  box.append(faces(false).firstElementChild ? faces(false) : "", row, rover, bed);
  box.replaceChildren(row, bed, rover);
  const kepler = document.createElement("img");
  kepler.src = "art/kepler_portrait.jpg";
  kepler.alt = "Kepler";
  kepler.style.cssText = "width:84px;height:84px;object-fit:cover;object-position:center 18%;border-radius:50%;border:3px solid #f6eadc";
  box.prepend(kepler);
  let next = 0;
  let lock = false;
  const crates = [...row.children];
  go.classList.add("glow");
  setWords("");
  await say("Watch. One crate, one number.");
  await new Promise((resolve) => {
    bindHelp("Watch the button. Each tap loads the next crate.");
    ear.onclick = () => speak(line);
    bindGo(async () => {
      if (lock) return;
      if (next >= count) {
        resolve();
        return;
      }
      lock = true;
      const crate = crates[next];
      next += 1;
      crate.classList.add("loaded");
      setWords(String(next));
      bed.appendChild(crate);
      await say(word(next));
      if (next === count) {
        go.classList.remove("glow");
        await say("One crate, one number.");
        bindGo(resolve);
      }
      lock = false;
    });
  });
}

function placeCrates(parent, count, className) {
  const row = document.createElement("div");
  row.className = className || "row";
  for (let i = 0; i < count; i++) row.appendChild(crateButton(i));
  parent.appendChild(row);
  return row;
}

async function childLoad(count, { glow, pop }) {
  const box = stage();
  const row = document.createElement("div");
  row.className = "row";
  const bed = document.createElement("div");
  bed.className = "rover-bed";
  const rover = document.createElement("div");
  rover.className = "rover";
  const crates = [];
  for (let i = 0; i < count; i++) {
    const crate = crateButton(i);
    crates.push(crate);
    row.appendChild(crate);
  }
  box.append(row, bed, rover);
  let next = 0;
  const loaded = new Set();
  function glowNext() {
    crates.forEach((crate) => crate.classList.remove("glow"));
    if (!glow) return;
    const waiting = crates.find((crate) => !loaded.has(Number(crate.dataset.i)));
    if (waiting) waiting.classList.add("glow");
  }
  glowNext();
  const clean = { doubles: 0, early: 0, help: false };
  return await new Promise((resolve) => {
    const speech = glow ? "Tap each glowing crate. Any crate is fine." : "Tap each crate once.";
    arm(speech, "Tap a crate that is still waiting. One tap, one number.", () => {
      if (next < count) {
        clean.early += 1;
        rover.classList.add("rumble");
        const left = crates.find((crate) => !loaded.has(Number(crate.dataset.i)));
        if (left) left.classList.add("wobble");
        say("One more is waiting.");
        window.setTimeout(() => rover.classList.remove("rumble"), 400);
        return;
      }
      clean.help = helped;
      resolve(clean);
    });
    crates.forEach((crate) => {
      crate.addEventListener("click", async () => {
        const index = Number(crate.dataset.i);
        if (loaded.has(index)) {
          clean.doubles += 1;
          thump();
          crate.classList.add("wobble");
          return;
        }
        loaded.add(index);
        next += 1;
        crate.classList.add("loaded");
        setWords(String(next));
        bed.appendChild(crate);
        glowNext();
        await say((pop ? "Pop! " : "") + word(next) + (pop ? "!" : ""));
      });
    });
  });
}

async function driveToDepot() {
  const rover = world.querySelector(".rover");
  if (rover) rover.classList.add("drive");
  await wait(700);
  state.shelves = Math.min(5, state.shelves + 1);
  save();
  const box = stage();
  box.appendChild(shelves(state.shelves));
  await say("The crates are on the shelf.");
  await new Promise((resolve) => arm("The shelf stays.", "The shelf keeps the crates.", resolve));
}

async function powerUp() {
  if (state.bringBack.length) await say("Let's look again.");
  const rounds = 2 + (state.shelves % 2);
  for (let i = 0; i < rounds; i++) {
    await childLoad(2, { glow: true, pop: false });
  }
}

async function askHowMany(count, prompt) {
  let misses = 0;
  const options = [count - 1, count, count + 1].filter((n) => n > 0);
  while (misses < 3) {
    setWords("");
    const box = stage();
    const row = document.createElement("div");
    row.className = "row";
    for (let i = 0; i < count; i++) {
      const crate = crateButton(i, "loaded");
      row.appendChild(crate);
    }
    if (row.children[count - 1]) row.children[count - 1].classList.add("glow");
    box.append(row);
    const pick = await new Promise((resolve) => {
      arm(prompt, "The last number tells how many. Look at the big number.", () => {});
      const choiceRow = document.createElement("div");
      choiceRow.className = "row";
      options.forEach((n) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "choice";
        button.textContent = String(n);
        button.addEventListener("click", () => resolve(n));
        choiceRow.appendChild(button);
      });
      box.appendChild(choiceRow);
    });
    if (pick === count) return { ok: true, misses };
    misses += 1;
    await say(misses >= 2 ? "Let's load them together." : "Let's count again.");
    await recount(count, misses >= 2);
  }
  return { ok: false, misses };
}

async function recount(count, together) {
  const box = stage();
  const row = document.createElement("div");
  row.className = "row";
  const slots = [];
  for (let i = 0; i < count; i++) {
    const slot = document.createElement("div");
    slot.className = "crate";
    slot.innerHTML = "<i></i>";
    if (together) slot.append(Object.assign(document.createElement("b"), { textContent: String(i + 1) }));
    row.appendChild(slot);
    slots.push(slot);
  }
  box.appendChild(row);
  for (let i = 0; i < count; i++) {
    slots[i].classList.add("loaded");
    if (i === count - 1) slots[i].classList.add("glow");
    setWords(String(i + 1));
    await say(word(i + 1));
    await wait(together ? 500 : 250);
  }
}

async function pictureChoice(prompt, options) {
  const box = stage();
  const row = document.createElement("div");
  row.className = "row";
  const pick = await new Promise((resolve) => {
    options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pic";
      button.setAttribute("aria-label", option.label);
      button.appendChild(option.node());
      button.addEventListener("click", () => resolve(option.value));
      row.appendChild(button);
    });
    box.appendChild(row);
    arm(prompt, prompt, () => say(prompt));
  });
  return pick;
}

function crateIcon(mark) {
  const crate = document.createElement("span");
  crate.className = "crate";
  crate.innerHTML = "<i></i>";
  crate.setAttribute("aria-hidden", "true");
  if (mark) {
    const q = document.createElement("b");
    q.textContent = "?";
    q.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;font-size:2rem";
    crate.appendChild(q);
  }
  return crate;
}

async function reflect() {
  const box = stage();
  const row = shelves(state.shelves);
  box.appendChild(row);
  await say("Look. The depot grows.");
  await wait(400);
  const feel = await pictureChoice("Tricky or easy?", [
    { value: "easy", label: "Easy", node: () => crateIcon(false) },
    { value: "tricky", label: "Tricky", node: () => crateIcon(true) },
  ]);
  state.lastFeel = feel;
  save();
}

async function kudos(speech) {
  const box = stage();
  box.append(faces(true), shelves(state.shelves));
  setWords("");
  await new Promise((resolve) => arm(speech, speech, resolve));
}

function setSkill(code, status, note) {
  state.skills[code] = { status, note };
  if (status === "learning") {
    if (!state.bringBack.includes(code)) state.bringBack.push(code);
  } else {
    state.bringBack = state.bringBack.filter((item) => item !== code);
  }
  save();
}

async function run1() {
  await jobCard("Ship", "The supply ship is here. Let's fill the rover.", "ship");
  await modelLoad(3);
  const guided = await childLoad(3, { glow: true, pop: true });
  const indie = await childLoad(5, { glow: false, pop: false });
  await driveToDepot();
  const clean = guided.doubles === 0 && guided.early === 0 && indie.doubles === 0 && indie.early === 0 && !indie.help && !guided.help;
  setSkill("K.CC.4a", clean ? "got" : "learning", clean ? "Each crate was tapped once." : "A crate was skipped, tapped twice, or needed a hint.");
  await reflect();
  await kudos("You counted every crate once.");
  state.runsDone = Array.from(new Set([...state.runsDone, 1]));
  save();
}

async function run2() {
  await jobCard("How many", "How many crates are riding?");
  await powerUp();
  const gate = await askHowMany(5, "Five crates on the rover. The last number tells how many. How many crates are riding?");
  const still = await pictureChoice("Still five, or changed?", [
    { value: "still", label: "Still five", node: () => crateIcon(false) },
    { value: "changed", label: "Changed", node: () => crateIcon(true) },
  ]);
  await recount(5, false);
  await say("Still five.");
  await oopsCheck();
  const ok = gate.ok && gate.misses === 0 && still === "still";
  setSkill("K.CC.4b", ok ? "got" : gate.ok ? "learning" : "needs", ok ? "The last number stayed after the crates moved." : "The how-many question needed a recount.");
  await reflect();
  await kudos("You knew the last number tells how many.");
  state.runsDone = Array.from(new Set([...state.runsDone, 2]));
  save();
}

async function oopsCheck() {
  const box = stage();
  const row = document.createElement("div");
  row.className = "row";
  [1, 2, 4].forEach((n, i) => {
    const crate = crateButton(i, "loaded");
    const b = document.createElement("b");
    b.textContent = String(n === 4 ? 3 : n);
    b.style.cssText = "position:absolute;inset:0;display:grid;place-items:center";
    crate.appendChild(b);
    if (i === 2) crate.dataset.skip = "1";
    row.appendChild(crate);
  });
  const oops = document.createElement("button");
  oops.type = "button";
  oops.className = "choice oops";
  oops.textContent = "Oops";
  box.append(row, oops);
  await new Promise((resolve) => {
    arm("Kepler skipped a crate. Tap Oops.", "The count jumped. Tap Oops.", () => {
      const skipped = row.querySelector("[data-skip]");
      if (skipped) skipped.classList.add("wobble");
      say("Look at the skip.");
    });
    oops.addEventListener("click", async () => {
      await say("Good eye.");
      await recount(4, false);
      resolve();
    });
  });
}

async function run3() {
  await jobCard("One more", "One more crate is coming. What number will it be?");
  await powerUp();
  const have = 4;
  let misses = 0;
  let ok = false;
  while (misses < 3 && !ok) {
    const box = stage();
    const tower = document.createElement("div");
    tower.className = "tower";
    for (let i = have; i >= 1; i--) {
      const crate = crateButton(i, "loaded");
      const b = document.createElement("b");
      b.textContent = String(i);
      b.style.cssText = "position:absolute;inset:0;display:grid;place-items:center";
      crate.appendChild(b);
      tower.appendChild(crate);
    }
    box.appendChild(tower);
    const pick = await new Promise((resolve) => {
      arm("What number will it be?", "The tower has four. One more is the next number.", () => say("Tap a number."));
      const row = document.createElement("div");
      row.className = "row";
      [4, 5, 6].forEach((n) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "choice";
        button.textContent = String(n);
        button.addEventListener("click", () => resolve(n));
        row.appendChild(button);
      });
      box.appendChild(row);
    });
    if (pick === have + 1) {
      ok = true;
      tower.prepend(crateButton(have + 1, "loaded"));
      setWords(String(have + 1));
      await say("Five!");
    } else {
      misses += 1;
      await say("Watch it drop.");
      for (let i = 1; i <= have + 1; i++) {
        setWords(String(i));
        await say(word(i));
        await wait(misses > 1 ? 400 : 650);
      }
    }
  }
  setSkill("K.CC.4c", ok && misses === 0 ? "got" : "learning", ok ? "The next crate got the next number." : "The next number needed another look.");
  await reflect();
  await kudos("You knew one more crate makes the next number.");
  state.runsDone = Array.from(new Set([...state.runsDone, 3]));
  save();
}

async function countAll(count, mode) {
  const box = stage();
  const row = document.createElement("div");
  row.className = mode === "circle" ? "circle" : "row";
  if (mode === "array") row.className = "grid";
  if (mode === "array") row.style.gridTemplateColumns = "repeat(3, 84px)";
  const crates = [];
  for (let i = 0; i < count; i++) {
    const crate = crateButton(i, i === 0 && mode === "circle" ? "flag" : "");
    if (mode === "circle") {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      crate.style.left = `${140 + Math.cos(angle) * 100 - 42}px`;
      crate.style.top = `${140 + Math.sin(angle) * 100 - 42}px`;
    }
    crates.push(crate);
    row.appendChild(crate);
  }
  const rover = document.createElement("div");
  rover.className = "rover";
  box.append(row, rover);
  let next = 0;
  const seen = new Set();
  let started = mode !== "circle";
  const result = await new Promise((resolve) => {
    arm(mode === "circle" ? "Start at the flag." : mode === "belt" ? "Counted crates go on the rover." : "Tap each crate.", "Tap each crate once.", () => {
      if (next < count) {
        rover.classList.add("rumble");
        const left = crates.find((crate) => !seen.has(Number(crate.dataset.i)));
        if (left) left.classList.add("wobble");
        say("One more is waiting.");
        return;
      }
      resolve({ ok: true, help: helped });
    });
    crates.forEach((crate) => {
      crate.addEventListener("click", async () => {
        const index = Number(crate.dataset.i);
        if (mode === "circle" && !started) {
          if (index !== 0) {
            crate.classList.add("wobble");
            await say("Start at the flag.");
            return;
          }
          started = true;
        }
        if (seen.has(index)) {
          thump();
          crate.classList.add("wobble");
          return;
        }
        seen.add(index);
        next += 1;
        setWords(String(next));
        if (mode === "belt" || mode === "leave") crate.classList.add("away");
        else crate.classList.add("loaded");
        if (mode === "dot" || mode === "mark") {
          const mark = document.createElement("span");
          mark.className = mode === "mark" ? "mark" : "dot";
          crate.appendChild(mark);
        }
        await say(word(next));
      });
    });
  });
  return result;
}

async function clipboard(count) {
  return countAll(count, "mark");
}

async function orderSlip(target) {
  let tries = 0;
  const pileCount = target + 3;
  while (tries < 3) {
    let loaded = 0;
    const box = stage();
    setWords(String(target));
    const row = document.createElement("div");
    row.className = "row";
    const crates = [];
    for (let i = 0; i < pileCount; i++) {
      const crate = crateButton(i);
      crates.push(crate);
      row.appendChild(crate);
    }
    const counter = numeral(0);
    box.append(row, counter);
    const done = await new Promise((resolve) => {
      arm("Load " + word(target) + " crates.", "The slip shows the number. Load that many, then press go.", () => resolve(loaded));
      crates.forEach((crate) => {
        crate.addEventListener("click", async () => {
          if (crate.classList.contains("loaded")) {
            crate.classList.remove("loaded");
            loaded = Math.max(0, loaded - 1);
            thump();
          } else {
            crate.classList.add("loaded");
            loaded += 1;
          }
          counter.textContent = String(loaded);
          setWords(String(loaded));
          await say(word(loaded));
        });
      });
    });
    if (done === target) return { ok: true, tries };
    tries += 1;
    const more = done < target;
    await say(`The slip says ${word(target)} and the rover has ${word(done)}. Does it need more, or fewer?`);
    const which = await pictureChoice(more ? "More or fewer?" : "More or fewer?", [
      { value: "more", label: "More", node: () => Object.assign(document.createElement("span"), { textContent: "More" }) },
      { value: "fewer", label: "Fewer", node: () => Object.assign(document.createElement("span"), { textContent: "Fewer" }) },
    ]);
    if ((more && which === "fewer") || (!more && which === "more")) await say(more ? "It needs more." : "It needs fewer.");
  }
  await recount(target, true);
  return { ok: false, tries };
}

async function run4() {
  await jobCard("Big loads", "Big loads are here. Count every crate.");
  await powerUp();
  const belt = await countAll(8, "belt");
  const array = await countAll(6, "array");
  const circle = await countAll(6, "circle");
  const leave = await countAll(6, "leave");
  const dots = await countAll(6, "dot");
  const plain = await countAll(8, "plain");
  const pics = await clipboard(4);
  const results = [belt, array, circle, leave, dots, plain, pics];
  const ok = results.every((item) => item.ok && !item.help);
  setSkill("K.CC.5", ok ? "learning" : "needs", ok ? "Counts matched every arrangement. An exact order is still ahead." : "A count needed another look.");
  state.arrangementsOk = ok;
  await reflect();
  await kudos("You counted lines, rows, circles, and scattered crates.");
  state.runsDone = Array.from(new Set([...state.runsDone, 4]));
  save();
}

async function run5() {
  await jobCard("Order up", "Load the number on the slip.");
  await powerUp();
  const practice = await orderSlip(7);
  const jobs = [
    () => countAll(4, "plain"),
    () => countAll(6, "array"),
    () => countAll(5, "circle"),
    () => countAll(6, "plain"),
    () => clipboard(4),
    () => orderSlip(6),
  ];
  let score = 0;
  for (const job of jobs) {
    helped = false;
    const result = await job();
    const retries = result.tries || 0;
    if (result.ok && retries === 0 && !helped) score += 1;
  }
  const day = new Date().toISOString().slice(0, 10);
  state.deliveryDays.push({ day, score, help: helped });
  const goodDays = new Set(state.deliveryDays.filter((item) => item.score >= 5).map((item) => item.day));
  const got = state.arrangementsOk && practice.ok && goodDays.size >= 2;
  setSkill("K.CC.5", got ? "got" : practice.ok ? "learning" : "needs", got ? "Orders were right on two different days." : `Delivery day ${score} of 6 right on the first try.`);
  state.shelves = 5;
  await reflect();
  const box = stage();
  box.append(faces(true), shelves(5));
  await new Promise((resolve) => arm("You counted every crate once.", "You counted every crate once.", resolve));
  state.runsDone = Array.from(new Set([...state.runsDone, 5]));
  save();
}

const RUNS = [run1, run2, run3, run4, run5];

function renderSkills() {
  const labels = {
    "K.CC.4a": "One tap, one crate",
    "K.CC.4b": "Last number",
    "K.CC.4c": "One more",
    "K.CC.5": "How many, any way",
  };
  const names = { got: "Got it", learning: "Learning", needs: "Needs another look" };
  skillsEl.replaceChildren();
  Object.keys(labels).forEach((code) => {
    const skill = state.skills[code];
    const li = document.createElement("li");
    li.textContent = `${code} ${labels[code]}: ${names[skill.status] || "Learning"}. ${skill.note}`;
    skillsEl.appendChild(li);
  });
}

function openGrown() {
  renderSkills();
  grown.hidden = false;
}

function boot() {
  applySettings();
  ear.onclick = () => speak(line);
  comet.onclick = () => speak(helpLine || line);
  document.querySelector("#close-grown").onclick = () => {
    grown.hidden = true;
  };
  document.querySelector("#sound-toggle").onclick = () => {
    state.sound = !state.sound;
    save();
    applySettings();
    speak(line);
  };
  document.querySelector("#motion-toggle").onclick = () => {
    state.reduce = !state.reduce;
    save();
    applySettings();
  };
  let hold = 0;
  document.querySelector("#parent").addEventListener("pointerdown", () => {
    hold = window.setTimeout(openGrown, 600);
  });
  document.querySelector("#parent").addEventListener("pointerup", () => window.clearTimeout(hold));
  document.querySelector("#parent").addEventListener("click", openGrown);

  const params = new URLSearchParams(location.search);
  const query = Number(params.get("run"));
  let next = 1;
  if (query >= 1 && query <= 5) next = query;
  else next = Math.min(5, (state.runsDone.reduce((max, n) => Math.max(max, n), 0) || 0) + 1);
  if (state.runsDone.length === 5 && !(query >= 1)) next = 5;
  setWords("");
  RUNS[next - 1]().catch((error) => {
    fallback.hidden = false;
    fallback.textContent = "Something paused. Press Go.";
    console.error(error);
  });
}

boot();
