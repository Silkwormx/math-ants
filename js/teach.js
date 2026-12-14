// SPARK lesson runner. A lesson in data/lessons.json is a script of steps.
// The same steps can teach any later level: Set Up, Power-Up, Adventure
// (model, guided, independent), Reflect, Kudos.

import { speak, quiet, chime } from "./speak.js";
import { markDone } from "./progress.js";
import { nextAfter } from "./standards.js";
import { scenicMarkup } from "./habitat.js";

let cache;

export async function loadLessons() {
  if (!cache) {
    const response = await fetch(new URL("../data/lessons.json", import.meta.url));
    cache = response.ok ? await response.json() : {};
  }
  return cache;
}

const SPARK = ["Set Up", "Power-Up", "Adventure", "Reflect", "Kudos"];

export function startLesson({ app, level, lesson, state, data, voiceOn, toggleVoice }) {
  const steps = compile(lesson);
  let index = 0;
  let run = 0;
  let helped = 0;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function shell(step, body) {
    const face = step.role === "comet" ? "art/comet_portrait.jpg" : "art/kepler_portrait.jpg";
    const who = step.role === "comet" ? "Comet" : "Kepler";
    app.innerHTML = `
      <div class="play-bar">
        <a class="pill" href="levels.html">Levels</a>
        <p class="round-label" id="spark-name">${step.spark}</p>
        <button type="button" class="pill" id="sound" aria-pressed="${voiceOn() ? "true" : "false"}">${voiceOn() ? "Sound on" : "Sound off"}</button>
      </div>
      <div class="spark-row" aria-hidden="true">${SPARK.map((name) => `<span class="${name === step.spark ? "now" : ""}">${name}</span>`).join("")}</div>
      <div class="teach-head">
        <img class="mini-face" src="${face}" alt="${who}" />
        <div><p class="spark-part">${step.part || ""}</p><h1 class="prompt" id="prompt"></h1></div>
      </div>
      <button type="button" class="hear" id="hear">Hear it</button>
      <div id="scene" class="scene teach-scene" data-spark="${step.spark}" data-part="${step.part || ""}"></div>
      <p class="feedback" id="feedback" aria-live="polite"></p>
      <div id="actions"></div>`;
    document.querySelector("#sound").addEventListener("click", () => {
      toggleVoice();
      const button = document.querySelector("#sound");
      if (!button) return;
      button.setAttribute("aria-pressed", voiceOn() ? "true" : "false");
      button.textContent = voiceOn() ? "Sound on" : "Sound off";
      if (!voiceOn()) quiet();
    });
    document.querySelector("#scene").innerHTML = body;
  }

  function say(text) {
    const line = document.querySelector("#feedback");
    if (line) line.textContent = text || "";
    if (voiceOn() && text) return speak(text);
    return Promise.resolve();
  }

  function goButton(label, fn) {
    const box = document.querySelector("#actions");
    box.innerHTML = `<button type="button" class="cta" id="go">${label}</button>`;
    document.querySelector("#go").addEventListener("click", fn);
  }

  function nextStep() {
    run += 1;
    index += 1;
    if (index >= steps.length) return;
    show();
  }

  function show() {
    const step = steps[index];
    document.title = `${step.spark} · ${level.title} · Math Ants: Build a Colony on Mars`;
    if (step.mode === "setup") renderSetup(step);
    else if (step.mode === "model") renderModel(step);
    else if (step.mode === "feel") renderFeel(step);
    else if (step.mode === "kudos") renderKudos(step);
    else renderDo(step);
  }

  function renderSetup(step) {
    shell(step, `<div class="mission"><p class="mission-line">${step.mission}</p><p class="goal-line">${step.goal}</p></div>`);
    document.querySelector("#prompt").textContent = "Set up";
    document.querySelector("#hear").addEventListener("click", () => say(step.speak));
    goButton("Start", () => nextStep());
    say(step.speak);
  }

  function renderFeel(step) {
    shell(step, `<div class="feelings" id="feelings"></div>`);
    document.querySelector("#prompt").textContent = "How did that feel?";
    const feelings = ["Easy", "Just right", "Tricky"];
    document.querySelector("#feelings").innerHTML = feelings
      .map((name) => `<button type="button" class="choice feel" data-feel="${name}">${name}</button>`)
      .join("");
    document.querySelector("#hear").addEventListener("click", () => say("How did that feel? Easy, just right, or tricky?"));
    document.querySelectorAll(".feel").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".feel").forEach((item) => item.classList.toggle("is-answer", item === button));
        say(`${button.dataset.feel}.`).then(() => nextStep());
      });
    });
    say("How did that feel?");
  }

  function renderKudos() {
    quiet();
    state = markDone(state, level.code, { helped, firstTry: helped === 0 ? 1 : 0, stars: helped === 0 ? 3 : 2 });
    const upcoming = nextAfter(data, state, level.code);
    const count = data.levels.filter((item) => item.playable && state.levels[item.code] && state.levels[item.code].done).length;
    const total = data.levels.filter((item) => item.playable).length;
    app.innerHTML = `
      <div class="play-bar">
        <a class="pill" href="levels.html">Levels</a>
        <p class="round-label">Kudos</p>
        <button type="button" class="pill" id="sound">${voiceOn() ? "Sound on" : "Sound off"}</button>
      </div>
      <section class="card done-card" id="kudos" data-spark="Kudos">
        <p class="eyebrow">Kudos</p>
        <img class="face" src="art/kepler_portrait.jpg" alt="Kepler" />
        <h1>${level.piece}</h1>
        <p class="lede">${lesson.kudos}</p>
        <div class="scenic-wrap">${scenicMarkup(count, total)}</div>
        <div class="done-actions">
          ${upcoming ? `<a class="cta" href="play.html?code=${encodeURIComponent(upcoming.code)}">Next: ${upcoming.title}</a>` : `<a class="cta" href="habitat.html">The habitat is up</a>`}
          <a class="pill" href="habitat.html">See the habitat</a>
        </div>
      </section>`;
    document.querySelector("#sound").addEventListener("click", () => toggleVoice());
    if (voiceOn()) {
      chime(true);
      speak(`${level.piece} is up. ${lesson.kudos}`);
    }
  }

  function renderModel(step) {
    const task = step.task;
    const mine = ++run;
    shell({ ...step, role: "kepler" }, taskBoard(task, { demo: true }));
    document.querySelector("#prompt").textContent = "Watch Kepler.";
    document.querySelector("#hear").addEventListener("click", () => say(task.beats.map((beat) => beat.say).join(" ")));
    let skipped = false;
    goButton("I see it", () => {
      skipped = true;
      nextStep();
    });
    playBeats(task, mine, () => skipped);
  }

  async function playBeats(task, mine, skipped) {
    const beats = task.beats || [];
    for (const beat of beats) {
      if (mine !== run || skipped()) return;
      if (voiceOn()) await speak(beat.say);
      else await wait(500);
      if (mine !== run || skipped()) return;
      if (reduce || beat.act === "hold") {
        lightAll(task);
      } else if (beat.act === "count" || beat.act === "fill") {
        const nodes = [...document.querySelectorAll(".manip, .slot")];
        for (let i = 0; i < nodes.length; i++) {
          if (mine !== run || skipped()) return;
          nodes[i].classList.add("lit", "now");
          const badge = nodes[i].querySelector(".badge");
          if (badge) {
            badge.hidden = false;
            badge.textContent = String(i + 1);
          }
          await wait(650);
          nodes[i].classList.remove("now");
        }
      } else if (beat.act === "scatter") {
        document.querySelector("#board")?.classList.add("scattered");
        await wait(700);
      } else if (beat.act === "pairs") {
        pairDemo(task);
        await wait(700);
      }
    }
  }

  function renderDo(step) {
    const task = step.task;
    const scaffold = step.scaffold;
    shell(step, taskBoard(task, { scaffold }));
    document.querySelector("#prompt").textContent = task.prompt;
    document.querySelector("#hear").addEventListener("click", () => say(task.speak));
    say(task.speak);
    if (task.kind === "tap" || task.kind === "last") bindTap(step);
    else if (task.kind === "fill") bindFill(step);
    else if (task.kind === "match") bindMatch(step);
  }

  function bindTap(step) {
    const task = step.task;
    const order = [];
    let closed = false;
    const scaffold = step.scaffold;
    if (scaffold) pulseNext(order, task.count);
    document.querySelectorAll(".manip").forEach((button) => {
      button.addEventListener("click", () => {
        if (closed) return;
        const i = Number(button.dataset.i);
        if (order.includes(i)) {
          helped += 1;
          remodel(task, order);
          return;
        }
        order.push(i);
        button.classList.add("lit");
        button.classList.remove("pulse");
        const badge = button.querySelector(".badge");
        badge.hidden = false;
        badge.textContent = String(order.length);
        if (scaffold) pulseNext(order, task.count);
        if (order.length === task.count) {
          closed = true;
          finishCount(step, order);
        }
      });
    });
  }

  function finishCount(step, order) {
    const task = step.task;
    if (task.kind === "tap") {
      chime(true);
      say("Each one has one number.").then(() => nextStep());
      return;
    }
    if (task.layout !== "scatter") {
      document.querySelector("#board")?.classList.add("scattered");
    }
    askLastNumber(step, order);
  }

  function askLastNumber(step, order) {
    const count = order.length;
    const task = step.task;
    const choices = [count - 1, count, count + 1].filter((n) => n > 0);
    const box = document.querySelector("#actions");
    box.innerHTML = `<div class="choices">${choices
      .map((n) => `<button type="button" class="choice" data-n="${n}">${n}</button>`)
      .join("")}</div>`;
    document.querySelector("#prompt").textContent = "The last number tells how many.";
    say("The last number tells how many. Tap that number.");
    box.querySelectorAll(".choice").forEach((button) => {
      button.addEventListener("click", () => {
        if (Number(button.dataset.n) === count) {
          button.classList.add("is-answer");
          chime(true);
          say(`${count}. That is how many.`).then(() => nextStep());
          return;
        }
        helped += 1;
        button.classList.add("is-wrong");
        remodel(task, order);
      });
    });
  }

  function bindFill(step) {
    const task = step.task;
    let filled = 0;
    const pile = [...document.querySelectorAll(".pile .manip")];
    const slots = [...document.querySelectorAll(".slot")];
    function moveOne(source) {
      if (!source || source.classList.contains("used") || filled >= task.target) return;
      source.classList.add("used");
      const slot = slots[filled];
      filled += 1;
      slot.classList.add("lit");
      const badge = slot.querySelector(".badge");
      badge.hidden = false;
      badge.textContent = String(filled);
      slot.appendChild(source.querySelector(".manip-shape").cloneNode(true));
    }
    pile.forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.dragged === "1") {
          button.dataset.dragged = "";
          return;
        }
        moveOne(button);
      });
      dragOnto(button, () => {
        button.dataset.dragged = "1";
        moveOne(button);
      });
    });
    if (step.scaffold) slots[0]?.classList.add("pulse");
    goButton("Done", () => {
      if (filled === task.target) {
        chime(true);
        say(`${task.target} panels.`).then(() => nextStep());
        return;
      }
      helped += 1;
      say(task.remodel);
      slots.forEach((slot, i) => slot.classList.toggle("pulse", i >= filled));
      recount(slots.slice(0, filled));
    });
  }

  function bindMatch(step) {
    const task = step.task;
    let selected = null;
    const pairs = [];
    const need = Math.min(task.left, task.right);
    function items(side) {
      return [...document.querySelectorAll(`.manip[data-side="${side}"]`)];
    }
    function refresh() {
      document.querySelectorAll(".manip").forEach((node) => node.classList.remove("pulse"));
      if (selected) selected.classList.add("selected");
    }
    function choosePhase() {
      document.querySelector("#prompt").textContent = task.left === task.right ? "Same, or more?" : "Which has more?";
      const answer = task.left === task.right ? "same" : task.left > task.right ? "left" : "right";
      const box = document.querySelector("#actions");
      box.innerHTML = `<div class="choices">
        <button type="button" class="choice" data-side="left">Left</button>
        <button type="button" class="choice" data-side="same">Same</button>
        <button type="button" class="choice" data-side="right">Right</button>
      </div>`;
      say(task.left === task.right ? "Every drum has a partner. Tap Same." : "Tap the side with a drum left over.");
      box.querySelectorAll(".choice").forEach((button) => {
        button.addEventListener("click", () => {
          if (button.dataset.side === answer) {
            button.classList.add("is-answer");
            chime(true);
            say(answer === "same" ? "The same number." : "That side has more.").then(() => nextStep());
            return;
          }
          helped += 1;
          button.classList.add("is-wrong");
          say(task.remodel);
          document.querySelectorAll(".manip:not(.paired)").forEach((node) => node.classList.add("now"));
        });
      });
    }
    document.querySelectorAll(".manip").forEach((button) => {
      button.addEventListener("click", () => {
        if (pairs.length >= need) return;
        if (button.classList.contains("paired")) {
          helped += 1;
          say("That drum already has a partner. Tap a drum that is still waiting.");
          return;
        }
        if (!selected) {
          selected = button;
          refresh();
          return;
        }
        if (selected.dataset.side === button.dataset.side) {
          selected.classList.remove("selected");
          selected = button;
          refresh();
          return;
        }
        const n = pairs.length + 1;
        [selected, button].forEach((node) => {
          node.classList.remove("selected");
          node.classList.add("paired");
          const badge = node.querySelector(".badge");
          badge.hidden = false;
          badge.textContent = String(n);
        });
        pairs.push(n);
        selected = null;
        if (pairs.length === need) choosePhase();
      });
    });
    if (step.scaffold) say("Tap one drum on the left, then one on the right.");
  }

  function remodel(task, order) {
    say(task.remodel);
    const nodes = [...document.querySelectorAll(".manip")];
    nodes.forEach((node) => node.classList.remove("pulse", "now"));
    const next = nodes.find((node) => !order.includes(Number(node.dataset.i)));
    if (next) next.classList.add("pulse");
    const last = document.querySelector(`.manip[data-i="${order[order.length - 1]}"]`);
    if (last && task.kind === "last") last.classList.add("now");
  }

  function pulseNext(order, count) {
    document.querySelectorAll(".manip").forEach((node) => node.classList.remove("pulse"));
    const next = [...document.querySelectorAll(".manip")].find((node) => !order.includes(Number(node.dataset.i)));
    if (next && order.length < count) next.classList.add("pulse");
  }

  function recount(nodes) {
    nodes.forEach((node, i) => {
      window.setTimeout(() => node.classList.add("now"), i * 280);
      window.setTimeout(() => node.classList.remove("now"), i * 280 + 260);
    });
  }

  function lightAll(task) {
    document.querySelectorAll(".manip, .slot").forEach((node, i) => {
      node.classList.add("lit");
      const badge = node.querySelector(".badge");
      if (badge && task.kind !== "match") {
        badge.hidden = false;
        badge.textContent = String(i + 1);
      }
    });
    if (task.kind === "match") pairDemo(task);
  }

  function pairDemo(task) {
    const n = Math.min(task.left, task.right);
    for (let i = 0; i < n; i++) {
      document.querySelectorAll(`.manip[data-i="${i}"]`).forEach((node) => {
        node.classList.add("paired", "lit");
        const badge = node.querySelector(".badge");
        badge.hidden = false;
        badge.textContent = String(i + 1);
      });
    }
    document.querySelectorAll(".manip:not(.paired)").forEach((node) => node.classList.add("now"));
  }

  show();
}

function compile(lesson) {
  const steps = [{ spark: "Set Up", mode: "setup", role: "kepler", ...lesson.setup }];
  steps.push({ spark: "Power-Up", mode: "do", part: "Warm up", role: "comet", scaffold: true, task: lesson.powerUp });
  for (const task of lesson.model) {
    steps.push({ spark: "Adventure", mode: "model", part: "Model", role: "kepler", task });
  }
  for (const task of lesson.guided) {
    steps.push({ spark: "Adventure", mode: "do", part: "Guided", role: "comet", scaffold: true, task });
  }
  for (const task of lesson.independent) {
    steps.push({ spark: "Adventure", mode: "do", part: "Your turn", role: "kepler", scaffold: false, task });
  }
  steps.push({ spark: "Reflect", mode: "feel", role: "kepler" });
  if (lesson.reflect && lesson.reflect.check) {
    steps.push({ spark: "Reflect", mode: "do", part: "Check", role: "kepler", scaffold: false, task: lesson.reflect.check });
  }
  steps.push({ spark: "Kudos", mode: "kudos", role: "kepler" });
  return steps;
}

function taskBoard(task, opts) {
  if (task.kind === "fill") return fillBoard(task, opts);
  if (task.kind === "match") return matchBoard(task);
  const layout = task.layout || (opts.demo ? "line" : "line");
  const items = Array.from({ length: task.count }, (_, i) => manip(task.glyph, i, "")).join("");
  return `<div id="board" class="manips ${layout === "scatter" ? "scattered" : "line"}">${items}</div>`;
}

function fillBoard(task) {
  const slots = Array.from({ length: task.target }, () => `<div class="slot"><em class="badge" hidden></em></div>`).join("");
  const extra = task.target + 2;
  const pile = Array.from({ length: extra }, (_, i) => manip(task.glyph, i, "")).join("");
  return `<div class="fill-board"><div class="tray" aria-label="${task.target} spots">${slots}</div><div class="pile">${pile}</div></div>`;
}

function matchBoard(task) {
  const side = (n, name) =>
    Array.from({ length: n }, (_, i) => manip(task.glyph, i, name)).join("");
  return `<div class="camps">
    <div class="camp"><p>Left</p><div class="manips">${side(task.left, "left")}</div></div>
    <div class="camp"><p>Right</p><div class="manips">${side(task.right, "right")}</div></div>
  </div>`;
}

function manip(glyph, i, side) {
  const sideAttr = side ? ` data-side="${side}"` : "";
  return `<button type="button" class="manip" data-i="${i}"${sideAttr} aria-label="${glyph} ${i + 1}"><span class="manip-shape ${glyph}"></span><em class="badge" hidden></em></button>`;
}

function dragOnto(node, onDrop) {
  let start = null;
  let moved = false;
  node.addEventListener("pointerdown", (event) => {
    if (node.classList.contains("used")) return;
    moved = false;
    start = { x: event.clientX, y: event.clientY };
    node.setPointerCapture(event.pointerId);
    node.classList.add("dragging");
  });
  node.addEventListener("pointermove", (event) => {
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14) moved = true;
  });
  node.addEventListener("pointerup", () => {
    node.classList.remove("dragging");
    if (moved) {
      node.dataset.dragged = "1";
      onDrop();
    }
    start = null;
  });
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
