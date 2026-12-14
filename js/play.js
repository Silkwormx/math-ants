import { getStandards, levelByCode, nextAfter } from "./standards.js";
import { loadProgress, markDone, setVoice } from "./progress.js";
import { makeProblem } from "./problems.js";
import { speak, quiet, chime, canSpeak } from "./speak.js";
import { renderProblem } from "./scenes.js";
import { scenicMarkup } from "./habitat.js";
import { loadLessons, startLesson } from "./teach.js";

const YES = ["Yes.", "That holds.", "Right start.", "Good.", "The habitat can use that."];
const ROUNDS = 4;

const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const code = params.get("code");

let data;
let level;
let state;
let round = 0;
let helped = 0;
let firstTry = 0;
let misses = 0;
let problem = null;
let locked = false;
let token = 0;
let phase = "start";

function voiceOn() {
  return state.voice !== false;
}

function soundToggle() {
  state = setVoice(state, !voiceOn());
  if (!voiceOn()) quiet();
  const button = document.querySelector("#sound");
  if (button) {
    button.setAttribute("aria-pressed", voiceOn() ? "true" : "false");
    button.textContent = voiceOn() ? "Sound on" : "Sound off";
  }
}

function bindSound() {
  const sound = document.querySelector("#sound");
  if (!canSpeak()) sound.textContent = voiceOn() ? "Sound on" : "Sound off";
  sound.addEventListener("click", () => {
    soundToggle();
    if (voiceOn() && problem && phase === "play") speak(problem.speak);
  });
}

function bar() {
  return `
    <div class="play-bar">
      <a class="pill" href="levels.html">Levels</a>
      <p class="round-label" id="round-label"></p>
      <button type="button" class="pill" id="sound" aria-pressed="${voiceOn() ? "true" : "false"}">${voiceOn() ? "Sound on" : "Sound off"}</button>
    </div>`;
}

function showStart() {
  phase = "start";
  problem = null;
  const face = "art/kepler_portrait.jpg";
  app.innerHTML = `
    ${bar()}
    <section class="card start-card">
      <img class="face" src="${face}" alt="Kepler, in a rust scarf and a clear helmet" />
      <p class="eyebrow">${level.code}</p>
      <h1>${level.title}</h1>
      <p class="lede">${ROUNDS} short problems. Then the habitat grows: ${level.piece}.</p>
      <button type="button" class="cta" id="begin">Start</button>
    </section>`;
  bindSound();
  document.querySelector("#begin").addEventListener("click", () => {
    round = 0;
    helped = 0;
    firstTry = 0;
    beginRound();
  });
  document.title = `${level.title} · Math Ants: Build a Colony on Mars`;
}

function beginRound() {
  phase = "play";
  misses = 0;
  locked = false;
  problem = makeProblem(level, `${level.code}:${Date.now()}:${round}:${Math.floor(Math.random() * 1e9)}`);
  app.innerHTML = `
    ${bar()}
    <h1 class="prompt" id="prompt">${problem.prompt}</h1>
    <button type="button" class="hear" id="hear">Hear it</button>
    <div id="scene" class="scene"></div>
    <div id="choices" class="choices"></div>
    <p class="feedback" id="feedback" aria-live="polite"></p>
    <button type="button" class="cta" id="next" hidden>Next</button>`;
  document.querySelector("#round-label").textContent = `${round + 1} of ${ROUNDS}`;
  renderProblem(document.querySelector("#scene"), document.querySelector("#choices"), problem);
  bindSound();
  document.querySelector("#hear").addEventListener("click", () => {
    if (voiceOn()) speak(problem.speak);
  });
  document.querySelector("#next").addEventListener("click", () => {
    token += 1;
    advance();
  });
  if (voiceOn()) speak(problem.speak);
}

function onBoardClick(event) {
  if (locked || phase !== "play") return;
  const choice = event.target.closest(".choice");
  const side = event.target.closest(".side");
  const obj = event.target.closest(".obj");
  const order = event.target.closest(".order");
  if (choice && choice.id === "count-done") {
    gradeCountOut();
    return;
  }
  if (choice && choice.dataset.index != null && problem.response.type === "choices") {
    gradeChoice(choice);
    return;
  }
  if (side && problem.response.type === "sides") {
    gradeSide(side.dataset.side, side);
    return;
  }
  if (obj && problem.response.type === "countOut") {
    const pressed = obj.getAttribute("aria-pressed") === "true";
    obj.setAttribute("aria-pressed", pressed ? "false" : "true");
    obj.classList.toggle("lit", !pressed);
    return;
  }
  if (obj && problem.response.type === "tapEach") {
    gradeTap(obj);
    return;
  }
  if (order && problem.response.type === "order") {
    gradeOrder(order);
  }
}

function say(text) {
  const feedback = document.querySelector("#feedback");
  if (feedback) feedback.textContent = text;
  if (voiceOn()) speak(text);
}

function succeed(line) {
  locked = true;
  if (voiceOn()) chime(true);
  say(line);
  const mine = ++token;
  const next = document.querySelector("#next");
  if (next) next.hidden = false;
  window.setTimeout(() => {
    if (mine === token) advance();
  }, voiceOn() ? 1200 : 700);
}

function miss(line) {
  misses += 1;
  if (voiceOn()) chime(false);
  const scene = document.querySelector("#scene");
  if (scene) {
    scene.classList.remove("shake");
    void scene.offsetWidth;
    scene.classList.add("shake");
  }
  if (misses >= 2) {
    locked = true;
    helped += 1;
    reveal();
    say(`${line} ${problem.reveal}`);
    const next = document.querySelector("#next");
    if (next) next.hidden = false;
    return;
  }
  say(`${line} ${problem.hint}`);
}

function gradeChoice(button) {
  const option = problem.response.options[Number(button.dataset.index)];
  if (!option) return;
  if (option.correct) {
    button.classList.add("is-answer");
    if (misses === 0) firstTry += 1;
    succeed(`${YES[round % YES.length]} ${problem.reveal}`);
    return;
  }
  button.classList.add("is-wrong");
  miss("Not yet.");
}

function gradeSide(side, button) {
  if (side === problem.answer) {
    button.classList.add("is-answer");
    if (misses === 0) firstTry += 1;
    succeed(`${YES[round % YES.length]} ${problem.reveal}`);
    return;
  }
  button.classList.add("is-wrong");
  miss("Look again.");
}

function gradeCountOut() {
  const lit = document.querySelectorAll(".obj.lit").length;
  if (lit === problem.answer) {
    if (misses === 0) firstTry += 1;
    succeed(`${YES[round % YES.length]} ${problem.reveal}`);
    return;
  }
  miss(lit > problem.answer ? "Too many." : "Not enough yet.");
  if (misses >= 2) {
    document.querySelectorAll(".obj").forEach((obj, index) => {
      const on = index < problem.answer;
      obj.classList.toggle("lit", on);
      obj.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
}

function gradeTap(button) {
  if (button.classList.contains("lit")) {
    say("That one already has a number.");
    return;
  }
  button.classList.add("lit");
  const n = document.querySelectorAll(".obj.lit").length;
  button.insertAdjacentHTML("beforeend", `<em class="badge">${n}</em>`);
  if (n === problem.answer) {
    if (misses === 0) firstTry += 1;
    succeed(`${YES[round % YES.length]} ${problem.reveal}`);
  }
}

function gradeOrder(button) {
  if (button.classList.contains("picked")) return;
  button.classList.add("picked");
  const picked = [...document.querySelectorAll(".order.picked")];
  const badge = button.querySelector(".badge");
  if (badge) badge.textContent = String(picked.length);
  if (picked.length < problem.answer.length) return;
  const got = picked.map((el) => el.dataset.id).join(",");
  const need = [].concat(problem.answer).join(",");
  if (got === need) {
    if (misses === 0) firstTry += 1;
    succeed(`${YES[round % YES.length]} ${problem.reveal}`);
    return;
  }
  miss("Start with the shortest.");
  if (misses < 2) {
    document.querySelectorAll(".order").forEach((el) => {
      el.classList.remove("picked");
      const mark = el.querySelector(".badge");
      if (mark) mark.textContent = "";
    });
  } else {
    document.querySelectorAll(".order").forEach((el) => {
      const mark = el.querySelector(".badge");
      if (mark) mark.textContent = String(problem.answer.indexOf(el.dataset.id) + 1);
    });
  }
}

function reveal() {
  if (problem.response.type === "choices") {
    document.querySelectorAll(".choice").forEach((button) => {
      if (button.dataset.index == null) return;
      const option = problem.response.options[Number(button.dataset.index)];
      if (option && option.correct) button.classList.add("is-answer");
    });
  }
  if (problem.response.type === "sides") {
    document.querySelectorAll(".side").forEach((button) => {
      if (button.dataset.side === problem.answer) button.classList.add("is-answer");
    });
  }
}

function advance() {
  if (phase !== "play") return;
  round += 1;
  if (round >= ROUNDS) showDone();
  else beginRound();
}

function showDone() {
  phase = "done";
  quiet();
  const stars = firstTry >= ROUNDS ? 3 : firstTry >= 2 ? 2 : 1;
  state = markDone(state, level.code, { helped, firstTry, stars });
  const upcoming = nextAfter(data, state, level.code);
  const count = data.levels.filter((item) => item.playable && state.levels[item.code] && state.levels[item.code].done).length;
  app.innerHTML = `
    ${bar()}
    <section class="card done-card">
      <p class="eyebrow">Piece earned</p>
      <h1>${level.piece}</h1>
      <p class="lede">Four problems. The habitat keeps this piece.</p>
      <div class="scenic-wrap">${scenicMarkup(count, data.levels.filter((item) => item.playable).length)}</div>
      <p class="stars" aria-label="${firstTry} of ${ROUNDS} on the first try">${"●".repeat(stars)}${"○".repeat(3 - stars)}</p>
      <div class="done-actions">
        ${upcoming ? `<a class="cta" href="play.html?code=${encodeURIComponent(upcoming.code)}">Next: ${upcoming.title}</a>` : `<a class="cta" href="habitat.html">The habitat is up</a>`}
        <a class="pill" href="habitat.html">See the habitat</a>
        <a class="pill" href="levels.html">All levels</a>
      </div>
    </section>`;
  bindSound();
  if (voiceOn()) speak(`${level.piece} is up.`);
  document.title = `${level.piece} · Math Ants: Build a Colony on Mars`;
}

async function main() {
  state = loadProgress();
  try {
    data = await getStandards();
  } catch {
    app.innerHTML = `<p class="lede">The levels did not load. Open this app with a local server, not as a loose file.</p>`;
    return;
  }
  level = levelByCode(data, code);
  if (!level || !level.playable) {
    app.innerHTML = `<section class="card"><h1>That level is not open yet.</h1><p><a class="cta" href="levels.html">Back to levels</a></p></section>`;
    return;
  }
  const lessons = await loadLessons().catch(() => ({}));
  if (lessons[level.code]) {
    startLesson({
      app,
      level,
      lesson: lessons[level.code],
      state,
      data,
      voiceOn,
      toggleVoice: soundToggle,
    });
    return;
  }
  app.addEventListener("click", onBoardClick);
  showStart();
}

main();
